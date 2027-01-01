// Il tram: cinque casse articolate (34,7 m, come il CAF di Bologna), cabina e dinamica di marcia.
import * as THREE from 'three';
import { Buf, rgb } from './geo.js';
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
  place(path, front, dir = 1, y = hump) {
    const put = (o, a, b, dy, flip) => { const p = path.at(front - dir * a), q = path.at(front - dir * b), yp = y(front - dir * a), yq = y(front - dir * b), L = Math.hypot(p.e - q.e, p.n - q.n) || 1; o.position.set((p.e + q.e) / 2, (yp + yq) / 2 + dy, -(p.n + q.n) / 2); o.rotation.set(0, Math.atan2(p.n - q.n, p.e - q.e), Math.atan2(yp - yq, L), 'YXZ'); if (flip) { o.rotation.y += Math.PI; o.rotation.z *= -1; } };
    SECT.forEach(([a, b], i) => put(this.s[i], a, b, 0, i === 4)); for (let i = 0; i < 4; i++) put(this.bel[i], SECT[i][1] - .15, SECT[i + 1][0] + .15, 1.75);
  }
  doors(side) { this.s.forEach((g, i) => g.userData.open.forEach((m, k) => { m.visible = side === (k ? 1 : -1) * (i === 4 ? -1 : 1); })); } // 1 sinistra, -1 destra, 0 chiuse
  night(v) { this.glass.emissiveIntensity = v * .55; }
  set visible(v) { for (const o of [...this.s, ...this.bel]) o.visible = v; }
}

// Banco di manovra visto dal posto di guida; origine al centro della testa, a terra
export class Cab {
  constructor(scene) {
    const g = this.g = new THREE.Group(), B = new Buf(), tr = rgb('#24282b'), pad = rgb('#33393d'), rim = rgb('#4a5257');
    B.box(.12, .7, 0, .9, .6, 2.1, 0, tr); B.box(.3, 1.3, 0, .6, .05, 2.05, 0, pad); B.box(-.3, 1.2, 0, .42, .08, 1.7, 0, pad);
    for (const s of [-1, 1]) { const a = [.62, 1.3, s * 1.02], b = [.02, 3.0, s * .93]; const w = .045; for (const k of [1, -1]) B.quad([a[0], a[1], a[2] - w * k], [a[0], a[1], a[2] + w * k], [b[0], b[1], b[2] + w * k], [b[0], b[1], b[2] - w * k], 0, 0, .1, .1, tr); B.box(.3, 1.44, -s * 1.08, 1.5, .1, .07, 0, tr); B.box(-1.05, .9, -s * 1.13, 1.9, .42, .06, 0, tr); B.box(-1.5, .9, -s * 1.13, .14, 2.3, .06, 0, tr); }
    B.box(-.3, 2.9, 0, .7, .3, 2.1, 0, tr); B.box(.02, 2.84, 0, .1, .1, 1.95, 0, tr);
    B.box(-.36, 1.28, -.52, .1, .03, .18, 0, rim);
    const m = B.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), { cast: false, receive: false }); g.add(m);
    // riflesso leggero del parabrezza
    scene.add(g);
  }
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
