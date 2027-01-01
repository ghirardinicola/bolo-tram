// Prospetti di via dell'Indipendenza ricostruiti da descrizioni pubblicate (fonti nel README), non da rilievi.
// Numero e forma degli elementi citati dalle fonti sono rispettati; proporzioni e tinte non documentate sono stimate.
import * as THREE from 'three';
import { rgb } from './geo.js';
import { Face } from './landmarks.js';
import { arcade } from './city.js';
import { label } from './textures.js';

const SAND = rgb('#dccaa6'), COTTO = rgb('#c98562'), DARK = rgb('#2b2420'), IRON = rgb('#2c302e'), CREAM = rgb('#eadfc8'), GLASS = rgb('#56666c'), W = [1, 1, 1];
const extra = []; // insegne e fregi: piccole mesh con texture propria
export const facadeMeshes = extra;
const plane = (f, u, y, d, w, h, tx) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx, roughness: .85 })), q = f.p(u, y, d); m.position.set(...q); m.rotation.y = Math.atan2(f.N[0], f.N[2]); m.receiveShadow = true; extra.push(m); };
const onStreet = (f, route, max = 18) => { const m = f.p(f.L / 2, 0), l = route.locate(m[0], -m[2]), r = route.heading(l.s); return Math.abs(l.lat) < max && Math.abs(Math.cos(r - f.r)) > .9; };

function figure(P, f, u, y, h, c, { wings = false, lean = 0 } = {}) {
  const q = f.p(u, 0, .1), k = h / 3, x = q[0], n = -q[2], at = d => [x + f.dx * d, n + f.dn * d];
  P.cyl(x, y, n, .42 * k, .28 * k, 1.5 * k, 8, c); P.cyl(x, y + 1.45 * k, n, .3 * k, .24 * k, .8 * k, 8, c); P.lathe(x, y + 2.25 * k, n, [[.08 * k, 0], [.19 * k, .15 * k], [.18 * k, .4 * k], [.03 * k, .6 * k]], 8, c);
  for (const s of [-1, 1]) { const a = at(s * .42 * k); P.cyl(a[0], y + 1.2 * k, a[1], .09 * k, .1 * k, .9 * k, 6, c); }
  if (wings) for (const s of [-1, 1]) f.shape(P, s > 0 ? [[u + .2 * k, y + 1.5 * k], [u + 1.5 * k, y + 1.9 * k], [u + 1.7 * k, y + 3.2 * k], [u + .2 * k, y + 2.2 * k]] : [[u - 1.7 * k, y + 3.2 * k], [u - 1.5 * k, y + 1.9 * k], [u - .2 * k, y + 1.5 * k], [u - .2 * k, y + 2.2 * k]], .05, c);
  if (lean) { const a = at(lean * .9 * k); P.box(a[0], y, a[1], 1.3 * k, .8 * k, .8 * k, f.r, c); }
}
const cornice = (P, f, y, h, d, c = SAND) => { f.box(P, f.L / 2, y, d / 2, f.L + d, h, d, c); P.quad(f.p(0, y, 0), f.p(f.L, y, 0), f.p(f.L, y, d), f.p(0, y, d), 0, 0, 1, 1, c.map(v => v * .5), [0, -1, 0]); };

// Prospetto intero, sostituisce portico e piani superiori. Restituisce true se ha disegnato il lato.
export function frontOf(kind, B, a, b, H, route) {
  const f = new Face(a, b), P = B.plain; if (kind !== 'arena' && kind !== 'benedetto') return false; if (f.L < 12 || !onStreet(f, route)) return false;
  const L = f.L, m = L / 2;
  if (kind === 'arena') { // Gaetano Rubbi 1888: tre grandi arcate su colonne binate corinzie, iscrizione, fastigio con Apollo
    const top = 10.2; arcade(B, a, b, 0, top, COTTO, { bays: 3, pier: .85, depth: 4.4, stone: true });
    for (let k = 0; k <= 3; k++) for (const o of [-.48, .48]) { const u = Math.max(.5, Math.min(L - .5, k * L / 3 + o)), q = f.p(u, 0, .55); P.box(q[0], 0, -q[2], .95, .9, .95, f.r, SAND); P.cyl(q[0], .9, -q[2], .36, .3, 7.6, 12, SAND); P.lathe(q[0], 8.5, -q[2], [[.3, 0], [.36, .12], [.33, .3], [.52, .85]], 10, SAND); P.box(q[0], 9.35, -q[2], 1.05, .22, 1.05, f.r, SAND); }
    cornice(P, f, 9.57, .7, 1.25); f.rect(P, 0, top, L, H, 0, COTTO); f.rect(P, .8, 10.9, L - .8, 13.2, .08, SAND); cornice(P, f, 10.25, .35, 1.4); cornice(P, f, H - 1, 1, 1.3);
    plane(f, m, 12.05, .16, L - 3, 1.35, label('LUOGO DATO AGLI SPETTACOLI DIURNI', { bg: '#dccaa6', fg: '#4b2f22', w: 1536, h: 128, font: '600 84px "Times New Roman",serif' }));
    for (const s of [-1, 1]) f.box(P, m + s * (L / 2 - 1), H, .2, 1.6, 1.3, 1, SAND); f.box(P, m, H, .1, 9, 1, 1.2, SAND); f.box(P, m, H + 1, .1, 3, .8, 1.1, SAND);
    figure(P, f, m, H + 1.8, 3.6, SAND, { wings: true }); figure(P, f, m - 2.9, H + 1, 2.5, SAND, { lean: -1 }); figure(P, f, m + 2.9, H + 1, 2.5, SAND, { lean: 1 });
    for (const s of [-1, 1]) { const q = f.p(m + s * (L / 2 - 1), 0, .2); P.lathe(q[0], H + 1.3, -q[2], [[.3, 0], [.5, .5], [.3, .95], [.05, 1.5]], 8, SAND); }
    return true;
  }
  // San Benedetto: prospetto in mattoni del 1889 con portico voltato
  H += 4.4; const K = B.brick, top = 7; arcade(B, a, b, 0, top, rgb('#c88f6c'), { bays: 3, pier: .55, depth: 4.2, stone: true }); cornice(P, f, top, .6, .7);
  f.shape(K, [[0, top + .6], [L, top + .6], [L, 12.6], [m + 4.6, 14], [m + 4.6, H], [m, H + 2.9], [m - 4.6, H], [m - 4.6, 14], [0, 12.6]], .02, W, .3);
  for (const u of [.7, m - 4.1, m + 4.1, L - .7]) f.box(P, u, top + .6, .12, .9, (Math.abs(u - m) > 5 ? 12.4 : H - .4) - top - .6, .3, SAND);
  for (const s of [-1, 1]) P.quad(f.p(m, H + 3.1, .5), f.p(m, H + 3.1, -.4), f.p(m + s * 5, H + .1, -.4), f.p(m + s * 5, H + .1, .5), 0, 0, 1, 1, SAND);
  f.box(P, m, H - .5, .3, 9.8, .55, .6, SAND); f.arch(P, m, top + 2, 3.4, 5.4, .1, SAND); f.arch(P, m, top + 2.4, 2.5, 4.6, .16, DARK);
  const q = f.p(m, 0, 0); P.box(q[0], H + 3, -q[2], .14, 1.7, .14, 0, IRON); P.box(q[0], H + 3.9, -q[2], .8, .14, .14, f.r, IRON); return true;
}

// Aggiunte ai piani superiori di edifici altrimenti ordinari
export function upperFront(kind, scene, B, a, b, y0, y1, route) {
  const f = new Face(a, b), P = B.plain, L = f.L, m = L / 2; if (L < 10) return;
  if (kind === 'stagni') { // fascia dipinta di Sezanne: PAX e GLORIA sulla via, FORTITUDO e VICTORIA su via Rizzoli
    const street = onStreet(f, route, 16); if (!street && f.N[2] < .7) return; plane(f, m, y1 - .95, .06, L - .4, 1.7, frieze(street ? ['PAX', 'GLORIA'] : ['FORTITUDO', 'VICTORIA'], L / 1.7)); return;
  }
  if (!onStreet(f, route)) return;
  if (kind === 'majestic') { plane(f, m, y0 + .35, .16, 9, .62, label('GRAND HOTEL MAJESTIC', { bg: '#2c2420', fg: '#e8cf93', w: 1024, h: 72, font: '600 50px "Times New Roman",serif' })); for (let k = -2; k <= 2; k++) { const q = f.p(m + k * 3.2, 0, .5); P.box(q[0], y0 + .75, -q[2], 2.2, .14, .9, f.r, SAND); for (let r = -4; r <= 4; r++) { const z = f.p(m + k * 3.2 + r * .25, 0, .9); P.box(z[0], y0 + .9, -z[2], .04, .8, .04, 0, IRON); } f.box(P, m + k * 3.2, y0 + 1.66, .9, 2.2, .06, .07, IRON); } }
  if (kind === 'maccaferri') { // eclettico di Muggia: lesene, cartiglio sul portone, coronamento
    const n = Math.max(3, Math.round(L / 7)); for (let k = 0; k <= n; k++) f.box(P, Math.max(.5, Math.min(L - .5, k * L / n)), y0, .12, .8, y1 - y0, .28, SAND);
    f.box(P, m, y0 - .9, .35, 3, 1.9, .5, SAND); f.arch(P, m, y0 - .7, 1.5, 1.5, .64, COTTO); f.box(P, m, y1, .2, 8, 2, .8, SAND); f.shape(P, [[m - 4.3, y1 + 2], [m + 4.3, y1 + 2], [m, y1 + 3.5]], .62, SAND);
  }
}

function frieze(words, ratio) {
  const h = 160, w = Math.round(h * ratio), c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d'); g.fillStyle = '#c9a25a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7b3a2a'; g.lineWidth = 7; g.strokeRect(4, 4, w - 8, h - 8);
  for (let x = 26; x < w; x += 46) { g.fillStyle = '#5f7350'; g.beginPath(); g.ellipse(x, 82 + Math.sin(x) * 26, 17, 8, x, 0, 7); g.fill(); g.fillStyle = '#a84a38'; g.beginPath(); g.arc(x + 20, 82 - Math.sin(x) * 26, 8, 0, 7); g.fill(); }
  words.forEach((t, i) => { const x = w * (i + .5) / words.length; g.fillStyle = '#efe0b8'; g.fillRect(x - w * .17, 28, w * .34, 104); g.fillStyle = '#6a2c20'; g.font = '700 62px "Times New Roman",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, 84, w * .3); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// Palazzina Majani (Augusto Sezanne, 1908): sala curva sporgente su colonnine, terrazza con ringhiera, ultimo piano vetrato
export function majani(B, ring, H) {
  const P = B.plain, body = [...ring.slice(0, 4), ...ring.slice(11)], bow = ring.slice(3, 12); P.prism(body, 0, 8.7, CREAM, .25);
  const front = new Face([-1.5, 126.9], [1.1, 136.4]); // filo della facciata dietro la sala curva
  front.rect(P, .6, .3, front.L - .6, 3.9, .12, GLASS); for (let k = 0; k <= 4; k++) front.box(P, .6 + k * (front.L - 1.2) / 4, 0, .2, .18, 4, .2, IRON);
  P.prism(bow, 4.3, 8.7, CREAM, .25); P.flat(bow.slice().reverse(), [], 4.3, rgb('#b9ac92'));
  for (let i = 0; i < bow.length - 1; i++) { const g = new Face(bow[i], bow[i + 1]); if (g.L < 1.2) continue;
    g.arch(P, g.L / 2, 5, g.L * .72, 3, .05, SAND); g.arch(P, g.L / 2, 5.15, g.L * .56, 2.7, .1, GLASS); g.box(P, g.L / 2, 4.2, .1, g.L + .2, .35, .3, SAND); g.box(P, g.L / 2, 8.4, .15, g.L + .3, .4, .45, SAND);
    for (let u = .1; u < g.L; u += .22) { const q = g.p(u, 0, .1); P.box(q[0], 8.8, -q[2], .035, .95, .035, 0, IRON); } g.box(P, g.L / 2, 9.72, .1, g.L, .07, .09, IRON); for (let u = .45; u < g.L; u += .9) { g.ring(P, u, 9.25, .2, .27, .14, IRON, 10); } // volute floreali
    const q = g.p(0, 0, -.35); if (i) { P.cyl(q[0], 0, -q[2], .17, .13, 3.5, 8, SAND); P.lathe(q[0], 3.5, -q[2], [[.13, 0], [.2, .2], [.26, .45], [.4, .8]], 8, rgb('#a9b08a')); } }
  // ultimo piano: scatola di vetro arretrata
  const c = body.reduce((s, q) => [s[0] + q[0] / body.length, s[1] + q[1] / body.length], [0, 0]), up = body.map(q => [c[0] + (q[0] - c[0]) * .9, c[1] + (q[1] - c[1]) * .9]); P.prism(up, 8.7, H, GLASS, .25); P.prism(up.map(q => [c[0] + (q[0] - c[0]) * 1.05, c[1] + (q[1] - c[1]) * 1.05]), H, H + .3, CREAM, .25);
  for (let i = 0; i < up.length; i++) { const g = new Face(up[i], up[(i + 1) % up.length]); for (let u = 0; u < g.L; u += 1.6) g.box(P, u, 8.7, .03, .1, H - 8.7, .1, IRON); }
  // pareti laterali con finestre ad arco
  for (const g of [new Face(ring[1], ring[2]), new Face(ring[2], ring[3]), new Face(ring[12], ring[13])]) { const n = Math.floor(g.L / 3.6); for (let k = 0; k < n; k++) { const u = (k + .5) * g.L / n; g.arch(P, u, .4, 2.2, 3.4, .05, GLASS); g.arch(P, u, 5, 1.7, 2.9, .05, SAND); g.arch(P, u, 5.1, 1.3, 2.6, .1, GLASS); } g.box(P, g.L / 2, 4.2, .1, g.L, .3, .3, SAND); g.box(P, g.L / 2, 8.4, .15, g.L + .2, .4, .45, SAND); }
}
