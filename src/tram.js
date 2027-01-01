// Il tram: cinque casse articolate (34,7 m, come il CAF di Bologna), cabina e dinamica di marcia.
import * as THREE from 'three';
import { Buf, rgb } from './geo.js';
import { hump } from './route.js';
import { uniforms } from './textures.js';

export const LENGTH = 34.7;
const SECT = [[0, 7.9], [8.2, 13.4], [13.7, 21], [21.3, 26.5], [26.8, 34.7]]; // distanze dalla testa
const YEL = rgb('#eda90f'), GOLD = rgb('#b87d12'), DARK = rgb('#15191c'), GREY = rgb('#6e7477'), LIGHT = rgb('#fff7e0');

const DOOR = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, emissive: '#6b5a34', emissiveIntensity: .7 });
function section(len, head, glass, paint) {
  const g = new THREE.Group(), B = new Buf(), V = new Buf(), h = len / 2;
  // sezione trasversale: [z, y, materiale del tratto che segue]
  const prof = [[1.14, .3, 0], [1.2, .5, 0], [1.2, 1.02, 1], [1.17, 2.72, 0], [1.1, 3.02, 2], [.82, 3.3, 2], [0, 3.34, 2]];
  const X = []; for (let x = -h; x <= h + .01; x += .5) X.push(Math.min(x, h));
  const nose = x => { const d = h - x; return head && d < 1.9 ? 1 - .26 * ((1.9 - d) / 1.9) ** 2 : 1; };
  const lift = (x, y) => { const d = h - x; return head && y > 1 ? x - Math.max(0, (y - 1) * .42) * Math.max(0, 1 - d / 1.9) : x; };
  for (const s of [-1, 1]) for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < X.length - 1; i++) {
    const [z0, y0, m] = prof[k], [z1, y1] = prof[k + 1], x0 = X[i], x1 = X[i + 1], P = (x, y, z) => [lift(x, y), y, s * z * nose(x)];
    const q = [P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z1), P(x0, y1, z1)]; if (s < 0) q.reverse();
    (m === 1 ? V : B).quad(...q, 0, 0, .1, .1, m === 0 ? (k === 0 ? GOLD : YEL) : m === 2 ? GREY : DARK);
  }
  const end = (x, s) => { const c = nose(x), pts = prof.slice(0, -1); for (let k = 0; k < pts.length - 1; k++) { const [z0, y0, m] = pts[k], [z1, y1] = pts[k + 1], X = y => lift(x, y); const q = [[X(y0), y0, z0 * c], [X(y0), y0, -z0 * c], [X(y1), y1, -z1 * c], [X(y1), y1, z1 * c]]; if (s < 0) q.reverse(); (m === 1 && head && s > 0 ? V : B).quad(...q, 0, 0, .1, .1, head && s > 0 ? (m === 1 ? DARK : YEL) : DARK); } };
  end(h, 1); end(-h, -1);
  const doors = len > 7 ? (head ? [-1.9, 1] : [-1.9, 1.9]) : [0];
  for (const x of doors) for (const s of [-1, 1]) { B.box(x, .36, -s * 1.19, 1.42, 2.36, .06, 0, GOLD); V.box(x, .6, -s * 1.2, 1.24, 1.98, .07, 0, DARK); B.box(x, .36, -s * 1.215, .05, 2.36, .07, 0, GOLD); }
  g.userData.open = [-1, 1].map(s => { const D = new Buf(); for (const x of doors) { D.box(x, .62, -s * 1.235, 1.2, 1.94, .04, 0, rgb('#e9dcb9')); D.box(x, .62, -s * 1.262, .05, 1.94, .03, 0, rgb('#b8902c')); for (const k of [-.86, .86]) D.box(x + k, .5, -s * 1.27, .56, 2.12, .05, 0, rgb('#4a4f50')); } const m = D.mesh(DOOR, { cast: false }); m.visible = false; g.add(m); return m; }); // [destra, sinistra]
  for (let x = -h + .1; x < h - (head ? 2 : 0); x += 1.9) for (const s of [-1, 1]) B.box(x, 1.02, -s * 1.19, .12, 1.7, .05, 0, DARK);
  B.box(0, 3.3, 0, len * .62, .24, 1.5, 0, GREY); for (const x of [-h * .55, h * .5]) for (const s of [-.72, .72]) B.box(x, .05, s, 1.5, .5, .14, 0, rgb('#222'));
  if (head) { const lx = h + .01; for (const s of [-1, 1]) { B.box(lx - .02, .78, s * .62, .08, .14, .34, 0, LIGHT); B.box(lx - .02, .6, s * .62, .07, .07, .34, 0, rgb('#a11414')); } B.box(lx + .05, .34, 0, .25, .2, 1.5, 0, DARK); }
  for (const [b, m] of [[B, paint], [V, glass]]) { const q = b.mesh(m); q.matrixAutoUpdate = true; g.add(q); }
  return g;
}

export class TramBody {
  constructor(scene) {
    const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .15, envMapIntensity: 1 }), glass = new THREE.MeshStandardMaterial({ color: '#2a3237', roughness: .06, metalness: .6, emissive: '#ffdf9e', emissiveIntensity: 0 });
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
    this.lever = new THREE.Group(); const k = new THREE.Mesh(new THREE.CylinderGeometry(.014, .018, .2, 8), new THREE.MeshStandardMaterial({ color: '#8d9598', metalness: .7, roughness: .3 })); k.position.y = .1; const t = new THREE.Mesh(new THREE.SphereGeometry(.045, 14, 10), new THREE.MeshStandardMaterial({ color: '#c32a1e', roughness: .35 })); t.position.y = .22; this.lever.add(k, t); this.lever.position.set(-.33, 1.28, .52); g.add(this.lever);
    this.cv = Object.assign(document.createElement('canvas'), { width: 512, height: 192 }); this.tx = new THREE.CanvasTexture(this.cv); this.tx.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Mesh(new THREE.PlaneGeometry(.58, .22), new THREE.MeshBasicMaterial({ map: this.tx })); s.position.set(-.1, 1.43, 0); s.rotation.set(0, -Math.PI / 2, 0); s.rotation.order = 'YXZ'; s.rotation.x = -.5; g.add(s);
    // riflesso leggero del parabrezza
    scene.add(g);
  }
  place(path, front) { const p = path.at(front - .9), q = path.at(front - 6), L = Math.hypot(p.e - q.e, p.n - q.n), yp = hump(front - .9), yq = hump(front - 6); this.g.position.set(p.e, yp, -p.n); this.g.rotation.set(0, Math.atan2(p.n - q.n, p.e - q.e), Math.atan2(yp - yq, L), 'YXZ'); }
  screen(v, lim, next, dist, notch) {
    const g = this.cv.getContext('2d'); g.fillStyle = '#101416'; g.fillRect(0, 0, 512, 192); g.fillStyle = v > lim + 2 ? '#ff6b55' : '#f5f2e8'; g.font = '700 110px "Barlow Condensed",sans-serif'; g.textAlign = 'right'; g.fillText(Math.round(v), 150, 122); g.font = '500 30px "Barlow Condensed",sans-serif'; g.textAlign = 'left'; g.fillText('km/h', 160, 120); g.fillStyle = '#f2b61c'; g.fillText('limite ' + lim, 30, 168); g.fillStyle = '#cfd6d8'; g.fillText(next, 250, 62, 245); g.font = '600 52px "Barlow Condensed",sans-serif'; g.fillText(dist, 250, 120); for (let i = -4; i <= 4; i++) { g.fillStyle = i === notch ? (i < 0 ? '#ff6b55' : i ? '#7ed07a' : '#fff') : '#3a4347'; g.fillRect(346 + i * 22, 148, 16, 20); } this.tx.needsUpdate = true; this.lever.rotation.z = -notch * .13;
  }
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
