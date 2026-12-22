// Чистые расчёты: без сети, DOM и текущего времени. Время везде в миллисекундах.

export const MIN = 60_000;
export const LIVE_MAX_AGE = 20 * MIN;
export const WALK_RADIUS = 500;
const MAX_OFF_ROUTE = 400;

export function distance(a, b) {
  const rad = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Пешком: прямая с коэффициентом 1,3 на обход кварталов, 4,5 км/ч. */
export const walkTime = (a, b) => distance(a, b) * 1.3 / 1.25 * 1000;

/** «A-город<->B-город-20» → «B-город». */
export function headsign(longName) {
  const end = (longName ?? '').split('<->').pop();
  return end.replace(/-\d[^-\s]*$/, '').trim();
}

/** Строка gtfs_ride_stops → отправление с остановки. */
export function toDeparture(row) {
  return {
    ride: row.gtfs_ride_id,
    stop: row.gtfs_stop__code,
    seq: row.stop_sequence,
    at: Date.parse(row.arrival_time),
    line: row.gtfs_route__route_short_name,
    ref: row.gtfs_route__line_ref,
    to: headsign(row.gtfs_route__route_long_name),
    by: row.gtfs_route__agency_name,
  };
}

const israelParts = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Jerusalem', hourCycle: 'h23',
  year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
});
function israelOffset(ms) {
  const p = Object.fromEntries(israelParts.formatToParts(ms).map(x => [x.type, +x.value]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ms / MIN) * MIN;
}

/** Сколько прибавить ко времени неделю назад, чтобы получить то же время на часах сейчас. */
export function weekShift(now) {
  const week = 7 * 24 * 60 * MIN;
  return week + israelOffset(now - week) - israelOffset(now);
}

/** Транспортные сутки кончаются около четырёх утра. */
const serviceDay = at => Math.floor((at + israelOffset(at) - 4 * 60 * MIN) / (24 * 60 * MIN));

/**
 * Stride грузит расписание дня постепенно: утром каких-то линий может не быть, а завтрашнего дня
 * нет совсем. Недостающие линии берём из того же дня прошлой недели и помечаем полем shift.
 */
export function fillGaps(today, past, shift) {
  const have = new Set(today.map(d => `${d.ref}@${serviceDay(d.at)}`));
  const added = past.map(d => ({ ...d, at: d.at + shift, shift })).filter(d => !have.has(`${d.ref}@${serviceDay(d.at)}`));
  return [...today, ...added].sort((a, b) => a.at - b.at);
}

export const canBoard = row => row.pickup_type !== 1;

/** Строки gtfs_ride_stops → Map: id рейса → остановки по порядку. */
export function toRides(rows) {
  const rides = new Map();
  for (const row of rows) {
    if (!rides.has(row.gtfs_ride_id)) rides.set(row.gtfs_ride_id, []);
    rides.get(row.gtfs_ride_id).push({
      seq: row.stop_sequence,
      code: row.gtfs_stop__code,
      name: row.gtfs_stop__name,
      lat: row.gtfs_stop__lat,
      lon: row.gtfs_stop__lon,
      at: Date.parse(row.arrival_time),
      board: row.pickup_type !== 1,
      alight: row.drop_off_type !== 1,
    });
  }
  for (const stops of rides.values()) stops.sort((a, b) => a.seq - b.seq);
  return rides;
}

/**
 * Рейс расписания и рейс GPS связаны линией и временем отправления с первой остановки.
 * gtfs_ride__start_time для сегодняшнего дня пустой, а journey_ref в источниках разные.
 */
export const rideKey = (ref, startMs) => `${ref}@${startMs}`;

/** Строки siri_vehicle_locations → Map: rideKey → самая свежая точка. Записи из будущего отбрасываются. */
export function toPositions(rows, now) {
  const latest = new Map();
  for (const row of rows) {
    const at = Date.parse(row.recorded_at_time);
    if (!(at <= now + MIN) || !row.lat || !row.lon) continue;
    const key = rideKey(row.siri_route__line_ref, Date.parse(row.siri_ride__scheduled_start_time));
    if (!latest.has(key) || latest.get(key).at < at) latest.set(key, { at, lat: row.lat, lon: row.lon });
  }
  return latest;
}

/** Ближайший отрезок маршрута. Петли и встречные улицы различаем по времени: 10 минут расхождения = 60 м. */
export function snap(pos, stops) {
  let best = null;
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i], b = stops[i + 1];
    const kLat = 111_195, kLon = kLat * Math.cos(a.lat * Math.PI / 180);
    const bx = (b.lon - a.lon) * kLon, by = (b.lat - a.lat) * kLat;
    const px = (pos.lon - a.lon) * kLon, py = (pos.lat - a.lat) * kLat;
    const len2 = bx * bx + by * by;
    const t = len2 ? Math.min(1, Math.max(0, (px * bx + py * by) / len2)) : 0;
    const off = Math.hypot(px - t * bx, py - t * by);
    if (off > MAX_OFF_ROUTE) continue;
    const planned = a.at + (b.at - a.at) * t;
    const cost = off + Math.abs(pos.at - planned) / 1000 * 0.1;
    if (!best || cost < best.cost) {
      best = t > 0.95 ? { cost, i: i + 1, t: 0, planned: b.at } : { cost, i, t: t < 0.05 ? 0 : t, planned };
    }
  }
  return best;
}

/** Оценка для остановки seq: { state: 'coming', away, eta, ... } | { state: 'passed' } | null, если данных нет. */
export function estimate(stops, pos, seq, now) {
  if (!stops || !pos || now - pos.at > LIVE_MAX_AGE) return null;
  const target = stops.findIndex(s => s.seq === seq);
  const at = target < 0 ? null : snap(pos, stops);
  if (!at) return null;
  if (at.i > target || (at.i === target && at.t > 0)) return { state: 'passed', at: pos.at };
  let delay = pos.at - at.planned;
  if (at.i === 0 && at.t === 0) delay = Math.max(0, delay); // стоит на конечной
  return {
    state: 'coming',
    away: target - at.i,
    eta: stops[target].at + delay,
    delay, at: pos.at, lat: pos.lat, lon: pos.lon,
  };
}

/**
 * Табло: что ещё можно ждать, по времени. rides и positions могут быть пустыми (нет сети) —
 * тогда остаётся чистое расписание.
 */
export function board(departures, rides, positions, now, limit = 5) {
  return departures.map(d => {
    const stops = rides.get(d.ride);
    const live = stops && estimate(stops, positions.get(rideKey(d.ref, stops[0].at)), d.seq, now);
    return { ...d, live: live ?? null, start: stops?.[0].at ?? null, eta: live?.eta ?? d.at };
  })
    .filter(d => d.live?.state !== 'passed' && d.eta >= now - (d.live ? 2 : 1) * MIN)
    .sort((a, b) => a.eta - b.eta)
    .slice(0, limit);
}

/** Лучшая пара «сесть у A, выйти у B» на рейсе — та, где меньше идти пешком. */
export function bestLeg(stops, a, b, radius = WALK_RADIUS) {
  const starts = [], ends = [];
  stops.forEach((s, i) => {
    const da = distance(a, s), db = distance(b, s);
    if (da <= radius && s.board) starts.push([i, da]);
    if (db <= radius && s.alight) ends.push([i, db]);
  });
  let best = null;
  for (const [i, da] of starts) for (const [j, db] of ends) {
    if (j > i && (!best || da + db < best.walk)) best = { walk: da + db, i, j };
  }
  if (!best) return null;
  const pick = ({ code, name, lat, lon }) => ({ code, name, lat, lon });
  const from = stops[best.i], to = stops[best.j];
  return { from: pick(from), to: pick(to), ride: to.at - from.at, stops: best.j - best.i };
}

/** Поездки по табло остановок посадки. leg.ride — длительность в пути из расписания. */
export function trips(items, legs, a, b, now, limit = 5) {
  const byKey = new Map(legs.map(l => [`${l.ref}@${l.from.code}`, l]));
  return items.flatMap(d => {
    const leg = byKey.get(`${d.ref}@${d.stop}`);
    if (!leg) return [];
    const leave = d.eta - walkTime(a, leg.from);
    return [{ ...d, leg, leave, arrive: d.eta + leg.ride + walkTime(leg.to, b) }];
  })
    .filter(t => t.leave >= now - 2 * MIN)
    .sort((x, y) => x.eta - y.eta)
    .slice(0, limit);
}

/** Рядом с домом — на работу, рядом с работой — домой, иначе по времени суток. */
export function suggestCommute(hour, here, home, work) {
  if (here) {
    const h = home ? distance(here, home) : Infinity, w = work ? distance(here, work) : Infinity;
    if (Math.min(h, w) < 700) return h < w ? 'work' : 'home';
  }
  return hour >= 4 && hour < 13 ? 'work' : 'home';
}

export function plural(n, one, few, many) {
  const d = n % 10, h = n % 100;
  if (d === 1 && h !== 11) return one;
  return d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
}
