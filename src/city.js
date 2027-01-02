import * as THREE from 'three';
import { Buf, rgb, pairs } from './geo.js';
import { BRIDGE, hump, groundAt, rnd } from './route.js';
import { accursio, facadeMeshes, frontOf, majani, terrace, tiled, tileFront, topped, upperFront } from './facades.js';
import { Face } from './landmarks.js';
import { groundTexture, label } from './textures.js';

// Gli intonaci di Bologna: rossi, aranci, ocra, gialli caldi
const OLD = ['#cb8558', '#d6a067', '#bd7452', '#dcb576', '#cf9266', '#e3c48c', '#c47a58', '#d9a96c', '#c58458', '#e5cd9c', '#b0664a', '#d8b280'].map(c => rgb(c));
const NEW = ['#c8a37e', '#b8795a', '#d5c3a4', '#a9654b', '#cdb08a', '#bf8f6c', '#d9cdb8', '#b5826a'].map(c => rgb(c));
const OFF = ['#c9cbc8', '#b9b2a6', '#aeb4b5', '#c6b9a4'].map(c => rgb(c));
const SHED = ['#cfc8ba', '#b9a48c', '#c2c2bd', '#a8785f'].map(c => rgb(c));
const STONE = rgb('#d8ccb4'), WHITE = [1, 1, 1];
const TERRA = rgb('#c98a63');
const BAY = [3.3, 3.8, 3.4, 3, 4, 3.8, 3.6];

// Stili dei palazzi comuni lungo la via: trama, passo delle finestre, altezza dei piani, tipo di portico, tinte
const STY = [
  { up: 'up0', bay: 3.3, fh: 3.9, arc: 'muro', pal: ['#c9744c', '#d98f5c', '#b9604a', '#dba25e', '#c4674a'] },
  { up: 'up1', bay: 3.8, fh: 4.3, arc: 'pietra', pal: ['#e2b766', '#dfc48a', '#d9a255', '#e6cfa0'] },
  { up: 'up7', bay: 3.5, fh: 4.1, arc: 'mattone', pal: ['#ffffff', '#f3ded0', '#ffe9da'] },
  { up: 'up8', bay: 3.6, fh: 4.4, arc: 'bugnato', pal: ['#e3d6bc', '#d8b9a2', '#cfc6b0', '#e4c3ae', '#d5cfbd'] },
  { up: 'up9', bay: 4.2, fh: 4.2, arc: 'colonne', pal: ['#d9a88a', '#e5cf9c', '#c98f72', '#d7c7a0'] },
].map(o => ({ ...o, pal: o.pal.map(c => rgb(c)) }));
// palazzi vicini mai uguali fra loro: lo stile si sceglie in ordine lungo la via, per lato
function dress(list, route) {
  const near = list.filter(b => b.d < 30 && b.t < 2 && !b.sp && b.h > 120).map(b => { const r = pairs(b.r), e = r.reduce((s, q) => s + q[0], 0) / r.length, n = r.reduce((s, q) => s + q[1], 0) / r.length, l = route.locate(e, n); return { b, s: l.s, k: l.lat > 0 ? 1 : 0 }; }).sort((a, b) => a.s - b.s), last = [[-1, -1], [-1, -1]], used = [-1, -1];
  for (const { b, s, k } of near) { const q = b.k ? (b.t ? [1, 3] : [0, 4]) : [0, 1, 2, 3, 4]; const pick = q.slice().sort((x, y) => rnd(s + x * 7, k) - rnd(s + y * 7, k)).find(x => !last[k].includes(x)) ?? q[0]; b.st = pick; last[k] = [last[k][1], pick]; if (!b.k) { const P = STY[pick].pal; let c = Math.floor(rnd(s, 5) * P.length); if (c + pick * 10 === used[k]) c = (c + 1) % P.length; used[k] = c + pick * 10; b.pc = P[c]; } }
}
export const lanterns = [];
const scaleC = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// Portico: arcata vera davanti, parete di fondo con le vetrine, soffitto in ombra
export function arcade(B, a, b, y0, top, col, { depth = 3.9, inside = true, stone = false, bays = 0, pier = .42, kind = '', rise: R = 0 } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dn = (b[1] - a[1]) / L, nx = dn, nn = -dx;
  const n = bays || Math.max(1, Math.round(L / (kind === 'bugnato' ? 4.4 : kind === 'colonne' ? 3.5 : 3.9))), w = L / n, col0 = kind === 'colonne', pw = bays ? pier : Math.min(col0 ? .26 : kind === 'bugnato' ? .55 : .42, w * .14), T = .55, half = w / 2 - pw, rise = R || (bays ? half : kind === 'bugnato' ? .7 : Math.min(half, 1.55)), ys = top - (bays ? .5 : 1) - rise, N = [nx, 0, -nn];
  const P = (u, y, d = 0) => [a[0] + dx * u - nx * d, y0 + y, -(a[1] + dn * u - nn * d)];
  const pl = B.plain, pc = kind === 'mattone' ? rgb('#b0664a') : stone ? STONE : col, dark = scaleC(col, .62), SEG = bays ? 12 : 7;
  for (let k = 0; k < n; k++) {
    const x = k * w, m = x + w / 2;
    for (const [u0, u1] of [[x, x + pw], [x + w - pw, x + w]]) pl.quad(P(u0, col0 ? ys : 0), P(u1, 0), P(u1, top), P(u0, top), 0, 0, .1, 1, col0 ? col : pc, N);
    // capitelli e basi in arenaria
    for (const [y, h] of [[0, .45], [ys - .28, .28]]) pl.box(...(() => { const q = P(x, 0, T / 2); return [q[0], y0 + y, -q[2]]; })(), pw * 2 + .1, h, T + .1, Math.atan2(dn, dx), STONE, .3);
    if (col0) { const q = P(x, 0, T / 2), e = [q[0], -q[2]]; pl.cyl(e[0], y0 + .45, e[1], .25, .21, ys - .73, 12, STONE, .3, false); if (k === n - 1) { const z = P(L, 0, T / 2); pl.cyl(z[0], y0, -z[2], .25, .21, ys, 12, STONE, .3, false); } }
    if (kind === 'bugnato') for (let y = .5; y < ys - .3; y += .42) pl.box(...(() => { const q = P(x, 0, T / 2); return [q[0], y0 + y, -q[2]]; })(), pw * 2 + (bays ? .16 : .07), .36, T + (bays ? .16 : .07), Math.atan2(dn, dx), pc, .3);
    if (kind === 'mattone') pl.box(...(() => { const q = P(x, 0, T / 2); return [q[0], y0 + ys * .5, -q[2]]; })(), pw * 2 + .05, .16, T + .05, Math.atan2(dn, dx), STONE, .3);
    if (kind && inside) { // lanterna e trave di ogni campata
      const q = P(m, 0, 1.9), e = q[0], g = -q[2], y = y0 + top - 1.25; pl.cyl(e, y + .42, g, .012, .012, .8, 4, rgb('#2c2a28'), .2, false); pl.cyl(e, y, g, .1, .15, .34, 6, rgb('#f6e3b4')); pl.cyl(e, y + .34, g, .18, .03, .12, 6, rgb('#2c2a28')); lanterns.push(e, y + .15, -g);
      const z = P(x, 0, depth / 2); pl.box(z[0], y0 + top - .5, -z[2], .24, .26, depth, Math.atan2(dn, dx), kind === 'muro' || kind === 'mattone' ? rgb('#6b4a34') : scaleC(rgb('#e9ddc4'), .75)); }
    let pu = m - half, py = ys;
    for (let s = 1; s <= SEG; s++) {
      const t = Math.PI * (1 - s / SEG), u = m + Math.cos(t) * half, y = ys + Math.sin(t) * rise;
      pl.quad(P(pu, py), P(u, y), P(u, top), P(pu, top), 0, 0, .1, .4, col, N);
      pl.quad(P(u, y), P(pu, py), P(pu, py, T), P(u, y, T), 0, 0, .1, .1, dark);
      pu = u; py = y;
    }
    if (!col0) pl.quad(P(x + pw, 0, T), P(x + pw, 0), P(x + pw, ys), P(x + pw, ys, T), 0, 0, .1, 1, scaleC(pc, .8));
    if (!col0) pl.quad(P(x + w - pw, 0), P(x + w - pw, 0, T), P(x + w - pw, ys, T), P(x + w - pw, ys), 0, 0, .1, 1, scaleC(pc, .8));
  }
  if (!inside) return;
  const u = Math.max(1, Math.round(L / 4.2)) / 4;
  (rnd(a[0], 8) < .55 ? B.shopAlt : B.shopOld).quad(P(0, 0, depth), P(L, 0, depth), P(L, top - .25, depth), P(0, top - .25, depth), rnd(a[0]) * 4 | 0, 0, (rnd(a[0]) * 4 | 0) + u, 1, scaleC(col, .8), N);
  pl.quad(P(0, top - .25, depth), P(L, top - .25, depth), P(L, top - .25, 0), P(0, top - .25, 0), 0, 0, L / 4, 1, scaleC(rgb('#e9ddc4'), .6), [0, -1, 0]);
}

export function buildCity(...a) { const g = cityParts(...a); let r; do r = g.next(); while (!r.done); return r.value; }
// un pezzo alla volta, così i tratti nuovi si costruiscono durante la corsa senza scatti
export function* cityParts(scene, data, route, M) {
  const chunks = new Map(), chunk = k => { if (!chunks.has(k)) { const o = {}; for (const m in M) o[m] = new Buf(); chunks.set(k, o); } return chunks.get(k); };
  // ai due capi del centro la distanza va misurata dal percorso intero
  for (const b of data.buildings) if (b.d > 24) { const q = pairs(b.r), l = route.locate(...q[0]); if (l.s > 3120 || l.s < 60) b.d = Math.min(b.d, ...q.map(v => Math.abs(route.locate(...v).lat))); }
  dress(data.buildings, route); const fronts = [], sides = []; // facciate sulla strada, per le insegne, e fianchi lunghi sulle traverse
  let count = 0;
  for (const b of data.buildings) {
    if (++count % 6 === 0) yield;
    const ring = pairs(b.r), m = ring.length; let ce = 0, cn = 0; for (const q of ring) { ce += q[0] / m; cn += q[1] / m; }
    const loc = route.locate(ce, cn), B = chunk(Math.floor(loc.s / 200) + (b.d > 70 ? 100 : 0)), h = b.h / 10, near = b.d < 45 || (ce > -130 && ce < 140 && cn > -200 && cn < 90);
    const y0 = b.d < 22 ? groundAt(route, ...(() => { const q = route.at(loc.s, Math.sign(loc.lat) * 9); return [q.e, q.n]; })()) : 0, H = h + y0;
    let area = 0; for (let i = 0; i < m; i++) { const a = ring[i], q = ring[(i + 1) % m]; area += (a[0] * q[1] - q[0] * a[1]) / 2; }
    const t = b.t, tower = area < 110 && h > 24 && cn < 1040 && Math.abs(ce) < 600;
    const pal = tower ? [WHITE] : t === 2 ? NEW : t === 3 ? OFF : t === 4 ? SHED : t === 6 ? [WHITE] : OLD, S = STY[b.st], col = b.k ? rgb(b.k) : b.pc || pal[b.c % pal.length], gcol = t === 6 ? TERRA : b.st === 2 ? rgb('#bb7252') : col, band = 0, low = b.sp === 'terrazza';
    if (tower) { towerBlock(B, ring, h, ce, cn, b); continue; }
    if (b.sp === 'majani') { majani(B, ring, H); continue; }
    const up = S ? B[S.up] : B['up' + t], bay = S ? S.bay : BAY[t], old = t === 0 || t === 1 || t === 5 || t === 6;
    const G = b.g, ph = b.sp && tiled(b.sp) ? b.f || b.sp : null, gh = G ? G[0] : low ? h - .2 : h < 7 ? 0 : old ? (b.p ? 5.3 : 4.6) : 4.1, fh = S ? S.fh : old ? (t === 1 || t === 6 ? 4.3 : 3.9) : t === 3 ? 3.5 : 3.15, corn = ph && topped(ph) ? .2 : h > 7 ? (old ? .9 : .5) : .2;
    if (b.sp === 'accursio') { for (let i = 0; i < m; i++) { const a = ring[i], q = ring[(i + 1) % m], L = Math.hypot(q[0] - a[0], q[1] - a[1]), nb = b.b[i] / 10; if (L < .3 || nb >= h - .3) continue; if (nb > 0 || L < 4) B.plain.quad([a[0], nb + y0, -a[1]], [q[0], nb + y0, -q[1]], [q[0], H, -q[1]], [a[0], H, -a[1]], 0, 0, L / 4, 1, rgb('#8a6650')); else accursio(B, a, q, H, y0, b.q); } B.roof.flat(ring, [], H, WHITE, .4); continue; }
    const floors = Math.max(1, Math.round((h - gh - corn - band) / fh)), yTop = H - corn;
    for (let i = 0; i < m; i++) {
      const a = ring[i], q = ring[(i + 1) % m], L = Math.hypot(q[0] - a[0], q[1] - a[1]); if (L < .05) continue;
      const nb = b.b[i] / 10; if (nb >= h - .3) continue;
      const dx = (q[0] - a[0]) / L, dn = (q[1] - a[1]) / L, nx = dn, nn = -dx, N = [nx, 0, -nn];
      const P = (u, y, d = 0) => [a[0] + dx * u + nx * d, y, -(a[1] + dn * u + nn * d)];
      const wall = (buf, u0, u1, y, yy, U0, V0, U1, V1, c = col) => buf.quad(P(u0, y), P(u1, y), P(u1, yy), P(u0, yy), U0, V0, U1, V1, c, N);
      if (nb > 0) { wall(B.plain, 0, L, nb + y0, H, 0, nb / 4, L / 4, H / 4, scaleC(col, .88)); continue; }
      const bays = Math.round(L / bay), U = Math.floor(rnd(ce, i) * 4) / 4;
      if (bays < 1) { wall(B.plain, 0, L, 0, H, 0, 0, L / 4, H / 4); continue; }
      const port = b.p && b.p[i];
      if (b.sp && frontOf(b.sp, B, a, q, H, route, y0)) continue;
      if (gh) {
        if (port && G) arcade(B, a, q, y0, gh, rgb(G[1]), { bays: Math.max(1, Math.round(L / G[2])), pier: G[3] === 'colonne' ? .3 : G[3] === 'pilastri' ? .5 : G[2] * .11, kind: G[3], stone: G[3] === 'pietra', rise: G[3] === 'pilastri' ? .01 : 0 });
        else if (port) { arcade(B, a, q, y0, gh, gcol, { stone: S ? S.arc === 'pietra' || S.arc === 'bugnato' : t === 1 || t === 6, kind: S?.arc || '' }); }
        else {
          // chi svolta l'angolo trova il portico aperto anche di lato
          const pr = b.p && b.p[(i + m - 1) % m], nx2 = b.p && b.p[(i + 1) % m], D = 3.9; let s0 = 0, s1 = L;
          const A = u => [a[0] + dx * u, a[1] + dn * u];
          if (pr && L > D + 1) { arcade(B, A(0), A(D), y0, gh, G ? rgb(G[1]) : gcol, { inside: false }); s0 = D; }
          if (nx2 && L > s0 + D + 1) { arcade(B, A(L - D), A(L), y0, gh, G ? rgb(G[1]) : gcol, { inside: false }); s1 = L - D; }
          const k = Math.max(1, Math.round((s1 - s0) / 4.2)) / 4;
          if (near) wall(old ? (rnd(ce, i + 8) < .5 ? B.shopAlt : B.shopOld) : B.shopNew, s0, s1, y0, y0 + gh, U, 0, U + k, 1, gcol); else wall(up, s0, s1, y0, y0 + gh, U, 0, U + (s1 - s0) / bay / 4, .5);
          if (y0 > .1) wall(B.plain, 0, L, 0, y0, 0, 0, L / 4, 1, STONE);
        }
      }
      if (b.d < 24) { const mid = P(L / 2, 0); const f = route.locate(mid[0], -mid[2]); if (Math.abs(f.lat) < 60) (Math.abs(f.lat) < 24 ? fronts : sides).push({ b, h: yTop, fl: floors, bays, U, s: f.s, lat: f.lat, a, dx, dn, L, nx, nn, y: y0 + gh, port, y0, i, kind: S?.arc || '', gc: port && G ? rgb(G[1]) : gcol }); }
      if (low) { if (L > 6) terrace(B.plain, new Face(a, q), H); continue; }
      if (band) wall(B.plain, 0, L, yTop - band, yTop, 0, 0, L / 4, .5);
      if (ph && L > 2.5) tileFront(port ? ph : Array.isArray(ph) ? ph[0][0] : ph, a, q, y0 + gh, yTop); else wall(up, 0, L, y0 + gh, yTop - band, U, gh ? 0 : 0, U + bays / 4, floors / 2);
      if (b.sp) upperFront(b.sp, scene, B, a, q, y0 + gh, yTop, route);
      if (b.d < 60 && h > 7) { // cornicione e marcapiano
        const e = old ? .5 : .18, c1 = old ? scaleC(STONE, .95) : scaleC(col, .9);
        const strip = (y, hh, e) => { B.plain.quad(P(-e * .5, y, e), P(L + e * .5, y, e), P(L + e * .5, y + hh, e), P(-e * .5, y + hh, e), 0, 0, L / 4, .1, c1, N); B.plain.quad(P(0, y, 0), P(L, y, 0), P(L, y, e), P(0, y, e), 0, 0, L / 4, .1, scaleC(c1, .5), [0, -1, 0]); B.plain.quad(P(-e * .5, y + hh, e), P(L + e * .5, y + hh, e), P(L, y + hh, 0), P(0, y + hh, 0), 0, 0, L / 4, .1, c1, [0, 1, 0]); };
        strip(yTop, corn, e); if (gh) strip(y0 + gh - .12, .24, .12);
        if (S && b.d < 24) { // dettagli che cambiano da un palazzo all'altro
          const r = Math.atan2(dn, dx), ob = (u, y, d, w, hh, dd, c) => { const z = P(u, y, d); B.plain.box(z[0], y, -z[2], w, hh, dd, r, c); };
          if (b.st === 0) for (let u = .4; u < L; u += .75) ob(u, yTop + .5, .5, .13, .17, 1, rgb('#6b4a34')); // gronda in legno
          if (b.st === 1 || b.st === 3) for (let u = .35; u < L; u += .6) ob(u, yTop + .1, .2, .22, .34, .4, c1); // mensole del cornicione
          ob(.18, y0 + .2, .09, .11, yTop - y0, .11, rgb('#7d4b35')); // pluviale
          for (let f = 0; f < floors; f++) for (let k = 0; k < bays; k++) { const q = rnd(ce + k * 3.1, f * 7 + i); if (q > .1 || b.st === 3) continue; const u = (k + .5) * L / bays, y = y0 + gh + (f + .2) * (yTop - y0 - gh) / floors; ob(u, y, .17, 1.15, .2, .26, rgb('#8a4b34')); for (let j = -2; j <= 2; j++) { ob(u + j * .22, y + .16, .19, .2, .2 + .1 * rnd(j, k), .22, rgb(['#55703f', '#64804a'][j & 1])); ob(u + j * .22, y + .33, .22, .11, .1, .14, rgb(['#c2303a', '#d65a7a', '#e9e2d6', '#d98324'][Math.floor(q * 40) % 4])); } } // gerani
          if (rnd(ce, 41) < .2 && L > 12 && loc.s > 1900) { const u = L * .5, y = y0 + gh + 1.1, cs = ['#1f7a45', '#f1efe8', '#b8242c'].map(c => rgb(c)); for (const o of [-.5, .5]) { const a0 = P(u + o, y, .1), a1 = P(u + o * 2.4, y + 1.25, 1.35); const V = (t, d) => [a0[0] + (a1[0] - a0[0]) * t, a0[1] + (a1[1] - a0[1]) * t - d, a0[2] + (a1[2] - a0[2]) * t]; for (let k = 0; k < 3; k++) { const q = [V(1, k * .36), V(.4, k * .36), V(.4, k * .36 + .36), V(1, k * .36 + .36)], c = o < 0 ? cs[k] : rgb('#8f1d2c'); B.plain.quad(...q, 0, 0, .1, .1, c); B.plain.quad(q[1], q[0], q[3], q[2], 0, 0, .1, .1, c); } } } // bandiere
        }
        // balconi dei condomini
        if (t === 2 && !ph && b.d < 32 && L > 9) for (let f = 1; f < floors; f++) for (let k = 1; k < bays; k += 3) {
          const y = y0 + gh + f * (yTop - y0 - gh) / floors, c = P((k + .5) * L / bays, y, .6); B.plain.box(c[0], y - .1, -c[2], L / bays * 1.5, .16, 1.2, Math.atan2(dn, dx), STONE); B.plain.box(...(() => { const g = P((k + .5) * L / bays, y, 1.17); return [g[0], y, -g[2]]; })(), L / bays * 1.5, .95, .05, Math.atan2(dn, dx), scaleC(col, .8));
        }
        // balconcini nobili
        if (old && !ph && b.d < 22 && L > 10 && rnd(ce, i + 5) > .45) { const k = (bays >> 1) + .5, g = P(k * L / bays, 0, .5); B.plain.box(g[0], y0 + gh + .1, -g[2], 2.6, .2, 1, Math.atan2(dn, dx), STONE); for (let r = -5; r <= 5; r++) { const z = P(k * L / bays + r * .24, 0, .95); B.plain.box(z[0], y0 + gh + .3, -z[2], .04, .85, .04, 0, rgb('#2c2a28')); } B.plain.box(...(() => { const z = P(k * L / bays, 0, .95); return [z[0], y0 + gh + 1.12, -z[2]]; })(), 2.6, .06, .08, Math.atan2(dn, dx), rgb('#2c2a28')); }
      } else wall(B.plain, 0, L, yTop, H, 0, 0, L / 4, .2, STONE);
    }
    const tile = old || t === 2, rb = tile ? B.roof : B.plain, rc = tile ? WHITE : rgb('#8d8a84');
    const holes = (b.o || []).map(pairs);
    if (b.i && !holes.length) {
      const ins = b.i.map(pairs), nr = ring.length, z = b.z / 10;
      rb.flat(ring, ins, 0, rc, .4, k => k < nr ? H : H + z);
      for (const q of ins) rb.flat(q, [], H + z, rc, .4);
      if (near && old) for (let k = 0; k < 2 + area / 250 && k < 6; k++) { const q = ring[(k * 3 + b.c) % m], u = .35 + .4 * rnd(k, b.c), e = q[0] + (ce - q[0]) * u, n = q[1] + (cn - q[1]) * u; B.plain.box(e, H, n, .9, z * .8 + 1.3, .7, rnd(k) * 3, scaleC(col, .8)); B.roof.box(e, H + z * .8 + 1.3, n, 1.15, .15, .95, rnd(k) * 3, WHITE); }
    } else rb.flat(ring, holes, H, rc, .4);
  }
  yield; // quinta lontana
  const F = { up0: new Buf(), up2: new Buf(), roof: new Buf() };
  for (const r of data.far) {
    const ring = pairs(r.slice(3)), h = r[0] / 10, o = r[2] === 0 || r[2] === 1 || r[2] === 5, buf = o ? F.up0 : F.up2, col = (o ? OLD : NEW)[r[1] % 8];
    for (let i = 0; i < ring.length; i++) { const a = ring[i], q = ring[(i + 1) % ring.length], L = Math.hypot(q[0] - a[0], q[1] - a[1]); buf.quad([a[0], 0, -a[1]], [q[0], 0, -q[1]], [q[0], h, -q[1]], [a[0], h, -a[1]], 0, 0, Math.max(1, Math.round(L / 3.4)) / 4, Math.round(h / 3.6) / 2, col); }
    F.roof.flat(ring, [], h, [1, 1, 1], .2);
  }
  for (const k in F) { const m = F[k].mesh(M[k], { cast: false, receive: false }); if (m) { m.frustumCulled = false; scene.add(m); } }

  signs(scene, data.furniture.shops, fronts); for (const m of facadeMeshes) if (!m.parent) scene.add(m);
  return { chunks, fronts, sides, flush() { for (const [k, c] of chunks) for (const n in c) { const m = c[n].mesh(M[n], { cast: k < 100 }); if (m) scene.add(m); } } };
}

// Torri medievali: cortina di mattoni, feritoie, beccatelli e merli
export function towerBlock(B, ring, h, e, n, b) {
  const br = B.brick, c = [1, 1, 1];
  br.prism(ring, 0, h, c, .3);
  const grown = k => ring.map(q => [e + (q[0] - e) * k, n + (q[1] - n) * k]);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], q = ring[(i + 1) % ring.length], L = Math.hypot(q[0] - a[0], q[1] - a[1]), r = Math.atan2(q[1] - a[1], q[0] - a[0]); if (L < 2.5) continue;
    const at = (u, d) => [a[0] + Math.cos(r) * u + Math.sin(r) * d, a[1] + Math.sin(r) * u - Math.cos(r) * d];
    for (let y = 9; y < h - 5; y += 9) { const p = at(L / 2, 0); B.plain.box(p[0], y, p[1], .7, 1.6, .12, r, rgb('#2c211b')); }
    for (let u = .5; u < L; u += 1.7) { const p = at(u, .1); br.box(p[0], h, p[1], .95, 1.5, .5, r, c); }
  }
  if (h > 55) { const k = Math.sqrt(2) * 3.6; B.roof.cyl(e, h, n, k, 0, 9, 4, [1, 1, 1], .4, false); }
  br.prism(grown(1.06), h - .9, h, c, .3);
}

function signs(scene, shops, fronts) {
  let last = {}, count = 0;
  for (const [name, s, side] of shops) {
    if (count > 110) break;
    const f = fronts.filter(f => Math.sign(f.lat) === side && Math.abs(f.s - s) < f.L / 2 + 3 && f.L > 5).sort((a, b) => Math.abs(a.lat) - Math.abs(b.lat))[0]; if (!f) continue;
    if (s - (last[side] ?? -99) < 6.5) continue; last[side] = s;
    const u = Math.max(2.6, Math.min(f.L - 2.6, f.L / 2 + (s - f.s) * (side > 0 ? -1 : 1))), d = f.port ? -3.72 : .14, k = Math.floor(rnd(s) * 5), w = Math.min(4, 1.3 + name.length * .2);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, .62), new THREE.MeshStandardMaterial({ map: label(name, { bg: ['#22282b', '#7a2a22', '#efe6d2', '#24413a', '#2b3552'][k], fg: k === 2 ? '#3a2a20' : '#fff6e4', w: 64 * w | 0, h: 40, font: '600 27px "Barlow Condensed","Arial Narrow",sans-serif', pad: 6 }), roughness: .7 }));
    m.material.emissive.set('#fff'); m.material.emissiveMap = m.material.map; m.material.emissiveIntensity = .12; signMats.push(m.material);
    m.position.set(f.a[0] + f.dx * u + f.nx * d, f.y0 + 3.55, -(f.a[1] + f.dn * u + f.nn * d)); m.rotation.y = Math.atan2(f.nx, -f.nn); scene.add(m); signMeshes.push(m); count++;
  }
}
export const signMats = [], signMeshes = [];

// Nastro lungo una linea, spostato di off metri a sinistra
export const strip = (buf, pts, off, w, y, sc = .25) => { let u = 0; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / L, n = (b[0] - a[0]) / L; const Q = (p, o) => [p[0] + x * o, y(p), -(p[1] + n * o)]; buf.quad(Q(a, off - w / 2), Q(b, off - w / 2), Q(b, off + w / 2), Q(a, off + w / 2), u * sc, 0, (u + L) * sc, w * sc, [1, 1, 1], [0, 1, 0]); u += L; } };
export const kerbOf = (kerb, rs) => { for (const r of rs) for (let i = 0; i < r.length; i++) { const a = r[i], q = r[(i + 1) % r.length], L = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1, x = (q[1] - a[1]) / L * .22, n = -(q[0] - a[0]) / L * .22; kerb.quad([a[0], 0, -a[1]], [a[0] + x, 0, -(a[1] + n)], [q[0] + x, 0, -(q[1] + n)], [q[0], 0, -q[1]], 0, 0, .1, L / 4, [1, 1, 1], [0, 1, 0]); } };
export const zebra = (zb, x, y, a) => { const r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); for (let k = -3; k <= 3; k++) { const P = (u, v) => [x + u * c - v * s, 0, -(y + u * s + v * c)]; zb.quad(P(-1.6, k - .25), P(1.6, k - .25), P(1.6, k + .25), P(-1.6, k + .25), 0, 0, 1, 1, [1, 1, 1], [0, 1, 0]); } };
// scambi e raccordi: solo dove non coincidono con i due binari di corsa
export function spurs(tracks, route, back, rail) {
  for (const t of tracks) {
    const raw = pairs(t), p = []; for (let i = 0; i < raw.length - 1; i++) { const L = Math.hypot(raw[i + 1][0] - raw[i][0], raw[i + 1][1] - raw[i][1]), n = Math.max(1, Math.ceil(L / 4)); for (let k = 0; k < n; k++) p.push([raw[i][0] + (raw[i + 1][0] - raw[i][0]) * k / n, raw[i][1] + (raw[i + 1][1] - raw[i][1]) * k / n]); } p.push(raw[raw.length - 1]);
    let run = []; for (const q of p) { if (Math.abs(route.locate(...q).lat) > .9 && Math.abs(back.locate(...q).lat) > .9) run.push(q); else { if (run.length > 2) rail(run); run = []; } } if (run.length > 2) rail(run);
  }
}

export function railBuf([bed, gr, st], p, route) { const y = q => groundAt(route, q[0], q[1]); strip(bed, p, 0, 2.7, y, .25); for (const o of [-.72, .72]) { strip(st, p, o + Math.sign(o) * .04, .075, y); strip(gr, p, o - Math.sign(o) * .03, .06, y); } }

// Suolo: strati complanari disegnati in ordine, senza scrivere la profondità
export function buildGround(scene, data, route, back) {
  const mats = {}, mat = (kind, rough = .95) => mats[kind] ??= new THREE.MeshStandardMaterial({ map: groundTexture(kind), roughness: rough, depthWrite: false });
  let order = -50;
  const add = (buf, m) => { const q = buf.mesh(m, { cast: false }); if (!q) return; q.renderOrder = order++; q.frustumCulled = false; scene.add(q); return q; };
  const W = [1, 1, 1], base = new Buf(); base.quad([-10000, 0, 10000], [10000, 0, 10000], [10000, 0, -10000], [-10000, 0, -10000], -2500, -2500, 2500, 2500, W, [0, 1, 0]); add(base, mat('walk')).renderOrder = -90; // i tratti esterni stanno fra -80 e -60

  const band = (s0, s1, lanes, sc) => { const b = new Buf(), gap = s => { const p = route.at(s), q = back.at(back.locate(p.e, p.n).s); return Math.hypot(q.e - p.e, q.n - p.n); }, Q = (s, l) => { const p = route.at(s, l); return [p.e, 0, -p.n]; }; for (let s = s0; s < s1; s += 4) { const z = Math.min(s1, s + 4), g = gap(s), h = gap(z); for (const [f0, f1] of lanes) b.quad(Q(s, f0(g)), Q(z, f0(h)), Q(z, f1(h)), Q(s, f1(g)), s * sc, f0(g) * sc, z * sc, f1(h) * sc, W, [0, 1, 0]); } return b; };
  const kerb = new Buf();
  for (const [kind, sc] of [['ballast', .2], ['grass', .15], ['stone', .22], ['road', .12], ['cycle', .3]]) {
    const b = new Buf();
    for (const g of data.ground) if (g.k === kind) { const rs = g.r.map(pairs); b.flat(rs[0], rs.slice(1), 0, W, sc);
      if (kind === 'road') kerbOf(kerb, rs); }
    add(b, mat(kind));
    // via dell'Indipendenza, dalle foto del Comune: bolognini ad archi ai lati dei binari fino alla Cattedrale, poi basoli. Via Ugo Bassi è tutta a lastre
    if (kind === 'stone') add(band(1996, 2772, [[() => -5, () => -1.3], [g => g + 1.3, g => g + 5]], .2), mat('bolognini'));
    if (kind === 'road') add(band(2990, 3352, [[() => -3.4, g => g + 3.4]], .22), mat('stone'));
  }
  const paint = new THREE.MeshStandardMaterial({ color: '#cfcdc4', roughness: .8, depthWrite: false }), stoneLine = new THREE.MeshStandardMaterial({ color: '#b9b3a8', roughness: .9, depthWrite: false, side: THREE.DoubleSide });
  add(kerb, stoneLine);
  const fur = data.furniture;
  // scalo ferroviario
  const sl = new Buf(), rl = new Buf(), zero = () => 0;
  for (const r of fur.rails) { const p = pairs(r); strip(sl, p, 0, 2.5, zero, .4); strip(rl, p, .75, .12, zero); strip(rl, p, -.75, .12, zero); }
  const steel = new THREE.MeshStandardMaterial({ color: '#a7a9aa', roughness: .28, metalness: .75, depthWrite: false }), groove = new THREE.MeshStandardMaterial({ color: '#2d2b29', roughness: 1, depthWrite: false });
  add(sl, new THREE.MeshStandardMaterial({ color: '#5d544c', map: mat('ballast').map, roughness: 1, depthWrite: false })); add(rl, steel);
  // strisce pedonali
  const zb = new Buf(); for (const [x, y, a] of fur.zebra) if (groundAt(route, x / 10, y / 10) < .05) zebra(zb, x / 10, y / 10, a);
  add(zb, paint);
  // ponte di via Matteotti
  const deck = new Buf(), lanes = new Buf(), side = new Buf(), line = new Buf(), D = BRIDGE, s0 = D.s - D.half, s1 = D.s + D.half;
  for (let s = s0; s < s1; s += 4) {
    const y0 = hump(s), y1 = hump(s + 4), Q = (t, l, y) => { const p = route.at(t, l); return [p.e, y, -p.n]; };
    const rib = (b, l0, l1, sc) => b.quad(Q(s, l0, y0), Q(s + 4, l0, y1), Q(s + 4, l1, y1), Q(s, l1, y0), s * sc, l0 * sc, (s + 4) * sc, l1 * sc, W, [0, 1, 0]);
    rib(deck, D.right, D.left, .25); rib(lanes, -8.4, -1.7, .12); rib(lanes, 5.2, 11, .12);
    if (s % 8 < 4) rib(line, 8, 8.12, 1);
    const c = rgb('#b98a6c'); for (const l of [D.right, D.left]) { const p = Q(s, l, -.1), q = Q(s + 4, l, -.1), a = Q(s, l, y0 - .05), b = Q(s + 4, l, y1 - .05); l < 0 ? side.quad(p, q, b, a, 0, 0, 1, y0 / 4, c) : side.quad(q, p, a, b, 0, 0, 1, y0 / 4, c); }
  }
  add(deck, mat('walk')); add(lanes, mat('road')); add(line, paint);
  add(band(1996, 2230, [[() => 1.2, g => g - 1.2]], .25), mat('bed')); add(band(2340, 2930, [[() => 1.2, g => g - 1.2]], .25), mat('bed')); // sede unica di lastre fra i due binari
  // binari del tram, a pezzi da mezzo chilometro
  const rails = list => { const B = [new Buf(), new Buf(), new Buf()]; for (const p of list) railBuf(B, p, route); add(B[0], mat('bed')); add(B[1], groove); add(B[2], steel); };
  const own = []; spurs(fur.tracks, route, back, p => own.push(p)); rails(own); const first = order; order += 3;
  for (const r of [back, route]) for (let i = 0; i < r.p.length - 1; i += 250) { const B = [new Buf(), new Buf(), new Buf()]; railBuf(B, r.p.slice(i, i + 251), route); B.forEach((b, k) => { const q = b.mesh([mat('bed'), groove, steel][k], { cast: false }); q.renderOrder = first + k; scene.add(q); }); }
  // dopo gli strati dipinti, il ponte scrive la sua profondità così copre ciò che passa sotto
  const only = deck.mesh(new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 8 }), { cast: false }); only.renderOrder = order++; scene.add(only);
  return { side, mats, mat, steel, groove, paint, stoneLine };
}
