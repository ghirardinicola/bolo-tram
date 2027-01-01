"""Trasforma i dati Overture/OpenStreetMap nei file data/*.json del simulatore.

Coordinate: metri, x = est, y = nord, origine accanto alla Fontana del Nettuno.
Nei file le coordinate sono interi in decimetri.
"""
import json, math, os, sys
import numpy as np
import pyarrow.parquet as pq
import shapely
from shapely import STRtree, transform, wkb
from shapely.geometry import LineString, Point, Polygon, box
from shapely.geometry.polygon import orient
from shapely.ops import substring, unary_union

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), '..', 'data')
LAT0, LON0 = 44.4943, 11.3426
KX, KY = 111320 * math.cos(math.radians(LAT0)) * 1.0023, 111132

def load(name):
    rows = pq.read_table(f'{SRC}/{name}.parquet').to_pylist()
    for r in rows:
        r['g'] = transform(wkb.loads(r['geometry']),
                           lambda A: np.c_[(A[:, 0] - LON0) * KX, (A[:, 1] - LAT0) * KY])
        r['n'] = (r['names'] or {}).get('primary')
    return rows

dm = lambda v: int(round(v * 10))
flat = lambda cs: [dm(v) for c in cs for v in c[:2]]
polys = lambda g: [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon' and p.area > 1]
cm = lambda cs: [int(round(v * 100)) for c in cs for v in c[:2]]   # il percorso in centimetri, perché la camera non tremi
lines = lambda g: [l for l in (g.geoms if hasattr(g, 'geoms') else [g]) if l.geom_type == 'LineString' and l.length > .5]
def hsh(x, y, k=0):
    n = math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453
    return n - math.floor(n)

def dump(name, rows):
    with open(f'{OUT}/{name}.json', 'w') as f:
        f.write('[\n' + ',\n'.join(json.dumps(r, separators=(',', ':'), ensure_ascii=False) for r in rows) + '\n]\n')
    print(name, len(rows), os.path.getsize(f'{OUT}/{name}.json') // 1024, 'KB')

seg, infra, land, use, bld = (load(n) for n in ('segment', 'infrastructure', 'land', 'land_use', 'building'))

# ---------------------------------------------------------------- percorso
tram = {s['id'][:8]: s['g'] for s in seg if s['class'] == 'tram'}
A, B = tram['383c075f'], tram['ba250b66']      # viale Aldo Moro > Unità ; Unità > centro
join = Point(A.coords[-1])
bend = Point(3, 85)                            # Indipendenza / Ugo Bassi / Rizzoli
B2 = substring(B, B.project(join), B.project(bend) + 220)
A2 = substring(A, A.project(Point(1330, 1800)), A.length)
raw = LineString(list(A2.coords) + list(B2.coords)[1:])
# ricampiona ogni 2 m e smussa: i vertici OSM sono radi nelle curve
n = int(raw.length // 2)
P = np.array([raw.interpolate(i * 2).coords[0] for i in range(n + 1)])
for _ in range(14):
    Q = P.copy(); Q[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4; P = Q
route = LineString(P)
loc = lambda p: route.project(Point(p))
def side(p):
    s = loc(p); a, b = route.interpolate(max(0, s - 1)), route.interpolate(min(route.length, s + 1))
    return math.copysign(1, (b.x - a.x) * (p[1] - a.y) - (b.y - a.y) * (p[0] - a.x))   # +1 = sinistra

stops = []
for name, label, pos in [('Stalingrado', 'Stalingrado', (1096, 1816)), ('Zucca', 'Zucca', (431, 1943)),
                         ("Piazza dell'Unità", "Piazza dell'Unità", (339, 1705)),
                         ('Giacomo Matteotti-Stazione AV', 'Matteotti · Stazione AV', (280, 1424)),
                         ('Stazione Centrale', 'Stazione Centrale', (210, 1115)),
                         ('Indipendenza-8 Agosto', 'Indipendenza · 8 Agosto', (132, 729)),
                         ('Piazza Maggiore-San Pietro', 'Piazza Maggiore · San Pietro', (38, 275))]:
    plats = [i for i in infra if i['class'] == 'platform' and i['n'] == name and i['g'].distance(Point(pos)) < 12
             and dict(i['source_tags'] or []).get('tram') == 'yes']
    print(name, round(loc(pos)), [(p['g'].geom_type, round(p['g'].distance(route), 1), side(p['g'].centroid.coords[0])) for p in plats])
    g = plats[0]['g']
    ss = [loc(c) for c in (g.exterior.coords if g.geom_type == 'Polygon' else g.coords)]
    stops.append({'name': label, 's': round((min(ss) + max(ss)) / 2, 1), 'side': side(g.centroid.coords[0]), 'len': round(max(ss) - min(ss))})
# binario opposto, per il tram che si incrocia
ba, bb = tram['31906314'], tram['40d85f7e']
bk = LineString(list(ba.coords) + list(bb.coords)[1:])
bk = substring(bk, bk.project(Point(-150, 105)), bk.project(Point(1330, 1790)))
BP = np.array([bk.interpolate(i * 2).coords[0] for i in range(int(bk.length // 2) + 1)])
for _ in range(14):
    Q = BP.copy(); Q[1:-1] = (BP[:-2] + 2 * BP[1:-1] + BP[2:]) / 4; BP = Q
end_s = loc((3, 85)) - 26
tracks = []
zone = route.buffer(260)
for k, g in tram.items():
    for l in lines(g.intersection(zone)):
        if l.length > 20: tracks.append(flat(l.simplify(.05).coords))

# ---------------------------------------------------------------- strade e suolo
def flags(s):
    return {v for f in (s['road_flags'] or []) + (s['rail_flags'] or []) for v in (f['values'] or [])}
WID = {'primary': 7.5, 'secondary': 7, 'tertiary': 6.5, 'residential': 6, 'unclassified': 6, 'living_street': 5,
       'service': 4, 'pedestrian': 7, 'cycleway': 2.2}
road, stone, cyc, rails, covered = [], [], [], [], []
zone_g = route.buffer(230)
for s in seg:
    g, c, fl = s['g'], s['class'], flags(s)
    if not g.intersects(zone_g): continue
    if 'is_covered' in fl or 'is_indoor' in fl or s['subclass'] == 'arcade':
        if c in ('footway', 'pedestrian', 'path', 'steps'): covered.append(g)
    if 'is_tunnel' in fl: continue
    if s['subtype'] == 'rail' and c == 'standard_gauge' and not fl & {'is_abandoned', 'is_disused'}: rails.append(g)
    if s['subtype'] != 'road' or c not in WID: continue
    b = g.buffer(WID[c] / 2, cap_style='round')
    (stone if c == 'pedestrian' else cyc if c == 'cycleway' else road).append(b)
# via Indipendenza, via Ugo Bassi e Rizzoli sono lastricate
# ponte di via Matteotti: il suolo sopraelevato è una mesh a parte, in src/city.js
stone_zone = box(-400, -400, 480, 1000)
road_u = unary_union(road)
stone_u = unary_union(stone + [u['g'] for u in use if u['class'] in ('plaza', 'pedestrian') and u['g'].geom_type != 'Point' and u['g'].area > 20]
                      + polys(road_u.intersection(route.buffer(16)).intersection(stone_zone)))
road_u = road_u.difference(stone_u)
cyc_u = unary_union(cyc).difference(road_u).difference(stone_u)
grass = unary_union([shapely.make_valid(u['g']) for u in use if u['class'] in ('grass', 'garden', 'park', 'flowerbed', 'dog_park', 'pitch', 'meadow')
                     and u['g'].geom_type in ('Polygon', 'MultiPolygon')]).difference(road_u).difference(stone_u).difference(route.buffer(3))
ballast = unary_union([r.buffer(2.6) for r in rails]).buffer(3).buffer(-3)
ground = []
for kind, g in (('ballast', ballast), ('grass', grass), ('stone', stone_u), ('road', road_u), ('cycle', cyc_u)):
    g = g.intersection(zone_g).simplify(.25)
    for p in polys(g):
        ground.append({'k': kind, 'r': [flat(p.exterior.coords[:-1])] + [flat(h.coords[:-1]) for h in p.interiors if Polygon(h).area > 4]})
railyard = [flat(l.simplify(.15).coords) for r in rails for l in lines(r.intersection(route.buffer(420))) if l.length > 15]
trainplat = [flat(p.simplify(.3).exterior.coords[:-1]) for i in infra if i['class'] == 'platform' and dict(i['source_tags'] or []).get('train') == 'yes'
             for p in polys(i['g'].intersection(route.buffer(420)))]

# ---------------------------------------------------------------- edifici
LAND = {'Palazzo Re Enzo', 'Salone della Podestà', "Torre dell'Arengo", 'Torre Lambertini', "Palazzo d'Accursio", "Torre dell'Orologio",
        'Palazzo dei Notai', 'Basilica di San Petronio', 'Cattedrale di San Pietro', 'Asinelli', 'Garisenda', 'Porta Galliera',
        'Chiesa del Sacro Cuore di Gesù', 'Bologna Centrale', 'Castello di Galliera'}
# edifici con un prospetto dedicato in src/facades.js: un punto interno alla pianta e, se nota, l'altezza
SPECIAL = {'arena': ((100, 596), 16), 'majani': ((-10, 133), 12.7), 'majestic': ((20, 221), 23), 'benedetto': ((142, 822), 12.6),
           'maccaferri': ((171, 846), 20.3), 'treves': ((57, 415), 19), 'stagni': ((14, 76), 20)}
items, seen = [], set()
for b in bld:
    if b['is_underground'] or (b['level'] or 0) < 0: continue
    for g in polys(b['g']):
        d = g.distance(route)
        if d > 620 or g.area < 12: continue
        g = orient(g.simplify(.3 if d < 260 else 2), 1)
        if not g.is_valid or g.is_empty: continue
        c = g.centroid
        # fuori: dehors e strutture temporanee in piazza, piedistallo di Garibaldi, ruderi, Velostazione (ora scalinata
        # del Pincio), filo di facciata di Palazzo d'Accursio: sono modellati in src/landmarks.js
        if d < 260 and b['n'] not in LAND and ((-22 < c.x < 90 and -100 < c.y < -42) or (28 < c.x < 40 and -8 < c.y < 6) or (b['n'] or '').startswith('ExDynamo')
                or any(c.distance(Point(q)) < r for q, r in (((131.5, 614), 6), ((170, 631), 6), ((234, 1062), 9)))
                or (-30 < c.x < -4 and -85 < c.y < 10 and g.area < 400)): continue
        h, fl = b['height'], b['num_floors']
        height_known = bool(h or fl)
        old = c.y < 1040 and c.x < 560          # dentro le mura
        r = hsh(round(c.x), round(c.y)); cls = b['class']
        if old:
            if fl and fl > 8: h = h or fl       # in centro questo campo contiene metri, non piani
            elif fl: h = h or fl * 3.9 + 1
            if not h:
                h = 4.5 + 3 * r if g.area < 60 else (16.5 + 4.5 * r if d < 20 else 11 + 6 * r)
        else:
            if fl and h and h < fl * 2.5: h = None
            h = h or (fl * 3.15 + 1 if fl else None)
            if not h:
                h = 3.5 + r * 2 if g.area < 90 else 16 + 7 * r if cls == 'apartments' or (d < 25 and g.area < 900) else 8 + 9 * r
        if cls in ('roof', 'kiosk', 'hut', 'shed', 'garage', 'garages', 'carport'): h = min(h, 5)
        # stile: 0 storico, 1 palazzo, 2 condominio, 3 uffici, 4 industriale/basso, 5 medievale in mattoni
        if h < 6: st = 4
        elif old:
            st = 1 if g.area > 900 and r > .35 else 5 if r > .93 else 0
            if d < 30 and c.y > 640 and r > .8: st = 2
        else:
            st = 3 if g.area > 1400 and h > 12 or h > 42 else 4 if g.area > 1500 or cls in ('industrial', 'retail', 'warehouse') else 2
            if c.y < 1230 or (r > .72 and h < 20 and c.y > 1480 and c.x < 420): st = 0 if st == 2 else st
        sp = next((k for k, (q, _) in SPECIAL.items() if g.contains(Point(q))), None)
        if old and d < 20 and 330 < c.y < 1012 and g.area > 90 and not height_known:
            # isolati aperti con la via negli anni 1880: fronti omogenei, in stile neorinascimentale
            h, st = 18.5 + 1.6 * r, 1 if r > .25 else 0
        if sp: h = SPECIAL[sp][1]; st = {'treves': 6, 'maccaferri': 1, 'majestic': 1}.get(sp, 0); print('speciale', sp, round(g.area), round(h))
        items.append({'sp': sp, 'g': g, 'h': h, 'st': st, 'd': d, 'n': b['n'], 'old': old, 'cls': cls, 'r': r})
print('edifici', len(items))
tree = STRtree([i['g'] for i in items])
cov_tree = STRtree(covered)
near, far = [], []
for idx, it in enumerate(items):
    g, h = it['g'], it['h']
    ring = list(g.exterior.coords)[:-1]
    if it['n'] in LAND and it['d'] < 500: continue
    if it['cls'] == 'roof' or (it['n'] and 'Tettoia' in it['n']): continue
    if it['d'] > 260:
        if h > 7: far.append([dm(h), int(it['r'] * 100), it['st']] + flat(ring))
        continue
    base, port = [], []
    m = len(ring)
    for i in range(m):
        p, q = ring[i], ring[(i + 1) % m]
        L = math.dist(p, q)
        nx, ny = (q[1] - p[1]) / (L or 1), -(q[0] - p[0]) / (L or 1)
        nb = []
        for t in (.2, .5, .8):
            pt = Point(p[0] + (q[0] - p[0]) * t + nx * .5, p[1] + (q[1] - p[1]) * t + ny * .5)
            hs = [items[k]['h'] for k in tree.query(pt, 'within') if k != idx]
            nb.append(max(hs) if hs else 0)
        base.append(dm(min(nb)))
        pf = 0
        if L > 3 and min(nb) == 0 and h > 8:
            ix, iy = (p[0] + q[0]) / 2 - nx * 2.6, (p[1] + q[1]) / 2 - ny * 2.6
            # portico reale: un camminamento coperto corre parallelo dietro il filo della facciata
            probe = LineString([(p[0] - nx * 2.4 + (q[0] - p[0]) * .15, p[1] - ny * 2.4 + (q[1] - p[1]) * .15),
                                (p[0] - nx * 2.4 + (q[0] - p[0]) * .85, p[1] - ny * 2.4 + (q[1] - p[1]) * .85)]).buffer(2.2, cap_style='flat')
            for k in cov_tree.query(probe):
                if covered[k].intersection(probe).length > L * .35: pf = 1
            mid = Point((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
            s = route.project(mid); a, b2 = route.interpolate(max(0, s - 2)), route.interpolate(min(route.length, s + 2))
            par = abs(((b2.x - a.x) * (q[0] - p[0]) + (b2.y - a.y) * (q[1] - p[1])) / (L * (a.distance(b2) or 1)))
            # via dell'Indipendenza è porticata su entrambi i lati
            if it['old'] and mid.distance(route) < 17 and par > .9 and mid.y < 1012 and L > 5: pf = 1
            if 82 < mid.x < 112 and -190 < mid.y < -5 and nx < -.8 and L > 5: pf = 1      # Palazzo dei Banchi e Pavaglione
        port.append(pf)
    try: inr = shapely.maximum_inscribed_circle(g, tolerance=.5).length
    except Exception: inr = 2
    roof, rise = [], 0
    if it['st'] in (0, 1, 2, 5, 6) and h < 32 and inr > 1.6:
        off = min(inr * .9, 7)
        rise = off * (.42 if it['old'] else .36)
        ins = g.buffer(-off, join_style='mitre', mitre_limit=3).simplify(.3)
        roof = [flat(p.exterior.coords[:-1]) for p in polys(ins) if p.area > .2]
        if not roof: rise = 0
    rec = {'h': dm(h), 't': it['st'], 'c': int(it['r'] * 997), 'r': flat(ring), 'b': base, 'd': int(it['d'])}
    if any(port): rec['p'] = port
    if it['sp']: rec['sp'] = it['sp']
    if roof: rec['i'] = roof; rec['z'] = dm(rise)
    hol = [flat(x.simplify(.5).coords[:-1]) for x in g.interiors if Polygon(x).area > 12]
    if hol: rec['o'] = hol
    if it['n']: rec['n'] = it['n']
    near.append(rec)

# ---------------------------------------------------------------- arredo urbano
def ahead(p):
    s = loc(p); a, b = route.interpolate(max(0, s - 1)), route.interpolate(min(route.length, s + 1))
    return math.atan2(b.y - a.y, b.x - a.x)
solid = STRtree([i['g'] for i in items if i['d'] < 260])
free = lambda p: len(solid.query(p, 'within')) == 0
park = next(u['g'] for u in use if u['n'] == 'Parco della Montagnola')
trees = [[dm(t['g'].x), dm(t['g'].y)] for t in land if t['class'] == 'tree' and t['g'].geom_type == 'Point'
         and (4 < t['g'].distance(route) < 85 or t['g'].within(park)) and free(t['g'])
         and t['g'].distance(Point(131.5, 614)) > 9]
roads_big = [s['g'] for s in seg if s['class'] in ('primary', 'secondary', 'tertiary', 'residential', 'unclassified') and s['g'].distance(route) < 120]
rtree = STRtree(roads_big)
zebra = []
for i in infra:
    if i['class'] != 'crossing' or i['g'].geom_type != 'Point' or i['g'].distance(route) > 70: continue
    k = rtree.nearest(i['g']); l = roads_big[k]
    if l.distance(i['g']) > 1.5: continue
    s = l.project(i['g']); a, b = l.interpolate(max(0, s - 1)), l.interpolate(min(l.length, s + 1))
    zebra.append([dm(i['g'].x), dm(i['g'].y), int(math.degrees(math.atan2(b.y - a.y, b.x - a.x)))])
pts = lambda cl, lo, hi: [[dm(i['g'].x), dm(i['g'].y)] for i in infra if i['class'] == cl and i['g'].geom_type == 'Point'
                          and lo < i['g'].distance(route) < hi and free(i['g'])]
# corsie delle auto
chains = []
for nm in ('Via della Liberazione', 'Via Stalingrado', 'Via Giacomo Matteotti', 'Via Ferrarese', 'Viale Pietro Pietramellara',
           'Viale Angelo Masini', 'Via dei Mille', 'Via Donato Creti', 'Via Francesco Zanardi'):
    one, two = [], []
    for s in seg:
        if s['n'] != nm or s['class'] in ('footway', 'cycleway', 'service', 'steps', 'path') or 'is_tunnel' in flags(s): continue
        ow = any(a['access_type'] == 'denied' and (a['when'] or {}).get('heading') == 'backward' for a in s['access_restrictions'] or [])
        (one if ow else two).append(s['g'])
    for grp, o in ((one, 1), (two, 0)):
        if not grp: continue
        for l in lines(shapely.line_merge(shapely.union_all(grp) if len(grp) > 1 else grp[0], directed=bool(o))):
            if l.length > 70 and l.distance(route) < 60: chains.append({'n': nm, 'o': o, 'p': flat(l.simplify(.2).coords)})
# insegne reali dei negozi lungo il percorso
shops = []
for p in load('place'):
    d = p['g'].distance(route)
    if d > 24 or (p['confidence'] or 0) < .75 or not p['n'] or len(p['n']) > 22: continue
    cat = p['basic_category'] or ''
    if not any(w in cat for w in ('shop', 'store', 'restaurant', 'cafe', 'bar', 'hotel', 'pharmacy', 'bakery', 'ice_cream', 'theat', 'cinema', 'gelat', 'eatery', 'food', 'clothing', 'bank')): continue
    if any(w in p['n'].lower() for w in ('srl', '.it', 'apartment', 'recovery', 'clinic', 'abbigliamento', 'room', 'camaieu')) or p['n'] in ('Market', 'Lego', "Men's Clothing", 'Edicola', 'Impero', 'Beyond', 'Store Romano'): continue
    # le ditte individuali spesso portano il nome di una persona: restano fuori
    if p['n'] in ('Fiacchi Susanna', 'Montaguti Lorena', 'Fiocchi Iuri', 'Ottica Gambini Mario'): continue
    shops.append([p['n'], round(loc(p['g'].coords[0]), 1), int(side(p['g'].coords[0]))])
shops.sort(key=lambda s: s[1])

lm = {}
for i in items:
    if i['n'] in LAND: lm.setdefault(i['n'], []).append(flat(i['g'].exterior.coords[:-1]))
lm['Montagnola'] = [flat(p.exterior.coords[:-1]) for p in polys(park.buffer(-7).simplify(2))]
meta = {'landmarks': lm, 'back': cm(BP), 'route': cm(route.coords), 'length': round(route.length, 1), 'stops': stops, 'end': round(end_s, 1)}
os.makedirs(OUT, exist_ok=True)
dump('route', [meta])
dump('buildings', near)
dump('far', far)
dump('ground', ground)
dump('furniture', [{'k': 'tracks', 'v': tracks}, {'k': 'rails', 'v': railyard}, {'k': 'trainplat', 'v': trainplat}, {'k': 'trees', 'v': trees},
                   {'k': 'zebra', 'v': zebra}, {'k': 'lamps', 'v': pts('street_lamp', 3, 40)}, {'k': 'benches', 'v': pts('bench', 3, 40)},
                   {'k': 'bikes', 'v': pts('bicycle_parking', 3, 35)}, {'k': 'bollards', 'v': pts('bollard', 2.2, 25)}, {'k': 'cars', 'v': chains}, {'k': 'shops', 'v': shops}])
print('stops', stops, 'end', end_s, 'len', route.length)
print('portico m', round(sum(math.dist(b['r'][2*i:2*i+2], (b['r'] + b['r'][:2])[2*i+2:2*i+4]) / 10 for b in near for i, f in enumerate(b.get('p', [])) if f)))
print({k: len(v) for k, v in (('trees', trees), ('zebra', zebra), ('chains', chains), ('shops', shops))}, [(c['n'], c['o'], len(c['p'])) for c in chains])
print('negozi', [s[0] for s in shops][:60])
