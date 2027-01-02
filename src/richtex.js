// Disegni per la strada ricca: interni dei negozi, insegne, pavimentazioni in rilievo.
import * as THREE from 'three';
import { rnd } from './route.js';

const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d');
const srgb = (c, aniso = 8) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };

// ------------------------------------------------------------ generi di negozio, riconosciuti dal nome
export const CATS = ['moda', 'scarpe', 'bar', 'ristorante', 'dolci', 'farmacia', 'bellezza', 'gioielli', 'ottica', 'telefoni', 'casa', 'hotel', 'banca', 'spesa', 'fiori', 'dischi'];
const RULES = [
  ['farmacia', /farmaci/i], ['ottica', /ottica|fielmann|salmoiraghi/i], ['banca', /\bbanco\b|unicredit|banca/i], ['hotel', /hotel|multisala|teatro/i], ['fiori', /in fiore|de' fiori/i],
  ['dischi', /discorama|edicola|libr/i], ['telefoni', /windtre|vodafone|cover|mac store|new martina/i], ['casa', /bialetti|pylones|kasanova|muji|land art/i], ['spesa', /conad|market/i],
  ['gioielli', /gioiell|pandora|preziosi|jewel|bijou|stroili|vestopazzo/i], ['bellezza', /sephora|douglas|kiko|mac cosm|wycon|rituals|occitane|yves|profum|veralab|oway|^dm /i],
  ['scarpe', /vans|bata|foot|calzature|superga|snipes|martens/i], ['dolci', /gelat|delizie|baked|coroncina|cestina|pasticc|forno/i],
  ['ristorante', /ristor|osteria|pizz|kebab|barbecue|pok[eé]|food|mcdonald|caminetto|cantinella|mascalzone|trattoria/i], ['bar', /\bbar\b|caff|cafe/i],
];
export const catOf = name => CATS.indexOf((RULES.find(r => r[1].test(name)) || ['moda'])[0]);
// colore medio delle pareti e della luce di ogni genere
export const TONE = ['#e9e2d6', '#dcd9d3', '#8a5f42', '#a8633f', '#f0ddc4', '#e6f0ea', '#f0e4e6', '#3d3440', '#dfe6ea', '#e4e7ea', '#e7dcc8', '#b08a5c', '#d5dde2', '#eceadf', '#c9d3b4', '#57483d'];

// ------------------------------------------------------------ interni: parete di fondo e vetrina, sedici generi in una griglia 4 x 4
const TW = 512, TH = 384;
export function interiors(k = 1) {
  const W = TW * k, H = TH * k, A = canvas(W * 4, H * 4), B = canvas(W * 4, H * 4);
  CATS.forEach((cat, i) => {
    for (const g of [A, B]) { g.save(); g.setTransform(k, 0, 0, k, (i % 4) * W, (i >> 2) * H); g.beginPath(); g.rect(0, 0, TW, TH); g.clip(); }
    back(A, cat, i); display(B, cat, i); A.restore(); B.restore();
  });
  const a = srgb(A.canvas), b = srgb(B.canvas); return { back: a, front: b };
}
const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]); g.fill(); };
const grad = (g, c0, c1) => { const q = g.createLinearGradient(0, 0, 0, TH); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.fillRect(0, 0, TW, TH); };
const pick = (a, s) => a[Math.floor(rnd(s, 17) * a.length) % a.length];
const CLOTH = ['#26303b', '#8d2f35', '#c9b292', '#47604f', '#e8e2d6', '#6b4a35', '#34557a', '#b7793f', '#1d1b1c', '#a9a6a0', '#d4a5a0', '#7a3b57'];
const shirt = (g, x, y, w, h, c) => { poly(g, c, x + w * .3, y, x + w * .7, y, x + w, y + h * .2, x + w * .86, y + h * .36, x + w * .8, y + h * .32, x + w * .8, y + h, x + w * .2, y + h, x + w * .2, y + h * .32, x + w * .14, y + h * .36, x, y + h * .2); };
function shelves(g, x, y, w, rows, dy, wood, item) { for (let r = 0; r < rows; r++) { const yy = y + r * dy; box(g, x, yy, w, 5, wood); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, yy + 5, w, 9); item(x + 6, yy, w - 12, r); } }
const bottles = (g, cols, sz = 12, hh = 40) => (x, y, w, r) => { for (let i = 0; i * sz < w; i++) { const s = i + r * 31, c = pick(cols, s), h = hh * (.7 + .3 * rnd(s, 3)); box(g, x + i * sz, y - h, sz * .68, h, c); box(g, x + i * sz + sz * .2, y - h - hh * .18, sz * .28, hh * .2, c); box(g, x + i * sz, y - h * .6, sz * .68, h * .25, 'rgba(255,255,255,.45)'); } };
const boxes = (g, cols, sz = 26, hh = 34) => (x, y, w, r) => { for (let i = 0; i * sz < w; i++) { const s = i * 3 + r * 17; if (rnd(s, 9) < .1) continue; const h = hh * (.6 + .4 * rnd(s, 4)); box(g, x + i * sz, y - h, sz - 4, h, pick(cols, s)); box(g, x + i * sz + 4, y - h * .7, sz - 12, h * .2, 'rgba(255,255,255,.5)'); } };
const table = (g, x, y, c) => { box(g, x, y, 90, 6, c); box(g, x + 41, y, 8, 70, '#2c2622'); box(g, x + 20, y + 66, 50, 5, '#2c2622'); };
function back(g, cat, i) {
  const t = TONE[i]; grad(g, t, t); g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(0, 330, TW, 54);
  const wood = ['dolci', 'ristorante', 'bar', 'casa', 'dischi', 'hotel'].includes(cat) ? '#5f3f2a' : '#f4f2ec';
  if (cat === 'moda') { for (const [x, w] of [[24, 210], [278, 210]]) { box(g, x, 60, w, 250, 'rgba(255,255,255,.45)'); for (const y of [84, 200]) { box(g, x + 6, y, w - 12, 4, '#4a4a4c'); for (let j = 0; j < w / 13 - 2; j++) { const c = pick(CLOTH, j + y + x); box(g, x + 12 + j * 13, y + 6, 11, 62 + 26 * rnd(j, y), c); box(g, x + 12 + j * 13, y + 6, 2, 80, 'rgba(0,0,0,.25)'); } } } box(g, 240, 70, 32, 250, '#cfc6b6'); }
  if (cat === 'scarpe') shelves(g, 24, 96, 464, 5, 56, '#f6f5f2', (x, y, w, r) => { for (let j = 0; j < 11; j++) { const c = pick(CLOTH, j + r * 13), X = x + 4 + j * 41; poly(g, c, X, y - 8, X + 2, y - 26, X + 11, y - 25, X + 17, y - 16, X + 31, y - 12, X + 32, y - 6, X, y - 6); box(g, X, y - 6, 33, 5, '#f2f0ea'); } });
  if (cat === 'bar') { shelves(g, 20, 104, 472, 3, 62, '#3b2619', bottles(g, ['#3f6b4d', '#8a3b2c', '#d4b25f', '#55707f', '#c98a3e', '#2b3a31'], 13, 42)); box(g, 0, 268, TW, 116, '#4b2f20'); box(g, 0, 258, TW, 12, '#d8cbb4'); box(g, 300, 208, 96, 50, '#b9bcbd'); box(g, 308, 216, 80, 14, '#30353a'); for (let j = 0; j < 3; j++) dot(g, 322 + j * 26, 244, 5, '#222'); for (let j = 0; j < 8; j++) box(g, 30 + j * 28, 246, 18, 12, '#fbf8f0'); }
  if (cat === 'ristorante') { box(g, 0, 210, TW, 174, '#6a3a26'); for (const x of [30, 190, 350]) { box(g, x, 60, 120, 90, '#3a2418'); box(g, x + 8, 68, 104, 74, pick(['#c9a66b', '#7d8c72', '#a7583c'], x)); } for (const x of [30, 210, 390]) { table(g, x, 268, '#f3ece0'); dot(g, x + 45, 252, 7, '#ffdf9a'); box(g, x + 15, 254, 5, 14, '#fff'); box(g, x + 70, 254, 5, 14, '#fff'); } }
  if (cat === 'dolci') { shelves(g, 24, 110, 464, 3, 56, '#8a5c3a', (x, y, w, r) => { for (let j = 0; j < 20; j++) { const c = pick(['#c98a45', '#a8642c', '#deb673', '#8a4b2a', '#f2e4cf'], j + r * 9); g.fillStyle = c; g.beginPath(); g.ellipse(x + 10 + j * 22, y - 9, 10, 9, 0, 0, 7); g.fill(); } }); box(g, 0, 262, TW, 122, '#f6eee2'); for (let j = 0; j < 11; j++) dot(g, 30 + j * 46, 264, 19, pick(['#f3c7cf', '#8a5a3b', '#f6eed8', '#a9c98f', '#e9a54a', '#7d3644'], j)); box(g, 0, 266, TW, 60, 'rgba(190,215,220,.55)'); }
  if (['farmacia', 'bellezza', 'spesa'].includes(cat)) { const C = { farmacia: ['#fff', '#8fc3a6', '#4d90b5', '#e5ecef', '#e0a23f'], bellezza: ['#f4cfd4', '#1d1c1f', '#d9b25f', '#fff', '#b7566c', '#c7b9d8'], spesa: ['#c8392f', '#e8b02f', '#3f8b46', '#3467a3', '#f3efe4', '#d9773a'] }[cat]; shelves(g, 20, 92, 472, 5, 54, wood, cat === 'bellezza' ? bottles(g, C, 15, 32) : boxes(g, C)); if (cat === 'farmacia') { box(g, 120, 262, 272, 122, '#fff'); box(g, 120, 262, 272, 8, '#2f9a5c'); } }
  if (cat === 'gioielli') { for (const x of [26, 186, 346]) { box(g, x, 74, 140, 190, '#1b161e'); box(g, x + 8, 82, 124, 174, '#5d4a52'); for (let j = 0; j < 12; j++) { dot(g, x + 26 + (j % 4) * 29, 108 + (j / 4 | 0) * 56, 9, '#f3e9d8'); dot(g, x + 26 + (j % 4) * 29, 108 + (j / 4 | 0) * 56, 4, pick(['#e2b34c', '#d7dde2', '#9fc4d6'], j + x)); } } box(g, 0, 286, TW, 98, '#2c2329'); box(g, 0, 282, TW, 6, '#d2a64e'); }
  if (cat === 'ottica') shelves(g, 24, 100, 464, 5, 52, '#fff', (x, y) => { for (let j = 0; j < 12; j++) { const X = x + 8 + j * 38, c = pick(['#222', '#6b4327', '#a33', '#2f5570'], j + y); for (const o of [0, 15]) { dot(g, X + o, y - 13, 7, c); dot(g, X + o, y - 13, 5, '#b9cdd4'); } } });
  if (cat === 'telefoni') { box(g, 20, 60, 472, 120, '#c8392f'); box(g, 60, 84, 250, 72, '#fff'); for (let j = 0; j < 9; j++) { box(g, 30 + j * 52, 206, 30, 50, '#1b1e22'); box(g, 33 + j * 52, 210, 24, 42, pick(['#4d90b5', '#8b6bb0', '#e6a14a', '#68a877'], j)); } box(g, 0, 284, TW, 100, '#f6f7f8'); }
  if (cat === 'casa') shelves(g, 24, 104, 464, 4, 68, wood, (x, y, w, r) => { for (let j = 0; j < 12; j++) { const c = pick(['#c8392f', '#2f6f77', '#e0b04a', '#f3ede0', '#4a4f55', '#8f9f6d'], j * 5 + r), X = x + 6 + j * 38; if ((j + r) % 3) { poly(g, c, X, y, X + 24, y, X + 20, y - 26, X + 4, y - 26); box(g, X + 6, y - 32, 12, 7, c); box(g, X + 22, y - 22, 8, 4, c); } else dot(g, X + 12, y - 12, 12, c); } });
  if (cat === 'hotel') { box(g, 0, 250, TW, 134, '#5a3b25'); box(g, 120, 236, 272, 148, '#3f2817'); box(g, 110, 228, 292, 10, '#e2d3b4'); for (let r = 0; r < 3; r++) for (let j = 0; j < 10; j++) { box(g, 150 + j * 22, 90 + r * 34, 18, 28, '#3a2517'); box(g, 156 + j * 22, 98 + r * 34, 5, 12, '#d9b25a'); } for (const x of [50, 440]) { dot(g, x, 130, 22, '#ffe2a0'); box(g, x - 2, 150, 4, 34, '#c9a050'); } }
  if (cat === 'banca') { box(g, 0, 70, TW, 40, '#2c5a86'); for (const x of [40, 210, 380]) { box(g, x, 150, 92, 130, '#b9c4cb'); box(g, x + 14, 166, 64, 44, '#234765'); box(g, x + 22, 226, 48, 8, '#333'); } }
  if (cat === 'fiori') { box(g, 0, 60, TW, 250, '#6d7f55'); for (let j = 0; j < 210; j++) dot(g, rnd(j, 1) * TW, 120 + rnd(j, 2) * 210, 8 + 9 * rnd(j, 3), pick(['#d2435a', '#f0c33c', '#f4eee6', '#b45fa4', '#e9813d', '#47602f', '#5f7a45', '#3e5429'], j)); }
  if (cat === 'dischi') shelves(g, 20, 104, 472, 5, 56, '#3a2a20', (x, y, w, r) => { for (let j = 0; j < 52; j++) { const h = 30 + 16 * rnd(j, r + 5); box(g, x + j * 9, y - h, 8, h, pick(['#a63c32', '#2f5570', '#d9b860', '#e8e1d0', '#476b4c', '#3a3038', '#c77b3b'], j * 3 + r)); } });
  for (const x of [90, 256, 420]) { const q = g.createRadialGradient(x, 0, 5, x, 30, 190); q.addColorStop(0, 'rgba(255,244,214,.6)'); q.addColorStop(1, 'rgba(255,244,214,0)'); g.fillStyle = q; g.fillRect(0, 0, TW, 260); }
}
const mannequin = (g, x, s, skin = '#eadfce') => { const c = pick(CLOTH, s), d = pick(CLOTH, s + 5), skirt = rnd(s, 4) > .5; dot(g, x, 112, 14, skin); box(g, x - 5, 122, 10, 16, skin); if (skirt) { poly(g, c, x - 24, 136, x + 24, 136, x + 20, 210, x + 36, 300, x - 36, 300, x - 20, 210); box(g, x - 12, 300, 7, 60, skin); box(g, x + 5, 300, 7, 60, skin); } else { box(g, x - 20, 200, 18, 156, d); box(g, x + 2, 200, 18, 156, d); poly(g, c, x - 26, 136, x + 26, 136, x + 24, 226, x - 24, 226); } poly(g, c, x - 26, 136, x - 36, 220, x - 27, 222, x - 18, 150); poly(g, c, x + 26, 136, x + 36, 220, x + 27, 222, x + 18, 150); box(g, x - 7, 140, 14, 26, 'rgba(255,255,255,.35)'); box(g, x - 24, 356, 48, 6, '#77736b'); };
const plinth = (g, x, w, h, c = '#f0ece2') => { box(g, x, TH - h, w, h, c); box(g, x, TH - h, w, 5, '#fff'); };
function display(g, cat, i) { // davanti, appena dietro il vetro; quello che resta vuoto è trasparente
  const R = (n, f) => { for (let j = 0; j < n; j++) f(j, (j + .5) * TW / n); };
  if (cat === 'moda') R(5, (j, x) => j !== 2 && mannequin(g, x, j + 3));
  if (cat === 'scarpe') { for (const [x, h] of [[30, 90], [150, 130], [270, 70], [390, 110]]) { plinth(g, x, 90, h); const c = pick(CLOTH, x), X = x + 20, y = TH - h; poly(g, c, X, y - 8, X + 2, y - 34, X + 16, y - 32, X + 24, y - 20, X + 48, y - 14, X + 50, y - 6, X, y - 6); box(g, X, y - 7, 51, 7, '#f6f4ee'); } }
  if (cat === 'bar') { box(g, 20, 300, 220, 84, '#3a2519'); box(g, 20, 292, 220, 10, '#d8cbb4'); for (let j = 0; j < 9; j++) dot(g, 40 + j * 22, 284, 10, pick(['#c98a45', '#deb673', '#8a4b2a'], j)); for (const x of [330, 430]) { box(g, x, 304, 60, 6, '#2b2320'); box(g, x + 27, 304, 6, 80, '#2b2320'); dot(g, x + 30, 296, 8, '#fff'); } }
  if (cat === 'ristorante') for (const x of [40, 210, 380]) { table(g, x, 296, '#f7f1e6'); box(g, x + 8, 302, 74, 40, '#f7f1e6'); dot(g, x + 45, 282, 6, '#ffdd92'); for (const o of [-16, 90]) { box(g, x + o, 270, 16, 114, '#5b3a25'); } }
  if (cat === 'dolci') { plinth(g, 30, 200, 90, '#e9d9bf'); plinth(g, 280, 200, 120, '#e9d9bf'); for (const [x, y] of [[60, 284], [110, 284], [165, 284], [310, 254], [370, 254], [430, 254]]) { box(g, x - 20, y, 40, 10, '#fff'); poly(g, pick(['#8a5a3b', '#f3d9c0', '#e6a8b0'], x), x - 16, y, x + 16, y, x + 13, y - 26, x - 13, y - 26); dot(g, x, y - 30, 5, '#c42f3b'); } }
  if (['farmacia', 'bellezza', 'spesa', 'casa', 'telefoni', 'ottica'].includes(cat)) { [[26, 110, 70], [156, 80, 120], [256, 120, 86], [396, 92, 130]].forEach(([x, w, h], j) => { plinth(g, x, w, h, cat === 'bellezza' ? '#e9ccd1' : '#eef0ee'); const C = { farmacia: ['#2f9a5c', '#fff', '#4d90b5'], bellezza: ['#1d1c1f', '#d9b25f', '#b7566c'], spesa: ['#c8392f', '#e8b02f', '#3f8b46'], casa: ['#c8392f', '#2f6f77', '#e0b04a'], telefoni: ['#1b1e22', '#30363d', '#1b1e22'], ottica: ['#222', '#6b4327', '#a33'] }[cat]; for (let q = 0; q < 3; q++) { const X = x + 10 + q * (w - 20) / 3, H = cat === 'ottica' ? 14 : 30 + 18 * rnd(q, j); box(g, X, TH - h - H, (w - 32) / 3, H, C[q]); box(g, X + 3, TH - h - H * .75, (w - 50) / 3, H * .25, '#ffffffb0'); } }); if (cat !== 'casa') { box(g, 200, 90, 112, 120, pick(['#2f6f77', '#b7566c', '#2c5a86', '#c8392f'], i)); dot(g, 256, 138, 26, 'rgba(255,255,255,.85)'); box(g, 222, 176, 68, 10, 'rgba(255,255,255,.85)'); } }
  if (cat === 'gioielli') R(5, (j, x) => { plinth(g, x - 36, 72, 90 + 30 * (j % 2), '#241d28'); const y = TH - 90 - 30 * (j % 2); poly(g, '#efe4d2', x - 18, y, x + 18, y, x + 9, y - 46, x - 9, y - 46); g.strokeStyle = '#e2b34c'; g.lineWidth = 3; g.beginPath(); g.arc(x, y - 30, 11, 0, Math.PI); g.stroke(); });
  if (cat === 'hotel') for (const x of [40, 400]) { box(g, x, 320, 70, 64, '#8a4a33'); for (let j = 0; j < 9; j++) { g.strokeStyle = '#47602f'; g.lineWidth = 6; g.beginPath(); g.moveTo(x + 35, 322); g.quadraticCurveTo(x + 35 + (j - 4) * 8, 230, x + 35 + (j - 4) * 15, 240 + Math.abs(j - 4) * 12); g.stroke(); } }
  if (cat === 'banca') { box(g, 40, 130, 110, 170, '#2c5a86'); box(g, 54, 150, 82, 12, '#fff'); box(g, 54, 172, 60, 8, '#cfe0ec'); box(g, 380, 130, 110, 170, '#b13a34'); box(g, 394, 150, 82, 12, '#fff'); }
  if (cat === 'fiori') for (let j = 0; j < 7; j++) { const x = 36 + j * 73; poly(g, '#8a9296', x - 22, 384, x + 22, 384, x + 27, 330, x - 27, 330); for (let q = 0; q < 16; q++) dot(g, x + (rnd(q, j) - .5) * 64, 322 - rnd(q, j + 9) * 62, 9, q % 3 ? pick(['#d2435a', '#f0c33c', '#f4eee6', '#b45fa4', '#e9813d'], j) : '#4f6e38'); }
  if (cat === 'dischi') { for (const y of [150, 250]) for (let j = 0; j < 6; j++) { const x = 30 + j * 80; box(g, x, y, 62, 62, pick(['#a63c32', '#2f5570', '#d9b860', '#476b4c', '#22202a'], j + y)); dot(g, x + 31, y + 31, 20, 'rgba(0,0,0,.35)'); dot(g, x + 31, y + 31, 6, '#f2ead8'); } box(g, 20, 214, 472, 5, '#3a2a20'); box(g, 20, 314, 472, 5, '#3a2a20'); }
}

// ------------------------------------------------------------ insegne: tutte in una sola immagine
const SANS = '"Barlow Condensed","Arial Narrow",sans-serif', WIDE = 'Montserrat,"Helvetica Neue",Arial,sans-serif', SERIF = '"Playfair Display",Georgia,"Times New Roman",serif', HAND = 'Lobster,"Brush Script MT",cursive';
export async function signFonts() { // caratteri in più, solo se i dettagli sono accesi; senza rete restano quelli di sistema
  if (!document.getElementById('fontinsegne')) document.head.append(Object.assign(document.createElement('link'), { id: 'fontinsegne', rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Lobster&family=Montserrat:wght@600;800&family=Playfair+Display:wght@700&display=swap' }));
  const link = document.getElementById('fontinsegne'); await Promise.race([(async () => { if (!link.sheet) await new Promise(r => { link.onload = link.onerror = r; }); await Promise.all(['700 40px "Playfair Display"', '40px Lobster', '600 40px Montserrat', '800 40px Montserrat'].map(f => document.fonts.load(f).catch(() => { }))); })(), new Promise(r => setTimeout(r, 2500))]);
}
// [fondo, lettere, carattere, peso, maiuscolo] per genere; chi non è in elenco pesca fra quelli della moda
const LOOK = {
  moda: [['#17191b', '#f6f3ec', WIDE, 600, 1], ['#f4f1ea', '#1b1b1c', WIDE, 800, 1], ['#efe8da', '#3a2a20', SERIF, 700, 0], ['#2a2420', '#d9b978', SERIF, 700, 1], ['#f7f5f1', '#8e1f2b', SANS, 700, 1], ['#1f2f45', '#f2eee4', SANS, 600, 1]],
  scarpe: [['#b5262a', '#fff', WIDE, 800, 1], ['#1a1a1a', '#fff', WIDE, 800, 1], ['#f4f1ea', '#1b1b1c', SANS, 700, 1]], bar: [['#3b2318', '#f0d9a6', HAND, 400, 0], ['#5a1f1c', '#f6e7c8', SERIF, 700, 0], ['#23382e', '#efdfb6', HAND, 400, 0]],
  ristorante: [['#3a1d16', '#f2d8a0', SERIF, 700, 0], ['#7a2a1d', '#fff1d6', HAND, 400, 0], ['#26352c', '#f1e3c2', SERIF, 700, 0]], dolci: [['#f6e6d0', '#7a3526', HAND, 400, 0], ['#f4d6da', '#6b2a3a', HAND, 400, 0]], farmacia: [['#f6faf7', '#1d8a4c', WIDE, 800, 1]],
  bellezza: [['#131314', '#fff', WIDE, 600, 1], ['#f5e3e6', '#2a2024', WIDE, 600, 1], ['#f3efe6', '#5b6b4a', SERIF, 700, 0]], gioielli: [['#1c1820', '#e3bf6c', SERIF, 700, 1], ['#f4efe4', '#8a6a2c', SERIF, 700, 0]], ottica: [['#f5f6f6', '#1f4f78', WIDE, 800, 0], ['#1c3c57', '#fff', WIDE, 600, 0]],
  telefoni: [['#d8601f', '#fff', WIDE, 800, 1], ['#b3201f', '#fff', WIDE, 800, 0]], casa: [['#f3ecdc', '#9a2a22', WIDE, 800, 0], ['#2f4a4a', '#f4ecd8', SERIF, 700, 0]], hotel: [['#2c2018', '#e6c684', SERIF, 700, 1]], banca: [['#f4f6f7', '#1b3f66', WIDE, 800, 0]], spesa: [['#c0392b', '#fff', WIDE, 800, 1], ['#2f7d3c', '#fff', WIDE, 800, 1]], fiori: [['#e9efdc', '#3d5a2c', HAND, 400, 0]], dischi: [['#23202a', '#e8b84a', WIDE, 800, 1]],
};
const FIX = { "Nuvolari'S Store": 'Nuvolari’s Store', 'unicredit ugo bassi': 'UniCredit', 'hotel centrale bologna': 'Hotel Centrale', 'Liu Jo Uomo- Bologna': 'Liu Jo Uomo', 'Jaked - Bologna': 'Jaked', WINDTRE: 'Windtre', 'Lafarmacia.': 'LaFarmacia', 'dm Italia': 'dm' };
export const clean = n => (FIX[n] || n.replace(/ (Bologna|Italia)$/, '').replace(/^(.+) Store$/, '$1')).replace(/'/g, '’');
export class Signs {
  constructor(w, h, ppm) { this.g = canvas(w, h); this.w = w; this.h = h; this.ppm = ppm; this.x = 0; this.y = 8; this.row = 0; box(this.g, 0, 0, 8, 8, '#fff'); this.white = this.uv(2, 2, 4, 4, 1, 1); this.full = false; }
  uv(x, y, w, h, mw, mh) { return { u0: x / this.w, v0: 1 - (y + h) / this.h, u1: (x + w) / this.w, v1: 1 - y / this.h, w: mw, h: mh, bu: (x + 4) / this.w, bv: 1 - (y + 4) / this.h }; }
  add(mw, mh, draw) { // mw, mh in metri
    let k = this.ppm, w = Math.ceil(mw * k), h = Math.ceil(mh * k); if (this.x + w + 12 > this.w) { this.x = 0; this.y += this.row + 12; this.row = 0; } if (this.y + h > this.h) { this.full = true; return this.white; }
    const g = this.g, x = this.x + 6, y = this.y + 6; for (const m of [6, 0]) { g.save(); g.beginPath(); g.rect(x - m, y - m, w + m * 2, h + m * 2); g.clip(); g.translate(x - m, y - m); g.scale(1 + m * 2 / w, 1 + m * 2 / h); draw(g, w, h); g.restore(); } this.x += w + 12; // il bordo ripete il fondo, così da lontano non si vede la giuntura
     this.row = Math.max(this.row, h); return this.uv(x, y, w, h, mw, mh);
  }
  name(text, cat, seed, max = 3.2) { // targa larga quanto il nome
    const L = LOOK[CATS[cat]], [bg, fg, font, wt, up] = L[Math.floor(rnd(seed, 6) * L.length)], t = up ? text.toLocaleUpperCase('it') : text, mh = .5, px = mh * this.ppm * (font === SANS ? .74 : font === HAND ? .68 : .56), f = `${wt} ${px}px ${font}`; this.g.font = f; const need = this.g.measureText(t).width / this.ppm, mw = Math.min(max, need + .3);
    const o = this.add(mw, mh, (g, w, h) => { box(g, 0, 0, w, h, bg); g.fillStyle = fg; g.font = f; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h * .54, w - .2 * this.ppm); }); return { ...o, bg };
  }
  plate(text, bg, fg, mw, mh, { vertical = false, font = WIDE, wt = 800, frame, k = .6 } = {}) {
    return this.add(mw, mh, (g, w, h) => { box(g, 0, 0, w, h, bg); if (frame) { g.strokeStyle = frame; g.lineWidth = Math.max(2, w * .03); g.strokeRect(w * .04, w * .04, w - w * .08, h - w * .08); } g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; if (vertical) { const n = text.length, s = (h * .9) / n; g.font = `${wt} ${s * .86}px ${font}`; [...text].forEach((c, i) => g.fillText(c, w / 2, h * .05 + s * (i + .55), w * .8)); } else { const l = text.split('\n'), s = h / l.length * k; g.font = `${wt} ${s}px ${font}`; l.forEach((t, i) => g.fillText(t, w / 2, h * (i + .54) / l.length, w * .88)); } });
  }
  cross() { return this.add(.9, .9, (g, w, h) => { g.clearRect(0, 0, w, h); for (const [c, a] of [['#0f7a3d', .0], ['#36e07f', .07]]) { box(g, w * (.33 + a), h * a, w * (.34 - 2 * a), h * (1 - 2 * a), c); box(g, w * a, h * (.33 + a), w * (1 - 2 * a), h * (.34 - 2 * a), c); } box(g, w * .44, h * .2, w * .12, h * .6, '#eafff2'); box(g, w * .2, h * .44, w * .6, h * .12, '#eafff2'); }); }
  menu(seed) { return this.add(.6, .9, (g, w, h) => { box(g, 0, 0, w, h, '#6b4a30'); box(g, w * .07, h * .05, w * .86, h * .9, '#22262a'); g.fillStyle = '#f2ead8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${h * .13}px ${HAND}`; g.fillText(['Oggi', 'Menù', 'Pranzo'][seed % 3], w / 2, h * .17); g.font = `600 ${h * .075}px ${SANS}`; [['tagliatelle', 'al ragù', 'lasagne', 'tortellini', 'in brodo'], ['crescentine', 'e tigelle', 'mortadella', 'squacquerone', 'un calice'], ['caffè', 'cappuccino', 'spritz', 'panino', 'torta di riso']][seed % 3].forEach((t, i) => g.fillText(t, w / 2, h * (.34 + i * .13), w * .8)); }); }
  street(text) { return this.add(1.5, .56, (g, w, h) => { box(g, 0, 0, w, h, '#ece7dc'); g.strokeStyle = '#8c857a'; g.lineWidth = 2; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#2a2724'; g.textAlign = 'center'; g.textBaseline = 'middle'; const l = text.split('\n'); g.font = `700 ${h * .34}px ${SERIF}`; l.forEach((t, i) => g.fillText(t, w / 2, h * (l.length === 1 ? .53 : .3 + i * .42), w * .86)); }); }
  texture() { return srgb(this.g.canvas); }
}

// ------------------------------------------------------------ pavimentazioni: colore, rilievo e lucidità
// lastre: [larghezza, altezza] in pixel su 1024, colore di base, sfumature, fuga
const PAVE = {
  walk: { w: 256, h: 128, c: [144, 139, 131], v: .09, gap: 4, warm: .05 }, stone: { w: 128, h: 64, c: [140, 134, 125], v: .16, gap: 4, warm: .08 }, bed: { w: 256, h: 128, c: [146, 141, 133], v: .1, gap: 4, warm: .03 },
  road: { c: [78, 78, 80], v: .3, grit: 1 }, cycle: { c: [134, 88, 76], v: .2, grit: 1 },
};
export function paving(kind, S = 1024) {
  const o = PAVE[kind], k = S / 1024, C = canvas(S, S), c = C.createImageData(S, S), h = new Float32Array(S * S), N = canvas(S, S), n = N.createImageData(S, S), R = canvas(S, S), r = R.createImageData(S, S);
  const W = o.w && o.w * k, H = o.h && o.h * k, gap = (o.gap || 0) * k;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, g = rnd(x + y * 1313, 4); let hh, a = 1, hue = 0, rough = .86;
    if (o.w) {
      const row = Math.floor(y / H), xx = (x + (row % 2) * W / 2) % S, col = Math.floor(xx / W), u = xx - col * W, v = y - row * H, s = col + row * 37, e = Math.min(u, W - u, v, H - v), worn = rnd(s, 9), t = Math.min(1, Math.max(0, (e - gap * .5) / (gap * (1.1 + worn))));
      hh = t * (.8 + .2 * rnd(s, 2)) + (rnd(s, 5) - .5) * .1 * u / W + (g - .5) * .05; a = (1 + (rnd(s, 1) - .5) * 2 * o.v) * (.74 + .26 * t) * (1 + (g - .5) * .1); hue = (rnd(s, 7) - .5) * o.warm; rough = .95 - t * (.18 + .2 * worn);
    } else { const q = rnd((x / 2 / k | 0) + (y / 2 / k | 0) * 977, 3); hh = q * .32; a = 1 + (q - .5) * o.v + (g - .5) * .12; rough = .92 - .1 * q; }
    h[i] = hh; c.data[i * 4] = o.c[0] * a * (1 + hue); c.data[i * 4 + 1] = o.c[1] * a; c.data[i * 4 + 2] = o.c[2] * a * (1 - hue); c.data[i * 4 + 3] = 255; r.data[i * 4 + 1] = rough * 255; r.data[i * 4 + 3] = 255;
  }
  const amp = .8 / Math.max(.5, k); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4, dx = (h[y * S + (x + 1) % S] - h[y * S + (x + S - 1) % S]) * amp, dy = (h[((y + 1) % S) * S + x] - h[((y + S - 1) % S) * S + x]) * amp, l = 1 / Math.hypot(dx, dy, 1); n.data[i] = (-dx * l * .5 + .5) * 255; n.data[i + 1] = (dy * l * .5 + .5) * 255; n.data[i + 2] = (l * .5 + .5) * 255; n.data[i + 3] = 255;
  }
  C.putImageData(c, 0, 0); N.putImageData(n, 0, 0); R.putImageData(r, 0, 0); const T = (g, col) => { const t = new THREE.CanvasTexture(g.canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = S > 600 ? 16 : 6; if (col) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: T(C, 1), normalMap: T(N), roughnessMap: T(R) };
}
// Il pavimento alla veneziana dei portici: graniglia lucida, riquadri e fascia scura
export function terrazzo(S = 1024) {
  const g = canvas(S, S); box(g, 0, 0, S, S, '#b9a78e'); const chips = (n, x, y, w, h, C, r) => { for (let i = 0; i < n; i++) { g.fillStyle = pick(C, i); g.beginPath(); g.ellipse(x + rnd(i, 1) * w, y + rnd(i, 2) * h, r * (.4 + rnd(i, 3)), r * (.3 + .5 * rnd(i, 4)), rnd(i, 5) * 3, 0, 7); g.fill(); } };
  const q = S / 1024; chips(15000 * q * q, 0, 0, S, S, ['#d9ccb6', '#8f7b66', '#e8decb', '#a5694f', '#c4b299', '#6f6257', '#cdbda3'], 4.5);
  for (const [y, h] of [[0, .09], [.91, .09]]) { box(g, 0, y * S, S, h * S, '#7c4b3c'); g.save(); g.beginPath(); g.rect(0, y * S, S, h * S); g.clip(); chips(2600 * q * q, 0, y * S, S, h * S, ['#96604c', '#5d372c', '#b98a72', '#d3c0a8'], 4.5); g.restore(); }
  for (const [x, y, w, h] of [[0, .09, 1, .006], [0, .904, 1, .006], [0, .09, .006, .82], [.5, .09, .006, .82]]) box(g, x * S, y * S, w * S, h * S, '#e6dcc8');
  const t = srgb(g.canvas, 12); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// sfumature in bianco: [alone di luce, ombra al piede dei muri]
export function fades() {
  const g = canvas(128, 128), d = g.createImageData(128, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const u = x / 127 * 2 - 1, v = y / 127, a = Math.max(0, 1 - Math.abs(u) ** 2.4) * (1 - Math.abs(v * 1.15 - .15)) ** 1.8 * Math.min(1, v * 7); d.data.set([255, 255, 255, 255 * Math.max(0, a)], (y * 128 + x) * 4); } g.putImageData(d, 0, 0); const a = new THREE.CanvasTexture(g.canvas); a.flipY = false;
  const s = canvas(4, 64), q = s.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, 'rgba(0,0,0,.62)'); q.addColorStop(.35, 'rgba(0,0,0,.24)'); q.addColorStop(1, 'rgba(0,0,0,0)'); s.fillStyle = q; s.fillRect(0, 0, 4, 64); const b = new THREE.CanvasTexture(s.canvas); b.flipY = false; return { glow: a, ao: b };
}
