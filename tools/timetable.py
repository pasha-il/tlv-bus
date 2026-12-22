#!/usr/bin/env python3
"""Расписание для виджета: файл t/<номер остановки>.json на каждую остановку из widget/widget.js.
Запуск: python3 tools/timetable.py <GTFS минтранса .zip> <первая дата ГГГГММДД>"""
import collections, csv, datetime as dt, io, json, multiprocessing as mp, os, re, subprocess, sys, tempfile, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BEFORE, AFTER = 30, 8          # сколько остановок до и после хранить: до — для GPS, после — для групп

def table(z, name):
    return csv.DictReader(io.TextIOWrapper(z.open(name + '.txt'), 'utf-8-sig'))

def minutes(t):
    h, m, _ = t.split(':')
    return int(h) * 60 + int(m)

def part(a):
    """Кусок stop_times.txt: рейсы целиком, строки одного рейса идут подряд."""
    path, lo, hi, trips, mine = a
    out, ride, cur = collections.defaultdict(lambda: [collections.Counter(), {}, []]), [], None
    def done():
        info = trips.get(cur)
        if not info or not ride: return
        route, days = info
        ids = tuple(r[3] for r in ride)
        if mine.isdisjoint(ids): return
        t0 = minutes(ride[0][1])
        for i, r in enumerate(ride):
            if r[3] not in mine or r[5] == '1' or i == len(ride) - 1: continue
            o, at = out[r[3], route], minutes(r[1])
            key = (ids[max(0, i - BEFORE):i + AFTER + 1], min(i, BEFORE), i <= BEFORE)
            o[0][key] += 1
            o[1].setdefault(key, [minutes(x[1]) - t0 for x in ride[max(0, i - BEFORE):i + AFTER + 1]])
            o[2].extend((d, at, at - t0) for d in days)
    with open(path, 'rb') as f:
        skip = None               # рейс, начатый до границы, дочитывает предыдущий кусок
        f.seek(max(0, lo - 500)); f.readline()
        while f.tell() <= lo:
            skip = f.readline().split(b',')[0].decode()
        while True:
            pos, line = f.tell(), f.readline()
            r = line.decode().rstrip('\r\n').split(',')
            if line and r[0] == skip: continue
            skip = None
            if not line or r[0] != cur:
                if cur: done()
                if not line or pos > hi: break
                cur, ride = r[0], []
            ride.append(r)
    return {k: (v[0], v[1], v[2]) for k, v in out.items()}

def main():
    z, start = zipfile.ZipFile(sys.argv[1]), dt.datetime.strptime(sys.argv[2], '%Y%m%d').date()
    src = open(f'{ROOT}/widget/widget.js', encoding='utf-8').read()
    packed = re.search(r'const STOPS = "([0-9a-z]+)"', src).group(1)
    codes = {str(int(packed[i:i + 4], 36)) for i in range(0, len(packed), 12)}
    stops = {s['stop_id']: (s['stop_code'], s['stop_name'], round(float(s['stop_lat']), 5), round(float(s['stop_lon']), 5)) for s in table(z, 'stops')}
    mine = {i for i, s in stops.items() if s[0] in codes}
    names = 'sunday monday tuesday wednesday thursday friday saturday'.split()
    service = {}
    for c in table(z, 'calendar'):
        days = []
        for k in range(7):
            d = start + dt.timedelta(k); w = (d.weekday() + 1) % 7
            if c[names[w]] == '1' and c['start_date'] <= d.strftime('%Y%m%d') <= c['end_date']: days.append(w)
        if days: service[c['service_id']] = days
    trips = {t['trip_id']: (t['route_id'], service[t['service_id']]) for t in table(z, 'trips') if t['service_id'] in service}
    routes = {r['route_id']: r for r in table(z, 'routes')}
    rail = {a['agency_id'] for a in table(z, 'agency') if a['agency_name'] == 'תבל'}     # красная линия רק״ל
    stations = set(re.search(r'const RAIL = "([\d ]+)"', src).group(1).split())
    with tempfile.TemporaryDirectory(dir=os.environ.get('TMPDIR')) as tmp:
        path = z.extract('stop_times.txt', tmp)
        size, n = os.path.getsize(path), os.cpu_count()
        with mp.get_context('fork').Pool(n) as pool:
            parts = pool.map(part, [(path, size * i // n, size * (i + 1) // n, trips, mine) for i in range(n)])
    all_ = {}
    for p in parts:
        for k, (count, off, deps) in p.items():
            o = all_.setdefault(k, (collections.Counter(), {}, []))
            o[0].update(count); o[2].extend(deps)
            for q, v in off.items(): o[1].setdefault(q, v)
    files = collections.defaultdict(list)
    for (stop, route), (count, off, deps) in all_.items():
        key = count.most_common(1)[0][0]
        ids, me, _ = key
        week = collections.defaultdict(set)
        for d, at, run in deps: week[d].add((at, run))
        same = collections.defaultdict(str)
        for d in sorted(week):
            text, last, prev = [], 0, None
            for at, run in sorted(week[d]):
                text.append(str(at - last) + ('' if run == prev else f':{run}')); last, prev = at, run
            same[' '.join(text)] += str(d)
        r = routes[route]
        to = re.sub(r'-\d[^-\s]*$', '', r['route_long_name'].split('<->')[-1])
        files[stop].append({'r': int(route), 'n': ('R' if r['agency_id'] in rail else '') + r['route_short_name'], 't': to, 'i': me,
            's': [[stops[x][2], stops[x][3], m] for x, m in zip(ids, off[key])], 'a': [stops[x][1] for x in ids[me + 1:]],
            'd': {days: text for text, days in same.items()}})
    out = f'{ROOT}/t'; os.makedirs(out, exist_ok=True)
    byCode = collections.defaultdict(list)      # у одного номера бывает несколько записей в GTFS
    for i in sorted(mine): byCode[stops[i][0]].append(i)
    empty = 0
    for code in codes:              # файл нужен каждой остановке: на 404 приложение не ставит виджет
        i, lines = byCode[code], [l for x in byCode[code] for l in files.get(x, [])]
        empty += not lines
        data = {'g': start.isoformat(), 'n': ('רק״ל ' if code in stations else '') + stops[i[0]][1] if i else '', 'l': sorted(lines, key=lambda l: (l['r'], l['i']))}
        with open(f'{out}/{code}.json', 'w', encoding='utf-8') as f: json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    print(len(codes), 'остановок, без рейсов', empty)

if __name__ == '__main__': main()
