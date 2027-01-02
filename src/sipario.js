// Schermata iniziale: un palcoscenico in pixel art dietro un sipario rosso. Lo stesso sipario copre la partenza e il cambio di cabina.
import { T } from './lang.js';
const FONT = '"Press Start 2P",monospace', INK = '#2a1030';

// personaggi: rettangoli [x, y, larghezza, altezza, colore], piedi in basso. Il contorno si aggiunge da solo.
const SKIN = '#f0b88c', SHADE = '#d6936a', art = {
  autista: [[7, 1, 12, 4, '#22345e'], [6, 4, 14, 2, '#f2c84a'], [6, 6, 15, 2, '#15203c'], [11, 2, 4, 2, '#f2c84a'], [7, 8, 12, 9, SKIN], [6, 8, 2, 5, '#5a3418'], [18, 8, 1, 4, '#5a3418'], [6, 12, 1, 3, SHADE], [10, 10, 2, 3, INK], [15, 10, 2, 3, INK], [12, 14, 4, 1, '#a8483c'],
    [10, 17, 6, 2, SHADE], [5, 19, 16, 14, '#2c4a86'], [3, 20, 3, 12, '#22345e'], [20, 20, 3, 12, '#22345e'], [3, 32, 3, 3, SKIN], [20, 32, 3, 3, SKIN], [3, 29, 3, 1, '#f2c84a'], [20, 29, 3, 1, '#f2c84a'], [10, 19, 6, 5, '#ffffff'], [12, 19, 2, 9, '#c4303c'], [7, 24, 3, 2, '#f2c84a'], [16, 27, 1, 1, '#f2c84a'], [16, 30, 1, 1, '#f2c84a'], [5, 33, 16, 2, '#15203c'],
    [6, 35, 6, 10, '#22345e'], [14, 35, 6, 10, '#22345e'], [5, 45, 7, 3, '#1a1420'], [14, 45, 7, 3, '#1a1420']],
  passeggero: [[6, 1, 14, 6, '#7a3a24'], [5, 4, 3, 16, '#7a3a24'], [18, 4, 3, 16, '#7a3a24'], [8, 6, 10, 10, SKIN], [8, 5, 10, 2, '#94492c'], [10, 9, 2, 3, INK], [15, 9, 2, 3, INK], [12, 13, 4, 1, '#c4485a'], [9, 12, 1, 1, '#ee9a88'], [17, 12, 1, 1, '#ee9a88'],
    [11, 16, 5, 2, SHADE], [2, 20, 4, 13, '#e8862e'], [20, 20, 4, 13, '#e8862e'], [5, 18, 16, 15, '#2fa59a'], [7, 18, 2, 12, '#e8862e'], [17, 18, 2, 12, '#e8862e'], [3, 21, 3, 11, '#258a80'], [20, 21, 3, 7, '#258a80'], [3, 32, 3, 3, SKIN], [19, 26, 4, 3, SKIN], [19, 21, 4, 6, '#1a1a28'], [20, 22, 2, 4, '#9fe0f0'], [10, 22, 6, 4, '#fff7e8'],
    [6, 33, 14, 3, '#33508c'], [6, 36, 6, 9, '#33508c'], [14, 36, 6, 9, '#33508c'], [5, 45, 7, 3, '#f4f6fa'], [14, 45, 7, 3, '#f4f6fa']],
  // l'umarell si guarda di lato: coppola, schiena un po' curva e mani dietro
  umarell: [[5, 3, 14, 4, '#7a6a52'], [3, 6, 15, 2, '#5e5040'], [7, 2, 10, 2, '#8f7e63'], [6, 8, 11, 9, SKIN], [15, 8, 4, 6, '#e8e8ec'], [4, 11, 3, 3, SHADE], [8, 10, 2, 2, INK], [6, 14, 6, 2, '#e8e8ec'], [13, 10, 2, 3, SHADE],
    [10, 17, 6, 2, SHADE], [6, 19, 14, 15, '#a8875a'], [8, 18, 12, 2, '#a8875a'], [20, 21, 2, 11, '#a8875a'], [7, 19, 3, 6, '#f0ead8'], [9, 20, 2, 13, '#8a6c44'], [14, 21, 4, 9, '#8a6c44'], [17, 28, 6, 3, '#8a6c44'], [21, 29, 4, 4, SKIN], [6, 33, 15, 2, '#6e5434'],
    [8, 35, 5, 10, '#4a4a52'], [14, 35, 5, 10, '#3e3e46'], [5, 45, 8, 3, '#3a2416'], [12, 45, 7, 3, '#3a2416']],
};
const made = {};
function sprite(name) {
  if (made[name]) return made[name]; const mk = () => Object.assign(document.createElement('canvas'), { width: 30, height: 52 }), a = mk(), g = a.getContext('2d'); for (const [x, y, w, h, c] of art[name]) { g.fillStyle = c; g.fillRect(x + 2, y + 2, w, h); }
  const o = mk(), q = o.getContext('2d'); q.drawImage(a, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = INK; q.fillRect(0, 0, 30, 52);
  const r = mk(), z = r.getContext('2d'); for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) z.drawImage(o, x, y); z.drawImage(a, 0, 0); return made[name] = r;
}
const HEART = [[1, 0], [2, 0], [4, 0], [5, 0], ...[1, 2].flatMap(y => [0, 1, 2, 3, 4, 5, 6].map(x => [x, y])), ...[1, 2, 3, 4, 5].map(x => [x, 3]), [2, 4], [3, 4], [4, 4], [3, 5]], LETTERS = ['#ff6fa8', '#ffd34d', '#5fd0c8', '#ff9a3c', '#ffffff'];

export class Sipario {
  constructor(canvas) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.open = 0; this.stage = true; this.ready = false; this.load = 0; this.hover = -1; this.t = 0; this.last = 0; this.size();
    addEventListener('resize', () => this.size()); document.fonts?.load(`8px ${FONT}`).catch(() => { }); this.run();
  }
  size() {
    setTimeout(() => document.documentElement.style.setProperty('--gm', 16 * this.px + 'px'));
    this.px = Math.min(innerWidth / 206, innerHeight / 232); this.W = this.c.width = Math.ceil(innerWidth / this.px); this.H = this.c.height = Math.ceil(innerHeight / this.px); this.tall = this.W < 330;
    this.floor = Math.round(this.H * (this.tall ? .66 : .69)); this.side = Math.round(this.W * (this.tall ? .07 : .145)); const w = (this.W - this.side * 2) / 3, k = this.tall ? w : Math.min(w, 100); this.step = k;
    this.hot?.forEach((b, i) => { Object.assign(b.style, { left: (this.at(i) - k / 2) * this.px + 'px', top: (this.floor - 62) * this.px + 'px', width: k * this.px + 'px', height: 92 * this.px + 'px' }); }); if (!this.going) this.draw();
  }
  at(i) { return Math.round(this.W / 2 + (i - 1) * this.step); }
  buttons(list) { this.hot = list; list.forEach((b, i) => { const on = () => { this.hover = i; }, off = () => { this.hover = -1; }; b.addEventListener('pointerenter', on); b.addEventListener('focus', on); b.addEventListener('pointerleave', off); b.addEventListener('blur', off); }); this.size(); }
  // il disegno gira solo finché c'è qualcosa da vedere
  run() { if (this.going) return; this.going = true; this.last = performance.now(); const f = n => { const dt = Math.min(.1, (n - this.last) / 1000); this.last = n; this.t += dt; this.move?.(dt); this.draw(); if (this.stage || this.move) requestAnimationFrame(f); else { this.going = false; this.c.hidden = true; } }; this.c.hidden = false; requestAnimationFrame(f); }
  slide(to, time) { return new Promise(done => { const from = this.open; let u = 0; this.move = dt => { u = Math.min(1, u + dt / time); this.open = from + (to - from) * u; if (u === 1) { this.move = null; done(); } }; this.run(); }); }
  async swap(change, stage = false) { await this.slide(0, .5); await change(); this.stage = stage; if (stage) this.c.hidden = false; await this.slide(stage ? 1 : 1.25, stage ? 1.1 : .8); }
  text(s, x, y, size, color, shadow = INK) { const g = this.g; g.font = `${size}px ${FONT}`; g.textBaseline = 'top'; const w = g.measureText(s).width, X = Math.round(x - w / 2); g.fillStyle = shadow; g.fillText(s, X + 1, y + 1); g.fillStyle = color; g.fillText(s, X, y); return w; }
  big(s, x, y, size, from) { // lettere colorate con contorno e spessore
    const g = this.g; g.font = `${size}px ${FONT}`; g.textBaseline = 'top'; const w = g.measureText(s).width; let X = Math.round(x - w / 2); g.fillStyle = '#3a1a3a'; for (let n = 1; n <= Math.max(2, Math.round(size / 8)); n++) g.fillText(s, X + n, y + n); g.fillStyle = INK; for (const a of [-2, 0, 2]) for (const b of [-2, 0, 2]) if (a || b) g.fillText(s, X + a, y + b);
    [...s].forEach((c, i) => { g.fillStyle = LETTERS[(i + from) % 5]; g.fillText(c, X, y); X += g.measureText(c).width; }); return w;
  }
  heart(x, y, k) { this.g.fillStyle = '#ff4f7a'; for (const [a, b] of HEART) this.g.fillRect(Math.round(x + a * k), Math.round(y + b * k), k, k); }
  drape(x, w, right) { // un telo con le sue pieghe e l'embrasse dorata
    const g = this.g, H = this.H; if (w <= 0) return; g.fillStyle = '#8e1a2a'; g.fillRect(x, 0, w, H); for (let a = 0; a < w; a += 12) { const q = (c, d, l) => { const n = Math.min(l, w - a - d); if (n > 0) { g.fillStyle = c; g.fillRect(x + a + d, 0, n, H); } }; q('#b8283c', 2, 5); q('#d8485a', 3, 1); q('#5e0e1a', 10, 2); }
    const o = right ? x + 6 : x + w - 6, y = Math.round(H * .55); g.fillStyle = '#f2c84a'; g.fillRect(o - 4, y, 8, 6); g.fillStyle = '#c8962a'; g.fillRect(o - 4, y + 4, 8, 2);
  }
  scene() {
    const { g, W, H, t, floor } = this; g.fillStyle = '#1a1030'; g.fillRect(0, 0, W, H); const l = g.createRadialGradient(W / 2, floor - 22, 10, W / 2, floor - 22, Math.max(150, floor * .63)); l.addColorStop(0, 'rgba(255,230,160,.55)'); l.addColorStop(1, 'rgba(255,230,160,0)'); g.fillStyle = l; g.fillRect(0, 0, W, H);
    for (let i = 0, x = this.side + 8; x < W - this.side - 4; x += 27, i++) { const y = 20 + (i * 37) % 26; g.fillStyle = '#6a5a8a'; g.fillRect(x, 0, 1, y); g.fillStyle = Math.sin(t * 3 + i) > 0 ? '#ffe680' : '#c8a040'; g.fillRect(x - 2, y, 5, 1); g.fillRect(x, y - 2, 1, 5); } // lucine
    g.fillStyle = '#7a4a2a'; g.fillRect(0, floor, W, H - floor); g.fillStyle = '#5a3418'; for (let y = floor; y < H; y += 8) { g.fillRect(0, y, W, 1); for (let x = ((y - floor) / 8 % 2) * 24; x < W; x += 48) g.fillRect(x, y, 1, 8); } g.fillStyle = '#c89050'; g.fillRect(0, floor, W, 2);
    const up = Math.round(Math.sin(t * 2) * 2), beat = +(Math.sin(t * 5) > .4); let y;
    if (this.tall) { y = Math.max(52, Math.round(floor * .24)); this.big('BOLO', W / 2, y + up, 32, 0); this.big('TRAM', W / 2, y + up + 40, 32, 4); for (const s of [-1, 1]) this.heart(W / 2 + s * 78 - 7 + s * beat, y + up + 30, 2); y += 92; }
    else { y = 46; const w = this.big('BOLOTRAM', W / 2, y + up, 32, 0); for (const s of [-1, 1]) this.heart(W / 2 + s * (w / 2 + 20) - 10 + s * beat, y + up + 7, 3); y += 42; }
    if (Math.floor(t * 2) % 2 !== 1 || this.hover >= 0) this.text(T('SCEGLI CHI SEI'), W / 2, y, 8, '#fff');
    ['autista', 'passeggero', 'umarell'].forEach((n, i) => { const x = this.at(i), s = sprite(n), soon = i === 2, on = this.hover === i, jump = on && !soon ? Math.round(Math.abs(Math.sin(t * 7)) * 4) : Math.round(Math.sin(t * 3 + i) * .6), h = 52 * 1.25;
      g.fillStyle = 'rgba(40,20,10,.35)'; g.fillRect(x - 13, floor + 2, 26, 3); g.globalAlpha = soon ? .55 : 1; g.drawImage(s, x - 19, floor + 4 - h - jump, 37.5, h); g.globalAlpha = 1;
      this.text(T(n.toUpperCase()), x, floor + 11, 6, soon ? '#c9b9a0' : on ? '#ffd34d' : '#fff'); if (i === 1) this.text(T('IN SVILUPPO'), x, floor + 21, 5, '#ffd34d'); if (soon) { this.text('TO BE', x, floor + 21, 5, '#ffd34d'); this.text('CONTINUED…', x, floor + 28, 5, '#ffd34d'); } });
  }
  draw() {
    const { g, W, H, open, t } = this; g.imageSmoothingEnabled = false; g.clearRect(0, 0, W, H); if (this.stage) this.scene();
    const c = Math.round(this.stage ? W / 2 - open * (W / 2 - this.side) : W / 2 * (1 - open / 1.25)), top = this.stage || open < 1 ? 0 : -Math.round((open - 1) * 120); this.drape(0, c, false); this.drape(W - c, c, true);
    g.fillStyle = '#8e1a2a'; g.fillRect(0, top, W, 16); for (let x = 0; x < W; x += 24) { g.fillStyle = '#8e1a2a'; g.fillRect(x + 2, top + 16, 20, 5); g.fillStyle = '#f2c84a'; g.fillRect(x + 11, top + 21, 2, 3); } g.fillStyle = '#f2c84a'; g.fillRect(0, top + 14, W, 2);
    if (!this.stage) return;
    if (open === 0 && !this.move) { const s = this.fail ? [T('NON RIESCO A CARICARE')] : !this.ready ? [T('PREPARO LA CITTÀ…')] : this.tall ? [T('TOCCA PER APRIRE'), T('IL SIPARIO')] : [`${T('TOCCA PER APRIRE')} ${T('IL SIPARIO')}`], y = Math.round(H * .6), h = s.length * 12 + 9 + (this.ready ? 0 : 8), w = this.tall ? 170 : 260;
      g.fillStyle = 'rgba(42,16,48,.8)'; g.fillRect((W - w) / 2, y - 6, w, h); s.forEach((q, i) => this.text(q, W / 2, y + i * 12, 8, '#fff')); if (!this.ready) { g.fillStyle = '#5e0e1a'; g.fillRect(W / 2 - 60, y + 14, 120, 3); g.fillStyle = '#f2c84a'; g.fillRect(W / 2 - 60, y + 14, 1.2 * this.load, 3); } }
    this.text('A G.M. PRODUCTION · 2027', W / 2, H - 12, 6, 'rgba(255,240,200,.85)', 'rgba(42,16,48,.6)');
  }
}
