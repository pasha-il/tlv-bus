// Фикстуры — реальные ответы Stride, остановка 20785 (Дизенгоф-центр / Кинг Джордж), 22.12.2026, 07:59.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as C from '../js/core.js';

const read = name => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url)));
const now = Date.parse(read('meta').now);
const departures = read('board-20785').map(C.toDeparture);
const rides = C.toRides(read('rides'));
const positions = C.toPositions(read('siri'), now);
const T0 = Date.parse('2026-12-22T08:00:00Z');
// Прямая улица на север: остановки каждые ~556 м и 2 минуты.
const street = Array.from({ length: 6 }, (_, i) => ({
  seq: i + 1, code: 100 + i, name: `S${i}`, lat: 32 + i * 0.005, lon: 34.8, at: T0 + i * 2 * C.MIN, board: true, alight: true,
}));
const bus = (i, at) => ({ lat: 32 + i * 0.005, lon: 34.8, at });

test('реальные ответы: рейсы полные, начинаются с первой остановки', () => {
  assert.ok(departures.length >= 5);
  for (const d of departures) {
    const stops = rides.get(d.ride);
    assert.equal(stops[0].seq, 1);
    assert.equal(stops.find(s => s.seq === d.seq).code, 20785);
  }
});

test('реальные ответы: вышедшие рейсы находятся в GPS', () => {
  const newest = Math.max(...[...positions.values()].map(p => p.at));
  const started = departures.filter(d => rides.get(d.ride)[0].at < newest - 5 * C.MIN);
  assert.ok(started.length >= 5);
  for (const d of started) assert.ok(positions.has(C.rideKey(d.ref, rides.get(d.ride)[0].at)), d.line);
});

test('реальные ответы: оценки правдоподобны', () => {
  const live = C.board(departures, rides, positions, now, 20).filter(d => d.live);
  assert.ok(live.length >= 2);
  for (const d of live) {
    assert.ok(d.live.away >= 0 && d.live.away < d.seq);
    assert.ok(Math.abs(d.live.delay) < 30 * C.MIN, `${d.line}: ${d.live.delay / C.MIN} мин`);
  }
});

test('headsign убирает служебный хвост', () => {
  assert.equal(C.headsign('מסוף כרמלית-תל אביב יפו<->בית רבקה-פתח תקווה-20'), 'בית רבקה-פתח תקווה');
  assert.equal(C.headsign('A<->ת. רכבת אוניברסיטה/הורדה-תל אביב יפו-1#'), 'ת. רכבת אוניברסיטה/הורדה-תל אביב יפו');
  assert.equal(C.headsign(null), '');
});

test('опоздание переносится на прогноз', () => {
  const e = C.estimate(street, bus(2, T0 + 7 * C.MIN), 6, T0 + 8 * C.MIN); // у остановки 3 на 3 мин позже
  assert.equal(e.away, 3);
  assert.ok(Math.abs(e.eta - (street[5].at + 3 * C.MIN)) < 2000);
});

test('проехал / у остановки / стоит на конечной', () => {
  assert.equal(C.estimate(street, bus(3.5, T0 + 7 * C.MIN), 3, T0 + 8 * C.MIN).state, 'passed');
  assert.equal(C.estimate(street, bus(2, T0 + 4 * C.MIN), 3, T0 + 5 * C.MIN).away, 0);
  assert.equal(C.estimate(street, bus(0, T0 - 5 * C.MIN), 4, T0).eta, street[3].at);
});

test('старая точка и точка вне маршрута не дают оценки', () => {
  assert.equal(C.estimate(street, bus(2, T0), 6, T0 + 21 * C.MIN), null);
  assert.equal(C.estimate(street, { lat: 32.01, lon: 34.9, at: T0 }, 6, T0 + C.MIN), null);
});

test('улица туда и обратно различается по времени', () => {
  const back = street.slice(0, 5).reverse().map((s, i) => ({ ...s, seq: 7 + i, at: T0 + (12 + i * 2) * C.MIN }));
  const loop = [...street, ...back];
  assert.equal(C.snap(bus(2, T0 + 4 * C.MIN), loop).i, 2);
  assert.equal(C.snap(bus(2, T0 + 16 * C.MIN), loop).i, 8);
});

test('мусорные записи 2038 года отбрасываются', () => {
  const row = read('siri')[0];
  assert.equal(C.toPositions([{ ...row, recorded_at_time: '2038-01-01T00:00:00+00:00' }], now).size, 0);
});

test('табло без живых данных — чистое расписание', () => {
  const items = C.board(departures, new Map(), new Map(), now, 5);
  assert.ok(items.length > 0 && items.length <= 5);
  assert.ok(items.every(d => !d.live && d.eta === d.at && d.at >= now - C.MIN));
});

test('прямой маршрут: направление, запрет посадки, меньше пешком', () => {
  const a = { lat: 32.0052, lon: 34.8 }, b = { lat: 32.0248, lon: 34.8 };
  const leg = C.bestLeg(street, a, b);
  assert.deepEqual([leg.from.code, leg.to.code, leg.stops, leg.ride], [101, 105, 4, 8 * C.MIN]);
  assert.equal(C.bestLeg(street, b, a), null);
  assert.equal(C.bestLeg(street.map(s => ({ ...s, board: false })), a, b), null);
});

test('поездки: на что уже не успеть, не показываем', () => {
  const a = { lat: 32.0052, lon: 34.8 }, b = { lat: 32.0248, lon: 34.8 };
  const legs = [{ ref: 7, line: '5', ...C.bestLeg(street, a, b) }];
  const items = [1, 20].map((m, i) => ({ ride: i, ref: 7, stop: 101, seq: 2, eta: T0 + m * C.MIN, at: T0 + m * C.MIN }));
  const far = { lat: 32.0052, lon: 34.806 };
  assert.deepEqual(C.trips(items, legs, far, b, T0).map(t => t.ride), [1]);
  assert.deepEqual(C.trips(items, legs, a, b, T0).map(t => t.ride), [0, 1]);
});

test('домой или на работу', () => {
  const home = { lat: 32.05, lon: 34.76 }, work = { lat: 32.1, lon: 34.8 };
  assert.equal(C.suggestCommute(20, home, home, work), 'work');
  assert.equal(C.suggestCommute(8, work, home, work), 'home');
  assert.equal(C.suggestCommute(8, null, home, work), 'work');
  assert.equal(C.suggestCommute(18, null, home, work), 'home');
});

test('склонения', () => {
  const f = n => C.plural(n, 'остановка', 'остановки', 'остановок');
  assert.deepEqual([1, 3, 5, 11, 12, 21, 22].map(f), ['остановка', 'остановки', 'остановок', 'остановок', 'остановок', 'остановка', 'остановки']);
});

test('пропавшие сегодня линии и завтрашний день берутся из прошлой недели', () => {
  const H = 60 * C.MIN, shift = 7 * 24 * H;
  const d = (ref, h) => ({ ref, at: T0 + h * H });
  const today = [d(1, 0), d(1, 5)];
  const past = [d(1, 1), d(3, 2), d(1, 20)].map(x => ({ ...x, at: x.at - shift }));
  const all = C.fillGaps(today, past, shift); // T0 — 10:00 в Израиле, +20 часов — уже завтра
  assert.deepEqual(all.map(x => [x.ref, (x.at - T0) / H, !!x.shift]), [[1, 0, false], [3, 2, true], [1, 5, false], [1, 20, true]]);
});

test('сдвиг на неделю учитывает перевод часов', () => {
  const day = 24 * 60 * C.MIN;
  assert.equal(C.weekShift(T0), 7 * day);
  assert.equal(C.weekShift(Date.parse('2026-03-29T09:00:00Z')), 7 * day - 60 * C.MIN); // летнее время с 27.03.2026
});

const line = (ref, east, stops = [0, 1, 2, 3, 4]) => stops.map(i => ({ code: ref * 100 + i, lat: 32 + i * 0.005, lon: 34.8 + east / 94_300 }));
const dep = (ref, name, stop, m) => ({ ref, line: name, stop, eta: T0 + m * C.MIN });

test('соседние остановки одного места, встречная улица дальше 150 м не входит', () => {
  const s = (code, m) => ({ code, lat: 32 + m / 111_195, lon: 34.8 });
  assert.deepEqual(C.hub(s(1, 0), [s(1, 0), s(4, 300), s(3, 120), s(2, 40)]).map(x => x.code), [1, 2, 3]);
});

test('рейс через две остановки одного места показан один раз, на ближайшей', () => {
  const d = [{ ride: 1, stop: 20, at: 5 }, { ride: 1, stop: 10, at: 7 }, { ride: 2, stop: 20, at: 6 }];
  assert.deepEqual(C.onePerRide(d, [10, 20]).map(x => [x.ride, x.stop]), [[2, 20], [1, 10]]);
});

test('линии с одним путём собираются в группу, встречная и чужая — нет', () => {
  const paths = { 1: line(1, 0), 2: line(2, 60), 3: line(3, 900), 4: line(4, 0, [-1, -2, -3, -4]) };
  const groups = C.groupLines([dep(2, '72', 21, 3), dep(1, '25', 11, 5), dep(3, '9', 31, 4), dep(4, '25', 41, 1), dep(1, '25', 11, 9)], d => paths[d.ref], { limit: 8 });
  assert.deepEqual(groups.map(g => [g.lines, g.items.length]), [[['25'], 1], [['25', '72'], 3], [['9'], 1]]);
  assert.equal(groups[1].until.code, 104);
  assert.equal(groups[1].items[0].line, '72');
});

test('без данных о пути линии не объединяются', () => {
  assert.equal(C.groupLines([dep(1, '1', 1, 1), dep(2, '2', 1, 2)], () => []).length, 2);
});

test('поездки объединяются только с близкой остановкой выхода и временем в пути', () => {
  const p = (lat, ride) => ({ leg: { from: { lat: 32, lon: 34.8 }, to: { lat, lon: 34.8 }, ride: ride * C.MIN } });
  assert.ok(C.sameTrip(p(32.02, 16), p(32.0208, 20)));
  assert.ok(!C.sameTrip(p(32.02, 16), p(32.02, 30)));
  assert.ok(!C.sameTrip(p(32.02, 16), p(32.03, 16)));
});

test('поезд красной линии отличается от автобуса с тем же номером', () => {
  const row = (agency, n) => ({ arrival_time: '2026-12-22T08:00:00Z', gtfs_route__route_short_name: n, gtfs_route__agency_name: agency, gtfs_route__route_long_name: 'א-ב<->ג-ד-10' });
  assert.equal(C.toDeparture(row('תבל', '1')).line, 'R1');
  assert.equal(C.toDeparture(row('דן', '1')).line, '1');
});

test('станция входит в место с 300 м и не вытесняется остановками', () => {
  const s = (code, m) => ({ code, lat: 32 + m / 111_195, lon: 34.8 });
  const all = [s(20705, 250), s(1, 0), ...[2, 3, 4, 5].map(i => s(i, i * 10)), s(6, 250)];
  assert.deepEqual(C.hub(s(1, 0), all, 150, 4).map(x => x.code), [1, 2, 3, 20705]);
});

test('поезд и автобус по той же улице — разные группы', () => {
  const paths = { 1: line(1, 0), 2: line(2, 30) };
  assert.equal(C.groupLines([dep(1, 'R1', 11, 1), dep(2, '1', 21, 2)], d => paths[d.ref], { limit: 8 }).length, 2);
});
