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
  night(v) { AIR.emissiveIntensity = (.3 + v * .75); LAMP.color.set(v > .3 ? '#fff3d8' : '#e9e6dc'); this.glass.emissiveIntensity = v * .55; }
  set visible(v) { for (const o of [...this.s, ...this.bel]) o.visible = v; }
}

// ------------------------------------------------------------ interno
// Arredo immaginato: pareti chiare, pavimento effetto legno, sedili sagomati con bordo oro, porte rosso scuro come fuori.
const AIR = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, emissive: '#fff0d8', emissiveIntensity: .3 }), LAMP = new THREE.MeshBasicMaterial({ color: '#e9e6dc' });
AIR.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor;'); };
const PANE = new THREE.MeshStandardMaterial({ color: '#cfe0e4', roughness: .05, metalness: .2, transparent: true, opacity: .09, depthWrite: false, side: THREE.DoubleSide });
const board = { c: null, t: null, m: null, was: '' };
function screen() { board.c = Object.assign(document.createElement('canvas'), { width: 768, height: 160 }); board.t = new THREE.CanvasTexture(board.c); board.t.colorSpace = THREE.SRGBColorSpace; board.t.anisotropy = 4; board.m = new THREE.MeshBasicMaterial({ map: board.t, toneMapped: false }); }
const smooth = (pts, curve = 12) => new THREE.Shape(new THREE.SplineCurve(pts.map(q => new THREE.Vector2(...q))).getPoints(pts.length * curve / 3 | 0));
function seatKit() { // scocca curva, cuscino e schienale imbottiti; guarda verso +x
  const K = new Kit(), ex = (pts, w, b = .012) => { const g = new THREE.ExtrudeGeometry(smooth(pts), { depth: w, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -w / 2); return g; };
  K.add(ex([[.24, .395], [.05, .375], [-.12, .385], [-.2, .46], [-.235, .7], [-.285, 1.06], [-.255, 1.1], [-.2, .76], [-.155, .5], [-.08, .43], [.06, .415], [.24, .43], [.265, .41]], .4), '#4b4f52');
  K.add(ex([[.225, .44], [.08, .428], [-.07, .44], [-.06, .485], [.1, .482], [.225, .488], [.25, .465]], .35, .018), '#8a3a35'); K.add(ex([[-.145, .53], [-.185, .76], [-.225, 1], [-.195, 1.02], [-.135, .78], [-.095, .55], [-.115, .525]], .34, .018), '#8a3a35');
  K.add(new THREE.CapsuleGeometry(.014, .3, 4, 8), '#c79a4e', { at: [-.272, 1.115, 0], rot: [Math.PI / 2, 0, 0] }); K.add(new THREE.CylinderGeometry(.028, .04, .38, 10), '#8f9496', { at: [-.02, .19, 0] }); return K.geometry();
}
const rn = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
let SEAT; function room(len, head, id) {
  const g = new THREE.Group(), B = new Buf(), G = new Buf(), K = new Kit(), h = len / 2, far = head ? h - 2.15 : h + .15, W = 1.13, F = .36, wall = rgb('#dedbd2'), low = rgb('#8e9294'), wine = rgb('#6a1f26'), dark = rgb('#23272a'), steel = '#c3a052', ceil = rgb('#f1eee6'); if (!board.c) screen(); SEAT ??= seatKit();
  const doors = len > 7 ? (head ? [-1.9, 1] : [-1.9, 1.9]) : [0], a = -h - .15, L = far - a, mid = (far + a) / 2, leaf = [new Buf(), new Buf()], at = doors.slice().sort((p, q) => p - q);
  const tube = (x, y, z, l, r = .016, rot = [0, 0, 0]) => K.add(new THREE.CylinderGeometry(r, r, l, 10), steel, { at: [x, y, z], rot });
  for (let z = -W; z < W - .01; z += W / 7) { const k = .86 + .2 * rn(z, 3), c = rgb('#a07c58', k); B.quad([a, F, z + W / 7], [far, F, z + W / 7], [far, F, z], [a, F, z], 0, 0, 1, .1, c, [0, 1, 0]); } for (const s of [-1, 1]) B.box(mid, F, s * (W - .02), L, .1, .03, 0, dark);
  // parete e cielo in un solo profilo curvo, sopra i finestrini
  const prof = [[W, 2.28], [W - .01, 2.42], [W - .07, 2.55], [W - .2, 2.65], [W - .42, 2.71], [.34, 2.73], [0, 2.73]]; for (const s of [-1, 1]) for (let k = 0; k < prof.length - 1; k++) { const [z0, y0] = prof[k], [z1, y1] = prof[k + 1], q = [[a, y0, s * z0], [far, y0, s * z0], [far, y1, s * z1], [a, y1, s * z1]]; if (s < 0) q.reverse(); const l = Math.hypot(z1 - z0, y1 - y0); B.quad(...(s > 0 ? [q[1], q[0], q[3], q[2]] : [q[1], q[0], q[3], q[2]]), 0, 0, 1, .1, ceil, [0, -(z0 - z1) / l, -s * (y1 - y0) / l]); }
  B.box(mid, 2.74, 0, L, .03, 2 * W, 0, ceil);
  const lamps = new Buf(); for (const s of [-1, 1]) lamps.quad([a + .1, 2.7, s * .74 - .05], [far - .1, 2.7, s * .74 - .05], [far - .1, 2.7, s * .74 + .05], [a + .1, 2.7, s * .74 + .05], 0, 0, 1, 1, rgb('#fff'), [0, -1, 0]);
  for (const s of [-1, 1]) {
    B.box(mid, 2.28, s * (W + .035), L, .42, .07, 0, ceil); // chiude lo spiraglio fra i montanti e il cielo
    const z = s * (W + .02), cuts = [a, ...at.flatMap(x => [x - .68, x + .68]), far];
    for (let k = 0; k < cuts.length; k += 2) {
      const x0 = cuts[k], x1 = cuts[k + 1], w = x1 - x0; if (w < .1) continue; const m = (x0 + x1) / 2; B.box(m, F, z, w, .36, .05, 0, low); B.box(m, F + .36, z, w, .3, .05, 0, wall); B.box(m, 1.01, z - s * .02, w, .035, .1, 0, rgb('#c79a4e')); const n = Math.max(1, Math.round(w / 2));
      for (let j = 0; j <= n; j++) B.box(x0 + w * j / n, 1.0, z, j % n ? .09 : .07, 1.3, .07, 0, j % n ? wall : dark); // montanti sottili
      for (let j = 0; j < n; j++) { const p0 = x0 + w * j / n + .045, p1 = x0 + w * (j + 1) / n - .045; for (const y of [1.045, 2.27]) B.box((p0 + p1) / 2, y, z, p1 - p0, .025, .06, 0, dark); G.quad([p0, 1.06, z], [p1, 1.06, z], [p1, 2.28, z], [p0, 2.28, z], 0, 0, 1, 1, [1, 1, 1]); } }
    for (const x of at) {
      const D = leaf[s > 0 ? 1 : 0]; for (const k of [-.33, .33]) { D.box(x + k, F, z, .64, .22, .045, 0, wine); D.box(x + k, 2.2, z, .64, .12, .045, 0, wine); for (const q of [-.295, .295]) D.box(x + k + q, F + .22, z, .05, 1.64, .045, 0, wine); } B.box(x, 2.24, s * (W - .005), 1.43, .22, .13, 0, wine); { const q = [[x - .715, 2.24, W - .07], [x + .715, 2.24, W - .07], [x + .715, 2.24, W + .06], [x - .715, 2.24, W + .06]].map(([X, y, z]) => [X, y, s * z]); B.quad(...(s > 0 ? q : q.reverse()), 0, 0, 1, 1, wine, [0, -1, 0]); }
      for (const k of [-.74, .74]) { tube(x + k, 1.5, s * .84, 2.3, .018); B.box(x + k, F, s * (W + .84) / 2, .03, .5, W - .84, 0, low); } }
    tube(mid, 2.5, s * .4, L, .014, [0, 0, Math.PI / 2]); for (let x = a + .5; x < far; x += .9) { const c = '#2b2f31'; K.add(new THREE.BoxGeometry(.022, .17, .012), c, { at: [x, 2.41, s * .4] }); K.add(new THREE.TorusGeometry(.052, .011, 6, 14), c, { at: [x, 2.275, s * .4] }); }
  }
  // sedili a coppie fra le porte; l'ultima fila guarda indietro e forma un salottino
  const zones = []; let p0 = a + .3; for (const x of at) { zones.push([p0, x - .82]); p0 = x + .82; } zones.push([p0, far - .12]);
  for (const [x0, x1] of zones) { const n = Math.floor((x1 - x0) / .8); for (let k = 0; k < n; k++) { const x = x0 + (x1 - x0) * (k + .5) / n, d = n > 1 && k === n - 1 ? -1 : 1; for (const s of [-1, 1]) { for (const z of [.87, .44]) K.addRaw(SEAT, x, F, s * z, d); K.add(new THREE.TorusGeometry(.05, .011, 6, 12, Math.PI), steel, { at: [x - d * .275, F + 1.12, s * .27], rot: [0, 0, 0] }); } } }
  if (head) { B.box(far, F, 0, .06, .78, 2 * W, 0, wall); B.box(far, 2.3, 0, .06, .45, 2 * W, 0, wall); for (const z of [-W + .04, W - .04]) B.box(far, F + .78, z, .06, 1.2, .09, 0, wine); G.quad([far, F + .78, -W], [far, F + .78, W], [far, 2.3, W], [far, 2.3, -W], 0, 0, 1, 1, [1, 1, 1]); }
  // schermo della prossima fermata, appeso al centro e leggibile da entrambi i lati
  if (!head || id) { const x = at[at.length - 1] + .2; for (const r of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.86, .18), board.m); m.position.set(x - r * .036, 2.5, 0); m.rotation.y = -r * Math.PI / 2; g.add(m); } B.box(x, 2.395, 0, .06, .21, .9, 0, dark); for (const s of [-1, 1]) B.box(x, 2.6, s * .3, .02, .14, .02, 0, dark); }
  const km = new THREE.Mesh(K.geometry(), AIR); km.castShadow = km.receiveShadow = true; const gm = G.mesh(PANE, { cast: false, receive: false }); gm.renderOrder = 5;
  g.add(B.mesh(AIR), km, gm, lamps.mesh(LAMP, { cast: false, receive: false })); const leafM = leaf.map(b => { const m = b.mesh(AIR); g.add(m); return m; }); return { g, leaf: leafM };
}

// Posto di guida: solo il punto da cui si guarda. Banco e montanti non ci sono apposta: coprivano la strada.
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
