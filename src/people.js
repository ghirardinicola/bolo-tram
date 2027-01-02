// Passanti: sei figure con corporature, capelli e abiti diversi, braccia e gambe che si muovono.
import * as THREE from 'three';
import { groundAt, rnd } from './route.js';
import { Buf, rgb } from './geo.js';
import { folla, FERMATE, FERMATA, PIAZZA, TELEFONO } from './folla.js';

// Unisce solidi lisci in una geometria sola. uv.x dice quanto il pezzo prende il colore dell'istanza (cappotto, calzoni).
export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
  add(g, col, { at = [0, 0, 0], rot = [0, 0, 0], k = [1, 1, 1], tint = 0 } = {}) {
    const c = typeof col === 'string' ? rgb(col) : col, m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...k)); g = g.clone().applyMatrix4(m);
    const P = g.attributes.position, N = g.attributes.normal, o = this.p.length / 3; for (let j = 0; j < P.count; j++) { this.p.push(P.getX(j), P.getY(j), P.getZ(j)); this.n.push(N.getX(j), N.getY(j), N.getZ(j)); this.c.push(...c); this.u.push(tint, 0); }
    if (g.index) for (const j of g.index.array) this.i.push(o + j); else for (let j = 0; j < P.count; j++) this.i.push(o + j); return this;
  }
  addRaw(g, x, y, z, d) { const o = this.p.length / 3, P = g.attributes; for (let j = 0; j < P.position.count; j++) { this.p.push(x + d * P.position.getX(j), y + P.position.getY(j), z + d * P.position.getZ(j)); this.n.push(d * P.normal.getX(j), P.normal.getY(j), d * P.normal.getZ(j)); this.c.push(P.color.getX(j), P.color.getY(j), P.color.getZ(j)); this.u.push(0, 0); } for (const j of g.index.array) this.i.push(o + j); return this; }
  geometry() { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['uv', this.u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(this.i); return g; }
}
export function tinted(opt = {}) { // il colore dell'istanza tocca solo i vestiti, non pelle e capelli
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, ...opt }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.xyz=color.xyz*mix(vec3(1.),instanceColor.xyz,uv.x);\n#endif'); }; return m;
}
let fine = 1; // sui telefoni le figure hanno meno facce
const lathe = (pts, seg = 12) => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), Math.round(seg * fine)), ball = (a = 12, b = 9) => new THREE.SphereGeometry(1, Math.max(5, Math.round(a * fine)), Math.max(3, Math.round(b * fine))), W = [1, 1, 1];

// Misure per un adulto di 1,74 m; la figura guarda verso +x
const TYPES = [
  { skin: '#dba988', hair: '#3b2a20', cut: 'corti', coat: 'giacca' },
  { skin: '#e6b899', hair: '#7a4a2a', cut: 'lunghi', coat: 'cappotto', bag: '#6b3a26' },
  { skin: '#8a5c41', hair: '#1a1513', cut: 'ricci', coat: 'piumino', pack: '#39424d' },
  { skin: '#dfb196', hair: '#b9b4ab', cut: 'coppola', coat: 'cappotto', hat: '#4a443c', scarf: '#7b2d2a' },
  { skin: '#e9bf9f', hair: '#c79a5b', cut: 'caschetto', coat: 'piumino', scarf: '#d9cfba', bag: '#23272b' },
  { skin: '#b57c58', hair: '#241b17', cut: 'corti', coat: 'cappotto', beard: true, scarf: '#35506b' },
];
function torso(t) {
  const K = new Kit(), long = t.coat === 'cappotto', puff = t.coat === 'piumino', F = [.66, 1, 1];
  const body = long ? [[.01, .5], [.215, .5], [.2, .72], [.172, .98], [.168, 1.1], [.198, 1.28], [.192, 1.38], [.13, 1.45], [.065, 1.48]] : puff ? [[.01, .8], [.185, .8], [.208, .85], [.196, .93], [.212, 1], [.2, 1.08], [.22, 1.16], [.208, 1.24], [.222, 1.32], [.19, 1.41], [.1, 1.47], [.07, 1.5]] : [[.01, .8], [.18, .8], [.176, .9], [.17, 1.05], [.2, 1.26], [.196, 1.37], [.13, 1.445], [.065, 1.48]];
  K.add(lathe(body, 14), W, { k: F, tint: 1 }); for (const s of [-1, 1]) K.add(ball(9, 7), W, { at: [0, 1.365, s * .175], k: [.078, .085, .075], tint: 1 }); // spalle
  if (!puff) { for (const s of [-1, 1]) K.add(new THREE.BoxGeometry(.012, .3, .035), W.map(() => .72), { at: [.128, 1.25, s * .035], rot: [s * .22, 0, -.06], tint: 1 }); K.add(new THREE.BoxGeometry(.01, .16, .07), '#e9e5db', { at: [.118, 1.36, 0], rot: [0, 0, .35] }); }
  K.add(new THREE.CylinderGeometry(.052, .058, .12, 9), t.skin, { at: [.005, 1.5, 0] });
  if (t.scarf) { K.add(new THREE.TorusGeometry(.078, .038, 7, 12), t.scarf, { at: [.005, 1.475, 0], rot: [Math.PI / 2, 0, 0] }); K.add(new THREE.BoxGeometry(.03, .26, .075), t.scarf, { at: [.135, 1.32, .05], rot: [0, 0, .06] }); }
  // testa: cranio, mento, naso, orecchie, occhi
  K.add(ball(14, 11), t.skin, { at: [.01, 1.635, 0], k: [.096, .118, .082] }); K.add(ball(9, 7), t.skin, { at: [.04, 1.562, 0], k: [.058, .048, .05] }); K.add(ball(6, 5), t.skin, { at: [.108, 1.618, 0], k: [.018, .024, .013] });
  for (const s of [-1, 1]) { K.add(ball(6, 5), t.skin, { at: [0, 1.625, s * .083], k: [.017, .027, .01] }); K.add(ball(6, 4), '#241c18', { at: [.094, 1.645, s * .034], k: [.007, .008, .011] }); K.add(new THREE.BoxGeometry(.008, .007, .032), t.hair, { at: [.1, 1.668, s * .034] }); }
  K.add(new THREE.BoxGeometry(.006, .007, .036), '#9a5347', { at: [.094, 1.578, 0] }); if (t.beard) K.add(ball(10, 7), t.hair, { at: [.034, 1.566, 0], k: [.062, .05, .062] });
  const cap = (a, k, th = Math.PI * .55) => K.add(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, th), t.hair, { at: a, k });
  if (t.cut === 'corti') cap([-.012, 1.648, 0], [.104, .118, .09], Math.PI * .52); if (t.cut === 'ricci') K.add(ball(10, 8), t.hair, { at: [-.028, 1.688, 0], k: [.112, .098, .104] });
  if (t.cut === 'lunghi') { cap([-.01, 1.648, 0], [.108, .12, .094], Math.PI * .5); K.add(ball(10, 9), t.hair, { at: [-.062, 1.56, 0], k: [.062, .18, .088] }); }
  if (t.cut === 'caschetto') { cap([-.01, 1.65, 0], [.11, .122, .1], Math.PI * .5); K.add(ball(10, 8), t.hair, { at: [-.042, 1.6, 0], k: [.075, .1, .102] }); }
  if (t.cut === 'coppola') { K.add(ball(10, 8), t.hair, { at: [-.03, 1.63, 0], k: [.082, .08, .088] }); K.add(new THREE.SphereGeometry(1, 14, 6, 0, 6.3, 0, 1.6), t.hat, { at: [.005, 1.69, 0], k: [.125, .065, .108] }); K.add(new THREE.CylinderGeometry(.07, .07, .012, 12), t.hat, { at: [.095, 1.69, 0], k: [1, 1, 1.1], rot: [0, 0, -.16] }); }
  if (t.pack) { K.add(new THREE.CapsuleGeometry(.13, .2, 4, 10), t.pack, { at: [-.2, 1.2, 0], k: [.72, 1, 1] }); for (const s of [-1, 1]) K.add(new THREE.BoxGeometry(.02, .34, .04), t.pack, { at: [.142, 1.24, s * .1] }); }
  if (t.bag) { K.add(new THREE.BoxGeometry(.27, .22, .09), t.bag, { at: [-.01, .88, -.27] }); K.add(new THREE.BoxGeometry(.02, .62, .02), t.bag, { at: [.0, 1.24, -.235], rot: [-.12, 0, 0] }); }
  return K.geometry();
}
const arm = () => { const K = new Kit(); K.add(lathe([[.03, -.5], [.042, -.49], [.046, -.3], [.056, -.1], [.05, 0]], 9), W, { tint: 1 }); K.add(ball(8, 6), '#cf9f80', { at: [.006, -.545, 0], k: [.034, .05, .024] }); return K.geometry(); };
// gamba in due pezzi, così il ginocchio si piega
const thigh = () => { const K = new Kit(); K.add(lathe([[.05, -.45], [.062, -.42], [.082, -.12], [.088, 0], [.05, .05]], 10), W, { tint: 1 }); return K.geometry(); };
const shin = () => { const K = new Kit(); K.add(ball(8, 6), W, { k: [.056, .056, .054], tint: 1 }); K.add(lathe([[.046, -.4], [.054, -.38], [.06, -.12], [.055, .01]], 10), W, { tint: 1 }); K.add(ball(9, 6), '#2a211c', { at: [.045, -.412, 0], k: [.125, .045, .048] }); K.add(new THREE.BoxGeometry(.235, .022, .088), '#15110f', { at: [.045, -.44, 0] }); return K.geometry(); };

// chi è lontano: una figura sola di poche facce, ferma o a metà passo
const distant = w => { const K = new Kit(), cy = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n, 1, true); K.add(cy(.18, .2, .62, 6), W, { at: [0, 1.14, 0], k: [.68, 1, 1.2], tint: 1 }); K.add(new THREE.ConeGeometry(.18, .1, 6, 1, true), W, { at: [0, 1.5, 0], k: [.68, 1, 1.2], tint: 1 }); K.add(new THREE.SphereGeometry(1, 6, 4), '#cf9f80', { at: [.015, 1.63, 0], k: [.09, .12, .08] }); K.add(new THREE.SphereGeometry(1, 6, 2, 0, 6.3, 0, 1.5), '#3b2c22', { at: [-.012, 1.65, 0], k: [.105, .12, .095] }); for (const s of [-1, 1]) K.add(cy(.085, .055, .86, 4), '#2b303b', { at: [s * Math.sin(w) * .43, .87 - Math.cos(w) * .43, s * .085], rot: [0, 0, s * w] }); return K.geometry(); };

const COAT = ['#2f4358', '#7c2b28', '#cfc2a8', '#3d4b3c', '#a8773a', '#27282d', '#6f757c', '#8f4f5b', '#d9d5ca', '#4d3b56', '#1f4f52', '#b5563a'], LEG = ['#262a33', '#33415a', '#4b4036', '#1d1e22', '#6d665a', '#55606e'];
const spot = i => rnd(i, 1) < .55 ? 2.15 + .35 * rnd(i, 11) : 3.35 + .35 * rnd(i, 11); // chi aspetta sta davanti o dietro al portale della fermata, non in mezzo
export class People {
  constructor(scene, route, stops, low, walks) {
    const max = this.max = low ? 56 : 150, many = this.many = low ? 200 : 480; this.far = low ? 130 : 190; this.close = low ? 24 : 48; this.busy = 1; fine = low ? .65 : 1;
    const mat = tinted(), I = (g, n, m = mat) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.castShadow = true; q.setColorAt(0, new THREE.Color()); scene.add(q); return q; };
    this.body = TYPES.map(t => I(torso(t), Math.ceil(max / 2))); this.arms = I(arm(), max * 2); this.thigh = I(thigh(), max * 2); this.shin = I(shin(), max * 2); this.small = [0, .42].map(w => I(distant(w), many));
    if (low) for (const q of [this.arms, this.shin, ...this.small]) q.castShadow = false; this.route = route; this.walks = walks; this.p = [];
    this.look = i => ({ t: Math.floor(rnd(i, 21) * 6), c: new THREE.Color(COAT[Math.floor(rnd(i, 22) * COAT.length)]), g: new THREE.Color(LEG[Math.floor(rnd(i, 23) * LEG.length)]), h: .93 + .13 * rnd(i, 8), f: rnd(i, 9) * 6 }); this.low = low;
    let i = 0; for (const t of stops) { const n = FERMATE[t.name] || FERMATA; for (let k = 0; k < n; k++) { i++; this.p.push({ ...this.look(i), q: rnd(i, 51) * .6, s: t.s - 15 + 30 * rnd(i), lat: t.side * ((t.off || 0) + spot(i)), v: 0, wait: true }); } }
    for (let k = 0, n = Math.round(PIAZZA * (low ? TELEFONO : 1)); k < n; k++) { // in piazza a gruppi di tre
      const i = 9000 + k, g = Math.floor(i / 3); let e = -4 + 82 * rnd(g, 2), n = -92 + 76 * rnd(g, 4); if (g % 4 === 0) { e = -4 + 22 * rnd(g, 12); n = 8 + 40 * rnd(g, 14); } if (n > -44 && n < 40 && e > 15) n = -48 - 40 * rnd(g, 5); if (Math.hypot(e - 5, n + 4) < 9) e -= 13; const walk = rnd(g, 6) > .45;
      this.p.push({ ...this.look(i), q: rnd(g, 51), e: e + (i % 3) * .75, n: n + (i % 2) * .6, d: rnd(g, 8) * 6.28 + (walk ? 0 : (i % 3) * 2.1), v: walk ? .9 : 0, r: 6 + 10 * rnd(g, 3) });
    }
    this.p.push(...folla(walks, this.look, low ? TELEFONO : 1));
    const U = new Buf(), dark = rgb('#2b2c33'); U.lathe(0, 1.93, 0, [[.58, 0], [.45, .14], [.2, .25], [.01, .3]], 8, [1, 1, 1]); U.cyl(0, 1.25, 0, .012, .012, .95, 4, dark);
    this.umb = new THREE.InstancedMesh(U.mesh(null).geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide }), max); this.umb.frustumCulled = false; this.umb.visible = false; this.umb.setColorAt(0, new THREE.Color()); scene.add(this.umb); this.uc = ['#1f2a3c', '#7b1f1c', '#22242a', '#30543f', '#c9a227', '#54708f'].map(c => new THREE.Color(c));
    this.d = new THREE.Object3D(); this.d.rotation.order = 'YXZ'; this.t = 0; this.eye = new THREE.Vector3();
  }
  // passanti di un tratto esterno, sul marciapiede misurato ai due lati ogni 10 m
  populate(key, walk, stops) {
    const a = walk[0][0], b = walk[walk.length - 1][0], N = Math.round((b - a) / (this.low ? 26 : 13)); let i = Math.round(Math.abs(a));
    for (const t of stops) for (let k = 0; k < 6; k++) { i++; this.p.push({ ...this.look(i), key, s: t.s - 14 + 30 * rnd(i), lat: t.side * spot(i), v: 0, wait: true }); }
    for (let k = 0; k < N; k++) { i++; this.p.push({ ...this.look(i), key, walk, lo: a, hi: b, s: a + (b - a) * rnd(i, 3), lat: 0, w: rnd(i, 4) < .5 ? 1 : 2, o: 1.1 * rnd(i, 5) - .3, v: (rnd(i, 6) < .5 ? -1 : 1) * (.9 + .6 * rnd(i, 7)) }); }
  }
  slim() { this.max = Math.max(24, Math.round(this.max * .7)); this.many = Math.max(90, Math.round(this.many * .7)); this.close *= .8; this.far = Math.max(90, this.far * .85); } // se il gioco rallenta se ne disegnano di meno
  drop(key) { this.p = this.p.filter(p => p.key !== key); }
  // dir: dove guarda la telecamera, per non disegnare chi le sta alle spalle
  update(dt, eye, dir) {
    if (eye) this.eye.copy(eye); this.t += dt; const d = this.d, E = this.eye, nb = TYPES.map(() => 0); let n = 0, nu = 0; const ns = [0, 0], es = this.walks ? this.route.locate(E.x, -E.z).s : 0, F = dir && Math.hypot(dir.x, dir.z) > .5 ? dir : null;
    this.p.forEach((p, i) => {
      if (p.q > this.busy && p.to === undefined) { p.hid = true; return; } p.hid = false;
      let a, h; if (p.e !== undefined) { const w = Math.sin(this.t * p.v / p.r + p.f); a = { e: p.e + Math.cos(p.d) * w * p.r * .4, n: p.n + Math.sin(p.d) * w * p.r * .4 }; h = p.d + (Math.cos(this.t * p.v / p.r + p.f) < 0 ? Math.PI : 0); }
      else if (p.walk && p.to === undefined) { p.s += p.v * dt; if (p.s > p.hi) p.s = p.lo; if (p.s < p.lo) p.s = p.hi; const q = (p.s - p.walk[0][0]) / 10, j = Math.max(0, Math.min(p.walk.length - 2, Math.floor(q))), A = p.walk[j][p.w], B = p.walk[j + 1][p.w]; p.hid = !A || !B || Math.abs(A - B) > 60; if (p.hid) { p.lat = 99; return; } p.lat = (A + (B - A) * (q - j)) / 10 + (p.w === 1 ? p.o : -p.o); a = this.route.at(p.s, p.lat); h = Math.atan2(a.dn, a.dx) + (p.v < 0 ? Math.PI : 0); }
      else if (p.to !== undefined) { const g = p.to - p.lat, k = Math.sign(g) * Math.min(Math.abs(g), p.sp * dt); p.lat += k; p.go = k !== 0; a = this.route.at(p.s, p.lat); h = Math.atan2(a.dx, -a.dn) + (g < 0 || (!k && p.lat < 0) ? Math.PI : 0); }
      else { // in fondo al suo tratto ognuno torna indietro, così ogni posto tiene la sua gente
        if (p.v) { p.s += p.v * dt; if (p.s > p.hi) { p.s = p.hi; p.v = -Math.abs(p.v); } if (p.s < p.lo) { p.s = p.lo; p.v = Math.abs(p.v); } }
        if (Math.abs(p.s - es) > this.far * 1.5 && p.to === undefined) { p.hid = true; return; }
        if (p.via || p.port) { const sd = p.via || p.port.sd, w = p.via ? this.walks.via(p.s, sd, p.o) : this.walks.sotto(p.port, p.s, p.o); if (!w) { p.hid = true; p.lat = 0; return; } const to = sd * (w + (p.via ? -p.side : p.side * .7)), g = to - p.lat; p.lat = !p.lat || Math.abs(g) > 4 ? to : p.lat + Math.sign(g) * Math.min(Math.abs(g), .7 * dt); }
        a = this.route.at(p.s, p.lat); h = Math.atan2(a.dn, a.dx) + (p.wait ? -Math.sign(p.lat) * 1.57 : p.face ?? (p.v < 0 ? Math.PI : 0)); }
      const K = this.keep; if (K && Math.min(Math.hypot(a.e - K[0], a.n - K[1]), Math.hypot(a.e - K[2], a.n - K[3])) < 2.6) return; // nessuno attraversa gli umarell
      if (Math.abs(a.e - E.x) + Math.abs(a.n + E.z) > this.far * 1.3 || Math.hypot(a.e - E.x, a.n + E.z) > this.far || F && (a.e - E.x) * F.x + (-a.n - E.z) * F.z < -5) return;
      if (p.to === undefined && (Math.hypot(a.e - E.x, a.n + E.z, E.y - 1.6) > this.close || n >= this.max || nb[p.t] >= this.body[p.t].instanceMatrix.count)) { const k = p.v && !p.wait && Math.sin(this.t * 5.2 * Math.abs(p.v) + p.f) > 0 ? 1 : 0; if (ns[k] >= this.many) return; d.position.set(a.e, groundAt(this.route, a.e, a.n) + (p.wait ? .28 : 0), -a.n); d.rotation.set(0, h, 0); d.scale.setScalar(p.h); d.updateMatrix(); this.small[k].setMatrixAt(ns[k], d.matrix); this.small[k].setColorAt(ns[k]++, p.c); return; }
      if (n >= this.max) n = this.max - 1;
      const run = p.to !== undefined, still = run ? !p.go : p.wait || !p.v, v = run ? Math.max(1.4, p.sp) : Math.abs(p.v), ph = this.t * (run ? 5 : 5.2) * Math.min(v, 2.2) + p.f, A = still ? 0 : run ? .62 : .42, H = p.h;
      const bob = still ? Math.sin(this.t * 1.3 + p.f) * .004 : Math.abs(Math.cos(ph)) * .03 - .03, y = groundAt(this.route, a.e, a.n) + (p.wait ? .28 : 0) + bob * H, co = Math.cos(h), si = Math.sin(h);
      const put = (m, j, x, yy, z, rz, rx = 0, k = 1) => { d.position.set(a.e + (co * x + si * z) * H, y + yy * H, -(a.n + (si * x - co * z) * H)); d.rotation.set(rx, h, rz); d.scale.setScalar(H * k); d.updateMatrix(); m.setMatrixAt(j, d.matrix); };
      put(this.body[p.t], nb[p.t], 0, 0, 0, still ? 0 : -.03 * v); this.body[p.t].setColorAt(nb[p.t]++, p.c); const umb = this.umb.visible && i % 3;
      for (const k of [0, 1]) {
        const s = k ? 1 : -1, w = Math.sin(ph) * s * A, j = n * 2 + k, knee = still ? 0 : Math.max(0, Math.sin(ph * 1 + (k ? 0 : Math.PI) + 1.9)) * (run ? 1 : .75);
        put(this.thigh, j, 0, .87, s * .082, w); this.thigh.setColorAt(j, p.g); const x = Math.sin(w) * .42, yk = .87 - Math.cos(w) * .42; put(this.shin, j, x, yk, s * .082, w - knee); this.shin.setColorAt(j, p.g);
        const up = umb && k; put(this.arms, j, 0, 1.38, s * .205, up ? 1.15 : still ? (p.face !== undefined ? .35 + .3 * Math.max(0, Math.sin(this.t * .9 + p.f + k)) : .06) : -w * .85, s * (up ? .25 : -.1), up ? .62 : 1); this.arms.setColorAt(j, p.c);
      }
      if (umb) { put(this.umb, nu, .3, 0, .12, 0); this.umb.setColorAt(nu++, this.uc[i % 6]); } n++;
    });
    const end = (m, c) => { m.count = c; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }; this.body.forEach((m, i) => end(m, Math.min(nb[i], m.instanceMatrix.count))); this.small.forEach((m, k) => end(m, ns[k])); for (const m of [this.arms, this.thigh, this.shin]) end(m, n * 2); end(this.umb, nu);
  }
}
