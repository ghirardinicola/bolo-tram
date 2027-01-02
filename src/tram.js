// Il tram: cinque casse articolate (34,7 m, come il CAF di Bologna), cabina e dinamica di marcia.
import * as THREE from 'three';
import { Buf, rgb } from './geo.js';
import { Kit } from './people.js';
import { hump } from './route.js';
import { uniforms } from './textures.js';

export const LENGTH = 34.7;
const SECT = [[0, 7.9], [8.2, 13.4], [13.7, 21], [21.3, 26.5], [26.8, 34.7]]; // distanze dalla testa
// colori del tram vero: bronzo, fascia oro in basso, porte rosso scuro, musetto nero
const YEL = rgb('#8c5c36'), GOLD = rgb('#b98950'), WINE = rgb('#5c141d'), BLACK = rgb('#07090a'), DARK = rgb('#15191c'), GREY = rgb('#6e7477'), LIGHT = rgb('#fff7e0');

const DOOR = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, emissive: '#6b5a34', emissiveIntensity: .7 });
function section(len, head, glass, paint) {
  const g = new THREE.Group(), B = new Buf(), V = new Buf(), h = len / 2;
  // sezione trasversale: [z, y, materiale del tratto che segue]
  const prof = [[1.14, .3, 0], [1.2, .5, 0], [1.2, 1.02, 1], [1.17, 2.72, 0], [1.1, 3.02, 2], [.82, 3.3, 2], [0, 3.34, 2]];
  const X = []; for (let x = -h; x <= h + .01; x += .5) X.push(Math.min(x, h)); if (X[X.length - 1] < h - .01) X.push(h);
  const nose = x => { const d = h - x; return head && d < 1.9 ? 1 - .26 * ((1.9 - d) / 1.9) ** 2 : 1; };
  const lift = (x, y) => { const d = h - x; return head && y > 1 ? x - Math.max(0, (y - 1) * .42) * Math.max(0, 1 - d / 1.9) : x; };
  for (const s of [-1, 1]) for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < X.length - 1; i++) {
    const [z0, y0, m] = prof[k], [z1, y1] = prof[k + 1], x0 = X[i], x1 = X[i + 1], P = (x, y, z) => [lift(x, y), y, s * z * nose(x)];
    const q = [P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z1), P(x0, y1, z1)]; if (s < 0) q.reverse();
    (m === 1 ? V : B).quad(...q, 0, 0, .1, .1, m === 0 ? (k === 0 ? GOLD : YEL) : m === 2 ? YEL : DARK);
  }
  const end = (x, s) => { const c = nose(x), pts = prof.slice(0, -1); for (let k = 0; k < pts.length - 1; k++) { const [z0, y0, m] = pts[k], [z1, y1] = pts[k + 1], X = y => lift(x, y); const q = [[X(y0), y0, z0 * c], [X(y0), y0, -z0 * c], [X(y1), y1, -z1 * c], [X(y1), y1, z1 * c]]; if (s < 0) q.reverse(); B.quad(...q, 0, 0, .1, .1, head && s > 0 ? (k ? YEL : GOLD) : DARK); } };
  end(h, 1); end(-h, -1);
  const doors = len > 7 ? (head ? [-1.9, 1] : [-1.9, 1.9]) : [0];
  for (const x of doors) for (const s of [-1, 1]) { B.box(x, .36, -s * 1.19, 1.42, 2.36, .06, 0, WINE); V.box(x, .6, -s * 1.2, 1.24, 1.98, .07, 0, DARK); B.box(x, .36, -s * 1.215, .05, 2.36, .07, 0, WINE); B.box(x, 2.72, -s * 1.15, 1.9, .3, .1, 0, WINE); }
  g.userData.open = [-1, 1].map(s => { const D = new Buf(); for (const x of doors) { D.box(x, .62, -s * 1.235, 1.2, 1.94, .04, 0, rgb('#e9dcb9')); D.box(x, .62, -s * 1.262, .05, 1.94, .03, 0, rgb('#b8902c')); for (const k of [-.86, .86]) D.box(x + k, .5, -s * 1.27, .56, 2.12, .05, 0, rgb('#4a4f50')); } const m = D.mesh(DOOR, { cast: false }); m.visible = false; g.add(m); return m; }); // [destra, sinistra]
  for (let x = -h + .1; x < h - (head ? 2 : 0); x += 1.9) for (const s of [-1, 1]) B.box(x, 1.02, -s * 1.19, .12, 1.7, .05, 0, DARK);
  B.box(0, 3.3, 0, len * .62, .24, 1.5, 0, GREY); for (const x of [-h * .55, h * .5]) for (const s of [-.72, .72]) B.box(x, .05, s, 1.5, .5, .14, 0, rgb('#222'));
  if (head) front(g, B, V, h, lift, nose);
  for (const [b, m] of [[B, paint], [V, glass]]) { const q = b.mesh(m); q.matrixAutoUpdate = true; g.add(q); }
  return g;
}

// Musetto: maschera nera a U con parabrezza alto, display, fari e montanti in bronzo
let decal; function decals() {
  if (decal) return decal; const c = Object.assign(document.createElement('canvas'), { width: 512, height: 256 }), g = c.getContext('2d'); g.textAlign = 'center'; g.fillStyle = '#ffb02e'; g.font = '600 92px "Barlow Condensed",sans-serif'; g.fillText('LINEA ROSSA', 256, 98, 490); g.fillStyle = '#f4efe2'; g.font = '600 84px "Barlow Condensed",sans-serif'; g.fillText('TBO 001', 256, 222);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return decal = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .3, toneMapped: false });
}
function front(g, B, V, h, lift, nose) {
  const X = (y, o) => lift(h, y) + o, M = [[.66, .3], [.72, .5], [.84, .68], [1.05, .79], [1.3, .825], [2.72, .825], [3.02, .775], [3.2, .62], [3.27, .45]];
  const face = (buf, rows, o, col) => { for (let k = 0; k < rows.length - 1; k++) { const [y0, a] = rows[k], [y1, b] = rows[k + 1]; buf.quad([X(y0, o), y0, a], [X(y0, o), y0, -a], [X(y1, o), y1, -b], [X(y1, o), y1, b], 0, 0, .1, .1, col); } };
  face(B, M, .02, BLACK); face(V, [[1.2, .75], [1.45, .78], [2.6, .78]], .035, DARK);
  const patch = (pts, o, col) => { const q = pts.map(([y, z]) => [X(y, o), y, z]); B.quad(...q, 0, 0, .1, .1, col, [1, .2, 0]); };
  for (const s of [-1, 1]) { const P = a => s > 0 ? a : a.slice().reverse(); // fari bianchi e luci rosse a mezzaluna
    patch(P([[.98, s * .72], [.98, s * .5], [1.08, s * .46], [1.1, s * .76]]), .04, LIGHT);
    patch(P([[.8, s * .6], [.74, s * .36], [.79, s * .36], [.86, s * .66]]), .04, rgb('#d01a1a')); patch(P([[.89, s * .68], [.83, s * .4], [.86, s * .4], [.93, s * .72]]), .04, rgb('#e07a1c'));
    for (let x = h - .62; x < h - .01; x += .2) { const a = x, b = Math.min(h, x + .2), Q = (x, y, z) => [lift(x, y), y, s * (z * nose(x) + .012)], q = [Q(a, 1.0, 1.2), Q(b, 1.0, 1.2), Q(b, 2.74, 1.17), Q(a, 2.74, 1.17)]; if (a > h - .45) B.quad(...(s > 0 ? q : q.reverse()), 0, 0, .1, .1, YEL); }
    B.box(h - 2.05, 1.0, -s * 1.17, .3, 1.74, .1, 0, YEL); B.box(h - 1.0, 2.55, -s * 1.22, .1, .1, .3, 0, BLACK); }
  B.box(h - .02, .34, 0, .16, .2, 1.45, 0, GOLD);
  const plate = (v0, v1, q) => { const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(q.flat(), 3)); m.setAttribute('uv', new THREE.Float32BufferAttribute([0, v0, 1, v0, 1, v1, 0, v1], 2)); m.setIndex([0, 1, 2, 0, 2, 3]); g.add(new THREE.Mesh(m, decals())); };
  plate(.55, 1, [[X(2.72, .04), 2.72, .55], [X(2.72, .04), 2.72, -.55], [X(2.98, .04), 2.98, -.55], [X(2.98, .04), 2.98, .55]]);
  for (const s of [-1, 1]) { const a = h - 1.65, b = h - 1.0, za = s * (1.2 * nose(a) + .03), zb = s * (1.2 * nose(b) + .03), q = [[a, .76, za], [b, .76, zb], [b, .96, zb], [a, .96, za]]; plate(.05, .48, s > 0 ? q : [q[1], q[0], q[3], q[2]]); }
}

export class TramBody {
  constructor(scene) {
    const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .35, envMapIntensity: 1 }), glass = new THREE.MeshStandardMaterial({ color: '#2a3237', roughness: .06, metalness: .6, emissive: '#ffdf9e', emissiveIntensity: 0 });
    this.glass = glass; this.s = SECT.map(([a, b], i) => { const g = section(b - a, i === 0 || i === 4, glass, paint); if (i === 4) g.userData.flip = true; scene.add(g); return g; });
    this.bel = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.62, 2.75, 2.16), new THREE.MeshStandardMaterial({ color: '#1b1d1f', roughness: 1 })); scene.add(m); this.bel.push(m); }
  }
  // dentro: si spengono le casse esterne e si accendono gli interni (costruiti la prima volta che si sale)
  inside(v) {
    if (v === this.in) return; this.in = v; if (v && !this.rooms) this.rooms = SECT.map(([a, b], i) => { const r = room(b - a, i === 0 || i === 4, i); this.s[i].add(r.g); return r; });
    this.s.forEach((g, i) => { for (const o of g.children) if (o !== this.rooms?.[i].g) { o.userData.was ??= true; o.visible = !v && !g.userData.open.includes(o); } if (this.rooms) this.rooms[i].g.visible = v; }); for (const b of this.bel) b.visible = !v;
  }
  sign(top, name) { // schermi interni
    if (!this.in || !board.c || board.was === top + name) return; board.was = top + name; const c = board.c.getContext('2d'); c.fillStyle = '#14181a'; c.fillRect(0, 0, 768, 160); c.fillStyle = '#b3261e'; c.fillRect(0, 0, 18, 160); c.textBaseline = 'alphabetic'; c.fillStyle = '#c9cfd1'; c.font = '500 38px "Barlow Condensed",sans-serif'; c.fillText(top, 46, 52); c.fillStyle = '#ffffff'; c.font = '600 74px "Barlow Condensed",sans-serif'; c.fillText(name, 46, 128, 690); board.t.needsUpdate = true;
  }
  leaves(side) { this.rooms?.forEach((r, i) => r.leaf.forEach((m, k) => { m.visible = side !== (k ? 1 : -1) * (i === 4 ? -1 : 1); })); }
  place(path, front, dir = 1, y = hump) {
    const put = (o, a, b, dy, flip) => { const p = path.at(front - dir * a), q = path.at(front - dir * b), yp = y(front - dir * a), yq = y(front - dir * b), L = Math.hypot(p.e - q.e, p.n - q.n) || 1; o.position.set((p.e + q.e) / 2, (yp + yq) / 2 + dy, -(p.n + q.n) / 2); o.rotation.set(0, Math.atan2(p.n - q.n, p.e - q.e), Math.atan2(yp - yq, L), 'YXZ'); if (flip) { o.rotation.y += Math.PI; o.rotation.z *= -1; } };
    SECT.forEach(([a, b], i) => put(this.s[i], a, b, 0, i === 4)); for (let i = 0; i < 4; i++) put(this.bel[i], SECT[i][1] - .15, SECT[i + 1][0] + .15, 1.75);
  }
  doors(side) { this.leaves(side); this.s.forEach((g, i) => g.userData.open.forEach((m, k) => { m.visible = !this.in && side === (k ? 1 : -1) * (i === 4 ? -1 : 1); })); } // 1 sinistra, -1 destra, 0 chiuse
  night(v) { AIR.emissiveIntensity = WOOD.emissiveIntensity = .34 + v * .4; this.glass.emissiveIntensity = v * .55; }
  set visible(v) { for (const o of [...this.s, ...this.bel]) o.visible = v; }
}

// ------------------------------------------------------------ interno
// Ripreso dalle foto del tram in fabbrica (marzo 2025): sedili in finto legno a coppie su basi grigie, pareti crema, rosso vicino
// alla cabina, soffitto grigio incassato fra due strisce di luce e due cassoni chiari, mancorrenti in acciaio con maniglie ad anello.
const AIR = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, emissive: '#f8f3ea', emissiveIntensity: .3 }), LAMP = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const glow = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor;'); }; AIR.onBeforeCompile = glow;
const WOOD = AIR.clone(); WOOD.onBeforeCompile = s => { // venature verticali, diverse da un sedile all'altro
  glow(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat wg=vW.z*420.+sin(vW.y*5.+vW.x*3.)*1.6,wn=sin(wg)*.5+sin(wg*2.3+1.)*.3+sin(wg*.37+2.)*.5;diffuseColor.rgb*=1.+.11*wn*clamp(1.6-fwidth(wg),0.,1.);').replace('totalEmissiveRadiance *= vColor;', 'totalEmissiveRadiance *= diffuseColor.rgb;'); };
const PANE = new THREE.MeshStandardMaterial({ color: '#cfe0e4', roughness: .05, metalness: .2, transparent: true, opacity: .09, depthWrite: false, side: THREE.DoubleSide });
const board = { c: null, t: null, m: null, was: '' };
function screen() { board.c = Object.assign(document.createElement('canvas'), { width: 768, height: 160 }); board.t = new THREE.CanvasTexture(board.c); board.t.colorSpace = THREE.SRGBColorSpace; board.t.anisotropy = 4; board.m = new THREE.MeshBasicMaterial({ map: board.t, toneMapped: false }); }
const extrude = (pts, w, soft, b = .01) => { const v = pts.map(q => new THREE.Vector2(...q)), g = new THREE.ExtrudeGeometry(new THREE.Shape(soft ? new THREE.SplineCurve(v).getPoints(pts.length * 3) : v), { depth: w, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 4 }); return g.translate(0, 0, -w / 2); };
const STEEL = '#b9b6ae', BASE = '#87908f', RED = '#a61f2b';
function seats() { // coppia di posti rivolta verso +x, e seggiolino rosso con i braccioli
  const base = new Kit(), wood = new Kit(), red = new Kit();
  base.add(extrude([[.2, 0], [.23, .385], [-.13, .4], [-.2, .74], [-.235, 1.06], [-.3, 1.06], [-.32, 0]], .9, false), BASE);
  for (const z of [-.235, .235]) {
    wood.add(extrude([[.27, .385], [.25, .425], [.08, .422], [-.06, .43], [-.125, .5], [-.17, .72], [-.178, .77], [-.196, .765], [-.19, .7], [-.15, .47], [-.1, .405], [.05, .4], [.23, .402]], .39, true, .006), '#a98c75', { at: [0, 0, z] });
    wood.add(extrude([[-.178, .8], [-.2, .96], [-.215, 1.07], [-.25, 1.105], [-.315, 1.09], [-.315, 1.07], [-.25, 1.08], [-.235, 1.05], [-.215, .94], [-.198, .8]], .39, true, .006), '#a98c75', { at: [0, 0, z] });
  }
  for (const z of [-.235, .235]) base.add(new THREE.BoxGeometry(.03, .03, .4), '#2c2f30', { at: [-.196, .775, z], rot: [0, 0, .1] }); // fuga scura fra schienale e poggiatesta
  red.add(extrude([[.24, .41], [.22, .46], [0, .45], [-.1, .5], [-.17, .78], [-.2, 1.04], [-.235, 1.03], [-.21, .76], [-.15, .46], [-.06, .4]], .42, true, .012), RED); red.add(new THREE.BoxGeometry(.3, .09, .36), BASE, { at: [-.1, .34, 0] });
  for (const z of [-.25, .25]) { const c = new THREE.CatmullRomCurve3([[-.19, .68, z], [.0, .7, z], [.2, .68, z], [.24, .62, z], [.1, .5, z], [-.13, .46, z]].map(q => new THREE.Vector3(...q))); red.add(new THREE.TubeGeometry(c, 14, .018, 6), '#c9cbc8'); }
  return { base: base.geometry(), wood: wood.geometry(), red: red.geometry() };
}
const rn = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
let SEAT; function room(len, head, id) {
  const g = new THREE.Group(), B = new Buf(), G = new Buf(), K = new Kit(), N = new Kit(), h = len / 2, far = head ? h - 2.15 : h + .15, W = 1.13, F = .36, wall = rgb('#ded8c9'), frame = rgb('#3a3f42'), dark = rgb('#1c2022'), red = rgb(RED); if (!board.c) screen(); SEAT ??= seats();
  const doors = len > 7 ? (head ? [-1.9, 1] : [-1.9, 1.9]) : [0], a = -h - .15, L = far - a, mid = (far + a) / 2, leaf = [new Buf(), new Buf()], at = doors.slice().sort((p, q) => p - q);
  const tube = (pts, r = .017, col = STEEL) => K.add(pts.length > 2 ? new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q)), false, 'catmullrom', .35), 18, r, 8) : new THREE.TubeGeometry(new THREE.LineCurve3(...pts.map(q => new THREE.Vector3(...q))), 1, r, 8), col);
  // striscia lungo il tram fra due punti della sezione, sempre girata verso il centro
  const strip = (buf, s, z0, y0, z1, y1, col, x0 = a, x1 = far) => { const q = [[x0, y0, s * z0], [x1, y0, s * z0], [x1, y1, s * z1], [x0, y1, s * z1]], l = Math.hypot(z1 - z0, y1 - y0) || 1; let n = [0, (z1 - z0) / l, -s * (y1 - y0) / l]; const inward = n[1] * (1.5 - (y0 + y1) / 2) - n[2] * s * (z0 + z1) / 2; if (inward < 0) n = n.map(t => -t); const ny = (q[1][0] - q[0][0]) * (q[3][2] - q[0][2]) * -1; if ((ny * n[1] || (q[1][0] - q[0][0]) * (q[3][1] - q[0][1]) * n[2]) < 0) q.reverse(); buf.quad(...q, 0, 0, 1, .1, col, n); };
  // pavimento in gomma grigia, con una fascia scura ai bordi
  strip(B, 1, -W, F, W, F, rgb('#8d9592')); for (const s of [-1, 1]) { strip(B, s, W - .09, F + .004, W, F + .004, rgb('#5f6866')); }
  const lamps = new Buf();
  for (const s of [-1, 1]) {
    strip(B, s, 0, 2.74, .4, 2.74, rgb('#aaa8a2')); strip(B, s, .4, 2.74, .415, 2.68, rgb('#6f6e6a')); strip(B, s, .415, 2.68, .53, 2.68, rgb('#85847f')); // pannello centrale e griglia dell'aria
    strip(lamps, s, .528, 2.682, .656, 2.682, rgb('#ffffff')); strip(B, s, .65, 2.7, .74, 2.44, rgb('#efeade')); strip(B, s, .74, 2.44, .78, 2.38, rgb('#b9b3a5')); strip(B, s, .78, 2.38, W + .02, 2.33, rgb('#cdc6b7')); // cassone: fronte chiaro, spigolo, fondo in ombra
    for (let x = a + .03; x < far; x += .06) B.quad([x, 2.679, s * .435], [x + .03, 2.679, s * .435], [x + .03, 2.679, s * .51], [x, 2.679, s * .51], 0, 0, 1, 1, rgb('#45474a'), [0, -1, 0]); // fori della griglia
    for (let x = a + .9; x < far; x += 1.8) { strip(B, s, .652, 2.695, .738, 2.445, rgb('#a39d8f'), x, x + .012); strip(B, s, .78, 2.377, W, 2.327, rgb('#9a9486'), x, x + .012); strip(B, s, 0, 2.737, .4, 2.737, rgb('#77756f'), x, x + .014); }
    B.box(mid, 2.28, s * (W + .035), L, .42, .07, 0, wall);
    const z = s * (W + .02), cuts = [a, ...at.flatMap(x => [x - .7, x + .7]), far];
    for (let k = 0; k < cuts.length; k += 2) {
      const x0 = cuts[k], x1 = cuts[k + 1], w = x1 - x0; if (w < .1) continue; const m = (x0 + x1) / 2; B.box(m, F, z, w, .64, .05, 0, wall); B.box(m, F, z - s * .03, w, .1, .03, 0, frame); B.box(m, 1.0, z - s * .025, w, .03, .09, 0, rgb('#b7bab7')); const n = Math.max(1, Math.round(w / 2));
      for (let j = 0; j <= n; j++) B.box(x0 + w * j / n, 1.0, z, j % n ? .12 : .1, 1.34, .08, 0, wall);
      for (let j = 0; j < n; j++) { const p0 = x0 + w * j / n + .055, p1 = x0 + w * (j + 1) / n - .055, c = (p0 + p1) / 2; for (const y of [1.03, 2.255]) B.box(c, y, z, p1 - p0, .035, .06, 0, dark); for (const x of [p0, p1]) B.box(x, 1.03, z, .03, 1.25, .06, 0, dark); G.quad([p0, 1.06, z], [p1, 1.06, z], [p1, 2.28, z], [p0, 2.28, z], 0, 0, 1, 1, [1, 1, 1]); strip(B, s, W - .075, 2.33, W - .06, 2.235, rgb('#f2eddf'), p0, p1); strip(B, s, W - .06, 2.235, W, 2.235, rgb('#c3bcab'), p0, p1); // tendina arrotolata
        B.box(c - .2, .86, s * (W - .007), .09, .05, .012, 0, dark); } }
    for (const x of at) {
      const D = leaf[s > 0 ? 1 : 0]; for (const k of [-.34, .34]) { D.box(x + k, F, z, .66, .2, .045, 0, red); D.box(x + k, 2.16, z, .66, .14, .045, 0, red); for (const q of [-.305, .305]) D.box(x + k + q, F + .2, z, .05, 1.62, .045, 0, red); D.box(x + k - Math.sign(k) * .23, 1.25, z - s * .035, .02, .5, .03, 0, rgb('#c9cbc8')); }
      strip(B, s, W - .04, 2.34, W - .03, 2.24, rgb('#2a2e30'), x - .72, x + .72); strip(B, s, W - .03, 2.24, W + .06, 2.24, rgb('#202426'), x - .72, x + .72); strip(lamps, s, W - .042, 2.3, W - .038, 2.285, rgb('#ff5a4a'), x - .5, x + .5); // architrave con la spia
      for (const k of [-.76, .76]) { tube([[x + k, F, s * .9], [x + k, 2.36, s * .9]], .019); B.box(x + k, F, s * (W + .88) / 2, .035, .74, W - .88, 0, rgb(BASE)); } }
    // mancorrente sotto la luce, appeso a staffe corte, con le maniglie ad anello
    tube([[a, 2.5, s * .47], [far, 2.5, s * .47]], .018); for (let x = a + .6; x < far; x += 1.8) tube([[x, 2.5, s * .47], [x, 2.7, s * .47]], .016);
    for (let x = a + .35; x < far; x += .72) { const c = '#d4d5d1'; K.add(new THREE.BoxGeometry(.05, .07, .05), c, { at: [x, 2.47, s * .47] }); K.add(new THREE.TorusGeometry(.055, .009, 6, 16), c, { at: [x, 2.35, s * .47], k: [1, 1.7, 1] }); }
  }
  // posti: nelle campate lunghe un salottino, in quelle corte una coppia; vicino alle porte centrali i seggiolini rossi
  const zones = []; let p0 = a + .22; for (const x of at) { zones.push([p0, x - .8]); p0 = x + .8; } zones.push([p0, far - .08]);
  const pair = (x, d, s) => { K.addRaw(SEAT.base, x, F, s * .66, d); N.addRaw(SEAT.wood, x, F, s * .66, d); const X = x - d * .27; tube([[X, F + 1.06, s * .24], [X, F + 1.3, s * .24], [X + d * .02, F + 1.62, s * .3], [X + d * .03, 2.22, s * .46], [X + d * .03, 2.5, s * .47]], .019); };
  for (const [x0, x1] of zones) { const w = x1 - x0; for (const s of [-1, 1]) { if (w < .55) continue; if (!head && len < 7 && s > 0) { for (const [x, d] of w > 1.5 ? [[x0 + .3, 1], [x1 - .3, -1]] : [[(x0 + x1) / 2, 1]]) K.addRaw(SEAT.red, x, F, s * .84, d); } else if (w < 1.55) pair((x0 + x1) / 2 + .04, x0 < 0 ? 1 : -1, s); else { pair(x0 + .34, 1, s); pair(x1 - .34, -1, s); } } }
  // parete della cabina: pannelli rossi ai lati, porta di vetro scuro al centro
  if (head) { const x = far - .01, face = (z0, z1, y0, y1, c, o = 0) => B.quad([x - o, y0, z0], [x - o, y0, z1], [x - o, y1, z1], [x - o, y1, z0], 0, 0, 1, 1, c, [-1, 0, 0]); face(-W, W, F, 2.74, red); face(-.44, .44, F, 2.66, dark, .01); face(-.47, -.44, F, 2.68, rgb('#8a8d8b'), .012); face(.44, .47, F, 2.68, rgb('#8a8d8b'), .012); face(.3, .42, 1.3, 1.46, rgb('#b9bcb9'), .02); }
  // giunti fra le casse: soffietto scuro con cornice
  for (const x of head ? [a + .15] : [a + .15, far - .15]) for (const s of [-1, 1]) { B.box(x, F, s * (W - .03), .34, 2.0, .08, 0, rgb('#4d5456')); for (const k of [-.18, .18]) B.box(x + k, F, s * (W - .045), .03, 2.0, .11, 0, rgb('#a9acaa')); }
  // schermo della prossima fermata, appeso al centro e leggibile da entrambi i lati
  if (!head || id) { const x = at[at.length - 1] + .2; for (const r of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.8, .17), board.m); m.position.set(x - r * .036, 2.56, 0); m.rotation.y = -r * Math.PI / 2; g.add(m); } B.box(x, 2.46, 0, .06, .2, .84, 0, dark); for (const s of [-1, 1]) B.box(x, 2.66, s * .3, .02, .08, .02, 0, dark); }
  const solid = (k, m) => { const o = new THREE.Mesh(k.geometry(), m); o.castShadow = o.receiveShadow = true; return o; }, gm = G.mesh(PANE, { cast: false, receive: false }); gm.renderOrder = 5;
  g.add(B.mesh(AIR), solid(K, AIR), solid(N, WOOD), gm, lamps.mesh(LAMP, { cast: false, receive: false })); const leafM = leaf.map(b => { const m = b.mesh(AIR); g.add(m); return m; }); return { g, leaf: leafM };
}

// Posto di guida: il punto da cui si guarda e il telaio del parabrezza. Il banco manca apposta: copriva la strada.
export class Cab {
  // montanti e traverse sottili attorno al parabrezza: y è misurata dagli occhi del conducente (2,16 m)
  constructor(scene) {
    this.g = new THREE.Group(); scene.add(this.g); this.f = new THREE.Group(); this.f.position.y = 2.16; this.g.add(this.f);
    const m = new THREE.MeshLambertMaterial({ color: '#4a5256', emissive: '#14181a' }), box = new THREE.BoxGeometry(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    const bar = (a, b, w, d) => { const o = new THREE.Mesh(box, m), p = new THREE.Vector3(...a), v = new THREE.Vector3(...b).sub(p), L = v.length(), x = v.clone().divideScalar(L), z = new THREE.Vector3().crossVectors(x, Math.abs(x.y) > .8 ? new THREE.Vector3(0, 0, 1) : up).normalize(); o.matrixAutoUpdate = false; o.matrix.makeBasis(x.clone().multiplyScalar(L), new THREE.Vector3().crossVectors(z, x).multiplyScalar(d), z.multiplyScalar(w)).setPosition(p.addScaledVector(v, .5)); this.f.add(o); };
    bar([.35, .8, -1], [.35, .8, 1], .07, .07); bar([.62, -.72, -1.05], [.62, -.72, 1.05], .07, .06);
    for (const k of [-1, 1]) { bar([.625, -.75, k * 1.02], [.34, .83, k * .96], .08, .07); bar([-1.9, -.75, k * 1.05], [-1.9, .83, k * .98], .07, .09); bar([.64, -.72, k * 1.03], [-3, -.72, k * 1.06], .06, .06); bar([.37, .8, k * .97], [-3, .8, k * .98], .07, .07); }
  }
  // su uno schermo stretto il telaio si stringe, così i montanti restano ai bordi della vista
  fit(camera, w, h) { const t = Math.tan(camera.fov * Math.PI / 360); this.f.scale.set(1, Math.min(1.25, t * 1.44), Math.min(1, t * w / h * 1.4)); }
  place(path, front) { const p = path.at(front - .9), q = path.at(front - 6), L = Math.hypot(p.e - q.e, p.n - q.n), yp = hump(front - .9), yq = hump(front - 6); this.g.position.set(p.e, yp, -p.n); this.g.rotation.set(0, Math.atan2(p.n - q.n, p.e - q.e), Math.atan2(yp - yq, L), 'YXZ'); }
}

export const NOTCH_MIN = -5, NOTCH_MAX = 4;
export class Motion {
  constructor(s) { this.s = s; this.v = 0; this.a = 0; this.notch = 0; this.locked = true; }
  step(dt) {
    const n = this.notch, v = this.v; let t = n > 0 && !this.locked ? n / 4 * 1.1 * Math.min(1, 7.5 / Math.max(v, .1)) : n === -5 ? -2.7 : n < 0 ? n / 4 * 1.3 : 0;
    if (v > .02) t -= .02 + v * v * .0006; const grade = (hump(this.s) - hump(this.s - 20)) / 20; if (v > .05 || n > 0) t -= 9.81 * grade * .8;
    const k = n === -5 ? 4 : 1.5, pa = this.a; this.a += Math.max(-k * dt, Math.min(k * dt, t - this.a)); this.jerk = (this.a - pa) / dt;
    this.v = Math.max(0, v + this.a * dt); if (this.v < .12 && n <= 0) { this.v = 0; this.a = 0; } if (this.v === 0 && this.a < 0) this.a = 0; this.s += this.v * dt;
  }
}
