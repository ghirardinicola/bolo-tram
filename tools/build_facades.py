#!/usr/bin/env python3
"""Raddrizza le foto libere (elenco e licenze in facades/CREDITS.md) in texture in scala metrica, con alfa per cielo e aperture.

Uso: build_facades.py CARTELLA_FOTO [--griglia CARTELLA]   (foto larghe almeno 1920 px, col nome indicato in 'src')
Scrive facades/*.webp e data/facades.json, che src/facades.js usa per spallette, colonne e interni dei portici.
"""
import json, os, sys
import cv2, numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
# q: quattro punti della foto (alto sx, alto dx, basso dx, basso sx); m: gli stessi in metri sulla facciata: u sx, u dx, quota alta, quota bassa
# box: ritaglio u0, y0, u1, y1; ppm: pixel per metro; ky: correzione delle quote, perché l'inclinazione della foto le falsa
# holes: luci da aprire [centro, mezza luce, base, imposta, chiave]; keep: sagoma contro il cielo; join: tratti u da accostare
FACADES = {
    'benedetto': dict(src='ben2', q=[(375, 1490), (1550, 1480), (1755, 2265), (215, 2285)], m=[1.8, 13.5, 9.2, 0], box=(0, 0, 15.3, 30), ppm=42, ky=.77, gain=1.5,
                      holes=[[7.68, 1.27, 0, 7.5, 8.78], [3.85, .87, 0, 5.95, 5.95], [11.48, .87, 0, 5.95, 5.95]],
                      keep=[(0, 0), (15.3, 0), (15.3, 15.7), (15.1, 15.9), (15.05, 17.5), (14.85, 17.8), (14.65, 17.4), (14.6, 15.7), (14.3, 15.1), (13.95, 15.4), (13.68, 16.4), (13.6, 18), (13.6, 21), (13.72, 22),
                            (14.38, 24.1), (14.4, 24.5), (13.6, 25.2), (13.72, 26.4), (13.3, 26.9), (13.0, 26.4), (12.9, 25.8), (8.15, 29.6), (7.5, 29.6), (2.7, 25.9), (2.5, 26.9), (1.9, 26.6), (1.95, 25.3), (1.2, 24.6), (1.15, 24.2),
                            (1.72, 22), (1.85, 21), (1.85, 18), (1.78, 16.2), (1.5, 15.3), (1.1, 15.1), (.9, 15.8), (.8, 17.3), (.5, 17.95), (.28, 17.4), (.2, 15.9), (0, 15.8)]),
    'stagni': dict(src='stag4', q=[(440, 440), (1835, 300), (1772, 1660), (362, 1640)], m=[0, 12.3, 15.4, 6.1], box=(0, 6.05, 12.15, 16.05), ppm=60, gain=1.3, fix=[(.95, 6.2, 2.95, 8.05)]),
    'monte': dict(src='mon2', q=[(206, 634), (1578, 235), (1665, 938), (143, 1070)], m=[.1, 26.75, 11.95, 4.65], box=(.45, 4.5, 26.9, 12.95), ppm=44, ky=1.1, gain=1.1,
                  holes=[[4.35, 1.6, 4.5, 4.7, 6.3], [8.6, 1.7, 4.5, 4.7, 6.45], [12.98, 1.78, 4.5, 4.7, 6.5], [17.55, 1.85, 4.5, 4.7, 6.55], [22.5, 2.02, 4.5, 4.7, 6.6]]),
    'arena': dict(src='ar4', q=[(657, 413), (1410, 645), (1485, 1105), (715, 1318)], m=[0, 19.8, 13, 0], box=(.15, 7.95, 19.6, 16.45), ppm=46, ky=.78, gain=1.15,
                  holes=[[3.5, 1.95, 7.95, 8.15, 10.65], [9.2, 1.95, 7.95, 8.15, 10.55], [15.1, 1.95, 7.95, 8.15, 10.35]]),
    'majani': dict(src='maj2', q=[(486, 250), (1297, 411), (1334, 1014), (482, 943)], m=[0, 9.8, 13.9, 6.2], box=(0, 7.55, 9.75, 14), ppm=60),
    'pincio': dict(src='ucz3', q=[(0, 250), (700, 430), (722, 1000), (0, 1150)], m=[0, 15.5, 18.6, 6.3], box=(0, 8, 15.5, 19.2), ppm=52, join=[(3.1, 6.62), (11.52, 15.04)], gain=1.35),
}

# Campate ripetibili dei piani sopra il portico: q sono i punti nella foto ridotta a 1920 px, m larghezza e altezza in metri, n le finestre comprese;
# rows: quali righe impilare dal basso (alto e basso in frazione della campata); gamma sotto 1 scurisce; flat toglie le ombre larghe; wires attenua i fili; top: il cornicione è già nella foto
TILES = {
    'capitol': dict(src='cap', q=[(1196, 252), (1450, 594), (1484, 1256), (1228, 1190)], m=(14.6, 20), n=3, gamma=1.25, top=1),
    'neogotico': dict(src='neo', q=[(806, 140), (1772, 418), (1822, 742), (790, 580)], m=(14.5, 5.6), n=3, over=[(812, -80), (1722, 205), (1772, 418), (806, 140)], overm=5.1, ppm=44, tint=(.72, .76, .86)),
    'volturno': dict(src='po', q=[(1510, 300), (1640, 452), (1640, 870), (1510, 805)], m=(12, 14.4), n=4, top=1, ppm=28, wires=2),
    'monari': dict(src='po', q=[(944, 4), (1412, 410), (1418, 806), (914, 640)], m=(22, 10), n=6, ppm=30),
    'piatesi': dict(src='b39', q=[(903, 104), (1012, 250), (1012, 473), (903, 436)], m=(22, 11.8), n=6, gamma=.45, ppm=26, top=1),
    'dieci': dict(src='b39', q=[(768, 34), (858, 118), (858, 216), (768, 140)], m=(8.5, 3.9), n=2, gamma=.5, tint=(.5, .56, .72), ppm=34, wires=1),
    'majestic': dict(src='in2', q=[(765, 332), (915, 170), (915, 702), (765, 758)], m=(12.3, 15), n=3, gamma=1.15, ppm=32),
    'goito': dict(src='in1', q=[(725, 265), (835, 340), (835, 668), (725, 620)], m=(5.2, 4.5), n=1, rows=[(0, 1), (0, .93), (.12, .9)], ppm=44),
    'bertiera': dict(src='in1', q=[(880, 52), (1062, 222), (1064, 727), (878, 650)], m=(18.9, 13), n=3, top=1, ppm=32),
    'donzelle': dict(src='in1', q=[(1066, 258), (1262, 449), (1268, 852), (1074, 775)], m=(24.5, 11.8), n=5, top=1, ppm=30),
    'delmonte': dict(src='b37', q=[(699, 312), (792, 210), (794, 649), (697, 674)], m=(18, 12), n=4, top=1, ppm=28),
    'altabella': dict(src='b38', q=[(915, 8), (1072, 168), (1074, 496), (915, 424)], m=(18, 12.4), n=4, top=1, ppm=30),
    'vignoli': dict(src='b38', q=[(1081, 262), (1222, 396), (1221, 596), (1082, 538)], m=(29.7, 10.4), n=6, top=1, gamma=.85, ppm=28),
    'nexum': dict(src='ub24', q=[(1266, 8), (1441, -34), (1441, 408), (1266, 441)], m=(4.5, 10), n=1, rows=[(.48, 1), (0, .48), (.04, .46)], ppm=48),
    'griglia': dict(src='ub24', q=[(894, 318), (1117, 100), (1117, 404), (894, 518)], m=(9.9, 6.1), n=3, rows=[(.35, .97)] * 6, ppm=34),
    'rovere': dict(src='ub24', q=[(532, 436), (693, 236), (693, 690), (532, 728)], m=(30, 20), n=5, crop=(.385, .895), flat=1, ppm=26, top=1),
    'giallo': dict(src='ub26', q=[(899, 472), (1032, 316), (1032, 672), (892, 735)], m=(18, 14), n=4, gamma=1.9, tint=(.78, .9, 1.02), wires=2, ppm=30, top=1),
}


def tile(im, f):
    z = im.shape[1] / 1920; k = f.get('ppm', 36); w, h = f['m']
    def flatten(q, h):
        s = 2; W, H = round(w * k * s), round(h * k * s); return cv2.resize(cv2.warpPerspective(im, cv2.getPerspectiveTransform(np.float32(q) * z, np.float32([(0, 0), (W, 0), (W, H), (0, H)])), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE), (W // s, H // s), interpolation=cv2.INTER_AREA)
    o = flatten(f['q'], h)
    if 'over' in f:  # secondo piano, ripetuto anche per il terzo; l'angolo fuori dalla foto si copia dalla campata accanto
        u = flatten(f['over'], f['overm']); H, W = u.shape[:2]; c = round(W * .3); u[:round(H * .62), :c] = u[:round(H * .62), c + 3:2 * c + 3][:, ::-1] if f.get('mir') else u[:round(H * .62), round(W * .31):round(W * .31) + c]; o = np.vstack([u[round(H * .05):], u, o])
    if 'rows' in f: H = o.shape[0]; o = np.vstack([o[round(a * H):round(b * H)] for a, b in f['rows'][::-1]])
    if 'crop' in f: W = o.shape[1]; o = o[:, round(f['crop'][0] * W):round(f['crop'][1] * W)]
    if f.get('wires'):  # chiude le righe scure sottili
        g = cv2.morphologyEx(o, cv2.MORPH_CLOSE, np.ones((5, 1), np.uint8)); o = np.where((g.astype(int) - o).max(2, keepdims=True) > 22, g, o).astype(np.uint8)
        if f['wires'] == 2: g = cv2.morphologyEx(o, cv2.MORPH_OPEN, np.ones((7, 1), np.uint8)); o = np.where((o.astype(int) - g).max(2, keepdims=True) > 26, g, o).astype(np.uint8)  # e quelle chiare
    o = o / 255.
    if f.get('flat'): l = cv2.GaussianBlur(o.mean(2), (0, 0), k * 2.4); o = o * (.55 * l.mean() / np.maximum(l, .05) + .45)[..., None]
    o = np.clip(o, 0, 1) ** (1 / f.get('gamma', 1)) * np.array(f.get('tint', (1, 1, 1)))
    return np.clip(o * 250, 0, 255).astype(np.uint8)


def accursio(im):
    """Fianco di Palazzo d'Accursio su via Ugo Bassi: la Fontana Vecchia e un tratto di muro ripetibile con i beccatelli."""
    z = im.shape[1] / 1920; im = cv2.resize(im, (1920, round(im.shape[0] / z)), interpolation=cv2.INTER_AREA); k = .36
    f = im.copy(); m = f[:, ::-1]; d = 1970 - 1920  # l'asse della fontana è a x = 985
    for a, b, y0, y1 in ((1262, 1400, 1070, 1300), (285, 420, 1060, 1300)):
        src = im[y0:y1, 1970 - b:1970 - a][:, ::-1]; w = np.zeros((y1 - y0, b - a), np.float32); w[8:, 8:-8] = 1; w = cv2.GaussianBlur(w, (0, 0), 5)[..., None]; f[y0:y1, a:b] = src * w + f[y0:y1, a:b] * (1 - w)
    font = f[62:1290, 290:1690]
    p = im[312:690, 1490:1632] / 1.; l = cv2.GaussianBlur(p.mean(2), (0, 0), 22); p = p * (p.mean() * .92 / l)[..., None]; c = cv2.GaussianBlur(p.mean((0, 2))[None], (0, 0), 3)[0]; p = np.clip(p * (c.mean() / c)[None, :, None] * (.94, .97, 1.08), 0, 255).astype(np.uint8); p = np.hstack([p, p[:, ::-1]]); p = np.vstack([p, p[::-1]]); brick = np.tile(p, (2, 4, 1)); top = im[62:300, 415:1435]; brick = brick[:1228 - 238, :1020]; wall = np.vstack([top, brick]); a = np.linspace(0, 1, 24)[:, None, None]; wall[238:262] = wall[238:262] * a + top[214:238][::-1] * (1 - a)
    out = lambda o: np.clip(250 * (cv2.resize(o, None, fx=k, fy=k, interpolation=cv2.INTER_AREA) / 255.) ** .8, 0, 255).astype(np.uint8)
    return out(font), out(wall), out(np.tile(p, (1, 2, 1)))


def warp(img, f):
    u0, y0, u1, y1 = f['box']; k = f['ppm']; a, b, t, s = f['m']
    dst = np.float32([((u - u0) * k, (y1 - y) * k) for u, y in ((a, t), (b, t), (b, s), (a, s))])
    return cv2.warpPerspective(img, cv2.getPerspectiveTransform(np.float32(f['q']), dst), (round((u1 - u0) * k), round((y1 - y0) * k)), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE)


def alpha(f, shape):
    h, w = shape[:2]; S = 4; u0, y0, _, y1 = f['box']; k = f['ppm'] * S; px = lambda u, y: (round((u - u0) * k), round((y1 - y) * k))
    a = np.full((h * S, w * S), 255, np.uint8)
    if 'keep' in f: a[:] = 0; cv2.fillPoly(a, [np.int32([px(*p) for p in f['keep']])], 255)
    for c, r, b, s, t in f.get('holes', []):
        cv2.fillPoly(a, [np.int32([px(c - r, b - .2), px(c + r, b - .2)] + [px(c + r * np.cos(x), s + (t - s) * np.sin(x)) for x in np.linspace(0, np.pi, 30)])], 0)
    return cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA)


def statues(img):
    """Il gruppo del fastigio dell'Arena del Sole, scontornato dal cielo."""
    x0, y0, x1, y1 = 800, 70, 1350, 448
    body = [(1030, 90), (1075, 120), (1100, 90), (1122, 90), (1118, 160), (1130, 200), (1115, 350), (1150, 360), (1130, 230), (1165, 225), (1190, 290), (1240, 330), (1330, 350), (1338, 400), (1330, 442), (1180, 440), (1110, 440), (1000, 465), (945, 440),
            (812, 455), (812, 395), (890, 370), (930, 325), (940, 370), (955, 290), (970, 235), (1010, 240), (1025, 300), (1030, 360), (1045, 350), (1050, 190), (1020, 180), (1025, 160), (1045, 150)]
    wings = [[(1016, 98), (1030, 112), (1050, 150), (1052, 178), (1036, 165)], [(1118, 86), (1122, 120), (1112, 160), (1092, 172), (1088, 155)]]
    c = img[y0:y1, x0:x1]; z = np.zeros(c.shape[:2], np.uint8); cv2.fillPoly(z, [np.int32([(a - x0, b - y0) for a, b in body])], 255)
    sky = c[..., 0].astype(int) > c[..., 2].astype(int) + 30; m = np.full(z.shape, cv2.GC_BGD, np.uint8)
    m[cv2.dilate(z, np.ones((25, 25))) > 0] = cv2.GC_PR_BGD; m[z > 0] = cv2.GC_PR_FGD; m[sky] = cv2.GC_BGD
    cv2.grabCut(c, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK); a = np.where((m == 1) | (m == 3), 255, 0).astype(np.uint8)
    w = np.zeros_like(a); cv2.fillPoly(w, [np.int32([(p - x0, q - y0) for p, q in W]) for W in wings], 255); a[(w > 0) & ~sky] = 255
    _, lab, st, _ = cv2.connectedComponentsWithStats(a); a = np.where(lab == 1 + st[1:, 4].argmax(), 255, 0).astype(np.uint8)
    return np.dstack([c, cv2.GaussianBlur(a, (3, 3), 0)])


def save(name, bgr, a=None):
    if a is not None:  # il colore sotto l'alfa viene esteso, così i bordi non prendono il cielo
        bad = (a < 200).astype(np.uint8); near = cv2.dilate(1 - bad, np.ones((9, 9))) & bad; bgr = cv2.inpaint(bgr, near, 3, cv2.INPAINT_TELEA); bgr = np.dstack([bgr, a])
    cv2.imwrite(f'{ROOT}/facades/{name}.webp', bgr, [cv2.IMWRITE_WEBP_QUALITY, 80]); print(name, bgr.shape, os.path.getsize(f'{ROOT}/facades/{name}.webp') // 1024, 'KB')


if __name__ == '__main__':
    src, grid = sys.argv[1], sys.argv[3] if len(sys.argv) > 3 else None; meta = {}
    os.makedirs(f'{ROOT}/facades', exist_ok=True)
    for name, f in FACADES.items():
        o = warp(cv2.imread(f'{src}/{f["src"]}.jpg'), f); k = f['ppm']; u0, y0, u1, y1 = f['box']; ky = f.get('ky', 1)
        if grid:
            g = o.copy()
            for u in range(int(np.ceil(u0)), int(u1) + 1): x = round((u - u0) * k); cv2.line(g, (x, 0), (x, g.shape[0]), (255, 255, 0), 1); cv2.putText(g, str(u), (x + 2, 12), 0, .45, (0, 255, 255), 1)
            for y in range(int(np.ceil(y0)), int(y1) + 1): z = round((y1 - y) * k); cv2.line(g, (0, z), (g.shape[1], z), (255, 255, 0), 1); cv2.putText(g, str(y), (2, z - 2), 0, .45, (0, 255, 255), 1)
            cv2.imwrite(f'{grid}/{name}.jpg', g); continue
        if 'gain' in f: o = np.clip(235 * (o / 255.) ** (1 / f['gain']), 0, 255).astype(np.uint8)
        for a, b, c, d in f.get('fix', []):  # lampada sospesa davanti alla finestra: si copia la finestra accanto
            X = lambda u: round((u - u0) * k); Y = lambda y: round((y1 - y) * k); s = X(4.05) - X(0); p = o[Y(d):Y(b), X(a) + s:X(c) + s]; o[Y(d):Y(b), X(a):X(c)] = p
        if 'join' in f: o = np.hstack([o[:, round((a - u0) * k):round((b - u0) * k)] for a, b in f['join']]); u0, u1 = 0, o.shape[1] / k
        save(name, o, alpha(f, o.shape) if 'holes' in f or 'keep' in f else None)
        meta[name] = dict(w=round(u1 - u0, 2), y0=round(y0 * ky, 2), y1=round(y1 * ky, 2), holes=[[round(c - u0, 2), r, round(b * ky, 2), round(s * ky, 2), round(t * ky, 2)] for c, r, b, s, t in f.get('holes', [])])
    if not grid:
        for name, f in TILES.items(): o = tile(cv2.imread(f'{src}/{f["src"]}.jpg'), f); save(name, o); meta[name] = dict(w=round(o.shape[1] / f.get('ppm', 36), 2), n=f['n'], top=f.get('top', 0), holes=[])
        for name, o, w in zip(('fontana', 'accursio', 'mattoni'), accursio(cv2.imread(f'{src}/fv3.jpg')), (10, 7.29, 4.06)): save(name, o); meta[name] = dict(w=w, n=1, top=0, holes=[])
        s = statues(cv2.imread(f'{src}/ar1.jpg')); save('statue', s[..., :3].copy(), s[..., 3])
        json.dump([meta], open(f'{ROOT}/data/facades.json', 'w'), separators=(',', ':'))
