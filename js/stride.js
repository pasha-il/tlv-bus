// Клиент Open Bus Stride API: https://open-bus-stride-api.hasadna.org.il/docs
import { MIN, canBoard, isStation, fillGaps, weekShift, toDeparture, toRides, bestLeg, distance, WALK_RADIUS } from './core.js';
import { load, save } from './store.js';

const BASE = 'https://open-bus-stride-api.hasadna.org.il/';
const HOUR = 60 * MIN, DAY = 24 * HOUR;
const CITIES = ['תל אביב יפו', 'רמת גן', 'גבעתיים', 'בני ברק', 'חולון', 'בת ים', 'הרצליה', 'רמת השרון',
  'פתח תקווה', 'ראשון לציון', 'אור יהודה', 'קריית אונו', 'גבעת שמואל', 'אזור'];

export const iso = ms => new Date(ms).toISOString().slice(0, 19) + 'Z';
export const israelDate = ms => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(ms);

// Сервер общественный: не больше шести запросов сразу.
let active = 0;
const queue = [];
async function slot(run) {
  if (active >= 6) await new Promise(go => queue.push(go)); else active++;
  try { return await run(); } finally {
    const next = queue.shift();
    if (next) next(); else active--;
  }
}

export const list = (router, params) => slot(async () => {
  const query = new URLSearchParams({ offset: 0, ...params });
  const res = await fetch(`${BASE}${router}/list?${query}`, { signal: AbortSignal.timeout(40_000) });
  if (!res.ok) throw new Error(`Stride ${router}: ${res.status}`);
  return res.json();
});

const stopName = (code, name) => isStation(code) ? `רק״ל ${name}` : name;
const toStop = r => ({ code: r.code, name: stopName(r.code, r.name), city: r.city, lat: r.lat, lon: r.lon });

/** Список остановок на дату; сразу после полуночи сегодняшнего ещё может не быть. */
async function stopRows(params, now) {
  for (const day of [now, now - DAY]) {
    const date = israelDate(day);
    const rows = await list('gtfs_stops', { ...params, date_from: date, date_to: date });
    if (rows.length) return rows;
  }
  return [];
}

export async function stopByCode(code, now) {
  const known = cachedStops().find(s => s.code === code);
  if (known) return known;
  const [row] = await stopRows({ code, limit: 1 }, now);
  return row ? toStop(row) : null;
}

const unpack = (city, rows) => rows.map(([code, name, lat, lon, id]) => ({ code, name: stopName(code, name), city, lat, lon, id }));
let stopsMemo = null, recordsMemo = null;
/** Все записи. У одного номера их бывает две, например платформы станции רק״ל: для поиска рейсов нужны обе. */
const records = () => recordsMemo ??= CITIES.flatMap(city => unpack(city, load(`stops:${city}`)?.rows ?? []));
/** Остановки без повторов номера. */
export const cachedStops = () => stopsMemo ??= [...new Map(records().toReversed().map(s => [s.code, s])).values()].reverse();

async function loadCity(city, now) {
  const rows = await stopRows({ city, limit: 5000 }, now);
  if (!rows.length) return;
  save(`stops:${city}`, { at: now, rows: rows.map(r => [r.code, r.name, r.lat, r.lon, r.id]) });
  stopsMemo = recordsMemo = null;
}

/** Остановки Гуш-Дана; коды постоянные, поэтому обновляем раз в две недели. */
export async function loadStops(now, onCity = () => {}) {
  const old = CITIES.filter(c => now - (load(`stops:${c}`)?.at ?? 0) > 14 * DAY);
  // Не больше двух городов сразу, чтобы не задерживать расписание и поиск остановки.
  let failed = false;
  await Promise.all([0, 1].map(async () => {
    while (old.length) await loadCity(old.shift(), now).then(onCity).catch(() => { failed = true; });
  }));
  if (!cachedStops().length && failed) throw new Error('Нет списка остановок');
  return cachedStops();
}

/**
 * Расписание остановки на сутки вперёд. Меняется редко, поэтому живёт в кэше: с ним табло
 * открывается сразу и работает без сети. Фильтр по коду, а не по id: так видны и рейсы
 * после полуночи, которые относятся ко вчерашнему дню.
 */
const loadingDays = new Map();
/**
 * Возвращает два обещания: today — то, что есть быстро (кэш или сегодняшний день),
 * full — вместе с линиями прошлой недели, этот запрос медленный.
 * pending: недостающее ещё грузится; partial: загрузить его не удалось.
 */
export function schedule(code, now) {
  const key = `day:${code}`;
  const cached = load(key);
  if (cached && now - cached.at < (cached.partial ? 2 * MIN : 3 * HOUR)) {
    return { today: Promise.resolve(cached), full: Promise.resolve(cached) };
  }
  if (loadingDays.has(code)) return loadingDays.get(code);

  const shift = weekShift(now);
  const fetchDay = from => list('gtfs_ride_stops', {
    gtfs_stop__code: code, arrival_time_from: iso(from - 30 * MIN), arrival_time_to: iso(from + DAY),
    order_by: 'arrival_time asc', limit: 3000,
  }).then(rows => rows.filter(canBoard).map(toDeparture));
  const current = fetchDay(now);
  const past = fetchDay(now - shift).catch(() => fetchDay(now - shift)).catch(() => null);
  const day = {
    today: cached ? Promise.resolve(cached) : current.then(items => ({ at: now, items, pending: true })),
    full: Promise.all([current, past]).then(([items, old]) => {
      const fresh = { at: now, items: fillGaps(items, old ?? [], shift), partial: !old };
      save(key, fresh);
      return fresh;
    }).catch(error => {
      if (cached) return { ...cached, stale: true };
      throw error;
    }).finally(() => loadingDays.delete(code)),
  };
  day.today.catch(() => {});
  day.full.catch(() => {});
  loadingDays.set(code, day);
  return day;
}

export const cachedSchedule = code => load(`day:${code}`);

const rideMemo = new Map();

// Путь каждой линии: по нему линии собираются в группы, в том числе без сети.
let paths = null;
const allPaths = () => paths ??= new Map(load('paths', []));
/** Остановки линии по порядку: { code, lat, lon }. */
export const linePath = ref => (allPaths().get(ref) ?? []).map(([code, lat, lon]) => ({ code, lat, lon }));
function rememberPaths(departures) {
  const known = allPaths();
  let changed = false;
  for (const d of departures) {
    const stops = rideMemo.get(d.ride);
    if (!stops || known.get(d.ref)?.length === stops.length) continue;
    known.delete(d.ref);
    known.set(d.ref, stops.map(s => [s.code, +s.lat.toFixed(4), +s.lon.toFixed(4)]));
    changed = true;
  }
  while (known.size > 150) known.delete(known.keys().next().value);
  if (changed) save('paths', [...known]);
}
/** Все остановки рейсов; время рейсов прошлой недели сдвинуто на сегодня. departures нужны, чтобы ограничить окно времени (API требует его). */
export async function rideStops(departures) {
  const missing = departures.filter(d => !rideMemo.has(d.ride));
  const chunks = [];
  for (const group of [missing.filter(d => !d.shift), missing.filter(d => d.shift)]) {
    for (let i = 0; i < group.length; i += 20) chunks.push(group.slice(i, i + 20));
  }
  await Promise.all(chunks.map(async chunk => {
    const shift = chunk[0].shift ?? 0;
    const times = chunk.map(d => d.at - shift);
    const rows = await list('gtfs_ride_stops', {
      gtfs_ride_ids: [...new Set(chunk.map(d => d.ride))].join(','),
      arrival_time_from: iso(Math.min(...times) - 3 * HOUR),
      arrival_time_to: iso(Math.max(...times) + 3 * HOUR),
      limit: 5000,
    });
    for (const [id, stops] of toRides(rows)) rideMemo.set(id, stops.map(s => ({ ...s, at: s.at + shift })));
  }));
  rememberPaths(departures);
  return rideMemo;
}

const pairKey = (a, b) => 'pair:' + [a.lat, a.lon, b.lat, b.lon].map(x => x.toFixed(4)).join(',');
/** Будни, пятница и суббота, по три часа: в разное время ходят разные линии. */
function bucket(now) {
  const [day, hour] = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jerusalem', weekday: 'short', hour: 'numeric', hourCycle: 'h23',
  }).formatToParts(now).filter(p => p.type !== 'literal').map(p => p.value);
  return (['Fri', 'Sat'].includes(day) ? day : 'Week') + Math.floor(hour / 3);
}

export const cachedLegs = (a, b) => load(pairKey(a, b))?.legs ?? null;

/**
 * Прямые линии между двумя точками: по одному рейсу каждой линии, идущей мимо A.
 * onEarly получает линии сегодняшнего дня, пока ещё грузится прошлая неделя.
 */
export async function directLegs(a, b, now, onEarly = () => {}) {
  const key = pairKey(a, b), slotName = bucket(now);
  const saved = load(key, { legs: [], seen: {} });
  if (now - (saved.seen[slotName] ?? 0) < 14 * DAY) return saved.legs;

  if (!records().some(s => distance(a, s) <= WALK_RADIUS)) await loadStops(now);
  const nearA = () => records().filter(s => distance(a, s) <= WALK_RADIUS);
  const cities = [...new Set(nearA().map(s => s.city))];
  const codes = new Set(nearA().map(s => s.code));
  // Один запрос по id всех остановок втрое быстрее, чем по коду каждой, но id живут один день.
  const passing = async (at, ids) => ids.length ? (await list('gtfs_ride_stops', {
    gtfs_stop_ids: ids.join(','), arrival_time_from: iso(at), arrival_time_to: iso(at + 90 * MIN), limit: 10_000,
  })).map(toDeparture) : [];
  const shift = weekShift(now);
  const pastPromise = (async () => {
    const rows = await Promise.all(cities.map(city => stopRows({ city, limit: 5000 }, now - shift)));
    return passing(now - shift, rows.flat().filter(r => codes.has(r.code)).map(r => r.id));
  })().catch(() => null);
  await Promise.all(cities.filter(c => israelDate(load(`stops:${c}`).at) !== israelDate(now)).map(c => loadCity(c, now)));
  const today = await passing(now, nearA().map(s => s.id));

  const legs = new Map(saved.legs.map(l => [l.ref, l]));
  const addLines = async departures => {
    const sample = new Map();
    for (const d of departures) if (!sample.has(d.ref)) sample.set(d.ref, d);
    const rides = await rideStops([...sample.values()]);
    for (const d of sample.values()) {
      const leg = rides.has(d.ride) && bestLeg(rides.get(d.ride), a, b);
      if (leg) legs.set(d.ref, { ref: d.ref, line: d.line, ...leg });
    }
  };
  await addLines(today);
  if (legs.size) {
    save(key, { legs: [...legs.values()], seen: saved.seen });
    onEarly([...legs.values()]);
  }
  const past = await pastPromise;
  await addLines(fillGaps(today, past ?? [], shift).filter(d => d.shift));

  const result = [...legs.values()];
  // Прошлая неделя не загрузилась — список может быть неполным, в следующий раз поищем снова.
  save(key, { legs: result, seen: past ? { ...saved.seen, [slotName]: now } : saved.seen });
  return result;
}
