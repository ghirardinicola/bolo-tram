// Monumenti modellati a mano sulle piante reali.
import * as THREE from 'three';
import { Buf, rgb, pairs } from './geo.js';
import { towerBlock } from './city.js';
import { label } from './textures.js';
const W = [1, 1, 1], MARBLE = rgb('#e6dccb'), PINK = rgb('#d3a593'), SAND = rgb('#d9c9a8'), DARK = rgb('#2a221d'), GREY = rgb('#9c968c');

// Sistema locale di una facciata: u lungo il muro, y quota, d verso l'esterno
export class Face {
  constructor(a, b) { this.a = a; this.L = Math.hypot(b[0] - a[0], b[1] - a[1]); this.dx = (b[0] - a[0]) / this.L; this.dn = (b[1] - a[1]) / this.L; this.r = Math.atan2(this.dn, this.dx); this.N = [this.dn, 0, this.dx]; }
  p(u, y, d = 0) { return [this.a[0] + this.dx * u + this.dn * d, y, -(this.a[1] + this.dn * u - this.dx * d)]; }
  box(B, u, y, d, w, h, t, c, sc = .25) { const q = this.p(u, 0, d); B.box(q[0], y, -q[2], w, h, t, this.r, c, sc); }
  rect(B, u0, y0, u1, y1, d, c, sc = .25) { B.quad(this.p(u0, y0, d), this.p(u1, y0, d), this.p(u1, y1, d), this.p(u0, y1, d), u0 * sc, y0 * sc, u1 * sc, y1 * sc, c, this.N); }
  // sagoma piena qualsiasi, in coordinate (u,y)
  shape(B, pts, d, c, sc = .25) { const V = pts.map(p => new THREE.Vector2(...p)); for (const t of THREE.ShapeUtils.triangulateShape(V, [])) { const k = t.map(i => B.v(...this.p(pts[i][0], pts[i][1], d), ...this.N, pts[i][0] * sc, pts[i][1] * sc, c)); B.i.push(...k); } }
  arch(B, u, y, w, h, d, c, pointed = false, sc = .25) { // luce ad arco
    const r = w / 2, pts = [[u - r, y], [u + r, y]], ys = y + h - (pointed ? r * 1.35 : r);
    for (let k = 0; k <= 10; k++) { const t = k / 10; if (pointed) { const z = t < .5 ? t * 2 : 2 - t * 2; pts.push([u + (t < .5 ? 1 : -1) * r * (1 - z * z * .55 - z * .45), ys + r * 1.35 * Math.sin(z * Math.PI / 2)]); } else pts.push([u + Math.cos(t * Math.PI) * r, ys + Math.sin(t * Math.PI) * r]); }
    const k = pts.map(q => B.v(...this.p(q[0], q[1], d), ...this.N, q[0] * sc, q[1] * sc, c)); for (let i = 1; i < k.length - 1; i++) B.i.push(k[0], k[i], k[i + 1]); // convesso: basta un ventaglio
  }
  ring(B, u, y, r0, r1, d, c, seg = 20) { for (let k = 0; k < seg; k++) { const a = k / seg * 6.2832, b = (k + 1) / seg * 6.2832, P = (t, r) => this.p(u + Math.cos(t) * r, y + Math.sin(t) * r, d); B.quad(P(a, r0), P(a, r1), P(b, r1), P(b, r0), 0, 0, 1, 1, c, this.N); } }
  merlons(B, y, c, sc, swallow = true, step = 2.2) { const n = Math.floor(this.L / step); for (let k = 0; k < n; k++) { const u = (k + .5) * this.L / n; this.box(B, u, y, -.3, 1.15, 1.1, .6, c, sc); if (swallow) { this.box(B, u - .4, y + 1.1, -.3, .36, .6, .6, c, sc); this.box(B, u + .4, y + 1.1, -.3, .36, .6, .6, c, sc); } } }
}
const faces = ring => ring.map((a, i) => new Face(a, ring[(i + 1) % ring.length]));
const gable = (B, ring4, h, rise, c, sc = .4) => { // tetto a capanna su quadrilatero, colmo lungo il lato 1-2
  const [a, b, q, d] = ring4, m1 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], m2 = [(q[0] + d[0]) / 2, (q[1] + d[1]) / 2], P = (p, y) => [p[0], y, -p[1]];
  const up = (i, j, k, l) => { const n = (j[2] - i[2]) * (l[0] - i[0]) - (j[0] - i[0]) * (l[2] - i[2]); n > 0 ? B.quad(i, j, k, l, 0, 0, 20, 4, c) : B.quad(j, i, l, k, 0, 0, 20, 4, c); };
  up(P(b, h), P(q, h), P(m2, h + rise), P(m1, h + rise)); up(P(d, h), P(a, h), P(m1, h + rise), P(m2, h + rise));
};

export function buildLandmarks(scene, route, lm, M) {
  const P = new Buf(), K = new Buf(), R = new Buf(), G5 = new Buf(), G0 = new Buf(), G1 = new Buf(), br = new Buf();
  const ring = n => pairs(lm[n][0]), B = { brick: K, plain: P, roof: R };

  // ---- San Petronio: marmo in basso, mattone nudo in alto
  {
    const all = ring('Basilica di San Petronio'); K.prism(all, 0, 17, W, .3, false); P.flat(all, [], 17, GREY);
    const F = new Face([75.3, -118.2], [14.9, -106.5]), L = F.L; // faccia verso la piazza (nord)
    const back = (u, d) => { const q = F.p(u, 0, -d); return [q[0], -q[2]]; };
    const body = (u0, u1, h, len, rise) => { const r = [back(u0, .6), back(u0, len), back(u1, len), back(u1, .6)]; const rr = [r[3], r[0], r[1], r[2]]; K.prism(rr, 0, h, W, .3, false); gable(R, rr, h, rise, W); };
    body(L / 2 - 12, L / 2 + 12, 43, 118, 4.5); body(L / 2 - 21, L / 2 - 12, 28, 118, 2); body(L / 2 + 12, L / 2 + 21, 28, 118, 2);
    const S = [[0, 0], [L, 0], [L, 21], [L - 9, 24], [L - 9, 33], [L / 2 + 12.5, 38], [L / 2 + 12.5, 44.5], [L / 2, 51], [L / 2 - 12.5, 44.5], [L / 2 - 12.5, 38], [9, 33], [9, 24], [0, 21]];
    F.shape(K, S, .2, rgb('#e2bfa6'), .3);
    for (let i = 2; i < S.length; i++) { const a = S[i], b = S[(i + 1) % S.length]; P.quad(F.p(a[0], a[1], .5), F.p(b[0], b[1], .5), F.p(b[0], b[1], -.8), F.p(a[0], a[1], -.8), 0, 0, 1, 1, SAND); }
    // ricorsi e buche della facciata incompiuta
    for (let y = 21; y < 47; y += 2.6) { const half = y < 24 ? L / 2 - (y - 21) * 3 : y < 33 ? L / 2 - 9 : y < 38 ? L / 2 - 9 - (y - 33) * 1.75 : y < 44 ? 12.5 : 12.5 - (y - 44.5) * 1.95; if (half > 2) { F.box(K, L / 2, y, .3, half * 2 - .6, .22, .5, rgb('#d5a98c'), .3); } }
    for (const u of [9, L / 2 - 12.5, L / 2 + 12.5, L - 9]) F.box(K, u, 16, .5, 1.7, (u === 9 || u === L - 9 ? 33 : 44) - 16, .9, rgb('#dcb59b'), .3);
    // zoccolo marmoreo bianco e rosato a riquadri
    F.rect(P, 0, 0, L, 15.5, .55, MARBLE); F.box(P, L / 2, 15.3, .6, L, .8, .8, MARBLE); F.box(P, L / 2, 0, 1, L + 1, 1.2, 1.4, GREY);
    for (let u = 2; u < L; u += 4) for (const y of [2, 6.4, 10.8]) { F.rect(P, u - 1.3, y, u + 1.3, y + 3.6, .62, PINK); F.rect(P, u - .9, y + .4, u + .9, y + 3.2, .66, MARBLE); }
    for (const [u, w, h] of [[L / 2, 6.6, 12.2], [L / 2 - 17, 4.6, 9], [L / 2 + 17, 4.6, 9]]) {
      F.shape(P, [[u - w * .95, 1.2], [u + w * .95, 1.2], [u + w * .95, h + 1.5], [u, h + w * 1.15 + 1.5], [u - w * .95, h + 1.5]], .9, MARBLE);
      F.arch(P, u, 1.2, w * 1.35, h + 1, 1, PINK, false); F.arch(P, u, 1.2, w * 1.12, h, 1.06, MARBLE); F.arch(P, u, 1.2, w * .9, h - 1, 1.12, rgb('#5a4636')); F.rect(P, u - w * .45, 1.2, u + w * .45, h * .62, 1.2, DARK);
    }
    for (let k = 0; k < 6; k++) F.box(P, L / 2, 0, 2 + k * .6, L - 2, 1.2 - k * .2, .6, SAND); // gradinata
  }

  // ---- Palazzo d'Accursio con la Torre dell'Orologio
  {
    const acc = ring("Palazzo d'Accursio").map(q => q[0] > -24 ? [q[0] - 1.2, q[1]] : q), H = 21;
    // filo di facciata sulla piazza: dalla torre al Nettuno
    const body = [[-24.2, -57.3], [-21.1, -58], [-11.6, -3], [-10.6, 4.1], [-24, 6.8], [-33, -44]];
    K.prism(body, 0, H, W, .3, false); R.flat(body, [], H - .6, W, .4);
    { const s = [[-33, -80], [-25.6, -82], [-21.1, -58], [-29, -56.5]]; K.prism(s, 0, 15, W, .3, false); R.flat(s, [], 14.6, W, .4); const f = new Face(s[1], s[2]); f.merlons(K, 15, W, .3); f.box(P, f.L / 2, 7.4, .1, f.L, .35, .5, SAND); for (let k = 0; k < 4; k++) { const u = (k + .5) * f.L / 4; f.arch(P, u, 0, 3.4, 5.6, .1, DARK); f.arch(P, u, 8.4, 2.2, 4.4, .1, SAND, true); f.arch(P, u, 8.6, 1.7, 3.8, .16, DARK, true); } }
    K.prism(acc, 0, 15, W, .3, false); R.flat(acc, [], 15, W, .4);
    for (const f of [new Face(body[1], body[2]), new Face(body[2], body[3]), new Face(body[3], body[4])]) {
      f.rect(K, 0, 0, f.L, 3.2, .35, rgb('#d8b79d'), .3); f.box(P, f.L / 2, 7.4, .1, f.L, .35, .5, SAND); f.box(K, f.L / 2, H - 1.4, .2, f.L, 1.4, .7, W, .3); f.merlons(K, H, W, .3);
      const n = Math.round(f.L / 6.2);
      for (let k = 0; k < n; k++) { const u = (k + .5) * f.L / n; f.arch(P, u, 9, 3, 6.4, .12, rgb('#b06b4c'), true); f.arch(P, u, 9, 2.4, 5.6, .18, DARK, true); f.box(P, u, 9, .2, .16, 4.2, .16, MARBLE); f.box(P, u, 8.7, .25, 3.2, .3, .5, SAND); if (f.L > 20) { f.rect(P, u - .8, 2.6, u + .8, 5.2, .4, DARK); f.box(P, u, 17, .1, 1, 1.3, .1, DARK); } }
    }
    const fa = new Face(body[1], body[2]), u = 29; // portale dell'Alessi con Gregorio XIII
    fa.box(P, u, 0, .9, 9, 9.6, 1.8, MARBLE); fa.arch(P, u, 0, 4.2, 7.2, 1.85, DARK); for (const k of [-3.6, 3.6]) fa.box(P, u + k, 0, 2, .9, 8.4, .8, SAND); fa.box(P, u, 9.6, 1, 10, .7, 2.4, MARBLE); fa.box(P, u, 10.3, .9, 5.4, 7, 1.4, MARBLE); fa.arch(P, u, 10.8, 3.2, 5.6, 1.65, rgb('#7c6a58')); fa.shape(P, [[u - 3.4, 17.3], [u + 3.4, 17.3], [u, 19.6]], 1.6, MARBLE);
    { const q = fa.p(u, 0, 1.5), bz = rgb('#3d4a3f'); br.cyl(q[0], 10.9, -q[2], 1.1, .5, 2.7, 10, bz); br.cyl(q[0], 13.6, -q[2], .32, .25, .6, 8, bz); }
    // torre dell'orologio
    const t = ring("Torre dell'Orologio"), c = t.reduce((s, q) => [s[0] + q[0] / 4, s[1] + q[1] / 4], [0, 0]); K.prism(t, 0, 30, W, .3, false);
    for (const f of faces(t)) { f.box(P, f.L / 2, 29.6, .2, f.L + .8, .7, .9, SAND); f.box(P, f.L / 2, 21, .1, f.L, .4, .5, SAND); f.ring(P, f.L / 2, 25.4, 0, 2.7, .25, MARBLE, 28); f.ring(P, f.L / 2, 25.4, 2.5, 2.9, .3, rgb('#4b3a2c'), 28); for (let k = 0; k < 12; k++) { const a = k / 6 * Math.PI, q = f.p(f.L / 2 + Math.cos(a) * 2.1, 25.4 + Math.sin(a) * 2.1 - .15, .32); P.box(q[0], q[1], -q[2], .22, .34, .06, f.r, DARK); } f.shape(P, [[f.L / 2 - .1, 25.4], [f.L / 2 + .1, 25.4], [f.L / 2 + .95, 26.8]], .36, DARK); f.shape(P, [[f.L / 2 - .1, 25.4], [f.L / 2 + .1, 25.4], [f.L / 2 - .7, 23.5]], .36, DARK); }
    const s = t.map(q => [c[0] + (q[0] - c[0]) * .66, c[1] + (q[1] - c[1]) * .66]); K.prism(s, 30, 37, W, .3); for (const f of faces(s)) { f.arch(P, f.L / 2, 31.4, 2.3, 4.6, .1, DARK); f.box(P, f.L / 2, 36.7, .1, f.L + .5, .5, .7, SAND); }
    P.lathe(c[0], 37.2, c[1], [[2.6, 0], [2.5, 1.2], [1.9, 2.4], [1, 3.2], [.9, 4.6], [1.1, 4.7], [.5, 5.6], [.05, 7.4]], 12, rgb('#7e8f86'));
  }

  // ---- Re Enzo e Podestà
  {
    const r = ring('Palazzo Re Enzo'), H = 20; K.prism(r, 0, H, W, .3); // cortile trascurabile dalla strada
    for (const f of faces(r)) { if (f.L < 7) continue; f.merlons(K, H, W, .3); f.box(K, f.L / 2, H - 1, .15, f.L, .9, .5, W, .3); f.rect(P, 0, 0, f.L, 2.2, .1, SAND);
      const n = Math.round(f.L / 5.8); for (let k = 0; k < n; k++) { const u = (k + .5) * f.L / n; f.arch(P, u, 2.2, 2.9, 4.6, .12, rgb('#4a3a2e'), true); f.arch(P, u, 9, 3.3, 5.6, .1, rgb('#c48663'), false); for (const z of [-.95, 0, .95]) f.arch(P, u + z, 9.3, .72, 3.6, .16, DARK, true); for (const z of [-.48, .48]) f.box(P, u + z, 9.3, .16, .14, 2.9, .14, MARBLE); f.box(P, u, 16, .05, .9, 1.3, .12, DARK); } }
    const p = ring('Salone della Podestà'); K.prism(p, 0, 23, rgb('#f0d9c4'), .3); R.flat(p, [], 23.05, W, .4);
    for (const f of faces(p)) { if (f.L < 12) continue; const n = f.L > 40 ? 9 : 4;
      f.rect(P, 0, 0, f.L, 9, .12, SAND); for (let k = 0; k < n; k++) { const u = (k + .5) * f.L / n, w = f.L / n; f.arch(P, u, 0, w * .66, 8, .2, DARK); f.box(P, u - w / 2, 0, .35, w * .22, 21, .6, SAND); f.arch(P, u, 11.5, w * .5, 7.4, .2, MARBLE); f.arch(P, u, 11.7, w * .38, 6.7, .26, DARK); for (let y = .4; y < 8; y += 1) f.box(P, u - w / 2, y, .42, w * .26, .5, .7, SAND); } f.box(P, f.L / 2, 9, .4, f.L, .9, 1, MARBLE); f.box(P, f.L / 2, 21.4, .5, f.L + .6, 1.2, 1.4, MARBLE); }
    const t = ring("Torre dell'Arengo"); K.prism(t, 0, 36, W, .3); for (const f of faces(t)) { f.arch(P, f.L / 2, 26.5, 4, 7.4, .1, DARK); f.box(P, f.L / 2, 25.6, .2, f.L + .5, .5, .8, SAND); f.box(P, f.L / 2, 35.4, .2, f.L + .5, .8, .9, SAND); f.merlons(K, 36, W, .3, true, 1.9); }
    const l = ring('Torre Lambertini'); towerBlock(B, l, 26, (l[0][0] + l[2][0]) / 2, (l[0][1] + l[2][1]) / 2, {});
    const nt = ring('Palazzo dei Notai'); K.prism(nt, 0, 17, W, .3); for (const f of faces(nt)) { if (f.L < 8) continue; f.merlons(K, 17, W, .3); const n = Math.round(f.L / 5); for (let k = 0; k < n; k++) { const u = (k + .5) * f.L / n; f.arch(P, u, 0, 2.6, 4.8, .1, DARK); f.arch(P, u, 8, 2.8, 5.4, .1, SAND, true); for (const z of [-.6, .6]) f.arch(P, u + z, 8.3, .9, 4, .16, DARK, true); } }
  }

  neptune(scene, P, br);

  // ---- Cattedrale di San Pietro
  {
    const c = ring('Cattedrale di San Pietro'); K.prism(c, 0, 24, W, .3, false); P.flat(c, [], 24, GREY);
    const F = new Face([31.9, 191.8], [22, 141.6]), L = F.L; const m = L / 2;
    const q = (u, d) => { const z = F.p(u, 0, -d); return [z[0], -z[2]]; };
    K.prism([q(m - 12.5, .5), q(m + 12.5, .5), q(m + 12.5, 62), q(m - 12.5, 62)], 20, 38, W, .3, false);
    gable(R, [q(m - 12.5, 0), q(m + 12.5, 0), q(m + 12.5, 62), q(m - 12.5, 62)], 38, 5, W);
    const bk = rgb('#f2cfb6');
    F.shape(K, [[1, 0], [L - 1, 0], [L - 1, 21], [m + 13, 23], [m + 13, 37], [m, 43], [m - 13, 37], [m - 13, 23], [1, 21]], .5, bk, .3);
    for (const u of [2.2, m - 13, m - 6.6, m + 6.6, m + 13, L - 2.2]) { F.box(P, u, 1.4, .8, 1.9, 18, .7, MARBLE); F.box(P, u, 18.6, .9, 2.4, 1.2, 1, SAND); }
    F.box(P, m, 0, .9, L, 1.4, 1, GREY); F.box(P, m, 20, 1, L, 1.5, 1.8, MARBLE); for (const u of [m - 12, m - 6.2, m + 6.2, m + 12]) F.box(P, u, 21.5, .8, 1.6, 13.6, .6, MARBLE);
    F.box(P, m, 35.4, 1, 28, 1.3, 1.8, MARBLE); F.shape(P, [[m - 14, 36.7], [m + 14, 36.7], [m, 43.4]], 1.1, MARBLE); F.shape(P, [[m - 11.4, 37.3], [m + 11.4, 37.3], [m, 42.4]], 1.2, rgb('#d9a688'));
    F.arch(P, m, 23.4, 6, 10, .75, MARBLE); F.arch(P, m, 24, 4.6, 8.8, .9, DARK);
    for (const [u, w, h] of [[m, 5, 9.5], [m - 16.5, 3.2, 6.4], [m + 16.5, 3.2, 6.4]]) { F.box(P, u, 0, 1, w * 1.7, h + 1.6, 1.1, MARBLE); F.shape(P, [[u - w, h + 1.6], [u + w, h + 1.6], [u, h + 1.6 + w * .5]], 1.5, MARBLE); F.rect(P, u - w / 2, 0, u + w / 2, h, 1.62, rgb('#4b3626')); }
    for (const s of [-1, 1]) { const z = F.p(m + s * 20, 0, .3); P.lathe(z[0], 21.5, -z[2], [[.5, 0], [.5, 1], [.9, 1.6], [.2, 3], [.05, 3.4]], 8, MARBLE); }
    for (let k = 0; k < 4; k++) F.box(P, m, 0, 2 + k * .5, L - 6, .8 - k * .2, .5, SAND);
  }

  // ---- Sacro Cuore: mattoni e cupola
  {
    const c = ring('Chiesa del Sacro Cuore di Gesù'), e = c.reduce((s, q) => s + q[0], 0) / c.length, n = c.reduce((s, q) => s + q[1], 0) / c.length; K.prism(c, 0, 17, W, .3); K.cyl(e, 17, n, 12.5, 12.5, 13, 8, W, .3); P.cyl(e, 29.6, n, 13, 13, .8, 8, SAND);
    for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * 6.2832; P.box(e + Math.cos(a) * 11.6, 20, n + Math.sin(a) * 11.6, .5, 6.5, 3, a, DARK); }
    const d = []; for (let k = 0; k <= 9; k++) { const a = k / 9 * 1.45; d.push([12.3 * Math.cos(a), 30.2 + 12.5 * Math.sin(a)]); } P.lathe(e, 0, n, d, 24, rgb('#8d9c93')); P.lathe(e, 42.4, n, [[1.6, 0], [1.6, 3.4], [2, 3.5], [.1, 6]], 10, MARBLE);
    for (const f of faces(c)) if (f.L > 5) { f.box(P, f.L / 2, 16.3, .1, f.L, .8, .6, SAND); f.arch(P, f.L / 2, 5, 2.4, 7, .08, DARK); }
  }

  // ---- Porta Galliera
  {
    const g = ring('Porta Galliera'); K.prism(g, 0, 15, W, .3); for (const f of faces(g)) { f.merlons(K, 15, W, .3); f.box(P, f.L / 2, 14, .2, f.L + .4, .7, .8, SAND); f.box(P, f.L / 2, 0, .2, f.L, 1, .6, SAND); f.arch(P, f.L / 2, 0, 6.2, 9.6, .25, SAND); f.arch(P, f.L / 2, 0, 4.9, 8.6, .35, DARK); for (const z of [-4.3, 4.3]) f.box(P, f.L / 2 + z, 0, .5, 1.1, 11, .8, SAND); f.box(P, f.L / 2, 11, .5, 10.4, .8, 1.2, SAND); f.box(P, f.L / 2, 11.8, .4, 3, 2.2, .6, MARBLE); }
  }

  K.prism(ring('Castello di Galliera'), 0, 3.2, W, .3); // ruderi del castello papale

  // ---- Montagnola: terrapieno e scalinata del Pincio
  {
    const hill = pairs(lm.Montagnola[0]); for (const f of faces(hill)) f.rect(K, 0, 0, f.L, 5.5, 0, rgb('#dcc0aa'), .3);
    G0.flat(hill, [], 5.5, W, .15);
    const f = new Face([262, 1046], [209, 1005]), L = f.L, H = 9.5; // prospetto verso piazza XX Settembre
    f.box(P, L / 2, 0, -3, L, H, 6, MARBLE); for (let k = 0; k < 13; k++) { const u = (k + .5) * L / 13, big = k === 6; f.arch(P, u, big ? 0 : 1, big ? 3.6 : 2.7, big ? 8 : 6.4, .06, big ? rgb('#55605a') : DARK); f.box(P, u - L / 26, 0, .25, .9, H - .8, .6, SAND); }
    f.box(P, L / 2, H - .8, .3, L + .6, .7, 1, MARBLE);
    for (let u = .3; u < L; u += .75) { const q = f.p(u, 0, .1); P.cyl(q[0], H, -q[2], .13, .13, .85, 5, MARBLE, .25, false); } f.box(P, L / 2, H + .85, .1, L, .2, .5, MARBLE);
    for (const s of [-1, 1]) for (let k = 0; k < 22; k++) f.box(P, L / 2 + s * (5 + k * .95), 0, 3.4, .96, .42 * (22 - k) * .95, 3.6, SAND); // due rampe
    for (const s of [-1, 1]) { f.box(P, L / 2 + s * 15, 0, 5.3, 21, 1.3, .35, MARBLE); }
    for (const u of [1, L / 2 - 5, L / 2 + 5, L - 1]) { const q = f.p(u, 0, .2); P.lathe(q[0], H, -q[2], [[.5, 0], [.5, 1.4], [.12, 1.6], [.1, 5]], 8, rgb('#3b4540')); P.lathe(q[0], H + 5, -q[2], [[.1, 0], [.34, .3], [.3, .8], [.05, 1]], 8, rgb('#f6ecd0')); }
    const q = f.p(L / 2, 0, 6.5); P.lathe(q[0], 0, -q[2], [[5, 0], [5, .7], [4.5, .7], [4.4, .45]], 20, SAND); br.cyl(q[0], .4, -q[2], 1.3, .5, 2.4, 9, rgb('#8b8f85'));
  }

  // ---- rampa balaustrata del Pincio lungo via dell'Indipendenza, con i lampioni a tre globi
  {
    const a = [201, 1007], b = [173.2, 868.5], f = new Face(a, b), L = f.L, top = u => Math.max(.15, 5.5 * Math.min(1, (L - u) / 92)), D = 5.2, st = rgb('#c9b99c'), n = 46, w = L / n, iron = rgb('#3b4540'), Q = (u, y, d) => f.p(u, y, d);
    for (let k = 0; k < n; k++) { const u = k * w, v = u + w, h = top(u), g = top(v); P.quad(Q(u, 0, 0), Q(v, 0, 0), Q(v, g, 0), Q(u, h, 0), u / 4, 0, v / 4, h / 4, st); P.quad(Q(v, 0, -D), Q(u, 0, -D), Q(u, h, -D), Q(v, g, -D), 0, 0, w / 4, h / 4, st); P.quad(Q(u, h, 0), Q(v, g, 0), Q(v, g, -D), Q(u, h, -D), 0, 0, w / 4, D / 4, GREY);
      if (h > 2.2) { f.arch(P, u + w / 2, .3, w * .6, h - 1.1, .05, rgb('#7d7060')); }
      for (const d of [.05, -D]) { P.quad(Q(u, h + .85, d + .18), Q(v, g + .85, d + .18), Q(v, g + 1.02, d + .18), Q(u, h + 1.02, d + .18), 0, 0, 1, .1, MARBLE); P.quad(Q(v, g + .85, d - .18), Q(u, h + .85, d - .18), Q(u, h + 1.02, d - .18), Q(v, g + 1.02, d - .18), 0, 0, 1, .1, MARBLE); P.quad(Q(u, h + 1.02, d + .18), Q(v, g + 1.02, d + .18), Q(v, g + 1.02, d - .18), Q(u, h + 1.02, d - .18), 0, 0, 1, .1, MARBLE);
        for (let i = 0; i < 6; i++) { const q = Q(u + (i + .5) * w / 6, 0, d); P.cyl(q[0], h + (g - h) * (i + .5) / 6, -q[2], .11, .11, .88, 5, MARBLE, .25, false); } if (k % 4 === 0) f.box(P, u, h - .2, d, .7, 1.45, .6, MARBLE); }
      if (k % 8 === 4) { const q = Q(u, 0, .05), y = h + 1.2; P.lathe(q[0], y, -q[2], [[.28, 0], [.3, .3], [.1, .6], [.08, 2.5]], 8, iron); for (const [o, z] of [[-.55, 2.1], [.55, 2.1], [0, 2.6]]) { const r = Q(u + o, 0, .05); P.lathe(r[0], y + z, -r[2], [[.08, 0], [.27, .18], [.27, .4], [.06, .6]], 8, rgb('#f6ecd0')); if (o) f.box(P, u + o / 2, y + 2, .05, .55, .07, .07, iron); } } }
    P.quad(Q(0, 0, -D), Q(0, 0, 0), Q(0, 5.5, 0), Q(0, 5.5, -D), 0, 0, 1, 1, st);
  }

  // ---- Garibaldi a cavallo
  {
    const e = 131.5, n = 614, r = 1.36, bz = rgb('#46493b'); P.box(e, 0, n, 5.4, .5, 3.6, r, GREY); P.box(e, .5, n, 4, 3.6, 2.2, r, MARBLE); P.box(e, 4.1, n, 4.4, .35, 2.6, r, SAND);
    const c = Math.cos(r), s = Math.sin(r), at = (u, v) => [e + u * c - v * s, n + u * s + v * c], add = (u, y, v, r0, r1, h) => { const q = at(u, v); br.cyl(q[0], y, q[1], r0, r1, h, 8, bz); };
    { const q = at(0, 0); br.box(q[0], 5.9, q[1], 2.3, .95, .8, r, bz); } for (const u of [-.9, .9]) for (const v of [-.25, .25]) add(u, 4.45, v, .12, .17, 1.6); add(1.25, 6.4, 0, .32, .22, 1.2); { const q = at(1.7, 0); br.box(q[0], 7.3, q[1], .95, .35, .32, r, bz); } add(-1.2, 5.3, 0, .1, .14, 1.3);
    add(0, 6.8, 0, .34, .3, 1.1); add(0, 7.9, 0, .2, .17, .45); add(0, 8.3, 0, .24, .2, .16); for (const v of [-.45, .45]) add(.15, 5.7, v, .12, .16, 1.2);
  }

  // ---- Le Due Torri, inclinate come le vere
  {
    const lean = (e, n, w, h, de, dn, crown) => { const q = (k, y) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [e + de * y / h + a * k / 2, y, -(n + dn * y / h + b * k / 2)]), lv = [0, h * .5, h], ws = [w, w * .9, w * .8]; for (let k = 0; k < 2; k++) { const a = q(ws[k], lv[k]), b = q(ws[k + 1], lv[k + 1]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; K.quad(a[i], a[j], b[j], b[i], 0, lv[k] * .3, w * .3, lv[k + 1] * .3, W); } } const t = q(w * .8, h); K.quad(...t, 0, 0, 2, 2, W, [0, 1, 0]); return [e + de, n + dn, w * .8]; };
    const a = ring('Asinelli'); K.prism(a, 0, 8, rgb('#e6c6ac'), .3); for (const f of faces(a)) { f.merlons(K, 8, W, .3); for (let u = 2; u < f.L - 1; u += 3.4) f.arch(P, u + .6, 0, 2.3, 5, .1, DARK); }
    const t = lean(332, -11, 8.6, 88, -2, -.9); K.box(t[0], 86, t[1], t[2] + 1.6, 2.4, t[2] + 1.6, 0, W, .3); K.box(t[0], 88, t[1], 4.8, 7, 4.8, 0, W, .3); P.lathe(t[0], 95, t[1], [[2.6, 0], [2.2, 1.6], [.8, 2.4], [.05, 4]], 10, rgb('#7f8f86'));
    lean(333, 7, 7.6, 48, 2.9, 1.6);
  }

  // ---- Stazione Centrale: il fronte con l'orologio fermo alle 10:25
  {
    const r = ring('Bologna Centrale'); G1.prism(r, 0, 15, rgb('#d9a47c'), .066, false); P.flat(r, [], 15, GREY);
    const fs = faces(r).filter(f => f.L > 25 && f.N[2] > 0); for (const f of fs) { f.box(P, f.L / 2, 14, .3, f.L + 1, 1.2, 1.2, MARBLE); for (let k = 0; k < 5; k++) { f.arch(P, (k + .5) * f.L / 5, 0, 4.4, 9.4, .1, MARBLE); f.arch(P, (k + .5) * f.L / 5, 0, 3.5, 8.6, .2, DARK); } f.ring(P, f.L / 2, 17.2, 0, 1.7, .5, MARBLE, 24); f.box(P, f.L / 2, 15, .1, 6, 4.6, .6, SAND); f.shape(P, [[f.L / 2, 17.1], [f.L / 2 + .1, 17.3], [f.L / 2 - .9, 17.9]], .56, DARK); f.shape(P, [[f.L / 2 - .08, 17.2], [f.L / 2 + .08, 17.2], [f.L / 2 + .7, 16]], .56, DARK); }
  }

  const bronze = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .6 });
  for (const [b, m] of [[P, M.plain], [K, M.brick], [R, M.roof], [G1, M.up1], [br, bronze]]) { const q = b.mesh(m); if (q) scene.add(q); }
  const grass = G0.mesh(new THREE.MeshStandardMaterial({ color: '#6b8049', roughness: 1 })); scene.add(grass);
}

// Fontana del Nettuno (Giambologna, 1566)
function neptune(scene, P, br) {
  const e = 5, n = -4, IST = rgb('#ddd2bd'), bz = rgb('#39443a');
  for (let k = 0; k < 3; k++) P.cyl(e, k * .17, n, 7.2 - k * .55, 7.2 - k * .55, .17, 8, IST);
  P.lathe(e, .5, n, [[4.9, 0], [5.1, .15], [4.9, .95], [5.15, 1.1], [4.7, 1.1], [4.6, .8]], 8, IST); // vasca
  P.cyl(e, 1, n, 4.6, 4.6, .32, 24, rgb('#5f7f80'));
  P.box(e, .5, n, 3.4, 2.3, 3.4, .2, IST); P.box(e, 2.8, n, 4, .3, 4, .2, IST); P.box(e, 3.1, n, 2.2, 1.9, 2.2, .2, IST); P.box(e, 5, n, 2.8, .28, 2.8, .2, IST); P.box(e, 5.28, n, 1.5, .55, 1.5, .2, IST);
  for (let k = 0; k < 4; k++) { const a = .2 + Math.PI / 4 + k * Math.PI / 2, x = e + Math.cos(a) * 2.35, y = n + Math.sin(a) * 2.35; // sirene sui delfini
    br.cyl(x, 1.4, y, .62, .3, 1, 9, bz); br.cyl(x - Math.cos(a) * .25, 2.3, y - Math.sin(a) * .25, .3, .22, .7, 8, bz); br.cyl(x - Math.cos(a) * .25, 3, y - Math.sin(a) * .25, .16, .13, .3, 8, bz);
    const px = e + Math.cos(a) * 1.35, py = n + Math.sin(a) * 1.35; br.cyl(px, 5.2, py, .24, .2, .6, 7, bz); br.cyl(px, 5.8, py, .15, .12, .28, 7, bz); } // putti
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#3c473d', roughness: .38, metalness: .65 });
  const limb = (a, b, r0, r1) => { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), L = D.length(), q = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, L, 10), m); q.position.copy(A).addScaledVector(D, .5); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()); g.add(q); for (const [p, r] of [[a, r0], [b, r1]]) { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), m); s.position.set(...p); g.add(s); } };
  const ball = (p, r, sy = 1) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); s.position.set(...p); s.scale.y = sy; g.add(s); };
  // contrapposto: peso sulla gamba destra, braccio sinistro teso a placare le acque
  limb([.18, .08, 0], [.2, .85, .05], .1, .14); limb([.2, .85, .05], [.15, 1.65, 0], .15, .2); limb([-.32, .22, .22], [-.26, .95, .26], .1, .14); limb([-.26, .95, .26], [-.12, 1.65, 0], .15, .2); ball([-.3, .1, .3], .15); ball([.2, .05, .1], .13);
  limb([0, 1.7, 0], [.03, 2.2, .02], .27, .25); limb([.03, 2.2, .02], [0, 2.68, .02], .28, .34); limb([-.3, 2.82, 0], [.3, 2.78, .02], .17, .17);
  limb([-.34, 2.82, 0], [-.85, 2.62, .25], .13, .11); limb([-.85, 2.62, .25], [-1.3, 2.8, .55], .1, .07); ball([-1.38, 2.82, .6], .09);
  limb([.36, 2.78, 0], [.62, 2.3, -.12], .13, .11); limb([.62, 2.3, -.12], [.55, 1.85, .2], .1, .07);
  limb([0, 2.85, .03], [-.05, 3.05, .06], .12, .11); ball([-.07, 3.24, .08], .19, 1.2); ball([-.08, 3.1, .2], .13, 1.3); ball([-.05, 3.34, .02], .2, .8);
  limb([.56, .3, .3], [.56, 3.3, .12], .035, .035); for (const z of [-.17, 0, .17]) limb([.56 + z, 3.3, .12], [.56 + z, 3.75, .09], .03, .012); limb([.38, 3.3, .12], [.74, 3.3, .12], .03, .03);
  g.position.set(e, 5.83, -n); g.rotation.y = Math.PI * .12; g.traverse(o => { o.castShadow = true; }); scene.add(g);
  // zampilli
  const jm = new THREE.PointsMaterial({ color: '#eef6f6', size: .07, transparent: true, opacity: .75 }), pos = []; for (let k = 0; k < 4; k++) for (let i = 0; i < 60; i++) { const a = .2 + Math.PI / 4 + k * Math.PI / 2, t = i / 60; pos.push(e + Math.cos(a) * (2.6 + 1.7 * t), 2.2 + 1.1 * t - 2.1 * t * t, -(n + Math.sin(a) * (2.6 + 1.7 * t))); } const jg = new THREE.BufferGeometry(); jg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); scene.add(new THREE.Points(jg, jm));
}
