#!/usr/bin/env python3
"""Assegna le campate fotografiche (TILES di build_facades.py) ai palazzi di via dell'Indipendenza e via Ugo Bassi. Da lanciare dopo build_volumes.py; ripetibile."""
import json, math, os
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'buildings.json')
# punto medio della facciata sulla strada, prospetto, piano terra [altezza, tinta, passo degli archi, tipo] (None = niente portico), altri campi
MAP = [((181.2, 981), 'capitol', [6.6, '#bf994f', 4.87, 'pietra'], dict(k='#ad674d')),
       ((64.7, 415.4), 'neogotico', [6.8, '#a06a59', 4.83, 'mattone'], dict(k='#a37363', h=222, t=0)),
       ((74.45, 394.95), 'neogotico', [6.8, '#936051', 4.83, 'mattone'], dict(k='#a37363', t=0)),
       ((49.4, 343.35), 'volturno', [7.4, '#ccbe95', 3, 'pietra'], dict(k='#d0c6a9')), ((42.35, 313.3), 'volturno', [7.4, '#ccbe95', 3, 'pietra'], dict(k='#d0c6a9')),
       ((36.7, 286.45), 'monari', [6.7, '#ce9c95', 3.67, 'muro'], dict(k='#d29d97', t=0)), ((31.75, 263.55), 'piatesi', [7.5, '#bba48f', 4.9, 'pietra'], dict(k='#d3b5a6', t=0)),
       ((26.75, 238.35), 'dieci', [7, '#cfc6b9', 4.25, 'bugnato'], dict(k='#a06759', t=0)), ((15.25, 180.9), 'majestic', [7.9, '#a76e56', 4.1, 'colonne'], dict(k='#a76e56', h=234)),
       ((62.75, 341), 'goito', [7.5, '#b0936c', 5.2, 'bugnato'], dict(k='#b78558')), ((56.9, 313.75), 'bertiera', [8, '#a98f69', 6.3, 'bugnato'], dict(k='#b58154')),
       ((46.55, 263.1), 'donzelle', [6.3, '#bea988', 4, 'pietra'], dict(k='#c89c8a', f=[['donzelle', 0, .36], ['delmonte', .36, 1]])),
       ((19.7, 123.3), 'altabella', [8.4, '#c99f8f', 4.4, 'colonne'], dict(k='#d3a99c')), ((16.2, 108.35), 'vignoli', [6.6, '#a87663', 3.6, 'mattone'], dict(k='#b88b7a')), ((13.1, 93.85), 'vignoli', [6.6, '#a87663', 3.6, 'mattone'], dict(k='#b88b7a')),
       ((90.1, 541.8), None, [5.9, '#e5dac2', 3.6, 'pietra'], dict(k='#d19d5b')), ((80.5, 493.8), None, None, dict(k='#cec19f')),
       ((-1.25, 98.1), None, [9.8, '#c5a979', 5.7, 'bugnato'], dict(k='#ba9468')), ((-34.65, 82.2), None, [9.8, '#c5a979', 5.7, 'bugnato'], dict(k='#ba9468')),
       ((-24.75, 61.35), None, None, dict(k='#b9875d')), ((-56.9, 69.35), 'accursio', None, dict(q=[-67.5, 72.6], t=0)), ((-98.5, 79.7), 'accursio', None, dict(t=0)),
       ((-297.85, 145.35), 'nexum', [7.2, '#baa988', 4.5, 'pietra'], dict(k='#bb8a6d', t=0)), ((-327.15, 146.6), 'griglia', [4.8, '#9f948a', 3.3, 'pilastri'], dict(k='#a8a299', t=2)), ((-363.8, 153.7), 'rovere', [5, '#898682', 3.3, 'pilastri'], dict(k='#b0a999', t=2)),
       ((-303.45, 125), None, [8.5, '#a9a08f', 4.9, 'pietra'], dict(k='#c28a69', t=1)), ((-325.6, 129.15), None, [8.5, '#a9a08f', 4.9, 'pietra'], dict(k='#c28a69', t=1)), ((-348.8, 133.45), None, [8.5, '#a9a08f', 4.9, 'pietra'], dict(k='#c28a69', t=1)),
       ((-374.3, 138.25), 'giallo', [6.4, '#c3ae6e', 4.5, 'bugnato'], dict(k='#c7b377', t=0))]
D = json.load(open(P))
for (e, n), sp, g, more in MAP:
    hit = []
    for b in D:
        r = b['r']; m = len(r) // 2
        for i in range(m):
            j = (i + 1) % m; x, y, u, v = (w / 10 for w in (r[2 * i], r[2 * i + 1], r[2 * j], r[2 * j + 1])); hit.append((math.hypot((x + u) / 2 - e, (y + v) / 2 - n), -math.hypot(u - x, v - y), id(b), b, i, m))
    d, _, _, b, i, m = min(hit)
    if d > 1.5: print('attenzione', (e, n), sp, round(d, 1)); continue
    b.update(more); p = b.get('p') or [0] * m
    if g: b['g'] = g; p[i] = 1
    if sp == 'accursio': p = [0] * m
    b['p'] = p
    if not any(p): del b['p']
    if sp: b['sp'] = sp
    elif b.get('sp') in ('treves',): del b['sp']
open(P, 'w').write('[\n' + ',\n'.join(json.dumps(b, separators=(',', ':'), ensure_ascii=False) for b in D) + '\n]\n'); print('facciate', len(MAP))
