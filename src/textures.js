// Texture disegnate al volo. Il canale alfa è una maschera: 255 = intonaco da colorare, 128 = colore fisso, 0 = vetro.
import * as THREE from 'three';
import { rnd } from './route.js';

class Pad {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.c = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true });
    this.m = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true });
  }
  rect(x, y, w, h, col, mask) { this.c.fillStyle = col; this.c.fillRect(x, y, w, h); this.m.fillStyle = `rgb(${mask},${mask},${mask})`; this.m.fillRect(x, y, w, h); }
  poly(pts, col, mask) {
    for (const [g, f] of [[this.c, col], [this.m, `rgb(${mask},${mask},${mask})`]]) { g.fillStyle = f; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.fill(); }
  }
  arch(x, y, w, h, col, mask) { // rettangolo con testa ad arco
    for (const [g, f] of [[this.c, col], [this.m, `rgb(${mask},${mask},${mask})`]]) { g.fillStyle = f; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.fill(); }
  }
  shade(x, y, w, h, a) { this.c.fillStyle = `rgba(0,0,0,${a})`; this.c.fillRect(x, y, w, h); }
  noise(amount, scale = 1, seed = 1) {
    const d = this.c.getImageData(0, 0, this.w, this.h), a = d.data;
    for (let i = 0, p = 0; i < a.length; i += 4, p++) {
      const x = p % this.w, y = (p / this.w) | 0;
      const k = 1 + ((rnd((x / scale | 0) + (y / scale | 0) * 977, seed) - .5) * .6 + (rnd((x / 9 | 0) + (y / 23 | 0) * 311, seed + 2) - .5) * .4) * amount;
      a[i] *= k; a[i + 1] *= k; a[i + 2] *= k;
    }
    this.c.putImageData(d, 0, 0);
  }
  texture(aniso = 8) {
    const a = this.c.getImageData(0, 0, this.w, this.h).data, m = this.m.getImageData(0, 0, this.w, this.h).data, o = new Uint8Array(a.length);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const i = (y * this.w + x) * 4, j = ((this.h - 1 - y) * this.w + x) * 4;
      o[j] = a[i]; o[j + 1] = a[i + 1]; o[j + 2] = a[i + 2]; o[j + 3] = m[i];
    }
    const t = new THREE.DataTexture(o, this.w, this.h, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = aniso; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    return t;
  }
}

const GLASS = ['#3a444b', '#2e383f', '#46525a', '#333b40'];
function pane(p, x, y, w, h, seed) { // vetro con telaio e tenda
  p.rect(x, y, w, h, '#e9e4d8', 128);
  const g = GLASS[seed * 97 % 4 | 0], t = 3;
  p.rect(x + t, y + t, w / 2 - t * 1.5, h - t * 2, g, 0); p.rect(x + w / 2 + t / 2, y + t, w / 2 - t * 1.5, h - t * 2, g, 0);
  if (rnd(seed, 4) > .5) { p.c.fillStyle = 'rgba(235,228,210,.35)'; p.c.fillRect(x + t, y + t, w - t * 2, h * (.3 + .4 * rnd(seed, 5))); }
  p.rect(x + t, y + h * .36, w - t * 2, 2, '#e9e4d8', 128);
}
function shutter(p, x, y, w, h, col) { // persiana alla bolognese
  p.rect(x, y, w, h, col, 128);
  for (let i = y + 4; i < y + h - 4; i += 5) p.shade(x + 3, i, w - 6, 2, .32);
  p.shade(x, y + h * .5 - 1, w, 3, .25); p.shade(x + w, y + 3, 3, h, .25);
}
const PERS = ['#4d5f4a', '#5b4a3a', '#56664f', '#6b5240', '#47584c'];

function historic(noble) {
  const p = new Pad(1024, 512), B = 256, F = 256;
  p.rect(0, 0, 1024, 512, '#fff', 255);
  p.noise(.16);
  for (let f = 0; f < 2; f++) for (let b = 0; b < 4; b++) {
    const w = noble ? 84 : 72, h = noble ? 150 : 132, x = b * B + B / 2 - w / 2, y = f * F + (noble ? 62 : 66), s = f * 4 + b + (noble ? 11 : 1), col = PERS[s * 7 % 5];
    p.rect(x - 11, y - 11, w + 22, h + 20, '#d9ccb2', noble ? 128 : 190);
    p.rect(x - 16, y + h + 6, w + 32, 9, '#cfc0a2', 128); p.shade(x - 14, y + h + 15, w + 28, 6, .28);
    if (noble) {
      p.rect(x - 20, y - 22, w + 40, 9, '#dccfb6', 128);
      if (f === 1) p.poly([[x - 22, y - 22], [x + w / 2, y - 46], [x + w + 22, y - 22]], '#d4c6ab', 128); else p.rect(x - 14, y - 30, w + 28, 8, '#d4c6ab', 128);
      p.shade(x - 18, y - 13, w + 36, 4, .25);
    }
    pane(p, x, y, w, h, s); p.shade(x, y, w, 9, .45); p.shade(x, y, 5, h, .3);
    const r = rnd(s, 9);
    if (r < .22) { shutter(p, x, y, w / 2 - 1, h, col); shutter(p, x + w / 2 + 1, y, w / 2 - 1, h, col); }
    else if (r < .9 || !noble) { shutter(p, x - w / 2 - 5, y, w / 2 - 3, h, col); shutter(p, x + w + 8, y, w / 2 - 3, h, col); }
  }
  for (const y of noble ? [20, 276] : [18]) { p.rect(0, y, 1024, 12, '#e6dcc6', noble ? 128 : 235); p.shade(0, y + 12, 1024, 6, .24); }
  return p.texture();
}
function condo() {
  const p = new Pad(1024, 512), B = 256, F = 256;
  p.rect(0, 0, 1024, 512, '#fff', 255); p.noise(.1);
  for (let f = 0; f < 2; f++) {
    p.rect(0, f * F, 1024, 20, '#d8d4cb', 128); p.shade(0, f * F + 20, 1024, 5, .3);
    for (let b = 0; b < 4; b++) {
      const balc = b % 4 === 1 || b % 4 === 2, w = balc ? 150 : 96, h = balc ? 176 : 118, x = b * B + B / 2 - w / 2, y = f * F + (balc ? 60 : 72), s = f * 4 + b + 31;
      p.rect(x - 5, y - 5, w + 10, h + 10, '#c9c4b8', 128);
      pane(p, x, y, w, h, s); p.shade(x, y, w, 10, .4);
      const roll = rnd(s, 3); if (roll > .3) { const k = h * (.2 + .75 * rnd(s, 8)); p.rect(x, y, w, k, '#cfc6b2', 128); for (let i = y + 3; i < y + k; i += 6) p.shade(x, i, w, 1.5, .2); }
      if (balc) { p.rect(b * B, f * F + 166, B, 90, rnd(f, 6) > 2 ? '#aaa' : '#c8c2b4', 190); p.shade(b * B, f * F + 166, B, 5, .25); for (let i = 0; i < B; i += 16) p.shade(b * B + i, f * F + 176, 3, 70, .22); p.shade(b * B, f * F + 150, B, 16, .18); }
      else p.rect(x - 9, y + h + 5, w + 18, 7, '#b9b3a6', 128);
    }
  }
  return p.texture();
}
function office() {
  const p = new Pad(512, 256); p.rect(0, 0, 512, 256, '#c8c9c6', 200);
  for (let f = 0; f < 2; f++) for (let b = 0; b < 8; b++) { const g = ['#54666f', '#4a5b64', '#5f727b', '#465761'][(f * 5 + b * 3) % 4]; p.rect(b * 64 + 3, f * 128 + 36, 58, 86, g, 0); p.shade(b * 64 + 3, f * 128 + 36, 58, 8, .3); }
  return p.texture();
}
function shed() {
  const p = new Pad(512, 256); p.rect(0, 0, 512, 256, '#e6e4de', 235);
  for (let x = 0; x < 512; x += 16) p.shade(x, 0, 3, 256, .1);
  for (let b = 0; b < 4; b++) { p.rect(b * 128 + 14, 60, 100, 54, '#56646a', 0); p.shade(b * 128 + 14, 60, 100, 6, .3); p.rect(b * 128 + 62, 60, 3, 54, '#ccc', 128); }
  return p.texture();
}
function bricks(p, x0, y0, w, h, bw = 16, bh = 6) {
  p.rect(x0, y0, w, h, '#b9a48c', 200);
  for (let y = 0, r = 0; y < h; y += bh, r++) for (let x = -(r % 2) * bw / 2; x < w; x += bw) {
    const k = .8 + .3 * rnd(x * 3 + y * 17, 2); p.rect(x0 + Math.max(0, x), y0 + y, Math.min(bw - 1, w - x), bh - 1, `rgb(${196 * k | 0},${136 * k | 0},${106 * k | 0})`, 200);
  }
}
function brick() { const p = new Pad(512, 512); bricks(p, 0, 0, 512, 512, 32, 9); p.noise(.12, 3); return p.texture(); }
function medieval() { // mattone con bifore
  const p = new Pad(1024, 512); bricks(p, 0, 0, 1024, 512); p.noise(.2, 2);
  for (let b = 0; b < 4; b++) for (let f = 0; f < 2; f++) {
    const x = b * 256 + 70, y = f * 256 + 50;
    p.arch(x - 12, y - 14, 140, 184, '#c8a583', 128); p.arch(x, y, 116, 170, '#8b5a42', 128);
    p.arch(x + 6, y + 44, 46, 126, '#2f3436', 0); p.arch(x + 64, y + 44, 46, 126, '#2f3436', 0);
    p.rect(x + 54, y + 62, 8, 108, '#e2d8c4', 128); p.rect(x - 14, y + 170, 144, 9, '#d8c9ae', 128);
  }
  return p.texture();
}
function terracotta() { // mattone a vista con cornici, timpani e fasce in cotto
  const p = new Pad(1024, 512), C = '#c98a63', D = '#b57450'; bricks(p, 0, 0, 1024, 512, 16, 5); p.noise(.12, 2);
  for (let f = 0; f < 2; f++) {
    p.rect(0, f * 256, 1024, 26, C, 128); for (let x = 0; x < 1024; x += 32) { p.rect(x + 8, f * 256 + 7, 16, 12, D, 128); p.shade(x + 8, f * 256 + 17, 16, 3, .25); } p.shade(0, f * 256 + 26, 1024, 6, .3);
    for (let b = 0; b < 4; b++) { const x = b * 256 + 86, y = f * 256 + 78, w = 84, h = 142, s = 51 + f * 4 + b;
      p.rect(x - 18, y - 14, w + 36, h + 16, C, 128); p.rect(x - 24, y - 24, w + 48, 11, D, 128); p.shade(x - 24, y - 13, w + 48, 4, .3);
      if (f === 1) p.arch(x - 6, y - 52, w + 12, 30, C, 128); p.rect(x - 24, y + h + 2, w + 48, 10, D, 128); p.shade(x - 22, y + h + 12, w + 44, 5, .3);
      pane(p, x, y, w, h, s); p.shade(x, y, w, 9, .45); if (rnd(s, 2) < .35) { shutter(p, x, y, w / 2 - 1, h, PERS[s % 5]); shutter(p, x + w / 2 + 1, y, w / 2 - 1, h, PERS[s % 5]); } }
  }
  return p.texture();
}
const glassArch = (p, x, y, w, h, s, fr = '#ded6c6') => { p.arch(x, y, w, h, fr, 128); p.arch(x + 5, y + 5, w - 10, h - 5, GLASS[s % 4], 0); p.rect(x + w / 2 - 2, y + 4, 4, h - 4, fr, 128); p.rect(x + 4, y + h * .42, w - 8, 4, fr, 128); if (rnd(s, 5) > .5) { p.c.fillStyle = 'rgba(235,228,210,.35)'; p.c.fillRect(x + 6, y + h * .45, w - 12, h * .3); } };
function cotto() { // mattone a vista, finestre centinate con ghiera in arenaria, niente persiane
  const p = new Pad(1024, 512), A = '#d9c9a8'; bricks(p, 0, 0, 1024, 512, 16, 5); p.noise(.14, 2);
  for (let f = 0; f < 2; f++) {
    p.rect(0, f * 256 + 2, 1024, 14, A, 128); p.shade(0, f * 256 + 16, 1024, 5, .3); p.rect(0, f * 256 + 196, 1024, 7, A, 128);
    for (let b = 0; b < 4; b++) { const w = 76, x = b * 256 + 90, y = f * 256 + 58, h = 150; p.arch(x - 15, y - 15, w + 30, h + 15, A, 128); p.poly([[x + w / 2 - 9, y - 24], [x + w / 2 + 9, y - 24], [x + w / 2 + 6, y + 2], [x + w / 2 - 6, y + 2]], '#c7b48f', 128); p.rect(x - 22, y + h, w + 44, 11, A, 128); p.shade(x - 20, y + h + 11, w + 40, 5, .3); glassArch(p, x, y, w, h, 61 + f * 4 + b); p.shade(x + 2, y + 38, 5, h - 38, .3); p.rect(b * 256 - 12, f * 256 + 16, 24, 240, '#cdbb96', 180); } }
  return p.texture();
}
function eclettico() { // bugnato liscio, timpani alternati, balaustre al piano nobile
  const p = new Pad(1024, 512), A = '#e9e1d0'; p.rect(0, 0, 1024, 512, '#fff', 255); p.noise(.1); for (let y = 0; y < 512; y += 32) { p.shade(0, y, 1024, 3, .2); for (let x = (y / 32 % 2) * 32; x < 1024; x += 64) p.shade(x, y, 2, 32, .1); }
  for (let f = 0; f < 2; f++) {
    p.rect(0, f * 256, 1024, 18, A, 128); p.shade(0, f * 256 + 18, 1024, 6, .28); for (let x = 4; x < 1024; x += 20) p.shade(x, f * 256 + 9, 10, 9, .22);
    for (let b = 0; b < 4; b++) { const w = 82, x = b * 256 + 87, y = f * 256 + 74, h = 142, s = 81 + f * 4 + b, m = x + w / 2;
      p.rect(x - 22, y - 8, w + 44, h + 14, A, 128); p.shade(x - 22, y - 8, 4, h + 14, .15); if ((b + f) % 2) p.poly([[x - 30, y - 10], [m, y - 42], [x + w + 30, y - 10]], A, 128); else p.arch(x - 28, y - 38, w + 56, 28, A, 128); p.shade(x - 28, y - 10, w + 56, 5, .3);
      pane(p, x, y, w, h, s); p.shade(x, y, w, 9, .4); if (rnd(s, 2) < .4) { shutter(p, x, y, w / 2 - 1, h, '#7c6a55'); if (rnd(s, 3) < .6) shutter(p, x + w / 2 + 1, y, w / 2 - 1, h, '#7c6a55'); }
      if (f === 0) { p.rect(x - 26, y + h - 2, w + 52, 8, A, 128); for (let k = 0; k < 9; k++) p.rect(x - 22 + k * 15, y + h - 34, 7, 32, A, 128); p.rect(x - 26, y + h - 42, w + 52, 9, A, 128); } else { p.rect(x - 26, y + h + 4, w + 52, 9, A, 128); p.shade(x - 24, y + h + 13, w + 48, 5, .28); } } }
  return p.texture();
}
function liberty() { // finestre a coppie con colonnina, fascia di ceramiche fra i piani
  const p = new Pad(1024, 512), A = '#e6dcc4'; p.rect(0, 0, 1024, 512, '#fff', 255); p.noise(.13);
  for (let f = 0; f < 2; f++) {
    p.rect(0, f * 256 + 4, 1024, 40, '#d8cba9', 128); for (let x = 16; x < 1024; x += 32) { for (const [g, c] of [[p.c, x / 32 % 2 > .9 ? '#5f8077' : '#a8553f']]) { g.fillStyle = c; g.beginPath(); g.arc(x, f * 256 + 24, 11, 0, 7); g.fill(); g.fillStyle = '#ecd9a2'; g.beginPath(); g.arc(x, f * 256 + 24, 5, 0, 7); g.fill(); } } p.rect(0, f * 256, 1024, 5, A, 128); p.rect(0, f * 256 + 43, 1024, 6, A, 128); p.shade(0, f * 256 + 49, 1024, 5, .25);
    for (let b = 0; b < 4; b++) { const x = b * 256 + 50, y = f * 256 + 78, h = 142, s = 91 + f * 4 + b; p.rect(x - 12, y - 10, 180, h + 14, A, 128); for (const k of [0, 82]) { glassArch(p, x + k, y, 74, h, s + k, '#6b4a35'); } p.rect(x + 74, y + 24, 8, h - 24, '#f0e8d6', 128); p.rect(x + 70, y + 18, 16, 9, '#f0e8d6', 128); p.rect(x - 20, y + h + 2, 196, 10, A, 128); p.shade(x - 18, y + h + 12, 192, 5, .28); } }
  return p.texture();
}
function shops(old) { // piano terra, quattro campate
  const p = new Pad(1024, 320); p.rect(0, 0, 1024, 320, '#fff', 255); p.noise(.12);
  p.rect(0, 288, 1024, 32, '#9d958a', 128);
  for (let b = 0; b < 4; b++) {
    const x = b * 256 + 26, w = 204;
    if (b === 2 && old) { // portone
      p.arch(x + 42, 52, 120, 268, '#cdbfa4', 128); p.arch(x + 54, 64, 96, 256, '#4a3324', 128); p.shade(x + 100, 110, 4, 210, .5);
      for (let i = 0; i < 3; i++) for (const k of [62, 108]) { p.shade(x + k, 130 + i * 62, 32, 46, .22); }
      continue;
    }
    p.rect(x - 8, 62, w + 16, 250, ['#3b3a38', '#6a5a46', '#2d3a3a', '#5a2e28'][b], 128);
    p.rect(x, 70, w, 44, ['#26292b', '#d9cfb9', '#a9392c', '#22342f'][b], 128);
    p.rect(x, 122, 70, 186, '#8f8a78', 0); p.rect(x + 76, 122, w - 76, 168, '#a09a84', 0);
    for (let i = 0; i < 7; i++) { p.c.fillStyle = ['#c9b48a', '#a4563c', '#d8d2c4', '#56707a', '#b98b4e'][(i + b) % 5]; p.c.globalAlpha = .55; p.c.fillRect(x + 84 + i * 17, 210 + (i * 29 + b * 13) % 34, 11, 64 - (i * 11) % 24); } p.c.globalAlpha = 1;
    p.shade(x, 122, w, 12, .4);
  }
  return p.texture();
}
function shops2() { // vetrine illuminate: bar, libreria, moda, forno
  const p = new Pad(1024, 320), I = (x, y, w, h, c) => { p.c.fillStyle = c; p.c.fillRect(x, y, w, h); }, D = (x, y, r, c) => { p.c.fillStyle = c; p.c.beginPath(); p.c.arc(x, y, r, 0, 7); p.c.fill(); }; p.rect(0, 0, 1024, 320, '#fff', 255); p.noise(.1); p.rect(0, 292, 1024, 28, '#8f877b', 128);
  const bays = [['#4a2f22', '#c9a25a'], ['#274238', '#e7dcc2'], ['#e6e1d6', '#24282b'], ['#7c2f2a', '#f0e2c4']];
  for (let b = 0; b < 4; b++) {
    const x = b * 256 + 18, w = 220, [fr, sg] = bays[b]; p.rect(x - 6, 52, w + 12, 262, fr, 128); p.rect(x + 2, 60, w - 4, 40, sg, 128); p.rect(x + 2, 110, w - 4, 182, '#c8b78d', 0); I(x + 2, 110, w - 4, 182, '#b7a67e');
    const g = p.c.createLinearGradient(0, 110, 0, 292); g.addColorStop(0, '#f1dcae'); g.addColorStop(1, '#8f7f62'); p.c.fillStyle = g; p.c.fillRect(x + 2, 110, w - 4, 182);
    if (b === 0) { for (const y of [140, 168]) { I(x + 8, y + 16, 130, 4, '#5b4030'); for (let i = 0; i < 12; i++) I(x + 12 + i * 10, y - 2 + (i * 7) % 6, 6, 18, ['#3f6b4d', '#8a3b2c', '#d4b25f', '#55707f'][i % 4]); } I(x + 8, 232, 130, 60, '#6d4a34'); I(x + 8, 226, 130, 8, '#d9cdb8'); for (const k of [40, 92]) { D(x + k, 196, 10, '#4a342a'); I(x + k - 12, 206, 24, 24, '#e9e4d8'); } }
    if (b === 1) for (let r = 0; r < 5; r++) { I(x + 8, 146 + r * 30, 134, 3, '#6a4a34'); for (let i = 0; i < 19; i++) { const h = 16 + (i * 7 + r * 5) % 9; I(x + 9 + i * 7, 146 + r * 30 - h, 6, h, ['#a63c32', '#2f5570', '#d9b860', '#e8e1d0', '#476b4c', '#3a3038'][(i * 5 + r * 3) % 6]); } }
    if (b === 2) for (const [k, c, q] of [[30, '#a03a45', 1], [74, '#2d4a63', 0], [116, '#d8b25a', 1]]) { D(x + k, 150, 9, '#e9dcc8'); I(x + k - 3, 158, 6, 8, '#e9dcc8'); p.c.fillStyle = c; p.c.beginPath(); p.c.moveTo(x + k - 15, 168); p.c.lineTo(x + k + 15, 168); p.c.lineTo(x + k + (q ? 21 : 11), 250); p.c.lineTo(x + k - (q ? 21 : 11), 250); p.c.fill(); I(x + k - 2, 250, 4, 36, '#555'); I(x + k - 12, 285, 24, 4, '#555'); }
    if (b === 3) { for (const y of [180, 214, 248]) { I(x + 8, y + 14, 134, 4, '#caa36a'); for (let i = 0; i < 8; i++) D(x + 18 + i * 16, y + 7, 8, ['#c98a45', '#a8642c', '#deb673'][(i + y) % 3]); } for (let i = 0; i < 4; i++) { I(x + 24 + i * 32, 112, 2, 20, '#444'); D(x + 25 + i * 32, 138, 8, '#fff0c0'); } }
    p.rect(x + 148, 104, 6, 210, fr, 128); p.rect(x + 2, 286, 150, 26, fr, 128); p.rect(x + 154, 300, w - 156, 14, fr, 128); I(x + 206, 200, 4, 36, '#d9c28a'); p.shade(x + 2, 104, w - 4, 9, .35);
  }
  return p.texture();
}
function roof() {
  const p = new Pad(256, 256); p.rect(0, 0, 256, 256, '#a8644a', 128);
  for (let y = 0; y < 256; y += 16) for (let x = 0; x < 256; x += 16) { const k = .78 + .4 * rnd(x + y * 7, 1); p.rect(x, y, 16, 16, `rgb(${168 * k | 0},${98 * k | 0},${70 * k | 0})`, 128); p.shade(x, y, 4, 16, .28); p.shade(x, y + 13, 16, 3, .25); }
  return p.texture();
}
const plain = () => { const p = new Pad(256, 256); p.rect(0, 0, 256, 256, '#fff', 255); p.noise(.14, 2); return p.texture(); };

function paving(kind) {
  if (kind === 'bolognini') { // cubetti di porfido posati ad archi contrastanti
    const S = 1024, p = new Pad(S, S), d = S / 48, F = S / 4, R = F * .8; p.rect(0, 0, S, S, '#5a5450', 128);
    for (let j = -16; j < 50; j++) for (let f = 0; f < 4; f++) for (let k = 0; k < 12; k++) { const x = (k + .5) / 12 * F - F / 2, a = Math.asin(x / R), y = j * d + R - Math.sqrt(R * R - x * x), q = rnd(k + f * 12, (j + 480) % 48), v = 104 + 36 * q, w = rnd(k + f * 12, (j + 480) % 48 + 60); p.c.save(); p.c.translate((f + .5) * F + x, y); p.c.rotate(a); p.c.fillStyle = w < .2 ? `rgb(${v * 1.12 | 0},${v * .92 | 0},${v * .84 | 0})` : `rgb(${v * 1.02 | 0},${v * .97 | 0},${v * .94 | 0})`; p.c.fillRect(-d * .46, -d * .43, d * .92, d * .86); p.c.restore(); }
    return p.texture(16);
  }
  const p = new Pad(512, 512);
  if (kind === 'road') { p.rect(0, 0, 512, 512, '#4b4b4c', 128); p.noise(.34, 1); for (let i = 0; i < 9; i++) p.shade(rnd(i) * 460, rnd(i, 1) * 460, 30 + rnd(i, 2) * 90, 20 + rnd(i, 3) * 60, .05); }
  if (kind === 'stone') { // basoli di granito posati in diagonale corta
    p.rect(0, 0, 512, 512, '#6d675f', 128);
    for (let y = 0, r = 0; y < 512; y += 32, r++) for (let x = -(r % 2) * 32; x < 512; x += 64) { const k = .86 + .22 * rnd(x + y * 3, 3), v = 148 * k; p.rect(x + 1, y + 1, 62, 30, `rgb(${v | 0},${v * .955 | 0},${v * .89 | 0})`, 128); }
    p.noise(.12, 1);
  }
  if (kind === 'walk') { p.rect(0, 0, 512, 512, '#8d8983', 128); p.noise(.16, 1); for (let i = 0; i < 512; i += 128) { p.shade(i, 0, 2, 512, .16); p.shade(0, i, 512, 2, .16); } }
  if (kind === 'grass') { p.rect(0, 0, 512, 512, '#5d7340', 128); p.noise(.6, 2); }
  if (kind === 'ballast') { p.rect(0, 0, 512, 512, '#77706a', 128); p.noise(.8, 3); }
  if (kind === 'cycle') { p.rect(0, 0, 512, 512, '#85574b', 128); p.noise(.24, 1); }
  if (kind === 'bed') { p.rect(0, 0, 512, 512, '#8f8a82', 128); for (let y = 0; y < 512; y += 64) { p.shade(0, y, 512, 2, .25); } for (let x = 0; x < 512; x += 128) p.shade(x, 0, 2, 512, .2); p.noise(.14, 1); }
  return p.texture(16);
}

export function label(text, { bg = '#1d2326', fg = '#fff', w = 512, h = 96, font = '600 58px "Barlow Condensed", "Arial Narrow", sans-serif', pad = 20 } = {}) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = font; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(text, w / 2, h / 2 + 3, w - pad * 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export const uniforms = { uNight: { value: 0 } };
// Materiale per facciate: intonaco colorato per vertice, vetri riflettenti di giorno e accesi di notte
export function facadeMaterial(map, { rough = .92, glow = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: rough, metalness: 0 });
  m.onBeforeCompile = s => {
    s.uniforms.uNight = uniforms.uNight; s.uniforms.uGlow = { value: glow };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH;varying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=position.y;vW=position.xz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vH;varying vec2 vW;uniform float uNight;uniform float uGlow;float wm,gl;float h21(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}')
      .replace('#include <map_fragment>', `vec4 tx=texture2D(map,vMapUv);wm=smoothstep(.55,.95,tx.a);gl=1.-smoothstep(.08,.42,tx.a);
        float st=sin(vW.x*.31+vH*.23)*sin(vW.y*.27-vH*.41);diffuseColor.rgb*=tx.rgb*mix(1.,(.93+.07*st)*(.84+.16*smoothstep(0.,4.,vH)),wm);`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb*=mix(vec3(1.),vColor,wm);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.12,gl);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gl*.55;')
      .replace('#include <emissivemap_fragment>', `vec2 cell=floor(vMapUv*vec2(4.,2.));float on=step(.55,h21(cell+floor(vW*.07)));
        totalEmissiveRadiance+=vec3(1.,.66,.32)*gl*uNight*uGlow*max(on,step(1.5,uGlow))*.55;`);
  };
  m.customProgramCacheKey = () => 'facade' + glow;
  return m;
}

export function makeMaterials() {
  const f = (t, o) => facadeMaterial(t, o);
  return {
    up0: f(historic(false)), up1: f(historic(true)), up2: f(condo()), up3: f(office(), { rough: .5 }), up4: f(shed()), up5: f(medieval()), up6: f(terracotta()), up7: f(cotto()), up8: f(eclettico()), up9: f(liberty()), shopAlt: f(shops2(), { glow: 1.3 }),
    shopOld: f(shops(true), { glow: 1.6 }), shopNew: f(shops(false), { glow: 1.6 }), plain: f(plain()), brick: f(brick()), roof: f(roof()),
  };
}
export const groundTexture = paving;
