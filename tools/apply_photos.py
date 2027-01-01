#!/usr/bin/env python3
"""Corregge data/buildings.json con quanto si vede nelle foto (altezze, tinte, prospetti dedicati). Da lanciare dopo build_city.py; ripetibile."""
import json, os
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'buildings.json')
# punto interno, altezza in m, prospetto di src/facades.js, tinta dell'intonaco, stile
LOOK = [((95.5, 600), 11, None, '#d9a873', 0), ((42, 191), 9, None, '#b9775a', 0),
        ((84, 596), 11, None, '#d9a873', 0), ((88, 580), 11, None, '#d9a873', 0), ((92, 560), 19, None, '#cf9a72', 0),
        ((99, 597), 12.9, 'arena', '#e6d6a6', 0), ((100, 616), 6.6, 'terrazza', '#d9a873', 0), ((96, 578), 6.6, 'terrazza', '#d9a873', 0),
        ((140, 822), 12.6, 'benedetto', '#d08466', 0), ((38, 209), 15, 'monte', '#d9793f', 0), ((16, 74), 16.6, 'stagni', '#c9805e', 0),
        ((164, 915), 19.4, 'pincio', '#dc9468', 0), ((175, 980), 20.5, None, '#c8603a', 1), ((-2, 133), 14.3, 'majani', None, 0),
        ((10, 190), 21, 'majestic', '#c4623f', 1), ((-20, 88), 20.4, None, '#c9a071', 1), ((16, 94), 18, None, '#d79d78', 0), ((20, 108), 18, None, '#d79d78', 0),
        ((156, 880), 19.2, None, '#dfb064', 0), ((150, 851), 19.6, None, '#e6cd94', 1), ((138, 797), 18.6, None, '#d69a80', 1), ((105, 648), 19.9, None, '#e3ae5e', 1), ((172, 848), 17, None, '#cf9480', 1)]
# accanto al Pincio i dati hanno tre strisce coperte: nelle foto è la rampa balaustrata, modellata in src/landmarks.js
RAMP = [(183, 908), (194, 961), (200, 991)]


def inside(r, p):
    c = False
    for i in range(0, len(r), 2):
        x, y, u, v = r[i] / 10, r[i + 1] / 10, r[i - 2] / 10, r[i - 1] / 10
        if (y > p[1]) != (v > p[1]) and p[0] < (u - x) * (p[1] - y) / (v - y) + x: c = not c
    return c


D = json.load(open(P)); D = [b for b in D if not (b['d'] < 30 and any(inside(b['r'], q) for q in RAMP))]
for q, h, sp, k, t in LOOK:
    hit = [b for b in D if b['d'] < 30 and inside(b['r'], q)]
    if len(hit) != 1: print('attenzione', q, sp, len(hit)); continue
    b = hit[0]; b['h'] = round(h * 10); b['t'] = t
    for key, v in (('sp', sp), ('k', k)):
        if v: b[key] = v
near = [b for b in D if b['d'] < 60]
for b in near:  # altezza dei vicini contro cui poggia ogni parete
    r = b['r']; n = len(r) // 2
    for i in range(n):
        x, y, u, v = (r[2 * i] / 10, r[2 * i + 1] / 10, r[(2 * i + 2) % (2 * n)] / 10, r[(2 * i + 3) % (2 * n)] / 10); L = ((u - x) ** 2 + (v - y) ** 2) ** .5 or 1; hs = []
        if L < 1: continue
        for s in (.2, .5, .8):
            p = (x + (u - x) * s + (v - y) / L * .5, y + (v - y) * s - (u - x) / L * .5)
            hs.append(max([c['h'] for c in near if c is not b and inside(c['r'], p)] or [0]))
        b['b'][i] = min(hs)
open(P, 'w').write('[\n' + ',\n'.join(json.dumps(b, separators=(',', ':'), ensure_ascii=False) for b in D) + '\n]\n'); print('edifici', len(D))
