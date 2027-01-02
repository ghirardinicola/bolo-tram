"""Estende il simulatore a tutta la Linea Rossa: scrive data/linea.json (percorso, fermate) e data/tratti/*.json.

Il centro (data/route.json e gli altri file di build_city.py) non viene rifatto: qui si aggiungono i tratti a est,
fino a Michelino-Fiera nord, e a ovest, fino a Emilio Lepido. Da lanciare dopo build_city.py e apply_photos.py.
Le progressive restano quelle del centro: a est sono negative.
"""
import json, math, os, re, sys
import numpy as np, pyarrow.parquet as pq, shapely
from shapely import STRtree, transform, wkb
from shapely.geometry import LineString, Point, Polygon
from shapely.geometry.polygon import orient
from shapely.ops import substring, unary_union

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
LAT0, LON0 = 44.4943, 11.3426
KX, KY = 111320 * math.cos(math.radians(LAT0)) * 1.0023, 111132
NEAR, FAR = 105, 300


def load(name):
    rows = pq.read_table(f'{SRC}/{name}.parquet').to_pylist()
    for r in rows:
        r['g'] = transform(wkb.loads(r['geometry']), lambda A: np.c_[(A[:, 0] - LON0) * KX, (A[:, 1] - LAT0) * KY])
        r['n'] = (r['names'] or {}).get('primary')
    return rows


dm = lambda v: int(round(v * 10))
cm = lambda cs: [int(round(v * 100)) for c in cs for v in c[:2]]
flat = lambda cs: [dm(v) for c in cs for v in c[:2]]
polys = lambda g: [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon' and p.area > 1]
lines = lambda g: [l for l in (g.geoms if hasattr(g, 'geoms') else [g]) if l.geom_type == 'LineString' and l.length > .5]
unflat = lambda f, k: [(f[i] / k, f[i + 1] / k) for i in range(0, len(f), 2)]


def hsh(x, y, k=0):
    n = math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453
    return n - math.floor(n)


seg, infra, land, use, bld, water = (load(n) for n in ('segment', 'infrastructure', 'land', 'land_use', 'building', 'water'))
old = json.load(open(f'{OUT}/route.json'))[0]
tram = {s['id'][:8]: s['g'] for s in seg if s['class'] == 'tram'}


def even(line):  # un punto ogni 2 m, curve smussate
    P = np.array([line.interpolate(i * 2).coords[0] for i in range(int(line.length // 2) + 1)])
    for _ in range(14):
        Q = P.copy(); Q[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4; P = Q
    return [tuple(p) for p in P]


def chain(*ls):
    o = []
    for l in ls: o += list(l)[1 if o else 0:]
    return LineString(o)


# ---- percorso verso ovest: Michelino, [centro già fatto], Emilio Lepido
ro = unflat(old['route'], 100); bo = unflat(old['back'], 100); R0 = LineString(ro); B0 = LineString(bo)
A = chain(tram['04b2a170'].coords, tram['383c075f'].coords); pre = even(substring(A, 0, A.project(Point(ro[0]))))
W = chain(tram['ba250b66'].coords, tram['6083f2f4'].coords, tram['f8e73625'].coords, tram['5700a7e1'].coords)
stopW = Point(-6403, 3216); post = even(substring(W, W.project(Point(ro[-1])), W.project(stopW) + 32))
route = LineString(pre[:-1] + ro + post[1:]); S0 = LineString(pre[:-1] + ro[:1]).length
E1 = chain(substring(tram['d0011005'], tram['d0011005'].project(stopW) - 30, tram['d0011005'].length).coords,
           list(tram['f8e73625'].coords)[::-1], tram['9c7357b0'].coords, tram['31906314'].coords)
bp = even(substring(E1, 0, E1.project(Point(bo[0])))); C = chain(tram['40d85f7e'].coords, tram['92b7ce00'].coords)
bq = even(substring(C, C.project(Point(bo[-1])), C.length)); back = LineString(bp[:-1] + bo + bq[1:])
loc = lambda p: route.project(Point(p)) - S0
at = lambda s: route.interpolate(s + S0)


def side(p):
    s = loc(p); a, b = at(s - 1), at(s + 1)
    return int(math.copysign(1, (b.x - a.x) * (p[1] - a.y) - (b.y - a.y) * (p[0] - a.x)))


print('lunghezza', round(route.length), 'da', round(-S0), 'a', round(route.length - S0), 'salti', round(max(math.dist(a, b) for a, b in zip(route.coords, route.coords[1:])), 1), round(max(math.dist(a, b) for a, b in zip(back.coords, back.coords[1:])), 1))

# ---- fermate nuove, con la banchina del binario verso ovest
NAMES = [('Michelino-Fiera nord', 'Fiera Michelino'), ('Aldo Moro-Regione-Fiera', 'Aldo Moro · Fiera'), ('Ugo Bassi', 'Ugo Bassi'), ('Canale di Reno-Lame', 'Riva Reno · Lame'),
         ('Paladozza-Riva Reno', 'PalaDozza · Riva Reno'), ('Porta San Felice', 'Porta San Felice'), ('Saffi', 'Saffi'), ('Ospedale Maggiore', 'Ospedale Maggiore'), ('Prati di Caprara', 'Prati di Caprara'),
         ('Santa Viola', 'Santa Viola'), ('Pontelungo', 'Pontelungo'), ('Triumvirato', 'Triumvirato'), ('Stazione Borgo Panigale', 'Borgo Panigale Stazione'),
         ('Manuzio', 'Manuzio'), ('Ducati', 'Ducati'), ('Villaggio Ina', 'Villaggio Ina'), ('Emilio Lepido', 'Emilio Lepido')]
stops = []
for name, label in NAMES:
    near = [i for i in infra if i['n'] == name and dict(i['source_tags'] or []).get('tram') == 'yes']
    pos = min((i for i in near if i['class'] == 'stop_position'), key=lambda i: i['g'].distance(route))
    pl = sorted((i for i in near if i['class'] == 'platform'), key=lambda i: i['g'].distance(route) + .2 * i['g'].distance(pos['g']))[0]['g']
    ss = [loc(c) for c in (pl.exterior.coords if pl.geom_type == 'Polygon' else pl.coords)]
    stops.append({'name': label, 's': round((min(ss) + max(ss)) / 2, 1), 'side': side(pl.centroid.coords[0]), 'len': round(max(ss) - min(ss))})
    print(label, stops[-1]['s'], stops[-1]['side'], stops[-1]['len'], 'dist', round(pl.distance(route), 1), round(pos['g'].distance(route), 1))
stops = sorted(stops + old['stops'], key=lambda s: s['s'])

# ---- ponti e sottopassi lungo i binari
spans = []
for s in seg:
    if s['class'] != 'tram' or s['id'][:8] not in ('5700a7e1', 'f8e73625', '383c075f'): continue
    for q in s['rail_flags'] or []:
        k = 'ponte' if 'is_bridge' in q['values'] else 'sotto' if 'is_tunnel' in q['values'] else None
        if not k: continue
        a, b = (loc(s['g'].interpolate(t, normalized=True).coords[0]) for t in q['between']); spans.append({'k': k, 'a': round(min(a, b), 1), 'b': round(max(a, b), 1)})
print(spans)

CUTS = [-3000, 0, 2930, 4300, 5600, 6900, 8200, 9500, 99999]
KEYS = ['e1', None, 'o1', 'o2', 'o3', 'o4', 'o5', 'o6']


def key(s):
    for i, k in enumerate(KEYS):
        if CUTS[i] <= s < CUTS[i + 1]: return k


S = {k: {'buildings': [], 'far': [], 'ground': [], 'fur': {n: [] for n in ('tracks', 'rails', 'trainplat', 'trees', 'zebra', 'lamps', 'benches', 'bikes', 'bollards', 'cars', 'shops')}} for k in KEYS if k}
ext = unary_union([LineString(pre), LineString(post)]); oldzone = R0.buffer(230); zone = ext.buffer(130).difference(oldzone)
piece = {k: LineString([at(s) for s in np.arange(max(-S0, CUTS[i]), min(route.length - S0, CUTS[i + 1]) + 1, 5)]).buffer(135, cap_style='flat') for i, k in enumerate(KEYS) if k}

# ---- suolo
WID = {'motorway': 11, 'trunk': 9, 'primary': 8, 'secondary': 7.5, 'tertiary': 7, 'residential': 6, 'unclassified': 6, 'living_street': 5, 'service': 4, 'pedestrian': 7, 'cycleway': 2.4}
flags = lambda s: {v for f in (s['road_flags'] or []) + (s['rail_flags'] or []) for v in (f['values'] or [])}
road, stone, cyc, rails, covered, over = [], [], [], [], [], []
for s in seg:
    g, c, fl = s['g'], s['class'], flags(s)
    if not g.intersects(zone): continue
    if ('is_covered' in fl or 'is_indoor' in fl or s['subclass'] == 'arcade') and c in ('footway', 'pedestrian', 'path', 'steps'): covered.append(g)
    if 'is_bridge' in fl and g.crosses(route) and c != 'tram' and (c in WID or s['subtype'] == 'rail'): over.append((g, WID.get(c, 5)))
    if 'is_tunnel' in fl: continue
    if s['subtype'] == 'rail' and c == 'standard_gauge' and not fl & {'is_abandoned', 'is_disused', 'is_bridge'}: rails.append(g)
    if s['subtype'] == 'road' and c in WID and not ('is_bridge' in fl and g.crosses(route)): (stone if c == 'pedestrian' else cyc if c == 'cycleway' else road).append(g.buffer(WID[c] / 2))
road_u = unary_union(road)
stone_u = unary_union(stone + [u['g'] for u in use if u['class'] in ('plaza', 'pedestrian') and u['g'].geom_type != 'Point' and u['g'].area > 20 and u['g'].intersects(zone)])
bassi = ext.intersection(Point(-300, 200).buffer(900)).buffer(13); stone_u = stone_u.union(road_u.intersection(bassi)); road_u = road_u.difference(stone_u)
cyc_u = unary_union(cyc).difference(road_u).difference(stone_u)
wat = unary_union([shapely.make_valid(w['g']) for w in water if w['g'].geom_type in ('Polygon', 'MultiPolygon') and w['g'].area > 800 and w['g'].intersects(zone)])
grass = unary_union([shapely.make_valid(u['g']) for u in use if u['class'] in ('grass', 'garden', 'park', 'flowerbed', 'dog_park', 'pitch', 'meadow', 'farmland', 'recreation_ground', 'village_green') and 'Polygon' in u['g'].geom_type and u['g'].intersects(zone)])
# il Reno a Pontelungo: un invaso con sponde inclinate, attraversato dai ponti
reno = unary_union([p for w in water for p in polys(w['g']) if p.intersects(route) and p.area > 3000])
hole = unary_union(polys(reno.buffer(14).simplify(1.5).intersection(ext.buffer(330)))); span = [s for s in spans if s['k'] == 'ponte' and s['b'] - s['a'] > 200][0]
deck = unary_union([route.buffer(7), back.buffer(4)] + [x.buffer(2) for x in polys(road_u)]).intersection(hole)
bridges = [s for s in spans if s['k'] == 'ponte']; rail_gap = unary_union([LineString([at(t) for t in np.arange(b['a'] - 30, b['b'] + 30, 4)]).buffer(13) for b in bridges])
grass = grass.union(wat.buffer(28)).union(hole.buffer(18)).difference(road_u).difference(stone_u).difference(route.buffer(3)).difference(wat).difference(hole)
# fuori dalle mura lo spazio che nessuna mappa descrive è più verde che lastricato
bare = zone.difference(Point(-300, 200).buffer(1300)).difference(unary_union([b['g'].buffer(9, quad_segs=1) for b in bld if b['g'].intersects(zone)])).difference(road_u.buffer(3.5)).difference(stone_u).difference(cyc_u.buffer(1.5)).difference(route.buffer(9)).difference(hole).difference(wat)
grass = unary_union([grass, *[p for p in polys(bare.buffer(-3).buffer(3)) if p.area > 250]]).simplify(.5)
ballast = unary_union([r.buffer(2.6) for r in rails]).buffer(3).buffer(-3)
for kind, g in (('ballast', ballast), ('grass', grass), ('stone', stone_u), ('road', road_u), ('cycle', cyc_u), ('water', wat.difference(hole.buffer(5))), ('deck', deck)):
    for k, z in piece.items():
        for p in polys(g.intersection(z).difference(oldzone).simplify(.3)):
            if p.area > 6: S[k]['ground'].append({'k': kind, 'r': [flat(p.exterior.coords[:-1])] + [flat(h.coords[:-1]) for h in p.interiors if Polygon(h).area > 5]})
trk = [l for s in seg if s['class'] == 'tram' for l in lines(s['g'].intersection(zone))]
for k, z in piece.items():
    f = S[k]['fur']
    f['tracks'] = [flat(l.simplify(.05).coords) for t in trk for l in lines(t.intersection(z)) if l.length > 15]
    f['rails'] = [flat(l.simplify(.15).coords) for r in rails for l in lines(r.intersection(z).difference(R0.buffer(420)).difference(rail_gap)) if l.length > 15]

kr = key(loc(hole.intersection(route).centroid.coords[0])); river = []
for p in polys(hole.intersection(ext.buffer(330))):
    ring = list(orient(p, 1).exterior.segmentize(8).coords)[:-1]; core = unary_union(polys(p.buffer(-13)))
    river.append({'r': flat(ring), 'f': [dm(v) for q in ring for v in shapely.shortest_line(Point(q), core).coords[1]]})
par = [flat(l.simplify(.3).coords) for l in lines(shapely.line_merge(deck.boundary.intersection(hole.buffer(-.3)))) if l.length > 20]
for w in water:  # il Canale di Reno, riportato a cielo aperto in via Riva di Reno con i lavori del tram
    g = w['g']
    if g.geom_type == 'Polygon' and -770 < g.centroid.x < -600 and 430 < g.centroid.y < 490:
        g = polys(orient(g.buffer(.5, join_style='mitre').simplify(.2), 1).difference(route.buffer(2.2)).difference(back.buffer(2.2)))[0]; c = flat(orient(g, 1).exterior.coords[:-1])
        S[key(loc(g.centroid.coords[0]))]['fur'].setdefault('river', []).append({'r': c, 'f': c, 'y': -35}); print('canale', round(g.distance(route), 1), round(g.area))
S[kr]['fur']['river'] = river; S[kr]['fur']['parapet'] = par
for b in bridges:
    if b['b'] - b['a'] < 200: S[key(b['a'])]['fur']['parapet'] = [flat([(lambda a, h: (a.x - math.sin(h) * o, a.y + math.cos(h) * o))(at(t), math.atan2(at(t + 1).y - at(t - 1).y, at(t + 1).x - at(t - 1).x)) for t in np.arange(b['a'] - 15, b['b'] + 15, 5)]) for o in (-13, 13)]
print('reno', round(hole.area), kr, [len(x['r']) for x in river], len(par), 'scavalchi', len(over))

# ---- edifici
SKIP = {'roof', 'kiosk', 'hut', 'carport'}
items = []
for b in bld:
    if b['is_underground'] or (b['level'] or 0) < 0: continue
    for g in polys(b['g']):
        d = g.distance(ext)
        if d > FAR or g.area < 14: continue
        g = orient(g.simplify(.35 if d < NEAR else 2), 1)
        if not g.is_valid or g.is_empty: continue
        c = g.centroid; inner = c.x > -1170 and c.y < 1040 and c.x < 560
        h, fl = b['height'], b['num_floors']; r = hsh(round(c.x), round(c.y)); cls = b['class']
        if inner:
            if fl and fl > 8: h = h or fl
            elif fl: h = h or fl * 3.9 + 1
            h = h or (4.5 + 3 * r if g.area < 60 else 15 + 4.5 * r if d < 20 else 11 + 6 * r)
        else:
            if fl and h and h < fl * 2.5: h = None
            h = h or (fl * 3.15 + 1 if fl else None) or (3.5 + r * 2 if g.area < 90 else 13 + 7 * r if cls == 'apartments' or (d < 25 and g.area < 900) else 7 + 5 * r)
        if cls in ('garage', 'garages', 'shed') or cls in SKIP: h = min(h, 4)
        if h < 6: st = 4
        elif inner: st = 1 if g.area > 900 and r > .35 else 5 if r > .95 else 0
        else:
            st = 3 if (g.area > 1400 and h > 12) or h > 40 or cls in ('office', 'commercial') else 4 if g.area > 1500 or cls in ('industrial', 'retail', 'warehouse') else 2
            if st == 2 and h < 15 and r > .45 and g.area < 700: st = 0
        items.append({'g': g, 'h': h, 'st': st, 'd': d, 'r': r, 'old': inner, 'cls': cls, 'n': b['n'], 'seen': g.distance(R0) <= 260, 's': loc(c.coords[0])})
tree = STRtree([i['g'] for i in items]); cov = STRtree(covered)
for idx, it in enumerate(items):
    g, h = it['g'], it['h']
    if it['n'] == 'Porta San Felice': S[key(it['s'])]['fur']['porta'] = [flat(list(orient(g.minimum_rotated_rectangle, 1).exterior.coords)[:-1])]; continue
    if it['seen'] or it['cls'] in SKIP or g.distance(route) < 1.6: continue
    k = key(it['s'])
    if not k: k = 'e1' if it['s'] < 1500 else 'o1'
    ring = list(g.exterior.coords)[:-1]; m = len(ring)
    if it['d'] > NEAR:
        if h > 6 and g.area > 60: S[k]['far'].append([dm(h), int(it['r'] * 100), it['st']] + flat(ring))
        continue
    base, port = [], []
    for i in range(m):
        p, q = ring[i], ring[(i + 1) % m]; L = math.dist(p, q) or 1; nx, ny = (q[1] - p[1]) / L, -(q[0] - p[0]) / L; nb = []
        for t in (.2, .5, .8):
            pt = Point(p[0] + (q[0] - p[0]) * t + nx * .5, p[1] + (q[1] - p[1]) * t + ny * .5); hs = [items[j]['h'] for j in tree.query(pt, 'within') if j != idx]; nb.append(max(hs) if hs else 0)
        base.append(dm(min(nb))); pf = 0
        if L > 3 and min(nb) == 0 and h > 8:
            probe = LineString([(p[0] - nx * 2.4 + (q[0] - p[0]) * t, p[1] - ny * 2.4 + (q[1] - p[1]) * t) for t in (.15, .85)]).buffer(2.2, cap_style='flat')
            pf = int(any(covered[j].intersection(probe).length > L * .35 for j in cov.query(probe)))
        port.append(pf)
    rec = {'h': dm(h), 't': it['st'], 'c': int(it['r'] * 997), 'r': flat(ring), 'b': base, 'd': int(it['d'])}
    if any(port): rec['p'] = port
    if it['st'] in (0, 1, 2, 5) and h < 32:
        try: inr = shapely.maximum_inscribed_circle(g, tolerance=.5).length
        except Exception: inr = 2
        if inr > 1.6:
            off = min(inr * .9, 7); roof = [flat(p.exterior.coords[:-1]) for p in polys(g.buffer(-off, join_style='mitre', mitre_limit=3).simplify(.3)) if p.area > .2]
            if roof: rec['i'] = roof; rec['z'] = dm(off * .38)
    hol = [flat(x.simplify(.5).coords[:-1]) for x in g.interiors if Polygon(x).area > 12]
    if hol: rec['o'] = hol
    S[k]['buildings'].append(rec)

# ---- arredo
solid = STRtree([i['g'] for i in items if i['d'] < 160]); free = lambda p: len(solid.query(p, 'within')) == 0
ok = lambda g, lo, hi: g.geom_type == 'Point' and lo < g.distance(ext) < hi and lo < g.distance(back) and g.distance(R0) > (85 if hi > 50 else 40) and free(g) and not wat.contains(g)
def put(name, g, v):
    k = key(loc(g.coords[0]))
    if k: S[k]['fur'][name].append(v)
for t in land:
    if t['class'] == 'tree' and ok(t['g'], 3.6, 70): put('trees', t['g'], [dm(t['g'].x), dm(t['g'].y)])
big = [s['g'] for s in seg if s['class'] in ('primary', 'secondary', 'tertiary', 'residential', 'unclassified') and s['g'].distance(ext) < 110]; rt = STRtree(big)
for i in infra:
    g, c = i['g'], i['class']
    if c == 'crossing' and ok(g, -1, 60):
        l = big[rt.nearest(g)]
        if l.distance(g) < 1.5: s = l.project(g); a, b = l.interpolate(max(0, s - 1)), l.interpolate(min(l.length, s + 1)); put('zebra', g, [dm(g.x), dm(g.y), int(math.degrees(math.atan2(b.y - a.y, b.x - a.x)))])
    for cl, n, lo, hi in (('street_lamp', 'lamps', 2.8, 40), ('bench', 'benches', 3, 40), ('bicycle_parking', 'bikes', 3, 35), ('bollard', 'bollards', 2.2, 25)):
        if c == cl and ok(g, lo, hi): put(n, g, [dm(g.x), dm(g.y)])
by = {}
for s in seg:
    if s['subtype'] != 'road' or s['class'] not in ('motorway', 'trunk', 'primary', 'secondary', 'tertiary') or 'is_tunnel' in flags(s) or not s['g'].intersects(zone): continue
    if 'is_bridge' in flags(s) and s['g'].crosses(route): continue
    ow = any(a['access_type'] == 'denied' and (a['when'] or {}).get('heading') == 'backward' for a in s['access_restrictions'] or []); by.setdefault((s['n'], ow), []).append(s['g'])
for (nm, ow), gs in by.items():
    for l in lines(shapely.line_merge(shapely.union_all(gs) if len(gs) > 1 else gs[0], directed=bool(ow))):
        for k, z in piece.items():
            for q in lines(l.intersection(z).difference(oldzone)):
                if q.length > 90: S[k]['fur']['cars'].append({'n': nm, 'o': int(ow), 'p': flat(q.simplify(.2).coords)})
CAT = ('shop', 'store', 'restaurant', 'cafe', 'bar', 'hotel', 'pharmacy', 'bakery', 'ice_cream', 'theat', 'cinema', 'gelat', 'eatery', 'food', 'clothing', 'bank')
# nomi e cognomi di persone restano fuori: solo insegne con una parola da negozio o un marchio noto
SIGN = re.compile(r"bar\b|caff|pizz|trattoria|osteria|ristorante|farmacia|forno|gelat|hotel|coop|conad|lidl|eurospin|carrefour|tabacch|libreria|ferramenta|ottica|banc|bank|unicredit|bper|intesa|poste|cinema|teatro|sushi|kebab|tigot|acqua|decath|euronics|unieuro|mondadori|feltrinelli|profum|calzature|giocatt|fiori|erborist|panific|pasticc|pub\b|birr|piadin|burger|mcdonald|ducati|palestra|parrucch", re.I)
for p in load('place'):
    if p['g'].distance(ext) > 26 or p['g'].distance(R0) < 60 or (p['confidence'] or 0) < .7 or not p['n'] or len(p['n']) > 24: continue
    if not any(w in (p['basic_category'] or '') for w in CAT) or not SIGN.search(p['n']) or re.search(r'srl|\.it|snc|apartment|room', p['n'], re.I): continue
    put('shops', p['g'], [p['n'], round(loc(p['g'].coords[0]), 1), side(p['g'].coords[0])])
# marciapiedi: dove si cammina ai due lati, ogni 10 m
hard = unary_union([road_u, cyc_u, hole]); shapely.prepare(hard)
for i, k in enumerate(KEYS):
    if not k: continue
    w = []
    for t in np.arange(max(-S0, CUTS[i]), min(route.length - S0 - 2, CUTS[i + 1]), 10):
        a, b = at(t), at(t + 1); dx, dy = b.x - a.x, b.y - a.y; L = math.hypot(dx, dy) or 1; o = [round(float(t))]
        for sd in (1, -1):
            best, prev = 0, None
            for l in np.arange(4.2, 24, .6):
                q = Point(a.x - dy / L * l * sd, a.y + dx / L * l * sd)
                if not free(q): best = prev or best; break
                if not hard.contains(q) and back.distance(q) > 2.9: prev = l; best = best or l
            o.append(dm(best * sd))
        w.append(o)
    S[k]['fur']['walk'] = w
for k in S: S[k]['fur']['shops'].sort(key=lambda s: s[1])


def dump(path, rows):
    with open(f'{OUT}/{path}', 'w') as f: f.write('[\n' + ',\n'.join(json.dumps(r, separators=(',', ':'), ensure_ascii=False) for r in rows) + '\n]\n')
    print(path, len(rows), os.path.getsize(f'{OUT}/{path}') // 1024, 'KB')


os.makedirs(f'{OUT}/tratti', exist_ok=True)
for k, v in S.items():
    a, b = CUTS[KEYS.index(k)], CUTS[KEYS.index(k) + 1]
    dump(f'tratti/{k}.json', [['b', r] for r in v['buildings']] + [['f', r] for r in v['far']] + [['g', r] for r in v['ground']] + [['a', n, r] for n, r in v['fur'].items()])
    print('   ', {n: len(r) for n, r in v['fur'].items()}, 'portici', sum(1 for r in v['buildings'] if 'p' in r))
ov = [{'p': flat(substring(g, max(0, g.project(q) - 45), g.project(q) + 45).coords), 'w': w} for g, w in over for q in [g.intersection(route).centroid] if not q.is_empty and not (-60 < loc(q.coords[0]) < 2990)]
dump('linea.json', [{'s0': round(-S0, 2), 'route': cm(route.coords), 'back': cm(back.coords), 'stops': stops, 'spans': spans, 'over': ov, 'tratti': [{'k': k, 'a': max(CUTS[i], round(-S0)), 'b': min(CUTS[i + 1], round(route.length - S0))} for i, k in enumerate(KEYS) if k]}])
# la quinta lontana del centro non deve coprire i tratti nuovi
fz = ext.buffer(FAR); F = json.load(open(f'{OUT}/far.json')); G = [f for f in F if not Polygon(unflat(f[3:], 10)).centroid.within(fz)]; dump('far.json', G); print('quinta tolta', len(F) - len(G))
