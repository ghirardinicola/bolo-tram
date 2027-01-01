// Vita della strada: fermate, pali, alberi, lampioni, auto, persone, treni, cielo.
import * as THREE from 'three';
import { Buf, rgb, pairs } from './geo.js';
import { BRIDGE, hump, groundAt, rnd } from './route.js';
import { label, uniforms } from './textures.js';
const W = [1, 1, 1];

export function buildStops(scene, route, stops, M) {
  const B = new Buf(), glass = new THREE.MeshStandardMaterial({ color: '#9fb4b8', roughness: .08, metalness: .3, transparent: true, opacity: .35, depthWrite: false }), steel = rgb('#3a4145'), plat = rgb('#b8b2a8'), yel = rgb('#e8b21c');
  for (const st of stops) {
    const S = st.side, len = Math.max(36, st.len), lat = S * 2.95;
    for (let s = st.s - len / 2; s < st.s + len / 2; s += 3) {
      const a = route.at(s + 1.5, lat), r = Math.atan2(a.dn, a.dx), y = hump(s + 1.5); B.box(a.e, y, a.n, 3.02, .28, 2.7, r, plat, .5);
      const k = route.at(s + 1.5, S * 1.78); B.box(k.e, y + .28, k.n, 3.02, .015, .35, r, yel);
    }
    for (const o of [-9, 3]) { // pensilina
      const a = route.at(st.s + o + 3, S * 3.55), r = Math.atan2(a.dn, a.dx), y = hump(st.s + o) + .28;
      for (const u of [-2.8, 2.8]) { const p = route.at(st.s + o + 3 + u, S * 4.05); B.box(p.e, y, p.n, .12, 2.6, .12, r, steel); }
      B.box(a.e, y + 2.6, a.n, 6.6, .12, 1.9, r, steel); const g = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2), glass), q = route.at(st.s + o + 3, S * 4.05); g.position.set(q.e, y + 1.35, -q.n); g.rotation.y = r; g.material.side = THREE.DoubleSide; scene.add(g);
      const c = route.at(st.s + o + 3, S * 3.7); B.box(c.e, y + .42, c.n, 2.6, .07, .45, r, rgb('#9a6b43')); for (const u of [-1, 1]) { const p = route.at(st.s + o + 3 + u, S * 3.7); B.box(p.e, y, p.n, .07, .42, .4, r, steel); }
    }
    const tx = label(st.name, { bg: '#b3261e', w: 1024, h: 128, font: '600 84px "Barlow Condensed","Arial Narrow",sans-serif' }), mt = new THREE.MeshStandardMaterial({ map: tx, emissive: '#fff', emissiveMap: tx, emissiveIntensity: .25, roughness: .5, side: THREE.DoubleSide });
    for (const o of [-6, 6]) { const a = route.at(st.s + o, S * 3.5), m = new THREE.Mesh(new THREE.PlaneGeometry(4, .5), mt), r = Math.atan2(a.dn, a.dx); m.position.set(a.e, hump(st.s) + 3.25, -a.n); m.rotation.y = r - Math.PI / 2; m.scale.set(.65, 1, 1); scene.add(m); const n = m.clone(); n.rotation.y = r + Math.PI / 2; scene.add(n); m.material = n.material = mt.clone(); m.material.side = n.material.side = THREE.FrontSide;
      const q = route.at(st.s + o, S * 4.2); B.box(q.e, hump(st.s), q.n, .1, 3.5, .1, r, steel); }
    const e = route.at(st.s + 17.3, S * 1.9); B.box(e.e, hump(st.s + 17) + .28, e.n, .08, 1.5, .5, Math.atan2(e.dn, e.dx), yel); // segnale di arresto
  }
  scene.add(B.mesh(M.plain));
}

export function buildCatenary(scene, route, back, stops, endS, M) {
  const B = new Buf(), c = rgb('#4b5154'), pts = [];
  for (let s = 20; s < endS; s += 32) {
    const a = route.at(s, 0), q = back.locate(a.e, a.n), gap = Math.abs(q.lat), lat = -2.55, p = route.at(s, lat), r = Math.atan2(a.dn, a.dx), y = hump(s);
    if (stops.some(t => t.side < 0 && Math.abs(t.s - s) < t.len / 2 + 2)) continue;
    B.cyl(p.e, y, p.n, .13, .09, 7.4, 8, c); const reach = gap < 8 ? gap + 2.9 : 3, m = route.at(s, lat + reach / 2); B.box(m.e, y + 6.5, m.n, .07, .07, reach, r, c); B.box(m.e, y + 7.1, m.n, .05, .05, reach, r, c);
  }
  const wire = (P, a, b) => { for (let s = a; s < b; s += 8) for (const h of [5.75, 6.4]) { const p = P.at(s), q = P.at(s + 8), y = n => groundAt(route, n.e, n.n) + h; pts.push(p.e, y(p), -p.n, q.e, y(q), -q.n); } };
  wire(route, 0, endS); const bs = back.locate(...(() => { const q = route.at(endS); return [q.e, q.n]; })()).s; wire(back, bs, back.length - 8);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#23282a', transparent: true, opacity: .8 }))); scene.add(B.mesh(M.plain));
}

function leafTexture() {
  const c = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), g = c.getContext('2d');
  for (let i = 0; i < 420; i++) { const a = rnd(i) * 6.28, r = Math.sqrt(rnd(i, 1)) * 112, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, k = .65 + .5 * rnd(i, 2); g.fillStyle = `rgb(${92 * k | 0},${118 * k | 0},${58 * k | 0})`; g.beginPath(); g.ellipse(x, y, 11, 6, rnd(i, 3) * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function buildTrees(scene, route, trees, low) {
  const crown = []; const n = low ? 9 : 15, P = [], N = [], U = [], I = [];
  for (let i = 0; i < n; i++) { // ciuffi di foglie su un ellissoide, normali sferiche
    const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.4, c = new THREE.Vector3(Math.cos(a) * r, y * .9, Math.sin(a) * r).multiplyScalar(.52), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(i) * 3, rnd(i, 1) * 6, rnd(i, 2) * 3)), k = P.length / 3;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = new THREE.Vector3(u * .62, v * .62, 0).applyQuaternion(q).add(c), nn = p.clone().add(new THREE.Vector3(0, .25, 0)).normalize(); P.push(p.x, p.y, p.z); N.push(nn.x, nn.y, nn.z); U.push((u + 1) / 2, (v + 1) / 2); } I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const lm = new THREE.MeshStandardMaterial({ map: leafTexture(), alphaTest: .45, side: THREE.DoubleSide, roughness: .95 }); lm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
  const bark = new THREE.MeshStandardMaterial({ color: '#6a5a4a', roughness: 1 }), tg = new THREE.CylinderGeometry(.12, .2, 1, 6); tg.translate(0, .5, 0);
  const groups = new Map(); for (const t of trees) { const e = t[0] / 10, nn = t[1] / 10, k = Math.floor(route.locate(e, nn).s / 300); (groups.get(k) || groups.set(k, []).get(k)).push([e, nn]); }
  const d = new THREE.Object3D(), c = new THREE.Color();
  for (const l of groups.values()) {
    const A = new THREE.InstancedMesh(g, lm, l.length), T = new THREE.InstancedMesh(tg, bark, l.length); A.castShadow = true; T.castShadow = true;
    l.forEach(([e, nn], i) => { const r = rnd(e, nn), park = e > 205 && nn > 760 && nn < 1030 && e < 460, y = park ? 5.5 : groundAt(route, e, nn), lat = Math.abs(route.locate(e, nn).lat), R = Math.min(2.2 + r * 1.9, Math.max(1.1, lat - 2.1)), h = 3 + r * 2; d.position.set(e, y, -nn); d.rotation.y = 0; d.scale.set(1, h + R, 1); d.updateMatrix(); T.setMatrixAt(i, d.matrix); d.position.y = y + h + R; d.rotation.y = r * 6; d.scale.set(R * 1.15, R * 1.3, R * 1.15); d.updateMatrix(); A.setMatrixAt(i, d.matrix); A.setColorAt(i, c.setHSL(.2 + .05 * r, .25, .78 + .2 * rnd(nn))); });
    A.computeBoundingSphere(); T.computeBoundingSphere(); scene.add(A, T);
  }
}

export function buildFurniture(scene, route, fur, M) {
  const B = new Buf(), iron = rgb('#2f3633'), lampPos = [];
  for (const [x, y] of fur.lamps) { const e = x / 10, n = y / 10, l = route.locate(e, n); if (Math.abs(l.lat) < 2.4) continue; const z = groundAt(route, e, n); B.cyl(e, z, n, .09, .06, 5.4, 6, iron, .2, false); B.cyl(e, z + 5.4, n, .12, .3, .45, 6, rgb('#f8edc8')); B.cyl(e, z + 5.85, n, .34, .04, .25, 6, iron); lampPos.push(e, z + 5.6, -n); }
  for (const [x, y] of fur.benches) { const e = x / 10, n = y / 10, l = route.locate(e, n); if (Math.abs(l.lat) < 5) continue; const r = route.heading(l.s), z = groundAt(route, e, n); B.box(e, z + .42, n, 1.7, .07, .45, r, rgb('#8d6844')); B.box(e, z, n, 1.3, .42, .3, r, iron); }
  for (const [x, y] of fur.bollards) B.cyl(x / 10, groundAt(route, x / 10, y / 10), y / 10, .1, .1, .9, 6, iron);
  for (const [x, y] of fur.bikes) { const l = route.locate(x / 10, y / 10); if (Math.abs(l.lat) < 5) continue; const r = route.heading(l.s), z = groundAt(route, x / 10, y / 10); for (let k = 0; k < 5; k++) { const e = x / 10 + Math.cos(r) * k * .6, n = y / 10 + Math.sin(r) * k * .6, c = rgb(['#b33', '#357', '#333', '#c92', '#586'][(k + x) % 5 | 0] || '#333'); for (const o of [-.5, .5]) { const q = [e - Math.sin(r) * o, n + Math.cos(r) * o]; for (let j = 0; j < 10; j++) { const a = j / 10 * 6.28, b = (j + 1) / 10 * 6.28, P = (t, h) => [q[0] - Math.sin(r) * Math.cos(t) * h, z + .34 + Math.sin(t) * h, -(q[1] + Math.cos(r) * Math.cos(t) * h)]; B.quad(P(a, .29), P(b, .29), P(b, .34), P(a, .34), 0, 0, .1, .1, iron); B.quad(P(b, .29), P(a, .29), P(a, .34), P(b, .34), 0, 0, .1, .1, iron); } } B.box(e, z + .5, n, .04, .05, .9, r, c); B.box(e, z + .8, n, .04, .05, .7, r, c); } }
  // pensiline dei binari e qualche treno in sosta
  for (const p of fur.trainplat) { const r = pairs(p); B.prism(r, 0, .55, rgb('#a8a39a'), .3); const c = r.reduce((s, q) => [s[0] + q[0] / r.length, s[1] + q[1] / r.length], [0, 0]), R = r.map(q => [c[0] + (q[0] - c[0]) * .55, c[1] + (q[1] - c[1]) * .55]); B.prism(R, 4.3, 4.6, rgb('#8d9092'), .3); B.flat(R.slice().reverse(), [], 4.3, rgb('#555'), .3); for (let k = 0; k < R.length; k += 3) B.cyl(R[k][0], .5, R[k][1], .12, .12, 3.9, 6, iron); }
  let t = 0; for (const r of fur.rails) { const p = pairs(r), a = p[0], b = p[p.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (L < 150 || m[1] > 1420 || m[1] < 1300 || rnd(a[0], 3) < .45 || t > 5) continue; t++; const red = t % 2, col = red ? rgb('#a81e22') : rgb('#e4e6e6'), P = new Path2(p); for (let s = 8; s < Math.min(P.L - 28, 190); s += 26) { const q = P.at(s), w = P.at(s + 25), an = Math.atan2(w[1] - q[1], w[0] - q[0]), c = [(q[0] + w[0]) / 2, (q[1] + w[1]) / 2]; B.box(c[0], .5, c[1], 25.2, 3.4, 2.8, an, col); B.box(c[0], 2, c[1], 23, .9, 2.86, an, rgb('#1d2226')); B.box(c[0], 1.1, c[1], 25.2, .35, 2.84, an, red ? rgb('#ddd') : rgb('#1a5a3c')); } }
  scene.add(B.mesh(M.plain));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lampPos, 3)); const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), x = c.getContext('2d'), rg = x.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, 'rgba(255,214,140,1)'); rg.addColorStop(.25, 'rgba(255,186,96,.45)'); rg.addColorStop(1, 'rgba(255,160,60,0)'); x.fillStyle = rg; x.fillRect(0, 0, 64, 64);
  const halo = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 4.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); scene.add(halo);
  // chiazze di luce a terra sotto i lampioni
  const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(15, 15).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: halo.material.map, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 }), lampPos.length / 3), d = new THREE.Object3D();
  for (let i = 0; i < pool.count; i++) { d.position.set(lampPos[i * 3], lampPos[i * 3 + 1] - 5.55, lampPos[i * 3 + 2]); d.updateMatrix(); pool.setMatrixAt(i, d.matrix); } pool.frustumCulled = false; pool.visible = false; scene.add(pool);
  return { halo, pool };
}
class Path2 { constructor(p) { this.p = p; this.c = [0]; for (let i = 1; i < p.length; i++) this.c.push(this.c[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); this.L = this.c[p.length - 1]; } at(s) { let i = 0; while (i < this.c.length - 2 && this.c[i + 1] < s) i++; const a = this.p[i], b = this.p[i + 1], L = this.c[i + 1] - this.c[i] || 1, t = (s - this.c[i]) / L; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / L, (b[1] - a[1]) / L]; } }

// Auto e bus sulle corsie reali: si fermano se il tram occupa l'incrocio
export class Traffic {
  constructor(scene, route, chains) {
    const B = new Buf(), dark = rgb('#20272b'), body = [1, 1, 1];
    B.box(0, .32, 0, 4.1, .62, 1.72, 0, body); const q = [[-1.75, .86], [1.05, .86], [.45, 1.42], [-1.35, 1.42]], z = .78; // abitacolo
    for (const s of [-1, 1]) { const p = q.map(([x, y]) => [x, y, s * (y > 1 ? z - .12 : z)]); s > 0 ? B.quad(...p, 0, 0, .1, .1, dark) : B.quad(p[1], p[0], p[3], p[2], 0, 0, .1, .1, dark); }
    B.quad([1.05, .86, z], [1.05, .86, -z], [.45, 1.42, -z + .12], [.45, 1.42, z - .12], 0, 0, .1, .1, dark); B.quad([-1.75, .86, -z], [-1.75, .86, z], [-1.35, 1.42, z - .12], [-1.35, 1.42, -z + .12], 0, 0, .1, .1, dark); B.quad([-1.35, 1.43, z - .1], [.45, 1.43, z - .1], [.45, 1.43, -z + .1], [-1.35, 1.43, -z + .1], 0, 0, .1, .1, body);
    for (const x of [-1.25, 1.28]) for (const s of [-.8, .8]) B.box(x, 0, s, .62, .6, .2, 0, rgb('#111')); for (const s of [-.62, .62]) { B.box(2.04, .6, s, .06, .16, .36, 0, rgb('#fffbe8')); B.box(-2.04, .62, s, .06, .14, .36, 0, rgb('#a11')); }
    const geo = B.mesh(null).geometry, n = 64; this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .25 }), n); this.mesh.castShadow = true; this.mesh.frustumCulled = false; scene.add(this.mesh);
    this.route = route; this.cars = []; const cols = ['#d9dadb', '#8c9196', '#2b2f33', '#a6312a', '#33506b', '#e8e6df', '#5b6367', '#c9b48a'], c = new THREE.Color();
    const ch = chains.map(k => { const P = new Path2(pairs(k.p)), x = []; for (let s = 0; s < P.L; s += 1) { const a = P.at(s), l = route.locate(a[0], a[1]); if (Math.abs(l.lat) < 2.2) { if (!x.length || s - x[x.length - 1].s > 6) x.push({ s, r: l.s }); } } return { P, x, o: k.o, lat: k.o ? 0 : -1.7 }; }).filter(k => !(k.x.length > 6));
    const tot = ch.reduce((s, k) => s + k.P.L, 0); for (const k of ch) { const m = Math.max(1, Math.round(k.P.L / tot * n * .95)); for (let i = 0; i < m && this.cars.length < n; i++) { this.cars.push({ k, s: (i + .5 * rnd(i, k.P.L)) * k.P.L / m, v: 8, max: 7 + 4 * rnd(i, 3) }); this.mesh.setColorAt(this.cars.length - 1, c.set(cols[(i * 5 + k.P.L | 0) % 8])); } }
    this.mesh.count = this.cars.length; this.d = new THREE.Object3D();
  }
  update(dt, tramS, tramLen, backS) {
    this.cars.forEach((a, i) => {
      let gap = 60; for (const b of this.cars) if (b !== a && b.k === a.k) { let g = b.s - a.s; if (g < 0) g += a.k.P.L; gap = Math.min(gap, g - 5.5); }
      for (const x of a.k.x) { const g = x.s - a.s - 6; if (g > -1.5 && g < 40 && (x.r > tramS - tramLen - 6 && x.r < tramS + 70)) gap = Math.min(gap, g); }
      const want = Math.min(a.max, Math.max(0, gap * .7)); a.v += Math.max(-5 * dt, Math.min(1.8 * dt, want - a.v)); a.s += Math.max(0, a.v) * dt; if (a.s > a.k.P.L) a.s = 0;
      const p = a.k.P.at(a.s), q = a.k.P.at(Math.min(a.k.P.L, a.s + 3)), h = Math.atan2(q[1] - p[1], q[0] - p[0]) || Math.atan2(p[3], p[2]), e = p[0] - Math.sin(h) * a.k.lat, nn = p[1] + Math.cos(h) * a.k.lat; this.d.position.set(e, groundAt(this.route, e, nn), -nn); this.d.rotation.y = h; const f = Math.min(1, a.s / 6, (a.k.P.L - a.s) / 6); this.d.scale.setScalar(Math.max(.01, f)); this.d.updateMatrix(); this.mesh.setMatrixAt(i, this.d.matrix);
    }); this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// Passanti sui marciapiedi, sotto i portici e in attesa alle fermate
export class People {
  constructor(scene, route, stops, low) {
    const PZ = low ? 45 : 90, B = new Buf(), w = [1, 1, 1], skin = rgb('#d3a384'), dark = rgb('#2b2c33'); B.cyl(0, .78, 0, .17, .23, .62, 7, w); B.cyl(0, 1.4, 0, .08, .08, .1, 6, skin); B.lathe(0, 1.48, 0, [[.07, 0], [.12, .06], [.12, .18], [.05, .27]], 7, skin); B.lathe(0, 1.58, -.015, [[.128, 0], [.13, .1], [.05, .19]], 7, rgb('#3a2a20')); for (const s of [-1, 1]) B.cyl(0, .8, s * .26, .045, .06, .56, 5, w);
    const L = new Buf(); L.cyl(0, -.82, 0, .06, .09, .84, 5, dark); L.box(.06, -.84, 0, .24, .08, .1, 0, rgb('#1a1a1a'));
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), N = (low ? 150 : 280) + PZ; this.N = N; this.body = new THREE.InstancedMesh(B.mesh(null).geometry, m, N); this.legs = new THREE.InstancedMesh(L.mesh(null).geometry, m, N * 2); for (const q of [this.body, this.legs]) { q.frustumCulled = false; scene.add(q); } this.body.castShadow = this.legs.castShadow = true;
    this.route = route; this.p = []; const cols = ['#31465e', '#8c2f2a', '#d8cdb8', '#3c4a3b', '#b98a3e', '#26262b', '#7a7f86', '#a85f6b', '#e6e2da'], c = new THREE.Color();
    for (let i = 0; i < N; i++) { if (i >= N - PZ) { const g = Math.floor(i / 3); let e = -4 + 82 * rnd(g, 2), n = -92 + 76 * rnd(g, 4); if (i % 5 === 0) { e = -4 + 22 * rnd(i, 2); n = 8 + 40 * rnd(i, 4); } if (n > -44 && n < 40 && e > 15) n = -48 - 40 * rnd(i, 5); if (Math.hypot(e - 5, n + 4) < 9) e -= 13; const walk = rnd(g, 6) > .45; this.p.push({ e: e + (i % 3) * .75, n: n + (i % 2) * .6, d: rnd(g, 8) * 6.28 + (walk ? 0 : (i % 3) * 2.1), v: walk ? .9 : 0, h: .9 + .16 * rnd(i, 8), f: rnd(i, 9) * 6, r: 6 + 10 * rnd(g, 3) }); this.body.setColorAt(i, c.set(cols[i * 7 % 9])); this.legs.setColorAt(i * 2, c.set('#fff')); this.legs.setColorAt(i * 2 + 1, c); continue; } const wait = i < stops.length * 7; let s, lat; if (wait) { const t = stops[i / 7 | 0]; s = t.s - 14 + 30 * rnd(i); lat = t.side * (2.5 + 1.4 * rnd(i, 1)); } else { s = (rnd(i, 2) < .75 ? 1930 + 1000 * rnd(i, 3) : 250 + 1650 * rnd(i, 3)); lat = (rnd(i, 4) < .5 ? -1 : 1); lat *= s > 1930 ? (lat > 0 ? 7.6 : 4.4) + 2.4 * rnd(i, 5) : 12.5 + 1.2 * rnd(i, 5); }
      this.p.push({ s, lat, v: wait ? 0 : (rnd(i, 6) < .5 ? -1 : 1) * (.9 + .6 * rnd(i, 7)), h: .9 + .16 * rnd(i, 8), f: rnd(i, 9) * 6, wait }); this.body.setColorAt(i, c.set(cols[i % 9])); this.legs.setColorAt(i * 2, c.set('#fff')); this.legs.setColorAt(i * 2 + 1, c); }
    const U = new Buf(); U.lathe(0, 1.93, 0, [[.58, 0], [.45, .14], [.2, .25], [.01, .3]], 8, w); U.cyl(.0, 1.25, 0, .012, .012, .95, 4, dark);
    this.umb = new THREE.InstancedMesh(U.mesh(null).geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide }), N); this.umb.frustumCulled = false; this.umb.visible = false; scene.add(this.umb); const zero = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < N; i++) { this.umb.setMatrixAt(i, zero); this.umb.setColorAt(i, c.set(['#1f2a3c', '#7b1f1c', '#22242a', '#30543f', '#c9a227', '#54708f'][i % 6])); }
    this.d = new THREE.Object3D(); this.d.rotation.order = 'YXZ'; this.t = 0;
  }
  update(dt) {
    this.t += dt; const d = this.d; this.p.forEach((p, i) => {
      let a, h; if (p.e !== undefined) { const w = Math.sin(this.t * p.v / p.r + p.f); a = { e: p.e + Math.cos(p.d) * w * p.r * .4, n: p.n + Math.sin(p.d) * w * p.r * .4 }; h = p.d + (Math.cos(this.t * p.v / p.r + p.f) < 0 ? Math.PI : 0); } else if (p.to !== undefined) { const g = p.to - p.lat, k = Math.sign(g) * Math.min(Math.abs(g), p.sp * dt); p.lat += k; p.go = k !== 0; a = this.route.at(p.s, p.lat); h = Math.atan2(a.dx, -a.dn) + (g < 0 || (!k && p.lat < 0) ? Math.PI : 0); } else { p.s += p.v * dt; if (p.s > 2940) p.s = 1930; if (p.s < 200) p.s = 1900; a = this.route.at(p.s, p.lat); h = Math.atan2(a.dn, a.dx) + (p.wait ? -Math.sign(p.lat) * 1.57 : p.v < 0 ? Math.PI : 0); } const y = groundAt(this.route, a.e, a.n) + (p.wait ? .28 : 0), sw = p.to !== undefined ? (p.go ? Math.sin(this.t * 5 * Math.max(1.4, p.sp)) * .7 : 0) : p.wait || !p.v ? 0 : Math.sin(this.t * 6.5 * Math.abs(p.v) + p.f) * .55;
      d.position.set(a.e, y, -a.n); d.rotation.set(0, h, 0); d.scale.setScalar(p.h); d.updateMatrix(); this.body.setMatrixAt(i, d.matrix);
      for (const k of [0, 1]) { const o = (k ? 1 : -1) * .095; d.position.set(a.e - Math.sin(h) * o, y + .84 * p.h, -(a.n + Math.cos(h) * o)); d.rotation.set(0, h, k ? sw : -sw); d.updateMatrix(); this.legs.setMatrixAt(i * 2 + k, d.matrix); }
      if (this.umb.visible && i % 3) { d.position.set(a.e + Math.cos(h) * .12, y, -(a.n + Math.sin(h) * .12)); d.rotation.set(0, h, 0); d.updateMatrix(); this.umb.setMatrixAt(i, d.matrix); }
    }); this.umb.instanceMatrix.needsUpdate = true; this.body.instanceMatrix.needsUpdate = this.legs.instanceMatrix.needsUpdate = true;
  }
}

// Pioggia e neve: trattini in una scatola che segue la camera, animati dallo shader
export class Rain {
  constructor(scene, low) {
    const N = low ? 900 : 1900, p = new Float32Array(N * 6), e = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const q = [rnd(i, 1) * 44, rnd(i, 2) * 18, rnd(i, 3) * 44]; p.set(q, i * 6); p.set(q, i * 6 + 3); e[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1)); this.u = { t: { value: 0 }, speed: { value: 11 }, len: { value: .5 }, col: { value: new THREE.Color('#c9d6de') }, op: { value: .4 } };
    this.mesh = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: `attribute float e;uniform float t,speed,len;varying float a;void main(){vec3 c=cameraPosition;vec3 p=position;float k=.85+.3*fract(p.x*7.3);p.y=mod(p.y-t*speed*k,18.)-4.;p.x+=sin(t*.9+p.z)*(speed<4.?.5:0.);p.xz=mod(p.xz-c.xz,44.)-22.;float r=length(p.xz);a=smoothstep(3.,5.,r)*(1.-smoothstep(16.,22.,r));p.y+=e*len;p.x+=e*len*.08;gl_Position=projectionMatrix*viewMatrix*vec4(p+vec3(c.x,c.y,c.z),1.);}`, fragmentShader: 'varying float a;uniform vec3 col;uniform float op;void main(){gl_FragColor=vec4(col,a*op);}' }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 60; scene.add(this.mesh);
  }
  set(kind, night) { this.mesh.visible = !!kind; const s = kind === 'neve'; this.u.speed.value = s ? 1.6 : 11; this.u.len.value = s ? .06 : .55; this.u.op.value = (s ? .95 : .42) * (1 - night * .45); }
  update(dt) { this.u.t.value += dt; }
}

// Cielo con nuvole, e i colli con San Luca all'orizzonte
export function buildSky(scene) {
  const u = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, cloud: { value: .5 }, night: uniforms.uNight };
  const m = new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 top,hor,sunC,sun;uniform float cloud,night;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(y,.55));float s=max(dot(v,sun),0.);c+=sunC*(pow(s,700.)*6.+pow(s,24.)*.28+pow(s,4.)*.12);
    if(v.y>.02){vec2 p=v.xz/(v.y+.12)*1.6;float q=n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*9.)*.08;float k=smoothstep(.52,.78,q)*cloud*smoothstep(.02,.2,v.y);c=mix(c,mix(hor,vec3(1.),.55)*(1.-.85*night)+sunC*.15*s,k);}
    c+=night*step(.9975,h(floor(v.xz/(v.y+.3)*220.)))*.6*step(.1,v.y);gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(4000, 32, 20), m); s.renderOrder = -100; s.frustumCulled = false; scene.add(s);
  const B = new Buf(), H = a => { const k = Math.max(0, Math.cos((a + 1.9) * 1.05)); return 40 + 190 * k * (.72 + .28 * Math.sin(a * 9) + .1 * Math.sin(a * 23)); }; // colli a sud-ovest
  for (let a = -3.1; a < 0; a += .03) { const P = (t, r, y) => [Math.cos(t) * r, y, -Math.sin(t) * r]; B.quad(P(a, 2700, -5), P(a + .03, 2700, -5), P(a + .03, 3300, H(a + .03)), P(a, 3300, H(a)), 0, 0, 1, 1, rgb('#6f8060'), [0, .8, 0]); B.quad(P(a + .03, 2700, -5), P(a, 2700, -5), P(a, 3300, H(a)), P(a + .03, 3300, H(a + .03)), 0, 0, 1, 1, rgb('#6f8060'), [0, .8, 0]); }
  const a = Math.atan2(-1690, -3540), e = Math.cos(a) * 3250, n = Math.sin(a) * 3250, y = H(a) - 6, c = rgb('#c58a63'); B.cyl(e, y, n, 26, 26, 22, 14, c); B.cyl(e, y + 22, n, 15, 14, 12, 14, c); B.lathe(e, y + 34, n, [[14, 0], [11, 8], [5, 13], [1.5, 15], [1, 21]], 12, rgb('#8fa097'));
  const hills = B.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }), { cast: false, receive: false }); hills.frustumCulled = false; scene.add(hills);
  return { u, mesh: s };
}
