// I portici: pilastri e colonne con zoccolo, base e capitello, archi con la ghiera in rilievo, soffitto e botteghe di fondo.
// Forme prese dalle foto di via dell'Indipendenza; misure stimate a occhio.
import { rgb } from './geo.js';
import { rnd } from './route.js';

const STONE = rgb('#cfc2a6'), BASE = rgb('#b9ad97'), COTTO = rgb('#e8b9a2'), PALE = rgb('#e9ddc4'), DARK = rgb('#2c2a28');
const scaleC = (c, k) => [c[0] * k, c[1] * k, c[2] * k], mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const lanterns = [];

// campate del piano terra misurato sulle foto: G = [altezza, tinta, passo, tipo]
export const bayOf = (G, L) => ({ bays: Math.max(1, Math.round(L / G[2])), pier: G[3] === 'colonne' ? .36 : G[3] === 'pilastri' ? .5 : G[2] * .11, rise: G[3] === 'pilastri' ? .01 : 0 });
// divisione in campate, usata anche da rich.js per appendere le insegne: drop è il muro sopra la chiave
export function spans(L, { bays = 0, pier = .42, kind = '', rise: R = 0 } = {}) {
  const n = bays || Math.max(1, Math.round(L / (kind === 'bugnato' ? 4.4 : kind === 'colonne' ? 3.5 : 3.9))), w = L / n, pw = bays ? pier : Math.min(kind === 'colonne' ? .34 : kind === 'bugnato' ? .55 : .42, w * .14), half = w / 2 - pw;
  return { n, w, pw, half, rise: R || (bays ? half : kind === 'bugnato' ? .7 : Math.min(half, 1.55)), drop: bays ? .5 : 1 };
}

// fine: modanature e conci; senza, la stessa sagoma con pochi triangoli per i palazzi lontani dalla via
export function arcade(B, a, b, y0, top, col, { depth = 3.9, inside = true, stone = false, bays = 0, pier = .42, kind = '', rise: R = 0, fine = true } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dn = (b[1] - a[1]) / L, nx = dn, nn = -dx, r = Math.atan2(dn, dx);
  const { n, w, pw, half, rise, drop } = spans(L, { bays, pier, kind, rise: R }), T = .65, ys = top - drop - rise, N = [nx, 0, -nn], SEG = fine ? 14 : 7;
  const P = (u, y, d = 0) => [a[0] + dx * u - nx * d, y0 + y, -(a[1] + dn * u - nn * d)];
  const pl = B.plain, round = kind === 'colonne', brick = kind === 'mattone' && B.brick, flat = kind === 'pilastri', dark = scaleC(col, .62);
  const body = stone || kind === 'bugnato' ? mix(STONE, col, .35) : col, trim = flat ? scaleC(col, .9) : mix(STONE, col, .18), foot = flat ? scaleC(col, .75) : mix(BASE, col, .12);
  const tint = (buf, lo, hi) => { const c = buf.c, k = c.length - 12; for (let i = 0; i < 6; i++) { c[k + i] *= lo; c[k + 6 + i] *= hi; } }; // ombra sfumata dal basso all'alto
  // blocco a pianta rettangolare col profilo [sporgenza, quota, ombra]: gira sui quattro lati
  const turn = (buf, u0, u1, d0, d1, prof, c, sc = .3) => {
    for (let i = 0; i < prof.length - 1; i++) {
      const [p, y, k = 1] = prof[i], [q, z, h = 1] = prof[i + 1], under = q > p + .001 ? .8 : 1;
      const A = (o, yy) => [P(u0 - o, yy, d0 - o), P(u1 + o, yy, d0 - o), P(u1 + o, yy, d1 + o), P(u0 - o, yy, d1 + o)], lo = A(p, y), hi = A(q, z), run = z - y || .1; let at = u0;
      for (let f = 0; f < 4; f++) { const g = (f + 1) % 4, W = f % 2 ? d1 - d0 : u1 - u0; buf.quad(lo[f], lo[g], hi[g], hi[f], at * sc, y * sc, (at + W) * sc, (y + run) * sc, c); const s = f ? .86 : 1; tint(buf, k * under * s, h * under * s); at += W; }
    }
  };
  const ph = flat ? .3 : Math.max(.5, Math.min(1, ys * .2)), ch = flat ? 0 : fine ? .5 : .3; // zoccolo e capitello
  const plinth = h => fine ? [[.1, 0, .72], [.1, h - .16], [.07, h - .13], [.07, h - .09], [.045, h - .06], [0, h]] : [[.08, 0, .72], [.08, h], [0, h]];
  const capital = y => fine ? [[0, y], [.035, y + .02], [.035, y + .07], [0, y + .09], [0, y + .2], [.05, y + .27], [.1, y + .33], [.1, y + .35], [.13, y + .36], [.13, y + .48], [0, y + .5]] : [[0, y], [.1, y], [.1, y + .3], [0, y + .3]];
  for (let k = 0; k <= n; k++) {
    const x = k * w, u0 = Math.max(0, x - pw), u1 = Math.min(L, x + pw), end = k === 0 || k === n, i = .05; // ai capi mezzo pilastro: l'altra metà è del vicino
    pl.quad(P(u0, ys), P(u1, ys), P(u1, top), P(u0, top), u0 * .3, ys * .3, u1 * .3, top * .3, col, N);
    if (round && !end) { // colonna in arenaria su dado, come all'angolo di via Altabella
      const c = P(x, 0, T / 2), e = c[0], g = -c[2], R = Math.min(pw - .02, .36), h = ph + .2, H = ys - h, s = fine ? 16 : 8;
      turn(pl, x - R, x + R, T / 2 - R, T / 2 + R, fine ? [[.1, 0, .72], [.1, h - .1], [.06, h - .05], [.06, h], [-.2, h]] : [[.08, 0, .72], [.08, h], [-.2, h]], foot);
      pl.lathe(e, y0 + h, g, fine ? [[R + .05, 0], [R + .07, .05], [R + .05, .1], [R + .01, .14], [R + .03, .18], [R - .02, .24], [R - .02, H * .35], [R - .05, H - .42], [R, H - .4], [R, H - .35], [R - .05, H - .33], [R - .05, H - .22], [R + .05, H - .12]] : [[R, 0], [R - .05, H - .12]], s, trim);
      turn(pl, x - R, x + R, T / 2 - R, T / 2 + R, [[-.2, ys - .12, .75], [.07, ys - .12, .8], [.07, ys], [-.1, ys]], trim);
      continue;
    }
    turn(pl, u0, u1, 0, T, plinth(ph), foot);
    const s0 = end && k === 0 ? u0 : u0 + i, s1 = k === n ? u1 : u1 - i, y1 = ys - ch, H = y1 - ph;
    if (kind === 'bugnato' && fine) { // corsi di bugne con le fughe incise
      const m = Math.max(2, Math.round(H / .44)), h = H / m, prof = []; for (let j = 0; j < m; j++) { const y = ph + j * h; prof.push([0, y + .02, .96], [0, y + h - .02], [-.045, y + h, .6], [-.045, y + h + .001, .6]); } prof.pop(); turn(pl, s0, s1, i, T - i, [[-.045, ph, .6], ...prof], body);
    } else if (stone && fine && s1 - s0 > .5) { // pilastro in pietra con specchiatura rientrante sul fronte
      turn(pl, s0, s1, i, T - i, [[0, ph, .86], [0, ph + H * .5], [0, y1, .86]], body); const q = .13, f0 = s0 + q, f1 = s1 - q, lo = ph + .22, hi = y1 - .2, d = i - .03;
      for (const [ua, ub, ya, yb] of [[s0, f0, ph, y1], [f1, s1, ph, y1], [f0, f1, ph, lo], [f0, f1, hi, y1]]) pl.quad(P(ua, ya, d), P(ub, ya, d), P(ub, yb, d), P(ua, yb, d), ua * .3, ya * .3, ub * .3, yb * .3, body, N);
      const S = scaleC(body, .72); pl.quad(P(f0, hi, i), P(f1, hi, i), P(f1, hi, d), P(f0, hi, d), 0, 0, .1, .1, S); pl.quad(P(f0, lo, i), P(f0, hi, i), P(f0, hi, d), P(f0, lo, d), 0, 0, .1, .1, S); pl.quad(P(f1, lo, d), P(f1, hi, d), P(f1, hi, i), P(f1, lo, i), 0, 0, .1, .1, S); pl.quad(P(f0, lo, d), P(f1, lo, d), P(f1, lo, i), P(f0, lo, i), 0, 0, .1, .1, body);
    } else turn(brick ? B.brick : pl, s0, s1, i, T - i, [[0, ph, .84], [0, ph + H * .5], [0, y1, .86]], brick ? COTTO : body, brick ? .25 : .3);
    if (ch) turn(pl, s0, s1, i, T - i, [...capital(y1), ...(fine ? [] : [[0, ys]])], trim);
  }
  const band = flat ? 0 : Math.min(.3, pw - .05, drop - .15), out = .06, stones = kind === 'bugnato' || stone;
  for (let k = 0; k < n; k++) {
    const m = (k + .5) * w, x = k * w;
    if (kind && inside) { // lanterna e trave di ogni campata
      const q = P(m, 0, 1.9), e = q[0], g = -q[2], y = y0 + top - 1.25; pl.cyl(e, y + .42, g, .012, .012, .8, 4, DARK, .2, false); pl.cyl(e, y, g, .1, .15, .34, 6, rgb('#f6e3b4')); pl.cyl(e, y + .34, g, .18, .03, .12, 6, DARK); lanterns.push(e, y + .15, -g);
      const z = P(x, 0, (depth + T) / 2); pl.box(z[0], y0 + top - .5, -z[2], .24, .26, depth - T, r, kind === 'muro' || kind === 'mattone' ? rgb('#6b4a34') : scaleC(PALE, .75)); }
    const at = (s, o) => { const t = Math.PI * (1 - s / SEG); return [m + Math.cos(t) * (half + o), ys + Math.sin(t) * (rise + o)]; };
    for (let s = 1; s <= SEG; s++) {
      const [pu, py] = at(s - 1, 0), [u, y] = at(s, 0);
      pl.quad(P(pu, py), P(u, y), P(u, top), P(pu, top), pu * .3, py * .3, u * .3, top * .3, col, N);
      pl.quad(P(u, y), P(pu, py), P(pu, py, T), P(u, y, T), 0, 0, .1, .1, dark);
      if (!fine || band < .1) continue;
      // ghiera: fronte, bordo esterno e sottarco sporgono dal muro; nei portici in pietra i conci si alternano
      const [ou, oy] = at(s - 1, band), [v, z] = at(s, band), c = stones && s % 2 ? scaleC(trim, .9) : trim;
      pl.quad(P(pu, py, -out), P(u, y, -out), P(v, z, -out), P(ou, oy, -out), pu * .3, py * .3, v * .3, z * .3, c, N);
      pl.quad(P(ou, oy, -out), P(v, z, -out), P(v, z), P(ou, oy), 0, 0, .1, .1, c);
      pl.quad(P(u, y, -out), P(pu, py, -out), P(pu, py), P(u, y), 0, 0, .1, .1, scaleC(c, .7));
    }
    if (fine && stones && band >= .1) { const q = P(m, 0, .0), h = Math.min(band + .14, drop - .06); pl.box(q[0], y0 + ys + rise - .04, -q[2], .3, h, .26, r, scaleC(trim, 1.06)); } // chiave di volta
  }
  if (!inside) return;
  const u = Math.max(1, Math.round(L / 4.2)) / 4;
  (rnd(a[0], 8) < .55 ? B.shopAlt : B.shopOld).quad(P(0, 0, depth), P(L, 0, depth), P(L, top - .25, depth), P(0, top - .25, depth), rnd(a[0]) * 4 | 0, 0, (rnd(a[0]) * 4 | 0) + u, 1, scaleC(col, .8), N);
  pl.quad(P(0, top - .25, depth), P(L, top - .25, depth), P(L, top - .25, 0), P(0, top - .25, 0), 0, 0, L / 4, 1, scaleC(PALE, .6), [0, -1, 0]);
}
