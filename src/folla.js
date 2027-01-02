// Quanta gente c'è, posto per posto. Per avere più o meno gente in un punto basta cambiare i numeri di questa tabella.
import { rnd } from './route.js';

// a, b: progressive in metri. Persone ogni 100 m: strada (marciapiedi), portico (sotto le arcate); gruppi fermi ogni 100 m: gruppi.
export const ZONE = [
  { nome: 'verso la stazione', a: 250, b: 1930, strada: 2, portico: 0, gruppi: 0 },
  { nome: 'Montagnola', a: 1930, b: 2330, strada: 34, portico: 40, gruppi: 3 },
  { nome: 'Otto Agosto e Garibaldi', a: 2330, b: 2480, strada: 50, portico: 45, gruppi: 7 },
  { nome: 'via Indipendenza, centro', a: 2480, b: 2760, strada: 60, portico: 70, gruppi: 8 },
  { nome: 'San Pietro', a: 2760, b: 2930, strada: 70, portico: 70, gruppi: 11 },
  { nome: 'via Ugo Bassi', a: 2945, b: 3340, strada: 48, portico: 55, gruppi: 6 },
];
export const PIAZZA = 260; // persone in piazza del Nettuno e in piazza Maggiore
export const FERMATE = { 'Piazza Maggiore · San Pietro': 20, 'Indipendenza · 8 Agosto': 15, 'Ugo Bassi': 18 }, FERMATA = 7; // chi aspetta su ogni banchina
export const TELEFONO = .75; // sui telefoni un po' meno gente

// Parte della gente che è in giro adesso (da 0 a 1), secondo l'ora di Bologna e il tempo
const ORE = [.2, .12, .08, .06, .06, .08, .2, .4, .6, .75, .9, 1, 1, .9, .9, 1, 1, 1, 1, .95, .8, .65, .5, .35];
export const ingiro = (ora, tempo) => ORE[ora] * (tempo === 'pioggia' ? .8 : tempo === 'neve' ? .65 : tempo === 'nebbia' ? .9 : 1);

// Dove si può camminare: per ogni lato la distanza della facciata dal binario, ogni 2 m, e i tratti di portico continuo
const Q = 2, A0 = 1900, N = 760, LIBERO = 4.3; // metri da lasciare fra chi cammina e l'asse del binario, banchine comprese
const GRADINI = [[[31.9, 191.8], [22, 141.6], 3.5]]; // facciata della cattedrale e quanto sporgono i suoi gradini
export class Marciapiedi {
  constructor(route, back, fronts, roofs) {
    this.m = { 1: [], [-1]: Array(N + 1).fill(LIBERO) }; for (let j = 0; j <= N; j++) { const c = route.at(A0 + j * Q); this.m[1].push(Math.abs(back.locate(c.e, c.n).lat) + LIBERO); } // a sinistra si parte dal binario di ritorno
    this.f = { 1: [], [-1]: [] }; this.portici = [];
    for (const f of fronts) for (let u = 0; u <= f.L; u += 1) { const l = route.locate(f.a[0] + f.dx * u, f.a[1] + f.dn * u), j = Math.round((l.s - A0) / Q), sd = l.lat > 0 ? 1 : -1, d = Math.abs(l.lat); if (j < 0 || j >= N || d > 24) continue; const o = this.f[sd][j]; if (!o || d < o.d) this.f[sd][j] = { d, port: !!f.port }; }
    for (const [a, b, out] of GRADINI) for (let t = 0; t <= 60; t++) { const l = route.locate(a[0] + (b[0] - a[0]) * t / 60, a[1] + (b[1] - a[1]) * t / 60), j = Math.round((l.s - A0) / Q), sd = l.lat > 0 ? 1 : -1; this.f[sd][j] = { d: Math.abs(l.lat) - out, gradini: true }; this.m[sd][j] = Math.abs(back.locate(...(({ e, n }) => [e, n])(route.at(l.s))).lat) + 2.6; }
    // davanti ai monumenti la facciata non è nell'elenco: si guarda la pianta, e si sta larghi dai gradini
    this.w = { 1: [], [-1]: [] }; for (const sd of [1, -1]) for (let j = 0; j <= N; j++) { const m = this.m[sd][j]; let d = m; for (; d < m + 4; d += .5) { const q = route.at(A0 + j * Q, sd * d); if (roofs.at(q.e, q.n)) break; } this.w[sd].push(Math.min(m + 2.4, Math.max(m + .2, d - 1.2))); }
    for (const sd of [1, -1]) { // i portici proseguono oltre le traverse strette, non attraverso i muri
      let r = null, hole = 0; const end = () => { if (r && r.b - r.a > 14) this.portici.push(r); r = null; hole = 0; };
      for (let j = 0; j <= N; j++) {
        const c = this.f[sd][j], s = A0 + j * Q; if (c && c.port && (!r || Math.abs(c.d - r.d) < 1.6)) { r ??= { sd, a: s, b: s, l: [] }; for (let k = r.l.length; k < (s - r.a) / Q; k++) r.l.push(r.d); r.l.push(c.d); r.d = c.d; r.b = s; hole = 0; continue; }
        if (!r) continue; const q = route.at(s, sd * (r.d + 2)); if (c || ++hole > 9 || roofs.at(q.e, q.n)) end();
      }
      end();
    }
  }
  // metri dal binario, sul lato sd: o da 0 (verso i binari) a 1 (verso le case); 0 se non ci si sta
  via(s, sd, o) { const j = Math.round((s - A0) / Q), c = this.f[sd][j], m = this.m[sd][j], M = Math.min(m + 3.6, c ? c.d - .9 : this.w[sd][j]); return M < m ? 0 : m + (M - m) * o; }
  sotto(r, s, o) { const j = Math.max(0, Math.min(r.l.length - 1, Math.round((s - r.a) / Q))); return r.l[j] + 1.35 + 1.6 * o; }
}

// Le persone di via Indipendenza e via Ugo Bassi. look(i) dà l'aspetto, q è il posto in fila: con poca gente in giro si vedono solo i primi.
export function folla(M, look, k) {
  const out = []; let i = 5000; const add = o => out.push({ ...look(i), q: rnd(i, 51), ...o });
  for (const z of ZONE) {
    const L = z.b - z.a, far = z.b < A0;
    const walkers = (n, lane) => { for (let j = 0; j < n;) { i++; const w = lane(), two = rnd(i, 31) < .4, v = (rnd(i, 6) < .5 ? -1 : 1) * (.85 + .6 * rnd(i, 7)), q = rnd(i, 51); if (!w) { j++; continue; } for (let t = 0; t < (two ? 2 : 1); t++, j++) { add({ ...w, v, q, side: t * .62 }); i += t ? 0 : 1; } } };
    walkers(Math.round(z.strada * L / 100 * k), () => { const sd = rnd(i, 4) < .5 ? -1 : 1, s = z.a + L * rnd(i, 3); return far ? { s, lat: sd * (12.5 + 1.2 * rnd(i, 5)), lo: z.a, hi: z.b } : { s, lat: 0, via: sd, o: rnd(i, 5), lo: z.a + 20 * rnd(i, 12), hi: z.b - 20 * rnd(i, 13) }; });
    const P = M.portici.map(r => ({ r, a: Math.max(r.a, z.a), b: Math.min(r.b, z.b) })).filter(t => t.b - t.a > 10), T = P.reduce((x, t) => x + t.b - t.a, 0);
    walkers(Math.round(z.portico * Math.min(L, T) / 100 * k), () => { let x = rnd(i, 3) * T; const t = P.find(t => (x -= t.b - t.a) < 0) || P[0]; return { s: Math.max(t.a, Math.min(t.b, t.b + x)), lat: 0, port: t.r, o: rnd(i, 5), lo: t.r.a + 1, hi: t.r.b - 1 }; });
    for (let g = 0; g < Math.round(z.gruppi * L / 100 * k); g++) { // capannelli che chiacchierano, e chi guarda le vetrine
      i++; const s = z.a + 6 + (L - 12) * rnd(i, 3), sd = rnd(i, 4) < .5 ? -1 : 1, q = rnd(i, 51), c = M.f[sd][Math.round((s - A0) / Q)]; if (!M.via(s, sd, 1)) continue;
      if (c && !c.port && !c.gradini && rnd(i, 14) < .45) { const n = 1 + (rnd(i, 15) < .5); for (let t = 0; t < n; t++) { add({ s: s + t * .7, lat: sd * (c.d - 1), v: 0, q, fermo: true, face: sd * Math.PI / 2 }); i++; } continue; }
      const n = 2 + Math.floor(rnd(i, 15) * 3), lat = sd * (M.via(s, sd, .45 + .4 * rnd(i, 5))), r = .42 + .09 * n, a0 = rnd(i, 16) * 6.28; for (let t = 0; t < n; t++) { const a = a0 + t * 6.283 / n; add({ s: s + Math.cos(a) * r, lat: lat + Math.sin(a) * r, v: 0, q, fermo: true, face: a + Math.PI }); i++; }
    }
  }
  return out;
}
