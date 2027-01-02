// I tratti della Linea Rossa fuori dal centro: si scaricano e si costruiscono poco prima che il tram ci arrivi,
// un pezzo per fotogramma, e si liberano quando sono lontani.
import * as THREE from 'three';
import { Buf, rgb, pairs } from './geo.js';
import { cityParts, lanterns, signMats, signMeshes, strip, kerbOf, zebra, spurs, railBuf } from './city.js';
import { Face } from './landmarks.js';
import { buildTrees, buildFurniture, Traffic } from './street.js';
import { lifeParts } from './life.js';
const W = [1, 1, 1], AHEAD = 900, BEHIND = 450, FREE = 500;
const KEYS = ['tracks', 'rails', 'trainplat', 'trees', 'zebra', 'lamps', 'benches', 'bikes', 'bollards', 'cars', 'shops', 'walk', 'river', 'parapet', 'porta'];

export class Line {
  constructor(o) { Object.assign(this, o); this.live = new Map(); this.failed = 0; this.bank = new THREE.MeshStandardMaterial({ map: this.ground.mat('grass').map, roughness: 1, vertexColors: true, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc }); this.water = new THREE.MeshStandardMaterial({ color: '#4f665c', roughness: .12, metalness: .1, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc }); this.mark = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp }); this.pond = new THREE.MeshStandardMaterial({ color: '#4f665c', roughness: .12, depthWrite: false }); }
  wanted(s) { return this.list.filter(t => s > t.a - AHEAD && s < t.b + BEHIND); }
  // ms: quanto tempo si può spendere in questo fotogramma
  update(s, ms = 4) {
    for (const t of this.wanted(s)) if (!this.live.has(t.k)) this.start(t);
    for (const [k, l] of this.live) if (s < l.t.a - AHEAD - FREE || s > l.t.b + BEHIND + FREE) this.free(k);
    const end = performance.now() + ms;
    while (performance.now() < end) { // uno alla volta, dal più vicino
      if (!this.cur?.gen) this.cur = [...this.live.values()].filter(l => l.gen).sort((a, b) => Math.abs(a.t.a + a.t.b - 2 * s) - Math.abs(b.t.a + b.t.b - 2 * s))[0]; if (!this.cur) break;
      if (this.cur.gen.next().done) { this.cur.gen = null; this.cur = null; }
    }
  }
  async ready(s) { const W = this.wanted(s); this.update(s, 0); for (let i = 0; i < 2000 && W.some(t => !this.live.get(t.k) || this.live.get(t.k).gen || !this.live.get(t.k).data); i++) { this.update(s, 40); await new Promise(r => setTimeout(r, 0)); } }
  start(t) {
    const l = { t, g: new THREE.Group(), gen: null, data: null }; this.live.set(t.k, l); this.scene.add(l.g);
    fetch(`data/tratti/${t.k}.json`).then(r => { if (!r.ok) throw new Error(t.k); return r.json(); }).then(rows => {
      if (this.live.get(t.k) !== l) return; const d = { buildings: [], far: [], ground: [], furniture: Object.fromEntries(KEYS.map(k => [k, []])) };
      for (const r of rows) r[0] === 'b' ? d.buildings.push(r[1]) : r[0] === 'f' ? d.far.push(r[1]) : r[0] === 'g' ? d.ground.push(r[1]) : d.furniture[r[1]] = r[2];
      this.roofs?.add(d.buildings); l.data = d; l.gen = this.parts(l, d);
    }).catch(() => { setTimeout(() => { if (this.live.get(t.k) === l) { this.scene.remove(l.g); this.live.delete(t.k); } }, 4000); }); // senza rete si riprova
  }
  free(k) {
    const l = this.live.get(k); this.live.delete(k); if (this.cur === l) this.cur = null; this.scene.remove(l.g); this.people.drop(k);
    l.g.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material && o.material.userData.own) { o.material.map?.dispose(); o.material.dispose(); } const i = signMeshes.indexOf(o); if (i >= 0) { signMeshes.splice(i, 1); signMats.splice(signMats.indexOf(o.material), 1); o.material.map.dispose(); o.material.dispose(); } });
  }
  *parts(l, data) {
    const { route, back, M } = this, g = l.g, fur = data.furniture, n0 = signMeshes.length; lanterns.length = 0;
    yield* this.soil(g, data); this.extra(g, fur); yield;
    const city = yield* cityParts(g, data, route, M); yield;
    for (const [k, c] of city.chunks) for (const n in c) { const m = c[n].mesh(M[n], { cast: k < 100 }); if (m) { g.add(m); yield; } }
    buildTrees(g, route, fur.trees, this.low); yield; l.fur = buildFurniture(g, route, fur, M, lanterns); yield; yield* lifeParts(g, data, route, back, city.fronts, M); yield;
    l.traffic = new Traffic(g, route, fur.cars, this.low ? 18 : 34); yield; this.people.populate(l.t.k, fur.walk, this.stops.filter(s => s.s > l.t.a && s.s < l.t.b)); this.night(l); this.done?.(l, signMeshes.slice(n0));
  }
  night(l) { if (!l.fur) return; const t = this.dark; l.fur.halo.material.opacity = l.fur.small.material.opacity = t; l.fur.pool.visible = t > .5; l.fur.pool.material.opacity = .42; }
  setNight(t) { this.dark = t; for (const l of this.live.values()) this.night(l); }
  traffic(dt, s, len) { for (const l of this.live.values()) l.traffic?.update(dt, s, len); }

  // suolo, sopra il piano del marciapiede e sotto i binari
  *soil(g, data) {
    const G = this.ground, fur = data.furniture, kerb = new Buf(), zb = new Buf(), zero = () => 0, add = (buf, m, o) => { const q = buf.mesh(m, { cast: false }); if (q) { q.renderOrder = o; g.add(q); } return q; };
    for (const [kind, sc, o] of [['water', .2, -81], ['ballast', .2, -80], ['grass', .15, -79], ['stone', .22, -78], ['deck', .25, -74], ['road', .12, -73], ['cycle', .3, -72]]) {
      const b = new Buf(); for (const q of data.ground) if (q.k === kind) { const rs = q.r.map(pairs); b.flat(rs[0], rs.slice(1), 0, W, sc); if (kind === 'road') kerbOf(kerb, rs); }
      add(b, kind === 'water' ? this.pond : G.mat(kind === 'deck' ? 'walk' : kind), o); yield;
    }
    add(kerb, G.stoneLine, -71); for (const [x, y, a] of fur.zebra) zebra(zb, x / 10, y / 10, a); add(zb, G.paint, -70);
    const sl = new Buf(), rl = new Buf(); for (const r of fur.rails) { const p = pairs(r); strip(sl, p, 0, 2.5, zero, .4); for (const o of [-.75, .75]) strip(rl, p, o, .12, zero); } add(sl, G.mat('ballast'), -69); add(rl, G.steel, -68); yield;
    const B = [new Buf(), new Buf(), new Buf()]; spurs(fur.tracks, this.route, this.back, p => railBuf(B, p, this.route)); B.forEach((b, i) => add(b, [G.mat('bed'), G.groove, G.steel][i], -67 + i));
    // invasi: il disegno del suolo lascia una finestra, e lì dentro si vedono le sponde e l'acqua più in basso
    for (const r of fur.river) {
      const a = pairs(r.r), f = pairs(r.f), y = (r.y ?? -62) / 10, m = new Buf(), b = new Buf(), w = new Buf(), wall = r.y !== undefined; m.flat(a, [], 0, W, 1); w.flat(a, [], y, W, .1);
      for (let i = 0; i < a.length; i++) { const j = (i + 1) % a.length, L = Math.hypot(a[j][0] - a[i][0], a[j][1] - a[i][1]); b.quad([f[i][0], y - .1, -f[i][1]], [f[j][0], y - .1, -f[j][1]], [a[j][0], 0, -a[j][1]], [a[i][0], 0, -a[i][1]], 0, 0, L * .15, 1.6, wall ? rgb('#b98f74') : W, wall ? null : [0, 1, 0]); }
      add(m, this.mark, -77); add(w, this.water, -76).receiveShadow = false; add(b, wall ? (this.brick ??= Object.assign(this.bank.clone(), { map: this.M.plain.map })) : this.bank, -75);
      if (wall) fur.parapet.push({ p: r.r.concat(r.r.slice(0, 2)), iron: 1 });
    }
  }
  // parapetti dei ponti e Porta San Felice
  extra(g, fur) {
    const B = new Buf(), K = new Buf(), iron = rgb('#3a3f40'), conc = rgb('#cfc6b6'), DARK = rgb('#2a221d'), SAND = rgb('#d9c9a8');
    for (const q of fur.parapet) { const p = pairs(q.p || q); for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), r = Math.atan2(b[1] - a[1], b[0] - a[0]); if (L < .2) continue; if (q.iron) { for (const y of [.5, 1]) B.box((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, L, .05, .05, r, iron); for (let u = 0; u < L; u += 1.5) B.box(a[0] + Math.cos(r) * u, 0, a[1] + Math.sin(r) * u, .05, 1.05, .05, r, iron); } else { B.box((a[0] + b[0]) / 2, -1.2, (a[1] + b[1]) / 2, L + .1, 2.15, .35, r, conc); B.box((a[0] + b[0]) / 2, .95, (a[1] + b[1]) / 2, L + .1, .12, .5, r, SAND); } } }
    for (const q of fur.porta) { const r = pairs(q), H = 13; K.prism(r, 0, H, W, .3); r.forEach((a, i) => { const f = new Face(a, r[(i + 1) % r.length]), big = f.L > 7.5; f.merlons(K, H, W, .3); f.box(B, f.L / 2, H - 1.2, .25, f.L + .5, .35, .7, SAND); for (let u = .5; u < f.L; u += .9) f.box(B, u, H - 1.9, .2, .35, .7, .5, SAND); f.box(B, f.L / 2, 0, .12, f.L + .1, .9, .4, SAND); if (big) { f.arch(B, f.L / 2, 0, 5.2, 7.4, .1, SAND); f.arch(B, f.L / 2, 0, 4.3, 6.8, .18, DARK); for (const o of [-2, 2]) f.arch(B, f.L / 2 + o, 8.4, .8, 1.9, .1, DARK); } }); }
    for (const [b, m] of [[B, this.M.plain], [K, this.M.brick]]) { const q = b.mesh(m); if (q) g.add(q); }
  }
}

// Cavalcavia che passano sopra la linea
export function buildOver(scene, over, M) {
  const B = new Buf(), c = rgb('#b9b4aa'), d = rgb('#8f8b83'); for (const o of over) { const p = pairs(o.p), w = o.w + 1.5; let run = 0; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), r = Math.atan2(b[1] - a[1], b[0] - a[0]), e = (a[0] + b[0]) / 2, n = (a[1] + b[1]) / 2; if (L < .1) continue; B.box(e, 6.6, n, L + .2, 1.1, w, r, c); { const u = Math.cos(r) * (L / 2 + .1), v = Math.sin(r) * (L / 2 + .1), x = -Math.sin(r) * w / 2, z = Math.cos(r) * w / 2, P = (s, t) => [e + s * u + t * x, 6.6, -(n + s * v + t * z)]; B.quad(P(-1, 1), P(1, 1), P(1, -1), P(-1, -1), 0, 0, L / 4, w / 4, d, [0, -1, 0]); } for (const s of [-1, 1]) B.box(e - Math.sin(r) * s * w / 2, 7.7, n + Math.cos(r) * s * w / 2, L + .2, .9, .18, r, d); run += L; } const P = p[0], Q = p[p.length - 1]; for (const [x, y] of [P, Q]) B.box(x, 0, y, 1.2, 6.6, w * .8, Math.atan2(Q[1] - P[1], Q[0] - P[0]), d); }
  const m = B.mesh(M.plain); if (m) scene.add(m);
}
