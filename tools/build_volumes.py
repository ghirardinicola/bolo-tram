#!/usr/bin/env python3
"""Mette in data/buildings.json e data/far.json le altezze misurate dal Comune di Bologna (Carta Tecnica Comunale,
edifici volumetrici, CC BY 4.0). Da lanciare dopo apply_photos.py; ripetibile solo ripartendo da build_city.py.

    python3 tools/build_volumes.py .cache

Le piante di OpenStreetMap vengono in gran parte da lì, quindi combaciano: dove un palazzo è fatto di corpi con altezze
diverse lo si divide. I prospetti dalle foto (campo sp) tengono la loro altezza, legata alla foto.
"""
import json, math, os, subprocess, sys
import numpy as np, shapely
from shapely import STRtree, transform
from shapely.affinity import translate
from shapely.geometry import LineString, Point, Polygon, shape
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
URL = ('https://opendata.comune.bologna.it/api/explore/v2.1/catalog/datasets/c_a944ctc_edifici_pl/exports/geojson'
       "?where=within_distance(geo_point_2d,geom'POINT(11.3426%2044.4975)',950m)")
LAT0, LON0 = 44.4943, 11.3426
KX, KY = 111320 * math.cos(math.radians(LAT0)) * 1.0023, 111132
src = os.path.join(sys.argv[1], 'ctc.json')
if not os.path.exists(src): subprocess.run(['curl', '-sSf', '-o', src, URL], check=True)
dm = lambda v: int(round(v * 10)); flat = lambda cs: [dm(v) for c in cs for v in c[:2]]
polys = lambda g: [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon']
pairs = lambda r: [(r[i] / 10, r[i + 1] / 10) for i in range(0, len(r), 2)]
V = []
for f in json.load(open(src))['features']:
    p = f['properties']; h = p['altezza_gr']
    if not f['geometry'] or not h or h < 1.5 or p['descrizion'] in ('Tettoia/pensilina', 'Baracca') or 'Chiosco' in (p['descrizion'] or ''): continue
    g = transform(shape(f['geometry']), lambda A: np.c_[(A[:, 0] - LON0) * KX, (A[:, 1] - LAT0) * KY]).buffer(0)
    V.append((translate(g, 0, -.8 if g.centroid.y > 300 else 0), h))   # le due carte sono sfasate di circa un metro a nord
T = STRtree([v[0] for v in V])
route = LineString(np.array(json.load(open(f'{OUT}/linea.json'))[0]['route']).reshape(-1, 2) / 100)


def roof(g, h, t, old=True):
    if t not in (0, 1, 2, 5, 6) or h >= 32: return {}
    inr = shapely.maximum_inscribed_circle(g, tolerance=.5).length
    if inr <= 1.6: return {}
    off = min(inr * .9, 7); ins = [flat(p.exterior.coords[:-1]) for p in polys(g.buffer(-off, join_style='mitre', mitre_limit=3).simplify(.3)) if p.area > .2]
    return {'i': ins, 'z': dm(off * (.42 if old else .36))} if ins else {}


def split(g, parts):  # divide la pianta fra i corpi del Comune, senza lasciare fessure
    P = [[q, h] for w, h in parts for q in polys(g.intersection(w)) if q.area > 14 and not q.buffer(-1).is_empty]
    if len(P) < 2: return None
    rest = [r for r in polys(g.difference(unary_union([q for q, _ in P])).buffer(.01)) if r.area > .05]
    for r in sorted(rest, key=lambda r: -r.area):
        k = max(range(len(P)), key=lambda i: P[i][0].buffer(.05).intersection(r).area); P[k][0] = unary_union([P[k][0].buffer(.01), r]).buffer(-.01, join_style='mitre')
    # corpi quasi alti uguali restano uniti
    out = []
    for q, h in sorted(P, key=lambda x: -x[0].area):
        m = next((o for o in out if abs(o[1] - h) < 1.2 and o[0].buffer(.1).intersection(q).length > 2), None)
        if m: u = unary_union([m[0].buffer(.03), q.buffer(.03)]).buffer(-.03, join_style='mitre'); m[0] = max(polys(u), key=lambda p: p.area)
        else: out.append([max(polys(q), key=lambda p: p.area), h])
    return out if len(out) > 1 else None


B = json.load(open(f'{OUT}/buildings.json')); N = []; err = []; cut = 0
for b in B:
    g = Polygon(pairs(b['r']), [pairs(o) for o in b.get('o', [])]).buffer(0)
    w = [(g.intersection(V[j][0]).area, j) for j in T.query(g, 'intersects')]; tot = sum(a for a, _ in w)
    if b.get('sp') or tot < .5 * g.area or not polys(g): N.append(b); continue
    a, j = max(w); err.append(abs(b['h'] / 10 - V[j][1])); keep = {k: b[k] for k in ('k', 'c', 'n') if k in b}
    S = split(max(polys(g), key=lambda p: p.area), [V[j] for a, j in w if a > 14]) if b['d'] < 60 and g.area > 120 else None
    if not S:
        b['h'] = dm(V[j][1]) if a > .6 * tot else dm(sum(x * V[k][1] for x, k in w) / tot)
        if b['h'] > 60 and b['t'] == 4: b['t'] = 0
        for k in 'iz': b.pop(k, None)
        b.update(roof(g if g.geom_type == 'Polygon' else max(polys(g), key=lambda p: p.area), b['h'] / 10, b['t'])); N.append(b); continue
    cut += 1; old = pairs(b['r']); oe = [LineString([old[i], old[(i + 1) % len(old)]]) for i in range(len(old))]; op = b.get('p') or [0] * len(old)
    for q, h in S:
        q = orient(q.simplify(.25), 1)
        if not q.is_valid or q.area < 10: continue
        r = list(q.exterior.coords)[:-1]; d = q.distance(route); t = b['t'] if b['t'] != 4 else 0; p = []
        for i in range(len(r)):  # il portico resta sui lati che lo avevano
            e = LineString([r[i], r[(i + 1) % len(r)]]); m = e.interpolate(.5, normalized=True)
            p.append(int(e.length > 3 and h > 8 and any(f and x.distance(m) < .6 and x.buffer(.7).contains(e) for x, f in zip(oe, op))))
        n = {'h': dm(h), 't': t if h >= 6 else 4, 'c': b['c'], 'r': flat(r), 'b': [0] * len(r), 'd': int(d), **({'p': p} if any(p) else {}), **keep, **roof(q, h, t)}
        ho = [flat(x.simplify(.5).coords[:-1]) for x in q.interiors if Polygon(x).area > 12]
        if ho: n['o'] = ho
        N.append(n)
G = [Polygon(pairs(b['r'])).buffer(0) for b in N]; A = STRtree(G)
for i, b in enumerate(N):  # contro quale altezza poggia ogni parete
    r = pairs(b['r']); n = len(r)
    for k in range(n):
        (x, y), (u, v) = r[k], r[(k + 1) % n]; L = math.hypot(u - x, v - y)
        if L < .3: continue
        hs = [max([N[j]['h'] for j in A.query(Point(x + (u - x) * s + (v - y) / L * .5, y + (v - y) * s - (u - x) / L * .5), 'within') if j != i] or [0]) for s in (.2, .5, .8)]
        b['b'][k] = min(hs)
        if b.get('p') and b['b'][k]: b['p'][k] = 0


def dump(name, rows):
    with open(f'{OUT}/{name}.json', 'w') as f: f.write('[\n' + ',\n'.join(json.dumps(b, separators=(',', ':'), ensure_ascii=False) for b in rows) + '\n]\n')


F = json.load(open(f'{OUT}/far.json')); nf = 0
for f in F:
    c = Polygon(pairs(f[3:])).representative_point(); k = [V[j][1] for j in T.query(c, 'within')]
    if k: f[0] = dm(max(k)); nf += 1
dump('buildings', N); dump('far', F)
print(f'{len(err)} altezze misurate (le stime sbagliavano in media di {np.mean(err):.1f} m), {cut} palazzi divisi, {len(B)} -> {len(N)}, lontani {nf} di {len(F)}')
