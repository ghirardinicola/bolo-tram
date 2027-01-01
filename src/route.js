// Percorso: coordinate piane (e = est, n = nord, metri). Nella scena x = e, y = quota, z = -n.
export class Path {
  // off: progressiva del primo punto. Lo zero resta quello di via Stalingrado, a est i valori sono negativi
  constructor(flat, off = 0) {
    this.p = [];
    for (let i = 0; i < flat.length; i += 2) this.p.push([flat[i] / 100, flat[i + 1] / 100]);
    this.c = [off]; this.start = off;
    for (let i = 1; i < this.p.length; i++) this.c.push(this.c[i - 1] + Math.hypot(this.p[i][0] - this.p[i - 1][0], this.p[i][1] - this.p[i - 1][1]));
    this.length = this.c[this.c.length - 1];
    this.cells = new Map(); this.p.forEach((q, i) => { const k = this.cell(q[0], q[1]); (this.cells.get(k) || this.cells.set(k, []).get(k)).push(i); });
  }
  cell(e, n, i = 0, j = 0) { return (Math.floor(e / 64) + i) * 4096 + Math.floor(n / 64) + j; }
  near(e, n) { for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) if (this.cells.has(this.cell(e, n, x, y))) return true; return false; }
  index(s) {
    let lo = 0, hi = this.c.length - 2;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (this.c[m] <= s) lo = m; else hi = m - 1; }
    return lo;
  }
  // punto a progressiva s, spostato di lat metri a sinistra
  at(s, lat = 0) {
    s = Math.max(this.start, Math.min(this.length, s));
    const i = this.index(s), a = this.p[i], b = this.p[i + 1], L = this.c[i + 1] - this.c[i] || 1, t = (s - this.c[i]) / L;
    const dx = (b[0] - a[0]) / L, dn = (b[1] - a[1]) / L;
    return { e: a[0] + (b[0] - a[0]) * t - dn * lat, n: a[1] + (b[1] - a[1]) * t + dx * lat, dx, dn };
  }
  heading(s) { const a = this.at(s - 2), b = this.at(s + 2); return Math.atan2(b.n - a.n, b.e - a.e); }
  curvature(s) { let d = this.heading(s + 5) - this.heading(s - 5); d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.abs(d) / 10; }
  // progressiva e distanza con segno (+ sinistra) del punto più vicino
  locate(e, n) {
    let best = 1e18, bi = 0;
    for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (const i of this.cells.get(this.cell(e, n, x, y)) || []) { const d = (this.p[i][0] - e) ** 2 + (this.p[i][1] - n) ** 2; if (d < best) { best = d; bi = i; } }
    if (best > 4096) for (let i = 0; i < this.p.length; i += 5) { const d = (this.p[i][0] - e) ** 2 + (this.p[i][1] - n) ** 2; if (d < best) { best = d; bi = i; } }
    best = 1e18; let s = 0, lat = 0;
    for (let i = Math.max(0, bi - 6); i < Math.min(this.p.length - 1, bi + 6); i++) {
      const a = this.p[i], b = this.p[i + 1], L = this.c[i + 1] - this.c[i] || 1, dx = (b[0] - a[0]) / L, dn = (b[1] - a[1]) / L;
      const t = Math.max(0, Math.min(L, (e - a[0]) * dx + (n - a[1]) * dn)), d = (a[0] + dx * t - e) ** 2 + (a[1] + dn * t - n) ** 2;
      if (d < best) { best = d; s = this.c[i] + t; lat = Math.sqrt(d) * Math.sign(dx * (n - a[1]) - dn * (e - a[0]) || 1); }
    }
    return { s, lat };
  }
}

// Dosso del ponte di via Matteotti sopra i binari della stazione
export const BRIDGE = { s: 0, half: 190, rise: 5.6, deck: 62, right: -11, left: 15 };
export const hump = s => { const d = Math.abs(s - BRIDGE.s); return d < BRIDGE.half ? BRIDGE.rise * .5 * (1 + Math.cos(Math.PI * d / BRIDGE.half)) : 0; };
export function groundAt(route, e, n) {
  if (n < 1080 || n > 1520 || e < 130 || e > 400) return 0;
  const { s, lat } = route.locate(e, n);
  return lat > BRIDGE.right - 3 && lat < BRIDGE.left + 3 ? hump(s) : 0;
}

export const rnd = (x, k = 0) => { const v = Math.sin(x * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
