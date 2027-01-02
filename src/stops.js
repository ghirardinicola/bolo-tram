// Fermate come quelle vere: portale rosso con tetto di vetro e due colonne con schermo, panche di pietra, banchina di granito.
// Forme dalla foto del montaggio a Porta San Felice e dal fotomontaggio di via Indipendenza (Comune di Bologna, maggio 2026), usate solo
// come riferimento. Lunghezza del portale e larghezza delle banchine laterali dalla relazione B381-SF-GEN-RT001B; posizioni da OpenStreetMap.
import * as THREE from 'three';
import { Buf, rgb } from './geo.js';
import { hump, rnd } from './route.js';
import { groundTexture, uniforms } from './textures.js';

const EDGE = 1.4, WIDE = 2.5, TOP = .28, RAMP = 3.5; // bordo dal binario, larghezza, altezza del piano d'imbarco, rampe di testa
const LONG = 12.8, HIGH = 3.25, COL = .95, DEEP = .36, BEAM = .42;
// banchine del senso opposto nel tratto del gioco: progressiva sul nostro binario, accanto al binario `back`
export const FACING = [{ name: 'Piazza Maggiore · San Pietro', s: 2681.5, len: 47 }, { name: 'Ugo Bassi', s: 3290.5, len: 79 }];

const areas = []; // ingombri di banchine e fioriere, perché lampioni, vasi e tavolini ne stiano fuori
export const onStop = (e, n, m = 0) => areas.some(a => { if (Math.hypot(e - a.e, n - a.n) > a.R + m) return false; const { s, lat } = a.path.locate(e, n); return s > a.s0 - m && s < a.s1 + m && lat > a.l0 - m && lat < a.l1 + m; });
const reserve = (path, s0, s1, la, lb) => { const c = path.at((s0 + s1) / 2, (la + lb) / 2); areas.push({ path, s0, s1, l0: Math.min(la, lb), l1: Math.max(la, lb), e: c.e, n: c.n, R: (s1 - s0) / 2 + 4 }); };
const gapOf = (route, back, s) => { const p = route.at(s), q = back.locate(p.e, p.n); return { gap: Math.hypot(back.at(q.s).e - p.e, back.at(q.s).n - p.n), s: q.s }; };
// le stesse banchine viste dal nostro binario, per farci aspettare le persone
export const facing = (route, back) => FACING.map(f => ({ ...f, side: 1, off: gapOf(route, back, f.s).gap }));

const INK = '#15191b', RED = '#a8131f';
function board(name) { // 1024x512: in alto il nome in bianco sul rosso, sotto lo schermo e una zona bianca per la luce
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 512 }), g = c.getContext('2d'), f = (w, s) => `${w} ${s}px Arial, Helvetica, sans-serif`;
  g.fillStyle = RED; g.fillRect(0, 0, 1024, 112); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'right'; g.font = f(700, 70); g.fillText(name.replace(' · ', '-'), 1008, 58, 992);
  g.fillStyle = INK; g.fillRect(0, 128, 256, 384); g.fillStyle = '#25303a'; g.fillRect(14, 148, 228, 344); g.fillStyle = '#c3202c'; g.fillRect(14, 148, 228, 62); g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = f(700, 30); g.fillText('Linea Rossa', 28, 181, 200);
  g.font = f(700, 26); name.split(' · ').forEach((t, i) => g.fillText(t, 28, 248 + i * 32, 204)); g.font = f(400, 24); g.fillStyle = '#ffd98a'; g.fillText('Tram in arrivo', 28, 340, 204); g.fillStyle = '#5b6a75'; for (let i = 0; i < 3; i++) g.fillRect(28, 380 + i * 30, 200 - i * 46, 8);
  g.fillStyle = '#fff4dc'; g.fillRect(300, 160, 200, 200);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const uv = (x0, y0, x1, y1) => [x0 / 1024, 1 - y1 / 512, x1 / 1024, 1 - y0 / 512], NAME = uv(0, 2, 1024, 110), SCREEN = uv(0, 128, 256, 512), LED = uv(340, 200, 460, 320);

let mats;
const materials = () => mats ??= {
  stone: new THREE.MeshStandardMaterial({ map: groundTexture('bed'), vertexColors: true, roughness: .9 }),
  paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .12 }),
  glass: new THREE.MeshStandardMaterial({ color: '#b4d6d0', roughness: .06, metalness: .2, transparent: true, opacity: .34, depthWrite: false, side: THREE.DoubleSide }),
};

// una banchina lungo `path`, a sinistra (side 1) o a destra (-1) del binario
function platform(scene, M, path, { s, side, len, name }, { w = WIDE, island = false, hill = () => 0 } = {}) {
  const S = new Buf(), P = new Buf(), G = new Buf(), D = new Buf(), K = materials(), flat = Math.max(36, len - 2 * RAMP) / 2, a = s - flat, b = s + flat;
  const PALE = [1.55, 1.52, 1.46], CURB = [1.15, 1.12, 1.07], YEL = rgb('#d9a441'), red = rgb(RED), iron = rgb('#8b9294'), slab = rgb('#85888a');
  const cuts = [a - RAMP, a]; for (let x = a + 4; x < b - 1; x += 4) cuts.push(x); cuts.push(b, b + RAMP);
  const high = x => hill(x) + (x < a || x > b ? .02 : TOP), Q = (x, l, y) => { const p = path.at(x, side * l); return [p.e, y, -p.n]; }, W = [1, 1, 1];
  const top = (B, l0, l1, lift, col, sc, all = true) => { for (let i = all ? 0 : 1; i < cuts.length - (all ? 1 : 2); i++) { const x = cuts[i], z = cuts[i + 1], [m, n] = side > 0 ? [l0, l1] : [l1, l0]; B.quad(Q(x, m, high(x) + lift), Q(z, m, high(z) + lift), Q(z, n, high(z) + lift), Q(x, n, high(x) + lift), x * sc, m * sc, z * sc, n * sc, col, [0, 1, 0]); } };
  const wall = (l, out) => { for (let i = 0; i < cuts.length - 1; i++) { let x = cuts[i], z = cuts[i + 1]; if (out * side > 0) [x, z] = [z, x]; S.quad(Q(x, l, hill(x) - .05), Q(z, l, hill(z) - .05), Q(z, l, high(z)), Q(x, l, high(x)), x * .25, 0, z * .25, .1, CURB); } };
  top(S, EDGE, EDGE + .3, 0, CURB, .25); top(S, EDGE + .3, EDGE + w - .2, 0, PALE, .3); top(S, EDGE + w - .2, EDGE + w, 0, CURB, .25); wall(EDGE, -1); wall(EDGE + w, 1);
  top(P, EDGE + .5, EDGE + .9, .008, YEL, 1, false); if (island) top(P, EDGE + w - .9, EDGE + w - .5, .008, YEL, 1, false); // percorsi tattili
  { const y = high(s) + .009, [m, n] = side > 0 ? [EDGE + .9, EDGE + w - (island ? .9 : .3)] : [EDGE + w - (island ? .9 : .3), EDGE + .9]; P.quad(Q(s - .2, m, y), Q(s + .2, m, y), Q(s + .2, n, y), Q(s - .2, n, y), 0, 0, 1, 1, YEL, [0, 1, 0]); }

  const line = island ? w / 2 : 1.5; // distanza del portale dal bordo
  for (const o of island ? [-9.5, 9.5] : [0]) {
    const c = path.at(s + o, side * (EDGE + line)), r = Math.atan2(c.dn, c.dx), co = Math.cos(r), si = Math.sin(r), y0 = high(s + o);
    const at = (u, v) => [c.e + co * u - si * v * side, c.n + si * u + co * v * side], pt = (u, v, y) => { const q = at(u, v); return [q[0], y0 + y, -q[1]]; }, box = (B, u, v, y, x, h, z, col) => { const q = at(u, v); B.box(q[0], y0 + y, q[1], x, h, z, r, col); }; // v cresce allontanandosi dal binario
    const face = (u, y, x, h, front, t) => { const v = (front ? -1 : 1) * (DEEP / 2 + .008), k = (front ? 1 : -1) * side * x / 2; D.quad(pt(u - k, v, y), pt(u + k, v, y), pt(u + k, v, y + h), pt(u - k, v, y + h), ...t, W); };
    const end = LONG / 2 - COL / 2;
    for (const u of [-end, end]) {
      box(P, u, 0, 0, COL, HIGH, DEEP, red); box(P, u, 0, 0, COL + .12, .03, DEEP + .14, red);
      for (const f of [true, false]) { face(u, 1.15, .62, .98, f, SCREEN); box(P, u, f ? -DEEP / 2 : DEEP / 2, 2.62, .12, .12, .03, iron); }
    }
    { const q = HIGH - BEAM, x = LONG / 2 - COL; box(P, 0, 0, q, LONG - 2 * COL, BEAM, DEEP, red); P.quad(pt(-x, -side * DEEP / 2, q), pt(-x, side * DEEP / 2, q), pt(x, side * DEEP / 2, q), pt(x, -side * DEEP / 2, q), 0, 0, 1, 1, red, [0, -1, 0]);
      D.quad(pt(-x + .3, -side * .05, q - .01), pt(-x + .3, side * .05, q - .01), pt(x - .3, side * .05, q - .01), pt(x - .3, -side * .05, q - .01), ...LED, W, [0, -1, 0]); // luce sotto la trave
      const wide = BEAM * 1024 / 108, u = side * (x - .15 - wide / 2); face(u, q, wide, BEAM, true, NAME); face(-u, q, wide, BEAM, false, NAME); }
    // tetto: una lastra di vetro appena inclinata, poggiata su traversini
    const X = LONG / 2 + .45, V0 = -1.15, V1 = 1.15, tilt = v => HIGH + .2 - v * .05, edge = rgb('#5f9c90');
    G.quad(pt(-X, V0, tilt(V0)), pt(X, V0, tilt(V0)), pt(X, V1, tilt(V1)), pt(-X, V1, tilt(V1)), 0, 0, 1, 1, W, [0, 1, 0]);
    for (const v of [V0, V1]) box(P, 0, v, tilt(v) - .015, 2 * X, .03, .02, edge); for (const u of [-X, X]) box(P, u, 0, tilt(0) - .015, .02, .03, V1 - V0, edge);
    for (let u = -end; u <= end + .1; u += end / 2) { box(P, u, 0, HIGH, .06, .17, .2, iron); box(P, u, 0, HIGH + .13, .05, .035, 1.9, iron); }
    for (const u of island ? [0] : [-2.3, 2.3]) box(P, u, .12, 0, 2.3, .45, .5, slab); // panche di pietra
  }
  if (!island) { const l = EDGE + w - .1; for (let x = a; x < b - .5; x += 4) { const z = Math.min(b, x + 4), m = path.at((x + z) / 2, side * l), r = Math.atan2(m.dn, m.dx), y = high(x + .01); for (let k = 0; k < 6; k++) P.box(m.e, y + .16 + k * .165, m.n, z - x, .028, .028, r, iron); for (const u of [x, (x + z) / 2]) { const p = path.at(u, side * l); P.box(p.e, y, p.n, .05, 1.04, .05, r, iron); } } } // ringhiera verso la strada
  if (hill !== zero) { const e = path.at(s + 17.3, side * (EDGE + .5)); P.box(e.e, high(s + 17.3), e.n, .08, 1.5, .5, Math.atan2(e.dn, e.dx), rgb('#e8b21c')); } // segnale di arresto
  reserve(path, a - RAMP, b + RAMP, side * (EDGE - .3), side * (EDGE + w + .2));
  const map = board(name), sign = new THREE.MeshStandardMaterial({ map, emissive: '#fff', emissiveMap: map, emissiveIntensity: .2, roughness: .45 });
  for (const [B, m, cast] of [[S, K.stone, false], [P, K.paint, true], [D, sign, false], [G, K.glass, false]]) { const q = B.mesh(m, { cast, receive: m !== K.glass }); scene.add(q); if (m === sign) q.onBeforeRender = () => { sign.emissiveIntensity = .2 + .7 * uniforms.uNight.value; }; }
}
const zero = () => 0;

export function buildStops(scene, route, stops, M, back) {
  for (const st of stops) {
    const near = back ? gapOf(route, back, st.s).gap : 99, island = st.side > 0 && near > 4.9 && near < 7; // fra i due binari: banchina unica, due portali
    platform(scene, M, route, st, { hill: hump, island, w: island ? near - 2 * EDGE : WIDE });
  }
  if (back) for (const f of FACING) platform(scene, M, back, { ...f, s: gapOf(route, back, f.s).s, side: -1 }, { hill: zero });
}

// Fioriere nere ai due lati dei binari, dove comincia la parte pedonale di via dell'Indipendenza
export function buildPlanters(scene, route, back, M) {
  const B = new Buf(), box = rgb('#23272a'), pale = rgb('#dfe3e4'), blue = rgb('#2f5f9e'), green = ['#56703a', '#64823f', '#4a6433'].map(c => rgb(c));
  for (const s of [2634, 2649, 2774, 2787]) for (const k of [-1, 1]) {
    const p = k < 0 ? route : back, x = k < 0 ? s : gapOf(route, back, s).s, c = p.at(x, -2.75), r = Math.atan2(c.dn, c.dx) + Math.PI / 2, co = Math.cos(r), si = Math.sin(r), at = (u, v) => [c.e + co * u - si * v, c.n + si * u + co * v];
    B.box(c.e, .06, c.n, 1.9, .74, .8, r, box); for (const u of [-.75, .75]) { const q = at(u, 0); B.box(...[q[0], 0, q[1]], .12, .07, .7, r, box); }
    for (const v of [-.405, .405]) { for (const u of [-.86, .86]) for (let j = 0; j < 4; j++) { const q = at(u, v); B.box(q[0], .1 + j * .165, q[1], .14, .165, .012, r, j % 2 ? blue : pale); } const q = at(0, v); B.box(q[0], .48, q[1], .7, .07, .012, r, pale); }
    for (let j = 0; j < 12; j++) { const q = at(-.8 + 1.6 * (j % 6) / 5, (j < 6 ? -.18 : .18)); B.lathe(q[0], .76, q[1], [[.16, 0], [.22, .12], [.17, .3 + .1 * rnd(j, s)], [.01, .4 + .14 * rnd(j, s)]], 6, green[j % 3]); }
    reserve(p, x - .6, x + .6, -3.8, -1.7);
  }
  scene.add(B.mesh(M.plain));
}
