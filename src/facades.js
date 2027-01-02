// Prospetti di via dell'Indipendenza: dove c'è una foto libera la facciata è la foto, con portici e colonne in rilievo;
// Maccaferri resta ricostruito da descrizioni scritte, con proporzioni stimate.
import * as THREE from 'three';
import { rgb } from './geo.js';
import { Face } from './landmarks.js';
import { arcade } from './portico.js';

const SAND = rgb('#dccaa6'), COTTO = rgb('#c98562'), IRON = rgb('#2c302e'), GLASS = rgb('#56666c');
const extra = []; // insegne e fregi: piccole mesh con texture propria
export const facadeMeshes = extra;
const onStreet = (f, route, max = 18) => { const m = f.p(f.L / 2, 0), l = route.locate(m[0], -m[2]), r = route.heading(l.s); return Math.abs(l.lat) < max && Math.abs(Math.cos(r - f.r)) > .9; };

function figure(P, f, u, y, h, c, { wings = false, lean = 0 } = {}) {
  const q = f.p(u, 0, .1), k = h / 3, x = q[0], n = -q[2], at = d => [x + f.dx * d, n + f.dn * d];
  P.cyl(x, y, n, .42 * k, .28 * k, 1.5 * k, 8, c); P.cyl(x, y + 1.45 * k, n, .3 * k, .24 * k, .8 * k, 8, c); P.lathe(x, y + 2.25 * k, n, [[.08 * k, 0], [.19 * k, .15 * k], [.18 * k, .4 * k], [.03 * k, .6 * k]], 8, c);
  for (const s of [-1, 1]) { const a = at(s * .42 * k); P.cyl(a[0], y + 1.2 * k, a[1], .09 * k, .1 * k, .9 * k, 6, c); }
  if (wings) for (const s of [-1, 1]) f.shape(P, s > 0 ? [[u + .2 * k, y + 1.5 * k], [u + 1.5 * k, y + 1.9 * k], [u + 1.7 * k, y + 3.2 * k], [u + .2 * k, y + 2.2 * k]] : [[u - 1.7 * k, y + 3.2 * k], [u - 1.5 * k, y + 1.9 * k], [u - .2 * k, y + 1.5 * k], [u - .2 * k, y + 2.2 * k]], .05, c);
  if (lean) { const a = at(lean * .9 * k); P.box(a[0], y, a[1], 1.3 * k, .8 * k, .8 * k, f.r, c); }
}
const cornice = (P, f, y, h, d, c = SAND) => { f.box(P, f.L / 2, y, d / 2, f.L + d, h, d, c); P.quad(f.p(0, y, 0), f.p(f.L, y, 0), f.p(f.L, y, d), f.p(0, y, d), 0, 0, 1, 1, c.map(v => v * .5), [0, -1, 0]); };

// ---- Prospetti fotografici: foto libere raddrizzate da tools/build_facades.py (autori e licenze in facades/CREDITS.md)
let META = {}; const mats = {};
const STONE = rgb('#cdbb98'), DIM = [.42, .36, .3];
export async function loadFacades(meta) {
  META = meta; const L = new THREE.TextureLoader();
  await Promise.all([...Object.keys(meta), 'statue'].map(async k => {
    const t = await L.loadAsync(`facades/${k}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; if (k === 'mattoni') t.wrapT = THREE.RepeatWrapping;
    const cut = k === 'statue' || k === 'benedetto' || meta[k].holes.length > 0; mats[k] = new THREE.MeshStandardMaterial({ map: t, roughness: .92, alphaTest: cut ? .5 : 0, side: k === 'statue' ? THREE.DoubleSide : THREE.FrontSide });
  }));
}
// stende la foto tra u0 e u1, ripetuta n volte; con flip è specchiata
function photo(f, kind, u0, u1, y0, y1, d = .03, n = 1, flip = false) {
  const g = new THREE.PlaneGeometry(u1 - u0, y1 - y0), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, (flip ? 1 - uv.getX(i) : uv.getX(i)) * n);
  const m = new THREE.Mesh(g, mats[kind]); m.position.set(...f.p((u0 + u1) / 2, (y0 + y1) / 2, d)); m.rotation.y = Math.atan2(f.N[0], f.N[2]); m.castShadow = m.receiveShadow = true; extra.push(m); return m;
}
// spessore del muro intorno a una luce [centro, mezza luce, base, imposta, chiave]
function reveal(P, f, [c, r, b, s, t], col, T = .6) {
  const q = [[c - r, b]], dark = col.map(v => v * .7); for (let k = 0; k <= 14; k++) { const a = Math.PI * (1 - k / 14); q.push([c + Math.cos(a) * r, s + Math.sin(a) * (t - s)]); } q.push([c + r, b]);
  for (let k = 0; k < q.length - 1; k++) { const [u, y] = q[k], [v, z] = q[k + 1]; if (Math.hypot(u - v, y - z) > .01) P.quad(f.p(v, z, 0), f.p(u, y, 0), f.p(u, y, -T), f.p(v, z, -T), 0, 0, .2, .2, dark); }
}
const column = (P, f, u, h, r, col, d = -.3, y = 0) => { const q = f.p(u, 0, d), e = q[0], n = -q[2]; P.box(e, y, n, r * 2.9, .55, r * 2.9, f.r, col); P.lathe(e, y + .55, n, [[r * 1.3, 0], [r * 1.3, .12], [r, .25], [r * .86, h - 1.35], [r * 1.05, h - 1.3], [r * 1.05, h - 1.2], [r * .9, h - 1.15], [r * 1.4, h - .85]], 14, col); P.box(e, y + h - .3, n, r * 3, .3, r * 3, f.r, col); };
// fondo e soffitto del portico, con porte e finestre [centro, larghezza, base, altezza, arco]
function inside(B, f, top, depth, col, open = []) {
  const P = B.plain; f.rect(P, 0, 0, f.L, top, -depth, col); P.quad(f.p(0, top, -depth), f.p(f.L, top, -depth), f.p(f.L, top, 0), f.p(0, top, 0), 0, 0, f.L / 4, 1, rgb('#c9b898'), [0, -1, 0]);
  for (const [u, w, y, h, arch] of open) { const c = y ? GLASS : rgb('#3a2c24'); if (arch) { f.arch(P, u, y, w + .5, h + .25, -depth + .05, STONE); f.arch(P, u, y, w, h, -depth + .1, c); } else { f.rect(P, u - w / 2 - .25, Math.max(0, y - .25), u + w / 2 + .25, y + h + .25, -depth + .05, STONE); f.rect(P, u - w / 2, y, u + w / 2, y + h, -depth + .1, c); } }
  for (const u of [0, f.L]) P.quad(...(u ? [f.p(u, 0, 0), f.p(u, 0, -depth), f.p(u, top, -depth), f.p(u, top, 0)] : [f.p(u, 0, -depth), f.p(u, 0, 0), f.p(u, top, 0), f.p(u, top, -depth)]), 0, 0, 1, 1, col);
}
const eave = (P, f, y, d, col = rgb('#5a4336')) => { f.box(P, f.L / 2, y, d / 2 - .1, f.L + d * .6, .22, d + .2, col); P.quad(f.p(-.2, y, 0), f.p(f.L + .2, y, 0), f.p(f.L + .2, y, d), f.p(-.2, y, d), 0, 0, 1, 1, col.map(v => v * .6), [0, -1, 0]); };

// Campate fotografiche ripetute sui piani sopra il portico: kind può essere un elenco di tratti [texture, da, a] in frazioni della lunghezza
export const tiled = k => META[Array.isArray(k) ? k[0][0] : k]?.n !== undefined;
export const topped = k => !!META[Array.isArray(k) ? k[0][0] : k]?.top;
export function tileFront(kind, a, b, y0, y1) {
  const f = new Face(a, b); let bays = 0;
  for (const [k, s, e] of Array.isArray(kind) ? kind : [[kind, 0, 1]]) {
    const m = META[k], L = f.L * (e - s), pitch = m.w / m.n, n = Math.max(1, Math.round(L / pitch)); bays += n; photo(f, k, f.L * s, f.L * e, y0, y1, .02, n / m.n);
  }
  return bays;
}
// Palazzo d'Accursio su via Ugo Bassi: muro di mattoni con i beccatelli, niente portico; at è il punto della Fontana Vecchia
export function accursio(B, a, b, H, y0, at) {
  const f = new Face(a, b), P = B.plain, L = f.L, h = 8.7, W = META.accursio.w, M = META.mattoni.w, u = at ? (at[0] - a[0]) * f.dx + (at[1] - a[1]) * f.dn : -1, wall = (u0, u1) => u1 - u0 > .3 && photo(f, 'accursio', u0, u1, y0, y0 + h, .02, (u1 - u0) / W), brick = rgb('#8a6650'), dark = rgb('#2b2624'), red = rgb('#74362e');
  if (u > 6 && u < L - 6) { wall(0, u - 5); wall(u + 5, L); photo(f, 'fontana', u - 5, u + 5, y0, y0 + h, .03); f.box(P, u, y0, .55, 8.4, .5, 1.1, rgb('#9c8f78')); f.box(P, u, y0 + .5, .6, 8.7, .22, 1.3, rgb('#b3a68c')); } else wall(0, L);
  const t = photo(f, 'mattoni', 0, L, y0 + h, H, .05, L / M); { const q = t.geometry.attributes.uv, v = (H - y0 - h) / 5.4; for (let i = 0; i < 4; i++) q.setY(i, q.getY(i) * v); }
  f.box(P, L / 2, y0, .1, L, .9, .25, brick); eave(P, f, H - .2, .8);
  const n = Math.max(1, Math.round(L / 6.2)); for (let k = 0; k < n; k++) { const c = (k + .5) * L / n; for (let y = y0 + h + 1.3; y < H - 2; y += 4) { f.rect(P, c - .5, y, c + .5, y + 1.7, .08, k % 3 ? red : dark); f.box(P, c, y - .15, .1, 1.3, .15, .2, brick); }
    if (Math.abs(c - u) > 7 && k % 2) { f.rect(P, c - .65, y0 + 2.6, c + .65, y0 + 5.4, .04, dark); for (let g = -2; g <= 2; g++) f.box(P, c + g * .26, y0 + 2.6, .08, .05, 2.8, .05, IRON); for (let y = 3.1; y < 5.3; y += .55) f.box(P, c, y0 + y, .08, 1.3, .05, .05, IRON); } }
  if (L > 25) { const c = u + 12 < L - 3 ? u + 10.5 : L * .3; f.rect(P, c - 1.9, y0, c + 1.9, y0 + 5.9, .04, rgb('#a5644a')); f.rect(P, c - 1.3, y0, c + 1.3, y0 + 5.2, .07, rgb('#4a2c22')); } // portone
}

// Prospetto intero, sostituisce portico e piani superiori. Restituisce true se ha disegnato il lato.
export function frontOf(kind, B, a, b, H, route, y0 = 0) {
  const f = new Face(a, b), P = B.plain, L = f.L, m = META[kind]; if (L < 12 || L > 60) return false;
  if (kind === 'stagni') {
    const street = Math.hypot(b[0] - 8.4, b[1] - 71.6) < 1, rizzoli = Math.hypot(a[0] - 8.4, a[1] - 71.6) < 1; if (!street && !rizzoli) return false;
    const red = rgb('#c27a5a'), g0 = 6.05; photo(f, kind, 0, L, g0, m.y1, .03, 1, street); f.box(P, L / 2, g0 - .15, .08, L, .25, .2, rgb('#9c5a42')); eave(P, f, H - .55, 1.5);
    if (street) arcade(B, a, b, 0, g0, red, { bays: 3, pier: .36, depth: 4 }); else { const A = u => [a[0] + f.dx * u, a[1] + f.dn * u]; arcade(B, a, A(4.1), 0, g0, red, { bays: 1, pier: .36, depth: 4 }); B.shopOld.quad(f.p(4.1, 0), f.p(L, 0), f.p(L, g0), f.p(4.1, g0), 0, 0, .5, 1, red, f.N); P.quad(f.p(4.3, 4, 1.5), f.p(L - .2, 4, 1.5), f.p(L - .2, 4.7, 0), f.p(4.3, 4.7, 0), 0, 0, 3, .4, rgb('#7d6a5c')); }
    const c = rgb('#a99d78'), u0 = street ? L - 4 : 0; f.box(P, u0 + 2, 9.05, .5, 4, .2, 1, c); f.box(P, u0 + 2, 9.25, .95, 4.1, .72, .12, c); f.box(P, street ? L - 3.95 : 3.95, 9.25, .5, .12, .72, 1, c); for (let k = 0; k < 4; k++) f.box(P, u0 + .5 + k, 8.6, .35, .2, .45, .7, c); // balcone d'angolo
    return true;
  }
  if (!m || !onStreet(f, route)) return false; const k = L / m.w, holes = m.holes.map(h => [h[0] * k, h[1] * k, h[2], h[3], h[4]]);
  if (kind === 'arena') { // Gaetano Rubbi 1888
    const col = rgb('#cfc09a'); photo(f, kind, 0, L, m.y0, m.y1); for (const h of holes) reveal(P, f, h, col, .9); inside(B, f, 8.6, 5, rgb('#cdb98a'), holes.map(h => [h[0], 2.3, 0, 4.2])); const ys = m.y0;
    const mid = [0, 1].map(i => (holes[i][0] + holes[i + 1][0]) / 2); for (const u of mid) { for (const o of [-.48, .48]) column(P, f, u + o, ys - .55, .31, col, -.1); f.box(P, u, ys - .62, -.1, 2, .62, 1.3, col); }
    for (const s of [0, 1]) { const u = s ? L - .55 : .55; f.box(P, u, 0, -.2, 1.15, ys, 1, col); f.box(P, u, ys - .5, -.1, 1.5, .5, 1.4, col); column(P, f, s ? L - 1.5 : 1.5, ys - .5, .3, col, -.1); }
    const yc = 10.95; f.box(P, L / 2, yc, .55, L + 1.3, .5, 1.3, col); P.quad(f.p(-.6, yc, 0), f.p(L + .6, yc, 0), f.p(L + .6, yc, 1.2), f.p(-.6, yc, 1.2), 0, 0, 1, 1, DIM, [0, -1, 0]); f.box(P, L / 2, m.y1 - .05, 0, L + .2, .22, .7, col);
    photo(f, 'statue', L / 2 - 3.75, L / 2 + 3.75, m.y1 - .1, m.y1 + 5.05, .1); for (const s of [-1, 1]) figure(P, f, L / 2 + s * (L / 2 - 1), m.y1 + .1, 2.2, rgb('#b9b2a0'), { lean: -s }); return true;
  }
  if (kind === 'monte') {
    const col = rgb('#c9ab86'), wall = rgb('#cf6a38'); photo(f, kind, 0, L, m.y0, m.y1); for (const h of holes) reveal(P, f, h, col); inside(B, f, 7.6, 4.3, wall, [[4, 1.3, 1.6, 2.4], [8.2, 1.3, 1.6, 2.4], [12.6, 1.3, 1.6, 2.4], [17, 1.9, .3, 3.7], [22.5, 1.4, 1.6, 2.4]]);
    for (let i = 0; i < 4; i++) column(P, f, (holes[i][0] + holes[i][1] + holes[i + 1][0] - holes[i + 1][1]) / 2, m.y0, .42, col); column(P, f, 1.95, m.y0, .42, col); column(P, f, L - 2.55, m.y0, .42, col); for (const u of [.65, L - .75]) f.box(P, u, 0, -.25, 1.3, m.y0, 1.1, col);
    f.box(P, L / 2, 0, -2.3, L, .25, 4.4, rgb('#a89f92')); cornice(P, f, m.y1, .35, .55, rgb('#b98a62')); f.rect(P, 0, m.y1, L, H, 0, wall); eave(P, f, H - .2, .95); return true;
  }
  if (kind === 'benedetto') {
    const col = rgb('#a9765a'); photo(f, kind, 0, L, 0, m.y1); for (const h of holes) reveal(P, f, h, col, .9); inside(B, f, 7.4, 4, rgb('#8c5a46'), [[L / 2, 2, 0, 4.4, true]]); const q = f.p(L / 2, 0, -.2);
    f.box(P, L / 2, 9.1, .3, L + .4, .28, .6, col); for (const s of [-1, 1]) P.quad(f.p(L / 2, m.y1 - .25, .3), f.p(L / 2, m.y1 - .25, -6), f.p(L / 2 + s * 6.5, 18.9, -6), f.p(L / 2 + s * 6.5, 18.9, .3), 0, 0, 1, 1, rgb('#8a5a44')); // falde dietro il timpano
    for (const u of [L / 2 - 5.9, L / 2 + 5.9]) { const g = new Face(u < L / 2 ? [f.p(u, 0, -6)[0], -f.p(u, 0, -6)[2]] : [f.p(u, 0, 0)[0], -f.p(u, 0, 0)[2]], u < L / 2 ? [f.p(u, 0, 0)[0], -f.p(u, 0, 0)[2]] : [f.p(u, 0, -6)[0], -f.p(u, 0, -6)[2]]); g.rect(P, 0, 11.5, g.L, 18.9, 0, rgb('#c07a5c')); }
    P.box(q[0], m.y1 - .3, -q[2], .6, .8, .5, f.r, col); P.box(q[0], m.y1 + .5, -q[2], .1, 1.5, .1, f.r, IRON); P.box(q[0], m.y1 + 1.35, -q[2], .9, .1, .1, f.r, IRON); return true;
  }
  if (kind === 'pincio') {
    const n = Math.round(L / m.w), g0 = m.y0; arcade(B, a, b, y0, g0 - y0, rgb('#c4b593'), { bays: n * 2, pier: .48, depth: 4.4, stone: true }); photo(f, kind, 0, L, g0, H - .1, .03, n); f.box(P, L / 2, g0 - .2, .35, L, .28, .9, STONE); eave(P, f, H - .15, .9, rgb('#b9a98a')); return true;
  }
  return false;
}

// Ali dell'Arena: portico di un solo piano con terrazza a balaustri
export function terrace(P, f, H) { const c = rgb('#cbb994'); f.box(P, f.L / 2, H - .1, .25, f.L + .3, .25, .8, c); f.box(P, f.L / 2, H + .85, .1, f.L, .16, .36, c); for (let u = .25; u < f.L; u += .42) { const q = f.p(u, 0, .1); P.cyl(q[0], H + .15, -q[2], .12, .09, .7, 6, c, .25, false); } for (let u = 0; u <= f.L + .1; u += f.L / 4) f.box(P, u, H + .1, .1, .5, 1, .5, c); }

// Aggiunte ai piani superiori di edifici altrimenti ordinari
export function upperFront(kind, scene, B, a, b, y0, y1, route) {
  const f = new Face(a, b), P = B.plain, L = f.L, m = L / 2; if (L < 10) return;
  if (!onStreet(f, route)) return;
  if (kind === 'majestic') { // i due balconi di pietra sui portoni
    for (const k of [.3, .71]) { f.box(P, L * k, y0 + .1, .6, 4.6, .3, 1.2, SAND); f.box(P, L * k, y0 + 1.15, 1.1, 4.7, .16, .22, SAND); for (let r = -10; r <= 10; r++) f.box(P, L * k + r * .22, y0 + .4, 1.1, .1, .75, .1, SAND); for (const e of [-2.1, 2.1]) f.box(P, L * k + e, y0 - .7, .35, .35, .8, .7, SAND); }
  }
  if (kind === 'maccaferri') { // eclettico di Muggia: lesene, cartiglio sul portone, coronamento
    const n = Math.max(3, Math.round(L / 7)); for (let k = 0; k <= n; k++) f.box(P, Math.max(.5, Math.min(L - .5, k * L / n)), y0, .12, .8, y1 - y0, .28, SAND);
    f.box(P, m, y0 - .9, .35, 3, 1.9, .5, SAND); f.arch(P, m, y0 - .7, 1.5, 1.5, .64, COTTO); f.box(P, m, y1, .2, 8, 2, .8, SAND); f.shape(P, [[m - 4.3, y1 + 2], [m + 4.3, y1 + 2], [m, y1 + 3.5]], .62, SAND);
  }
}

// Palazzina Majani (Augusto Sezanne, 1908): terrazza tonda su colonne davanti al corpo vetrato. Il prospetto è una foto.
export function majani(B, ring, H) {
  const P = B.plain, body = [...ring.slice(0, 4), ...ring.slice(12)], m = META.majani, slab = 6.6, wall = rgb('#c9ab8c'); B.plain.prism(body, 0, m.y0, wall, .25, false); P.flat(body, [], H, rgb('#8d8a84'));
  const front = new Face(ring[3], ring[12]), south = new Face(ring[1], ring[2]), south2 = new Face(ring[2], ring[3]), north = new Face(ring[12], ring[13]);
  for (let i = 0; i < body.length; i++) new Face(body[i], body[(i + 1) % body.length]).rect(P, 0, m.y0, Math.hypot(body[i][0] - body[(i + 1) % body.length][0], body[i][1] - body[(i + 1) % body.length][1]), H, 0, wall);
  photo(front, 'majani', 0, front.L, m.y0, m.y1, .05); front.rect(P, 0, m.y1, front.L, H, .03, wall); front.rect(P, 0, slab, front.L, m.y0, .03, wall);
  for (const g of [south, south2, north]) { const n = Math.max(1, Math.round(g.L / 9)); photo(g, 'majani', 0, g.L, m.y0, m.y1, .05, n); g.box(P, g.L / 2, 6.1, .1, g.L, .35, .3, SAND); const k = Math.floor(g.L / 3.4); for (let i = 0; i < k; i++) g.rect(P, (i + .15) * g.L / k, .5, (i + .85) * g.L / k, 5.3, .06, GLASS); }
  for (const g of [front, south, south2, north]) { const d = g === front ? 2 : 1.3; g.box(P, g.L / 2, H, d / 2 - .2, g.L + 1.6, .25, d + .4, rgb('#9b8166')); P.quad(g.p(0, H - .55, 0.06), g.p(g.L, H - .55, 0.06), g.p(g.L + .6, H, d), g.p(-.6, H, d), 0, 0, 1, 1, rgb('#8b7059')); }
  front.rect(P, .5, .15, front.L - .5, 5.6, .05, rgb('#6b6a5c')); for (let k = 0; k <= 4; k++) front.box(P, .5 + k * (front.L - 1) / 4, 0, .07, .1, 5.6, .12, IRON); front.box(P, front.L / 2, 3, .07, front.L - 1, .1, .12, IRON);
  const c = [1.1, 131.6], R = 5.4, N = 28, h0 = front.r - Math.PI / 2, pt = (t, r) => [c[0] + Math.cos(h0 + t) * r, c[1] + Math.sin(h0 + t) * r], col = rgb('#c3ab90'), A = 1.75, arc = r => Array.from({ length: N + 1 }, (_, i) => pt(-A + 2 * A * i / N, r));
  const edge = arc(R), disk = [...edge, pt(A, 1), pt(-A, 1)]; P.prism(disk, slab, slab + .45, col, .25); P.flat(disk, [], slab - .02, rgb('#a08a72')); P.prism([...arc(R + .25), ...arc(R - .15).reverse()], slab + .2, slab + .5, col, .25);
  for (let i = 0; i < N; i++) { const g = new Face(edge[i], edge[i + 1]); g.box(P, g.L / 2, slab + 1.35, 0, g.L + .04, .08, .1, IRON); g.box(P, g.L / 2, slab + .6, 0, g.L + .04, .05, .06, IRON); for (let u = .1; u < g.L; u += .2) g.box(P, u, slab + .5, 0, .035, .85, .035, IRON); g.ring(P, g.L / 2, slab + 1, .15, .21, .03, IRON, 10); if (i % 7 === 0) g.box(P, 0, slab + .45, 0, .45, 1, .35, col); }
  const ts = [-1.45, -.5, .5, 1.45]; ts.forEach((t, i) => { // colonne floreali e archi ribassati
    const q = pt(t, R - .75); P.lathe(q[0], 0, q[1], [[.42, 0], [.42, .5], [.3, .65], [.27, 3.6], [.36, 3.7], [.27, 3.8], [.27, 4.2], [.46, 4.75], [.3, 4.8], [.3, slab]], 14, col); if (!i) return; const o = pt(ts[i - 1], R - .75), g = new Face(o, q), r = g.L / 2, lo = slab - 1.35; let pu = 0, py = lo;
    for (let k = 1; k <= 12; k++) { const a = Math.PI * (1 - k / 12), u = r + Math.cos(a) * r, y = lo + Math.sin(a) * 1.05; for (const d of [.18, -.18]) P.quad(g.p(pu, py, d), g.p(u, y, d), g.p(u, slab, d), g.p(pu, slab, d), 0, 0, .1, .3, col, d > 0 ? g.N : g.N.map(v => -v)); P.quad(g.p(u, y, .18), g.p(pu, py, .18), g.p(pu, py, -.18), g.p(u, y, -.18), 0, 0, .1, .1, col.map(v => v * .6)); pu = u; py = y; } });
}
