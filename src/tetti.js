// Altezze dei tetti lungo il percorso, su una griglia: servono alle viste esterne per non far entrare la telecamera nei palazzi.
import { pairs } from './geo.js';

const Q = 2, AIR = 2.5, SPREAD = .05; // lato della cella e distanza dai tetti, in metri; fianco di sicurezza, in radianti
const TALL = { 'Basilica di San Petronio': 50, "Palazzo d'Accursio": 23, "Torre dell'Orologio": 40, 'Palazzo dei Notai': 19, 'Salone della Podestà': 24, "Torre dell'Arengo": 45, 'Palazzo Re Enzo': 22, 'Torre Lambertini': 28, 'Cattedrale di San Pietro': 32, 'Castello di Galliera': 4, 'Porta Galliera': 17, 'Chiesa del Sacro Cuore di Gesù': 45 };
const key = (i, j) => (i + 20000) * 40000 + j + 20000;

export class Roofs {
  constructor() { this.m = new Map(); this.tilt = null; }
  landmarks(lm) { for (const n in TALL) if (lm[n]) this.ring(pairs(lm[n][0]), TALL[n]); }
  add(list) { for (const b of list) if (b.d < 75) this.ring(pairs(b.r), (b.h + (b.z || 0)) / 10 + 1.5); }
  put(e, n, h) { const k = key(Math.floor(e / Q), Math.floor(n / Q)); if (!(this.m.get(k) >= h)) this.m.set(k, h); }
  ring(r, h) {
    let a = 1e9, b = -1e9; for (const q of r) { a = Math.min(a, q[1]); b = Math.max(b, q[1]); }
    for (let j = Math.floor(a / Q); j <= b / Q; j++) { // dentro: riga per riga
      const n = (j + .5) * Q, x = []; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; if (p[1] > n !== q[1] > n) x.push(p[0] + (n - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); }
      x.sort((p, q) => p - q); for (let i = 0; i + 1 < x.length; i += 2) for (let e = x[i]; e < x[i + 1] + Q; e += Q) this.put(Math.min(e, x[i + 1]), n, h);
    }
    for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.ceil(L) || 1; for (let t = 0; t <= k; t++) this.put(p[0] + (q[0] - p[0]) * t / k, p[1] + (q[1] - p[1]) * t / k, h); } // e il bordo
  }
  at(e, n) { return this.m.get(key(Math.floor(e / Q), Math.floor(n / Q))) || 0; }
  // inclinazione più bassa, da p in su, da cui il punto (e, n, y) si vede da distanza R senza tetti di mezzo; h è la direzione in cui si guarda
  clear(e, n, y, h, R, p) {
    const c = -Math.cos(h), s = -Math.sin(h), need = []; for (let d = 3; d < R; d += 1.5) need.push((this.at(e + c * d, n + s * d) + AIR - y) / d);
    for (; p < 1.42; p += .03) { const t = Math.tan(p), m = (R * Math.cos(p) + 3) / 1.5 - 2; let ok = true; for (let i = 0; ok && i < need.length && i <= m; i++) ok = need[i] <= t; if (ok) return p; }
    return 1.42;
  }
  // dall'alto: dove le case coprono il tram si sale, con dolcezza. from e to: direzione di adesso e quella verso cui si sta girando
  above(e, n, y, from, to, R, want, dt) {
    let p = want; const a = Math.min(from, to) - SPREAD, b = Math.max(from, to) + SPREAD, k = Math.ceil((b - a) / .07); for (let i = 0; i <= k; i++) p = this.clear(e, n, y, a + (b - a) * i / k, R, p);
    this.tilt = this.tilt === null ? p : this.tilt + (p - this.tilt) * (1 - Math.exp(-dt * (p > this.tilt ? 6 : 2)));
    for (; this.tilt < 1.42; this.tilt += .02) { const d = R * Math.cos(this.tilt); if (this.at(e - Math.cos(from) * d, n - Math.sin(from) * d) + AIR < y + R * Math.sin(this.tilt)) break; } // mai dentro un tetto
    return this.tilt;
  }
  // da fuori: quanto ci si può girare prima che un muro porti la telecamera troppo vicino al tram
  turn(e, n, y, h, x) { const g = Math.sign(x); let a = 0; while (a < Math.abs(x)) { const b = Math.min(Math.abs(x), a + .05); if (this.arm(e, n, y, h + g * b, h + g * b, 30) < 9) break; a = b; } return g * a; }
  // da fuori, bassi sulla strada: ci si ferma prima del muro, e ci si avvicina un po' prima di arrivarci
  arm(e, n, y, from, to, R, side = .03) { const a = Math.min(from, to) - side, b = Math.max(from, to) + side; for (let h = a; h <= b + .001; h += .03) { const c = -Math.cos(h), s = -Math.sin(h); for (let d = 3; d < R + 1.5; d += .75) if (this.at(e + c * d, n + s * d) > y - 1) { R = Math.max(3.3, d - 1.2); break; } } return R; }
}
