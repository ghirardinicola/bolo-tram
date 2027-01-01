// Accumulatore di triangoli: tutto ciò che condivide materiale e zona finisce in una sola mesh.
import * as THREE from 'three';
const { ShapeUtils, Vector2 } = THREE;

export class Buf {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  v(x, y, z, nx, ny, nz, u, v, c) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(c[0], c[1], c[2]); return this.p.length / 3 - 1; }
  // quadrilatero a,b,c,d antiorario visto da fuori; uv di a (basso sx) e c (alto dx)
  quad(a, b, c, d, u0, v0, u1, v1, col, n) {
    if (!n) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2]; n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx]; const l = Math.hypot(...n) || 1; n = n.map(t => t / l); }
    const k = this.v(...a, ...n, u0, v0, col); this.v(...b, ...n, u1, v0, col); this.v(...c, ...n, u1, v1, col); this.v(...d, ...n, u0, v1, col);
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  tri(a, b, c, col, sc = .25) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    let n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx]; const l = Math.hypot(...n) || 1; n = n.map(t => t / l);
    const q = [a, b, c].map(t => this.v(...t, ...n, (t[0]) * sc, (t[2] + t[1]) * sc, col)); this.i.push(...q);
  }
  // parallelepipedo: centro alla base, assi in pianta ruotati di r
  box(e, y, n, w, h, d, r, col, sc = .25, top = true) {
    const c = Math.cos(r), s = Math.sin(r), P = (a, b, t) => [e + a * c - b * s, y + t, -(n + a * s + b * c)], x = w / 2, z = d / 2;
    const q = [[-x, -z], [x, -z], [x, z], [-x, z]];
    for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4], L = k % 2 ? d : w; this.quad(P(...a, 0), P(...b, 0), P(...b, h), P(...a, h), 0, 0, L * sc, h * sc, col); }
    if (top) this.quad(P(...q[0], h), P(...q[1], h), P(...q[2], h), P(...q[3], h), 0, 0, w * sc, d * sc, col);
  }
  cyl(e, y, n, r0, r1, h, seg, col, sc = .25, cap = true) {
    for (let k = 0; k < seg; k++) {
      const a = k / seg * Math.PI * 2, b = (k + 1) / seg * Math.PI * 2, P = (t, r, yy) => [e + Math.cos(t) * r, yy, -(n + Math.sin(t) * r)], N = t => [Math.cos(t), (r0 - r1) / h, -Math.sin(t)];
      const i = this.v(...P(a, r0, y), ...N(a), a * r0 * sc, y * sc, col); this.v(...P(b, r0, y), ...N(b), b * r0 * sc, y * sc, col); this.v(...P(b, r1, y + h), ...N(b), b * r0 * sc, (y + h) * sc, col); this.v(...P(a, r1, y + h), ...N(a), a * r0 * sc, (y + h) * sc, col);
      this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
      if (cap && r1 > .01) this.tri([e, y + h, -n], P(a, r1, y + h), P(b, r1, y + h), col, sc);
    }
  }
  // profilo di rivoluzione [[r,y],...]
  lathe(e, y, n, prof, seg, col, sc = .25) { for (let k = 0; k < prof.length - 1; k++) { const [r0, y0] = prof[k], [r1, y1] = prof[k + 1]; if (Math.abs(y1 - y0) < .001) this.ring(e, y + y0, n, r0, r1, seg, col, sc); else this.cyl(e, y + y0, n, r0, r1, y1 - y0, seg, col, sc, k === prof.length - 2); } }
  ring(e, y, n, r0, r1, seg, col, sc) { const P = (t, r) => [e + Math.cos(t) * r, y, -(n + Math.sin(t) * r)]; for (let k = 0; k < seg; k++) { const a = k / seg * Math.PI * 2, b = (k + 1) / seg * Math.PI * 2; this.quad(P(a, r0), P(b, r0), P(b, r1), P(a, r1), 0, 0, 1, 1, col, [0, 1, 0]); } }
  // poligono orizzontale [[e,n],...] con fori
  flat(ring, holes, y, col, sc = .25, yf) {
    const V = r => r.map(q => new Vector2(q[0], q[1]));
    if (ShapeUtils.isClockWise(V(ring))) ring = ring.slice().reverse();
    holes = holes.map(h => ShapeUtils.isClockWise(V(h)) ? h : h.slice().reverse());
    const all = [ring, ...holes].flat(), f = ShapeUtils.triangulateShape(V(ring), holes.map(V));
    if (yf) { for (const t of f) { const [a, b, c] = t.map(k => [all[k][0], yf(k), -all[k][1]]); this.tri(a, b, c, col, sc); } return; }
    const k0 = this.p.length / 3; for (const q of all) this.v(q[0], y, -q[1], 0, 1, 0, q[0] * sc, q[1] * sc, col);
    for (const t of f) this.i.push(k0 + t[0], k0 + t[1], k0 + t[2]);
  }
  // muro lungo un anello antiorario
  prism(ring, y0, y1, col, sc = .25, top = true) {
    if (ShapeUtils.isClockWise(ring.map(q => new Vector2(q[0], q[1])))) ring = ring.slice().reverse();
    let u = 0;
    for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); this.quad([a[0], y0, -a[1]], [b[0], y0, -b[1]], [b[0], y1, -b[1]], [a[0], y1, -a[1]], u * sc, y0 * sc, (u + L) * sc, y1 * sc, col); u += L; }
    if (top) this.flat(ring, [], y1, col, sc);
  }
  mesh(mat, opt = {}) {
    if (!this.i.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i);
    const m = new THREE.Mesh(g, mat); m.castShadow = opt.cast ?? true; m.receiveShadow = opt.receive ?? true; m.matrixAutoUpdate = false;
    return m;
  }
}
const cc = new THREE.Color();
export const rgb = (h, k = 1) => { cc.set(h); return [cc.r * k, cc.g * k, cc.b * k]; };
export const pairs = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 10, f[i + 1] / 10]); return o; };
