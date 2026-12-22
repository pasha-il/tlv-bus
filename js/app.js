import * as core from './core.js';
import * as stride from './stride.js';
import { StrideLive } from './live.js';
import { load, save } from './store.js';

const { MIN, plural } = core;
const live = new StrideLive();
const $ = (s, root = document) => root.querySelector(s);
const view = $('#view'), sheet = $('#sheet');
const KINDS = { home: 'Дом', work: 'Работа', sea: 'Море', walk: 'Прогулка', other: 'Другое место' };
const TEL_AVIV = { lat: 32.0755, lon: 34.7764 };

const state = {
  tab: 'now',
  places: load('places', []),   // { id, kind, name, lat, lon }
  stops: load('stops', []),     // избранные остановки целиком
  direction: null,              // home | work, пока не выбрано — по времени и месту
  here: null,
  useLocation: load('useLocation', false),
  from: 'here', to: '',
  open: new Set(),              // развёрнутые группы
  shown: new Map(),             // что сейчас на экране: ключ → отправление
};

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const he = s => `<bdi>${esc(s)}</bdi>`;
const clock = ms => new Intl.DateTimeFormat('ru', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jerusalem' }).format(ms);
const hourNow = () => +new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Jerusalem' }).format(Date.now());
const place = kind => state.places.find(p => p.kind === kind);
const ago = at => `${Math.max(1, Math.round((Date.now() - at) / MIN))} мин назад`;

function locate() {
  return new Promise((resolve, reject) => navigator.geolocation
    ? navigator.geolocation.getCurrentPosition(
      p => resolve(state.here = { lat: p.coords.latitude, lon: p.coords.longitude, at: Date.now() }),
      () => reject(new Error('Телефон не дал определить место. Проверь доступ к геопозиции для Safari.')),
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 60_000 })
    : reject(new Error('Геопозиция недоступна.')));
}

// ---------- строки табло ----------

/** Линии, которых ещё нет в сегодняшнем расписании Stride, взяты из прошлой недели. */
const plan = d => d.shift ? `${clock(d.at)} по прошлой неделе` : `по расписанию ${clock(d.at)}`;
const planNote = d => `${plan(d).replace(/^./, c => c.toUpperCase())}.${d.shift ? ' На сегодня расписания этой линии в базе ещё нет.' : ''}`;

function status(d, liveFailed) {
  if (d.live) {
    const { away } = d.live;
    const where = away === 0 ? 'у остановки' : `в ${away} ${plural(away, 'остановке', 'остановках', 'остановках')}`;
    return `<span class="sub live">${ago(d.live.at)}: ${where}</span>`;
  }
  const why = liveFailed || d.start == null ? '' : d.start > Date.now() ? ', ещё не выехал' : ', GPS нет';
  return `<span class="sub">${plan(d)}${why}</span>`;
}

function minutes(d) {
  const m = Math.floor((d.eta - Date.now()) / MIN);
  if (m >= 60) return `<span class="mins clock">${clock(d.eta)}</span>`;
  if (m < 1) return `<span class="mins clock ${d.live ? 'live' : ''}">${d.live ? 'вот-вот' : 'сейчас'}</span>`;
  return `<span class="mins ${d.live ? 'live' : ''}">${d.live ? '≈' : ''}${m}<small>мин</small></span>`;
}

const plate = line => `<span class="plate ${line.length > 3 ? 'long' : ''} ${core.isRail(line) ? 'rail' : ''}">${esc(line)}</span>`;
const placeOf = d => core.isStation(d.stop) ? `станция ${d.stop}` : `остановка ${d.stop}`;

function row(d, liveFailed) {
  const key = `${d.ride}-${d.stop}-${d.seq}`;
  state.shown.set(key, d);
  const at = !d.leg && d.hub ? `<span class="sub">${placeOf(d)}</span>` : '';
  const trip = d.leg && `<span class="sub">выйти в ${clock(d.leave)}, на месте в ${clock(d.arrive)}</span>`;
  const where = d.leg ? he(d.leg.from.name) : he(d.to);
  return `<button class="row" data-ride="${key}">
    ${plate(d.line)}
    <span><span class="where" dir="rtl">${where}</span>${status(d, liveFailed)}</span>
    ${minutes(d)}${trip || at ? `<span class="more">${trip || ''}${at}</span>` : ''}</button>`;
}

const nameOf = code => stride.cachedStops().find(s => s.code === code)?.name;
const later = d => { const m = Math.floor((d.eta - Date.now()) / MIN); return `${d.live ? '≈' : ''}${Math.max(0, m)}`; };

/** Группа взаимозаменяемых линий: ближайший автобус крупно, остальные строкой, все — по нажатию. */
function groupRow(g, box, failed) {
  const [d, ...rest] = g.items;
  if (!rest.length) return row(d, failed);
  const id = `${box}|${g.key}`, open = state.open.has(id);
  const common = g.until && nameOf(g.until.code);
  const title = d.leg ? he(d.leg.from.name) : he(common ?? d.to);
  // Одна линия — просто минуты; разные — с номером у каждой.
  const several = g.lines.length > 1, coming = rest.slice(0, several ? 4 : 5);
  const next = several
    ? coming.map(x => `<span class="next"><b>${esc(x.line)}</b> через ${later(x)}</span>`).join('')
    : `через ${coming.map(later).join(', ')} мин`;
  const others = several ? `<span class="minis">${g.lines.map(l => `<span class="mini ${core.isRail(l) ? 'rail' : ''}">${esc(l)}</span>`).join('')}</span>` : '';
  const trip = d.leg ? `<span class="sub">выйти в ${clock(d.leave)}, на месте в ${clock(d.arrive)}</span>` : d.hub ? `<span class="sub">${placeOf(d)}</span>` : '';
  return `<button class="row" data-group="${esc(id)}" aria-expanded="${open}">
    ${plate(d.line)}
    <span><span class="where" dir="rtl">${title}</span>${status(d, failed)}</span>
    ${minutes(d)}<span class="more">${others}${trip}<span class="sub">потом ${next}</span></span></button><div class="inner" ${open ? '' : 'hidden'}>${g.items.slice(0, 12).map(x => row(x, failed)).join('')}</div>`;
}

const rows = (items, failed, empty) => `<div class="list">${items.length ? items.join('') : `<p class="empty">${empty}</p>`}</div>`;

/** Ближайшие полтора часа; ночью, когда их нет, — просто следующие пять. */
const window90 = (items, now) => { const soon = items.filter(d => d.eta < now + 90 * MIN); return soon.length ? soon : items.slice(0, 5); };

function groupList(groups, box, failed, empty) {
  const all = state.open.has(`${box}|all`), few = all ? groups : groups.filter((g, i) => i < 6 || core.isRail(g.items[0].line)), hidden = groups.length - few.length;
  return rows(few.map(g => groupRow(g, box, failed)), failed, empty)
    + (all || hidden ? `<button class="btn flat" data-group="${box}|all">${all ? 'Свернуть' : `Показать ещё ${hidden}`}</button>` : '');
}

/** Дополняет отправления остановками рейса и GPS; без сети возвращает чистое расписание. */
async function track(departures, now) {
  const soon = departures.filter(d => d.at > now - 25 * MIN && d.at < now + 45 * MIN).slice(0, 72);
  try {
    const rides = await stride.rideStops(soon);
    const started = soon.filter(d => rides.get(d.ride)?.[0].at <= now);
    const { positions, failed } = await live.positions(started.map(d => d.ref), now);
    return { rides, positions, failed };
  } catch { return { rides: new Map(), positions: new Map(), failed: true }; }
}

function staleNote(saved, failed) {
  if (saved?.pending && !failed) return '<p class="dim">Догружаю остальные линии…</p>';
  if (saved?.partial && !saved.stale && !failed) return '<p class="warn">Расписание загрузилось не полностью: некоторых линий может не хватать.</p>';
  if (!saved || !(saved.stale || failed)) return '';
  const day = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long', timeZone: 'Asia/Jerusalem' }).format(saved.at);
  return `<p class="warn">${navigator.onLine ? 'Места автобусов сейчас недоступны' : 'Нет связи'}. Показано расписание, сохранённое ${day} в ${clock(saved.at)}.</p>`;
}

const recent = (items, now) => items.filter(d => d.at > now - 25 * MIN);
const usable = saved => saved && Date.now() - saved.at < 24 * 60 * MIN;

/**
 * Рисует сначала расписание, потом то же с местами автобусов. Данные приходят порциями,
 * поэтому ответ на устаревшую порцию не рисуем.
 */
function painter(box, draw) {
  let turn = 0;
  return async (saved, items) => {
    const mine = ++turn;
    const show = t => { if (box.isConnected && mine === turn) box.innerHTML = staleNote(saved, t?.failed) + draw(t, Date.now()); };
    if (!box.dataset.ready) show(null);
    show(await track(recent(items, Date.now()), Date.now()));
    if (mine === turn) box.dataset.ready = '1';
  };
}

const failure = (box, text) => { if (box.isConnected && !$('.row', box)) box.innerHTML = rows([], true, `${text} Проверь связь и нажми «Обновить».`); };

/** Загружает расписание нескольких остановок: сначала быстрое, потом полное. */
async function loadDays(codes, run, isCurrent = () => true) {
  const days = codes.map(c => stride.schedule(c, Date.now()));
  const first = await Promise.all(days.map(d => d.today));
  if (!isCurrent()) return;
  let shown = first.every(usable) ? run(first) : null;
  const full = await Promise.all(days.map(d => d.full));
  if (isCurrent() && full.some((s, i) => s !== first[i])) shown = run(full);
  await shown;
}
const noteOf = boards => boards.find(s => s.stale) ?? boards.find(s => s.pending) ?? boards.find(s => s.partial) ?? boards.toSorted((x, y) => x.at - y.at)[0];

/** Остановки одного места. Пока человек не выбрал сам — все в 150 метрах. */
const hubCodes = stop => stop.hub ?? core.hub(stop, stride.cachedStops()).map(s => s.code);

async function fillStop(box, stop) {
  let current = [];
  const codes = hubCodes(stop), id = `s${stop.code}`;
  const paint = painter(box, (t, now) => {
    const items = window90(core.board(recent(current, now), t?.rides ?? new Map(), t?.positions ?? new Map(), now, 300), now).map(d => ({ ...d, hub: codes.length > 1 }));
    const groups = core.groupLines(items, d => {
      const path = stride.linePath(d.ref), at = path.findIndex(s => s.code === d.stop);
      return at < 0 ? [] : path.slice(at + 1);
    }, { limit: 8 });
    return groupList(groups, id, !t || t.failed, 'В ближайшие часы рейсов нет.');
  });
  try {
    await loadDays(codes, boards => {
      current = core.onePerRide(boards.flatMap(s => s.items), codes);
      return paint(noteOf(boards), current);
    });
  } catch { failure(box, 'Не удалось загрузить расписание.'); }
}

async function fillTrips(box, a, b) {
  // Если я рядом с началом, пеший путь считаем от меня.
  const origin = state.here && core.distance(state.here, a) < 1500 ? state.here : a;
  let current = [], legs = [];
  const paint = painter(box, (t, now) => {
    const items = window90(core.trips(core.board(current.filter(d => d.at > now - 25 * MIN && d.at < now + 6 * 60 * MIN),
      t?.rides ?? new Map(), t?.positions ?? new Map(), now, 300), legs, origin, b, now, 100), now);
    const groups = core.groupLines(items, d => {
      const path = stride.linePath(d.ref), from = path.findIndex(s => s.code === d.stop);
      return path.slice(from + 1, path.findIndex((s, i) => i > from && s.code === d.leg.to.code) + 1);
    }, { fits: core.sameTrip });
    return groupList(groups, 'trip', !t || t.failed, legs.length ? 'В ближайшие часы прямых рейсов нет.'
      : 'Прямых рейсов сейчас нет. Маршрут с пересадкой открой в картах на вкладке «Маршрут».');
  });
  let version = 0;
  const go = nextLegs => {
    const mine = ++version;
    return loadDays([...new Set(nextLegs.map(l => l.from.code))], boards => {
      legs = nextLegs;
      const wanted = new Set(legs.map(l => `${l.ref}@${l.from.code}`));
      current = boards.flatMap(s => s.items).filter(d => wanted.has(`${d.ref}@${d.stop}`)).sort((x, y) => x.at - y.at);
      return paint(noteOf(boards), current);
    }, () => mine === version);
  };
  const known = stride.cachedLegs(a, b);
  if (!known && !box.dataset.ready) box.innerHTML = '<div class="list"><p class="empty">Ищу прямые линии. В первый раз это занимает до минуты.</p></div>';
  try {
    let early = known, drawn = null;
    const start = l => { early = l; drawn = l.length ? go(l) : (legs = l, current = [], paint(null, [])); drawn.catch(() => {}); };
    if (known?.length) start(known);
    const found = await stride.directLegs(a, b, Date.now(), start)
      .catch(error => { if (early) return early; throw error; });
    if (JSON.stringify(found) !== JSON.stringify(early) || !drawn) start(found);
    await drawn;
  } catch { failure(box, 'Не удалось построить маршрут.'); }
}

// ---------- экраны ----------

const loading = '<div class="list"><p class="empty">Загружаю…</p></div>';
let fills = [];

const hubLabel = s => { const n = hubCodes(s).length - 1; return `остановка ${s.code}${n ? ` и ещё ${n} рядом` : ''}`; };

function screenNow() {
  const home = place('home'), work = place('work');
  const dir = state.direction ?? core.suggestCommute(hourNow(), state.here, home, work);
  let html = `<div class="seg" role="group" aria-label="Направление">
    <button data-dir="work" aria-pressed="${dir === 'work'}">На работу</button>
    <button data-dir="home" aria-pressed="${dir === 'home'}">Домой</button></div>`;
  fills = [];
  if (home && work) {
    html += `<div class="note"><span class="dim" id="updated"></span><button class="btn flat" data-act="refresh">Обновить</button></div><div id="commute">${loading}</div>`;
    fills.push(() => fillTrips($('#commute'), dir === 'work' ? home : work, dir === 'work' ? work : home));
  } else {
    html += `<p class="dim">Чтобы видеть автобусы между домом и работой, отметь их на карте.</p>
      <div class="btns">${home ? '' : '<button class="btn main" data-add="home">Указать дом</button>'}${work ? '' : '<button class="btn main" data-add="work">Указать работу</button>'}</div>`;
  }
  for (const s of state.stops) {
    html += `<section><h2>${he(s.name)}<small>${hubLabel(s)}</small></h2><div data-stop="${s.code}">${loading}</div></section>`;
    fills.push(() => fillStop($(`[data-stop="${s.code}"]`), s));
  }
  if (!state.stops.length) html += '<div class="btns"><button class="btn" data-act="add-stop">Добавить остановку</button></div>';
  else if (!(home && work)) html += '<div class="note"><span class="dim" id="updated"></span><button class="btn flat" data-act="refresh">Обновить</button></div>';
  view.innerHTML = html;
}

function point(id) {
  if (id === 'here') return state.here && { ...state.here, name: 'Моё место' };
  if (id === 'mapA' || id === 'mapB') return state[id];
  return state.places.find(p => p.id === id);
}

function screenRoute() {
  const options = (selected, map) => [
    ['', 'Выбери место'], ['here', 'Моё место'], ...state.places.map(p => [p.id, p.name]),
    ...(state[map] ? [[map, 'Точка на карте']] : []), ['pick', 'Указать на карте…'],
  ].map(([id, name]) => `<option value="${id}" ${id === selected ? 'selected' : ''}>${esc(name)}</option>`).join('');
  const a = point(state.from), b = point(state.to);
  let html = `<label class="field"><span>Откуда</span><select data-end="from">${options(state.from, 'mapA')}</select></label>
    <label class="field"><span>Куда</span><select data-end="to">${options(state.to, 'mapB')}</select></label>
    <div class="note"><button class="btn flat" data-act="swap">Поменять местами</button>${a && b ? '<button class="btn flat" data-act="refresh">Обновить</button>' : ''}</div>`;
  fills = [];
  if (a && b) {
    html += `<div id="trips">${loading}</div>
      <p class="dim">С пересадками:</p><div class="btns">
      <a class="btn" target="_blank" rel="noopener" href="https://maps.apple.com/?saddr=${a.lat},${a.lon}&daddr=${b.lat},${b.lon}&dirflg=r">Apple Карты</a>
      <a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&origin=${a.lat},${a.lon}&destination=${b.lat},${b.lon}&travelmode=transit">Google Карты</a></div>`;
    fills.push(() => fillTrips($('#trips'), a, b));
  } else if (b && state.from === 'here') {
    html += '<div class="btns"><button class="btn main" data-act="locate">Определить моё место</button></div>';
  }
  view.innerHTML = html;
}

function screenPlaces() {
  fills = [];
  view.innerHTML = `<h2>Места</h2><div class="list">${state.places.map(p => `<div class="item">
      <button data-edit="${p.id}">${esc(p.name)}</button><button class="btn flat" data-del="${p.id}" aria-label="Удалить: ${esc(p.name)}">Удалить</button></div>`).join('')
      || '<p class="empty">Пока пусто.</p>'}</div>
    <div class="btns">${Object.entries(KINDS).filter(([k]) => !['home', 'work'].includes(k) || !place(k))
      .map(([k, name]) => `<button class="btn" data-add="${k}">${name}</button>`).join('')}</div>
    <h2>Остановки</h2><div class="list">${state.stops.map(s => `<div class="item"><button data-hub="${s.code}">${he(s.name)}<span class="sub">${hubLabel(s)}</span></button>
      <button class="btn flat" data-unstar="${s.code}" aria-label="Удалить остановку ${s.code}">Удалить</button></div>`).join('')
      || '<p class="empty">Пока пусто.</p>'}</div>
    <div class="btns"><button class="btn main" data-act="add-stop">Добавить остановку</button></div>
    <h2>Геопозиция</h2><label class="item list"><span>Выбирать «домой» или «на работу» по моему месту</span>
      <input type="checkbox" id="useLocation" ${state.useLocation ? 'checked' : ''} class="tick"></label>
    <p class="dim">Данные: Open Bus Stride («Хасадна») и минтранс Израиля. Места хранятся только в этом телефоне.</p>`;
}

const screens = { now: screenNow, route: screenRoute, places: screenPlaces };

function show(tab = state.tab) {
  if (tab !== state.tab) scrollTo(0, 0);
  state.tab = tab;
  state.shown.clear();
  document.querySelectorAll('#tabs button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  screens[tab]();
  refresh();
}

let refreshing = null;
async function refresh() {
  const mine = refreshing = Promise.all(fills.map(f => f()));
  await mine;
  if (mine !== refreshing) return;
  const label = $('#updated');
  if (label && $('.row', view) && navigator.onLine) label.textContent = `Проверено в ${clock(Date.now())}`;
}

// ---------- листы: карта, остановки, рейс ----------

let map = null;
function openSheet(title, body) {
  map?.remove(); map = null;
  sheet.innerHTML = `<div class="sheet"><div class="head"><h2>${title}</h2><button class="btn flat" data-act="close">Закрыть</button></div>${body}</div>`;
  if (!sheet.open) sheet.showModal();
}
function closeSheet() { sheet.close(); }
sheet.addEventListener('close', () => { map?.remove(); map = null; sheet.innerHTML = ''; });
sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });

function makeMap(center, zoom) {
  map = L.map($('#map'), { zoomControl: false }).setView([center.lat, center.lon], zoom);
  map.attributionControl.setPrefix(false);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
  return map;
}

/** Выбор точки: карта двигается под перекрестием. */
function pickPoint({ title, name, start, onSave }) {
  openSheet(esc(title), `${name == null ? '' : `<label class="field"><span>Название</span><input type="text" id="pname" maxlength="40" value="${esc(name)}"></label>`}
    <div class="map"><div id="map"></div><div class="cross"></div></div>
    <p class="warn" id="perr" hidden></p>
    <div class="btns"><button class="btn" id="phere">Где я сейчас</button><button class="btn main" id="psave">Сохранить точку</button></div>`);
  const m = makeMap(start ?? state.here ?? TEL_AVIV, start ? 17 : 15);
  $('#phere').onclick = async () => {
    try { const p = await locate(); if (map === m) m.setView([p.lat, p.lon], 17); }
    catch (error) { const el = $('#perr'); if (el) { el.textContent = error.message; el.hidden = false; } }
  };
  $('#psave').onclick = () => {
    const c = m.getCenter();
    const text = $('#pname')?.value.trim() || name;
    closeSheet();
    onSave({ lat: +c.lat.toFixed(6), lon: +c.lng.toFixed(6) }, text);
  };
}

function editPlace(kind, old) {
  pickPoint({
    title: old ? 'Изменить место' : KINDS[kind], name: old?.name ?? KINDS[kind], start: old,
    onSave(coords, name) {
      const next = { id: old?.id ?? `p${Date.now()}`, kind: old?.kind ?? kind, name, ...coords };
      state.places = old ? state.places.map(p => p.id === old.id ? next : p) : [...state.places, next];
      save('places', state.places);
      show();
    },
  });
}

function addStop() {
  openSheet('Добавить остановку', `<label class="field"><span>Номер с таблички или название на иврите</span>
      <input type="search" id="q" autocomplete="off" enterkeyhint="search"></label>
    <div id="found"></div><div class="map" style="height:40dvh"><div id="map"></div></div>
    <p class="dim" id="hint">Или приблизь карту и нажми на остановку.</p>`);
  const m = makeMap(state.here ?? place('home') ?? TEL_AVIV, 16);
  const markers = L.layerGroup().addTo(m);
  const add = stop => {
    if (!state.stops.some(s => s.code === stop.code)) state.stops.push({ code: stop.code, name: stop.name, city: stop.city, lat: stop.lat, lon: stop.lon });
    save('stops', state.stops);
    closeSheet();
    show();
  };
  const option = s => `<div class="item"><span>${he(s.name)}<span class="sub">${s.code}, ${he(s.city)}</span></span><button class="btn flat" data-code="${s.code}">Добавить</button></div>`;
  const draw = () => {
    if (map !== m) return;
    markers.clearLayers();
    if (m.getZoom() < 15) return;
    const bounds = m.getBounds().pad(0.1);
    for (const s of stride.cachedStops()) {
      if (!bounds.contains([s.lat, s.lon])) continue;
      const button = document.createElement('div');
      button.innerHTML = option(s);
      button.querySelector('button').onclick = () => add(s);
      L.circleMarker([s.lat, s.lon], { radius: 9, weight: 3, color: '#14201d', fillColor: core.isStation(s.code) ? '#c8102e' : '#ffd84a', fillOpacity: 1 })
        .bindPopup(button).addTo(markers);
    }
  };
  m.on('moveend', draw);
  draw();
  stride.loadStops(Date.now(), draw).then(draw).catch(() => {
    if (map === m) $('#hint').textContent = 'Список остановок не загрузился. Проверь связь и открой этот экран ещё раз.';
  });

  let found = [], search = 0;
  const input = $('#q'), out = $('#found');
  input.oninput = async () => {
    const q = input.value.trim(), id = ++search;
    if (q.length < 2) { out.innerHTML = ''; return; }
    found = /^\d+$/.test(q)
      ? stride.cachedStops().filter(s => String(s.code) === q)
      : stride.cachedStops().filter(s => s.name.includes(q)).slice(0, 6);
    if (!found.length && /^\d{3,6}$/.test(q)) {
      out.innerHTML = '<p class="dim">Ищу…</p>';
      try {
        await new Promise(r => setTimeout(r, 500));
        if (id !== search) return;
        const s = await stride.stopByCode(+q, Date.now());
        if (id !== search) return;
        found = s ? [s] : [];
      } catch {
        if (id === search) out.innerHTML = '<p class="warn">Не удалось проверить номер: нет связи.</p>';
        return;
      }
    }
    if (map !== m) return;
    out.innerHTML = found.length ? `<div class="list">${found.map(option).join('')}</div>` : '<p class="dim">Такой остановки не нашлось.</p>';
  };
  out.onclick = e => {
    const code = +e.target.closest('[data-code]')?.dataset.code;
    const stop = found.find(s => s.code === code);
    if (stop) add(stop);
  };
}

/** Какие остановки считать одним местом. */
async function editHub(stop) {
  openSheet(he(stop.name), `<p class="dim">Отметь остановки, которые для тебя одно место. Их автобусы и поезда будут в одном списке.</p>
    <div class="map" style="height:34dvh"><div id="map"></div></div><div id="hubs"><p class="dim">Загружаю остановки…</p></div>
    <div class="btns"><button class="btn main" id="hsave" disabled>Сохранить</button></div>`);
  const m = makeMap(stop, 17);
  await stride.loadStops(Date.now()).catch(() => {});
  if (map !== m) return;
  const near = core.hub(stop, stride.cachedStops(), 350, 20), chosen = new Set(hubCodes(stop));
  const marks = new Map(near.map(s => [s.code, L.circleMarker([s.lat, s.lon], { radius: 10, weight: 3, color: '#14201d', fillOpacity: 1 }).bindTooltip(String(s.code)).addTo(m)]));
  const color = () => marks.forEach((mark, code) => mark.setStyle({ fillColor: chosen.has(code) ? '#ffd84a' : '#fff' }));
  const toggle = (code, on) => {
    if (code === stop.code) return;
    if (on) chosen.add(code); else chosen.delete(code);
    $(`[data-pick="${code}"]`).checked = on;
    color();
  };
  marks.forEach((mark, code) => mark.on('click', () => toggle(code, !chosen.has(code))));
  $('#hubs').innerHTML = `<div class="list">${near.map(s => `<label class="item"><span>${he(s.name)}<span class="sub">${s.code}, ${Math.round(core.distance(s, stop))} м</span></span>
    <input type="checkbox" class="tick" data-pick="${s.code}" ${chosen.has(s.code) ? 'checked' : ''} ${s.code === stop.code ? 'disabled' : ''}></label>`).join('')}</div>`;
  $('#hubs').onchange = e => toggle(+e.target.dataset.pick, e.target.checked);
  color();
  if (near.length > 1) m.fitBounds(near.map(s => [s.lat, s.lon]), { padding: [25, 25], maxZoom: 17 });
  $('#hsave').disabled = false;
  $('#hsave').onclick = () => {
    stop.hub = near.map(s => s.code).filter(c => chosen.has(c));
    save('stops', state.stops);
    closeSheet();
    show();
  };
}

async function showRide(d) {
  const facts = d.live
    ? `<p class="sub live">${core.isRail(d.line) ? 'Место поезда' : 'Место автобуса'} ${ago(d.live.at)}, примерно в ${clock(d.eta)} на остановке</p>
       <p class="dim">${planNote(d)} Прогноз приблизительный: данные приходят с задержкой.</p>`
    : `<p class="dim">${planNote(d)} GPS нет.</p>`;
  openSheet(`${esc(d.line)} → ${he(d.to)}`, `${facts}<div class="map"><div id="map"></div></div>`);
  const m = makeMap(d.live ?? TEL_AVIV, 14);
  let stops;
  try { stops = (await stride.rideStops([d])).get(d.ride); } catch { /* без сети остаётся карта */ }
  if (!stops || map !== m) return;
  L.polyline(stops.map(s => [s.lat, s.lon]), { color: '#14201d', weight: 4, opacity: 0.55 }).addTo(m);
  for (const s of stops) {
    const mine = s.seq === d.seq, end = s.code === d.leg?.to.code;
    L.circleMarker([s.lat, s.lon], { radius: mine || end ? 10 : 4, weight: 3, color: '#14201d', fillColor: mine ? '#0a7a50' : end ? '#c2241c' : '#fff', fillOpacity: 1 })
      .bindTooltip(`${he(s.name)} ${clock(s.at)}`).addTo(m);
  }
  if (d.live) L.marker([d.live.lat, d.live.lon], { zIndexOffset: 1000, icon: L.divIcon({ className: `busdot ${core.isRail(d.line) ? 'rail' : ''}`, html: esc(d.line), iconSize: [44, 28] }) }).addTo(m);
  const target = stops.find(s => s.seq === d.seq);
  const focus = [[target.lat, target.lon]];
  if (d.live) focus.push([d.live.lat, d.live.lon]);
  if (d.leg) focus.push([d.leg.to.lat, d.leg.to.lon]);
  m.fitBounds(focus, { padding: [45, 45], maxZoom: 16 });
}

// ---------- события ----------

const actions = {
  refresh,
  close: closeSheet,
  'add-stop': addStop,
  swap() { [state.from, state.to] = [state.to, state.from]; [state.mapA, state.mapB] = [state.mapB, state.mapA];
    const flip = { mapA: 'mapB', mapB: 'mapA' };
    state.from = flip[state.from] ?? state.from; state.to = flip[state.to] ?? state.to; show(); },
  async locate() {
    try { await locate(); show(); }
    catch (error) { view.insertAdjacentHTML('beforeend', `<p class="warn">${esc(error.message)}</p>`); }
  },
};

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const { tab, dir, add, edit, del, unstar, ride, act, hub, group } = b.dataset;
  if (tab) show(tab);
  else if (dir) { state.direction = dir; show(); }
  else if (add) editPlace(add);
  else if (edit) editPlace(null, state.places.find(p => p.id === edit));
  else if (del) {
    const p = state.places.find(x => x.id === del);
    if (confirm(`Удалить «${p.name}»?`)) { state.places = state.places.filter(x => x !== p); save('places', state.places); show(); }
  } else if (unstar) {
    if (confirm(`Удалить остановку ${unstar}?`)) { state.stops = state.stops.filter(s => s.code !== +unstar); save('stops', state.stops); show(); }
  } else if (ride) { const d = state.shown.get(ride); if (d) showRide(d); }
  else if (hub) editHub(state.stops.find(s => s.code === +hub));
  else if (group) {
    const open = !state.open.has(group);
    if (open) state.open.add(group); else state.open.delete(group);
    if (group.endsWith('|all')) refresh();
    else { b.setAttribute('aria-expanded', open); b.nextElementSibling.hidden = !open; }
  } else if (act) actions[act]();
});

view.addEventListener('change', async e => {
  const end = e.target.dataset.end;
  if (end && e.target.value === 'pick') {
    const key = end === 'from' ? 'mapA' : 'mapB';
    pickPoint({ title: end === 'from' ? 'Откуда' : 'Куда', start: state[key], onSave(c) { state[key] = c; state[end] = key; show(); } });
    e.target.value = state[end];
  } else if (end) {
    state[end] = e.target.value;
    show();
    if (state[end] === 'here' && !state.here) actions.locate();
  } else if (e.target.id === 'useLocation') {
    state.useLocation = e.target.checked;
    save('useLocation', state.useLocation);
    if (state.useLocation) actions.locate();
  }
});

setInterval(() => { if (!document.hidden && !sheet.open && fills.length) refresh(); }, 60_000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !sheet.open && fills.length) refresh(); });
addEventListener('online', () => { if (fills.length) refresh(); });

show('now');
if (state.useLocation) locate().then(() => { if (state.tab === 'now' && !sheet.open) show(); }).catch(() => {});
navigator.serviceWorker?.register('sw.js');
if (state.stops.some(s => !s.hub)) {
  const had = stride.cachedStops().length;
  stride.loadStops(Date.now()).then(() => { if (!had && state.tab === 'now' && !sheet.open) show(); }).catch(() => {});
}
