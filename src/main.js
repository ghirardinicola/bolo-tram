import * as THREE from 'three';
import { Path, BRIDGE, hump, groundAt } from './route.js';
import { makeMaterials, uniforms } from './textures.js';
import { buildLife } from './life.js';
import { buildCity, buildGround, lanterns, signMats, signMeshes } from './city.js';
import { loadFacades } from './facades.js';
import { buildLandmarks } from './landmarks.js';
import { buildStops, buildCatenary, buildTrees, buildFurniture, buildSky, Traffic, Rain } from './street.js';
import { People } from './people.js';
import { TramBody, Cab, Motion, LENGTH, NOTCH_MIN, NOTCH_MAX } from './tram.js';
import { Sound } from './audio.js';

const $ = id => document.getElementById(id), low = matchMedia('(pointer:coarse)').matches || innerWidth < 800;
const HALF = LENGTH / 2;

// ------------------------------------------------------------ caricamento
const tick = () => new Promise(r => setTimeout(r, 0));
async function loadAll() {
  const names = ['route', 'buildings', 'far', 'ground', 'furniture', 'facades'], o = {}; let n = 0;
  await Promise.all(names.map(async k => { const r = await fetch(`data/${k}.json`); if (!r.ok) throw new Error(k); o[k] = await r.json(); $('load').value = 5 + ++n * 7; }));
  o.route = o.route[0]; await loadFacades(o.facades[0]); o.furniture = Object.fromEntries(o.furniture.map(f => [f.k, f.v])); return o;
}

const canvas = $('view'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
let ratio = Math.min(devicePixelRatio, low ? 1.6 : 2);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, .12, 6000); scene.fog = new THREE.Fog('#cfd8dc', 350, 3600);
const sunL = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#888', 1); const lampL = new THREE.PointLight('#ffc98a', 0, 60, 1.6); scene.add(sunL, sunL.target, hemi, lampL);
sunL.castShadow = true; sunL.shadow.mapSize.setScalar(low ? 1536 : 2048); sunL.shadow.bias = -.0006; sunL.shadow.normalBias = .09; Object.assign(sunL.shadow.camera, { left: -95, right: 95, top: 95, bottom: -95, near: 1, far: 520 });

const TIMES = {
  mattina: { az: -38, el: 34, sun: '#ffe9c9', si: 3.3, top: '#3f78b8', hor: '#cfe0ea', hemi: ['#cfdded', '#b59c86', 2.4], exp: .8, night: 0, cloud: .55, glow: [1, .8, .5] },
  pomeriggio: { az: -128, el: 42, sun: '#fff0d6', si: 3.5, top: '#2f6fb5', hor: '#c9dce8', hemi: ['#cfdded', '#b59c86', 2.5], exp: .8, night: 0, cloud: .7, glow: [1, .85, .6] },
  tramonto: { az: -172, el: 11, sun: '#ffb070', si: 3.4, top: '#47638f', hor: '#f0b184', hemi: ['#b4a9c0', '#9a7058', 2], exp: .85, night: .35, cloud: .9, glow: [1, .5, .2] },
  notte: { az: -60, el: 40, sun: '#8ea6d6', si: .35, top: '#070d1c', hor: '#2a2a3c', hemi: ['#6d7494', '#a8713f', 2.4], exp: 1.3, night: 1, cloud: .35, glow: [.05, .06, .1] },
};
// Ora e meteo veri di Bologna. L'ora basta l'orologio; il meteo viene da Open-Meteo e se non arriva resta sereno.
let wx = null, sky = 'reale';
function sunAt(d) { // altezza e azimut del sole, formule di massima dell'almanacco astronomico
  const R = Math.PI / 180, n = d / 864e5 - 10957.5, g = (357.528 + .9856003 * n) * R, l = (280.46 + .9856474 * n + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * R, ob = 23.439 * R, ra = Math.atan2(Math.cos(ob) * Math.sin(l), Math.cos(l)), de = Math.asin(Math.sin(ob) * Math.sin(l)), la = 44.494 * R, H = ((280.46061837 + 360.98564736629 * n + 11.343) % 360) * R - ra;
  const el = Math.asin(Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H)), A = Math.atan2(-Math.sin(H), Math.tan(de) * Math.cos(la) - Math.sin(la) * Math.cos(H)); return { el: el / R, az: 90 - A / R };
}
const mixC = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
function mixT(a, b, k) { const o = {}; for (const q in a) o[q] = typeof a[q] === 'number' ? a[q] + (b[q] - a[q]) * k : Array.isArray(a[q]) ? a[q].map((v, i) => typeof v === 'number' ? v + (b[q][i] - v) * k : mixC(v, b[q][i], k)) : mixC(a[q], b[q], k); return o; }
function nowLight(d = new Date()) {
  const s = sunAt(d), N = TIMES.notte, T = TIMES.tramonto, D = s.az > -90 ? TIMES.mattina : TIMES.pomeriggio, c = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
  const o = s.el < 2 ? mixT(N, T, c(s.el, -9, 2)) : mixT(T, D, c(s.el, 3, 20)); if (s.el > -3) { o.az = s.az; o.el = Math.max(4, s.el); } else { o.az = N.az; o.el = N.el; } return o;
}
function weather(t) { // nuvole, pioggia, neve e nebbia sopra la luce scelta
  const w = sky === 'pioggia' ? { cloud: 1, kind: 'pioggia' } : sky === 'reale' && wx ? wx : { cloud: 0 }, c = Math.max(w.cloud, w.kind ? .95 : 0) ** 1.6, day = 1 - t.night, o = { ...t, kind: w.kind, far: w.kind === 'nebbia' ? 420 : w.kind ? 1500 : 3600 };
  if (c > .05) { const g = mixC('#14171f', '#a9b2b8', day), h = mixC('#22242c', '#c3c9cc', day); o.top = mixC(t.top, g, c * .95); o.hor = mixC(t.hor, h, c * .9); o.si = t.si * (1 - .86 * c); o.cloud = Math.max(t.cloud, c * .5) * (1 - .4 * c); o.glow = t.glow.map(v => v * (1 - .9 * c)); o.hemi = [mixC(t.hemi[0], '#c9d0d6', c * .7), mixC(t.hemi[1], '#8f8a86', c * .6), t.hemi[2] * (1 + .05 * c)]; } return o;
}
const WMO = k => k === 0 ? 'sereno' : k <= 2 ? 'poco nuvoloso' : k === 3 ? 'coperto' : k === 45 || k === 48 ? 'nebbia' : (k >= 71 && k <= 77) || k === 85 || k === 86 ? 'neve' : k >= 95 ? 'temporale' : k >= 51 ? 'pioggia' : 'variabile';
async function fetchWeather() {
  try {
    const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=44.494&longitude=11.343&current=temperature_2m,weather_code,cloud_cover&timezone=Europe%2FRome', { signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error(r.status);
    const c = (await r.json()).current, name = WMO(c.weather_code); wx = { cloud: c.cloud_cover / 100, name, temp: Math.round(c.temperature_2m), kind: { pioggia: 'pioggia', temporale: 'pioggia', neve: 'neve', nebbia: 'nebbia' }[name] };
  } catch { wx = null; } nowText(); if (world) setTime(time);
}
function nowText() { const h = new Date().toLocaleTimeString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' }); $('now').textContent = wx ? `A Bologna ora: ${h}, ${wx.temp}°, ${wx.name}.` : `A Bologna ora: ${h}. Meteo reale non disponibile.`; }
let world, time = 'ora';
function setTime(k) {
  time = k; const t = weather(k === 'ora' ? nowLight() : TIMES[k]), wet = t.kind === 'pioggia', a = t.az * Math.PI / 180, e = t.el * Math.PI / 180, d = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), -Math.sin(a) * Math.cos(e)), u = world.sky.u;
  world.sun = d; sunL.color.set(t.sun); sunL.intensity = t.si; hemi.color.set(t.hemi[0]); hemi.groundColor.set(t.hemi[1]); hemi.intensity = t.hemi[2]; renderer.toneMappingExposure = t.exp; uniforms.uNight.value = t.night;
  u.top.value.set(t.top); u.hor.value.set(t.hor); u.sun.value.copy(d); u.sunC.value.setRGB(...t.glow); u.cloud.value = t.cloud; scene.fog.color.set(t.hor); if (t.night > .9) scene.fog.color.multiplyScalar(.5); scene.fog.far = t.far; scene.fog.near = t.far * .1; world.rain.set(t.kind === 'nebbia' ? null : t.kind, t.night); world.people.umb.visible = !!t.kind && t.kind !== 'nebbia'; sound.raining = wet; world.wet = wet;
  for (const m of Object.values(world.ground)) { m.userData.r ??= m.roughness; m.roughness = wet ? .22 : m.userData.r; m.metalness = wet ? .12 : 0; m.color.set(wet ? '#8d9296' : t.kind === 'neve' ? '#f4f6f8' : '#fff'); }
  world.fur.halo.material.opacity = world.fur.small.material.opacity = t.night; world.fur.pool.visible = t.night > .5; world.fur.pool.material.opacity = .42; lampL.intensity = t.night > .5 ? 160 : 0; world.tram.night(t.night); world.other.night(t.night); for (const m of signMats) m.emissiveIntensity = .08 + .6 * t.night;
  const pm = new THREE.PMREMGenerator(renderer), sc = new THREE.Scene(); scene.remove(world.sky.mesh); sc.add(world.sky.mesh); const rt = pm.fromScene(sc, 0, .1, 9000); scene.add(world.sky.mesh); world.env?.dispose(); world.env = rt; scene.environment = rt.texture; scene.environmentIntensity = .45; pm.dispose(); shadowAt = null;
}

// ------------------------------------------------------------ cosa si vede dal finestrino
const POI = [
  [262, 'Via Stalingrado', 'Alle tue spalle le torri bianche del Fiera District, disegnate da Kenzō Tange.'],
  [395, 'Ex Officine Minganti', 'A destra. La fabbrica di macchine utensili della Bolognina, oggi centro commerciale.'],
  [1010, 'La Bolognina', 'Il quartiere operaio cresciuto dietro la ferrovia a fine Ottocento.'],
  [1290, 'Chiesa del Sacro Cuore', 'A sinistra. Mattoni rossi e una grande cupola, visibile da tutta la stazione.'],
  [1625, 'Ponte di via Matteotti', 'Sotto di te i binari di Bologna Centrale. Davanti, il centro storico.'],
  [1845, 'Porta Galliera', 'A destra. Una delle porte delle mura, ricostruita nel Seicento.'],
  [1945, 'Scalinata del Pincio', 'A sinistra. L’ingresso monumentale alla Montagnola, inaugurato nel 1896.'],
  [2020, 'Via dell’Indipendenza', 'Aperta a fine Ottocento per unire Piazza Maggiore alla stazione. Per questo è così dritta.', 1],
  [2110, 'I portici', 'I portici di Bologna sono Patrimonio dell’Umanità UNESCO dal 2021.'],
  [2165, 'San Benedetto', 'A destra. Guardava su via Galliera: nel 1892 la facciata fu girata verso la strada nuova.', 1],
  [2350, 'Garibaldi e l’Arena del Sole', 'Il monumento a cavallo a sinistra, lo storico teatro a destra.'],
  [2400, 'Arena del Sole', 'A destra. Teatro all’aperto nato nel 1810. La facciata è del 1888.', 1],
  [2640, 'Cattedrale di San Pietro', 'A sinistra, con la facciata settecentesca direttamente su via dell’Indipendenza.'],
  [2768, 'Grand Hotel Majestic', 'A destra. Era il seminario voluto da papa Benedetto XIV. È un albergo dal 1912.', 1],
  [2815, 'Piazza del Nettuno', 'Dritto davanti a te: il Nettuno del Giambologna, Palazzo d’Accursio e San Petronio.'],
  [2868, 'Palazzina Majani', 'A destra, in stile Liberty, di Augusto Sezanne. Era il caffè dei cioccolatieri Majani.', 1],
]; // il quarto valore segna i racconti solo per chi viaggia da passeggero

// ------------------------------------------------------------ stato di gioco
const sound = new Sound(); let G = null, view = 'cabina', look = { x: 0, y: 0 }, last = 0, shadowAt = null, mode = 'title', flyT = 0;
const VIEWS = ['cabina', 'inseguimento', 'finestrino', 'dall’alto'];

// velocità del progetto di fattibilità della Linea Rossa (B381-SF-ESE-RD001B, tabella C): 20 km/h in centro, 50 fuori
function limits(route) { // limite di zona, ridotto nelle curve
  const n = Math.ceil(route.length / 5) + 1, L = new Array(n); const zone = s => s < 1630 ? 50 : 20;
  for (let i = 0; i < n; i++) { const k = route.curvature(i * 5); L[i] = Math.min(zone(i * 5), k > .004 ? Math.max(15, Math.round(Math.sqrt(.8 / k) * 3.6 / 5) * 5) : 99); }
  const o = L.slice(); for (let i = 0; i < n; i++) for (let j = -3; j <= 7; j++) if (L[i + j] !== undefined) o[i] = Math.min(o[i], L[i + j]); return o;
}
const limitAt = s => world.lim[Math.max(0, Math.min(world.lim.length - 1, Math.round(s / 5)))];

function newGame(auto, ride = false) {
  // da via dell'Indipendenza si parte a porte chiuse, subito dopo la fermata della stazione
  const short = document.querySelector('[name=from]:checked').value === 'indipendenza'; world.stops = short ? [world.mouth, ...world.all.filter(s => s.s > world.mouth.s)] : world.all;
  const stops = world.stops, front = stops[0].s + HALF; let t = 0; const due = stops.map((s, i) => { if (i) { let a = stops[i - 1].s; for (; a < s.s; a += 5) t += 5 / (limitAt(a + HALF) / 3.6 * .84); t += 19; } return Math.round(t); });
  G = { ride, pois: POI.filter(p => ride || !p[3]), m: new Motion(front), from: front, i: short ? 1 : 0, t: 0, auto, open: !short, openT: 0, due, res: [], over: 0, hard: 0, poi: 0, said: -1, done: false, doorAnim: 1, bell: [], cross: null, nextCross: front + 45, tip: 9 };
  G.m.locked = !short; for (const p of G.pois) if (p[0] < front + 2) G.poi++; setNotch(-4); $('auto').setAttribute('aria-pressed', auto); message(ride ? 'Scegli il posto e goditi la città' : auto ? 'Il tram parte da solo: goditi la città' : short ? 'Alza la leva della marcia per partire' : 'Chiudi le porte, poi alza la leva della marcia', 5); poi(G.pois[Math.max(0, G.poi - 1)]);
}
const next = () => world.stops[G.i + (G.open ? 1 : 0)] || world.stops[world.stops.length - 1];
// Due leve, una sola attiva alla volta: muovere il freno riporta la marcia a zero, e viceversa.
const LV = { pow: { n: 4, at: k => 1 - k / 4, name: k => k ? 'P' + k : 'N' }, brk: { n: 5, at: k => k / 5, name: k => k === 5 ? 'EM' : k ? 'F' + k : '0' } };
function setNotch(n) {
  n = Math.max(NOTCH_MIN, Math.min(NOTCH_MAX, n)); if (G) G.m.notch = n;
  for (const id in LV) { const v = Math.max(0, id === 'pow' ? n : -n), L = $(id); L.querySelector('.knob').style.top = `calc(var(--a) + ${LV[id].at(v)} * (100% - var(--a) - var(--z)))`; L.setAttribute('aria-valuenow', v); L.setAttribute('aria-valuetext', LV[id].name(v)); [...L.querySelector('.slot').children].forEach((e, k) => e.classList.toggle('now', k === v)); }
}
let tipped = false, msgT = 0, poiT = 0; function message(t, s = 3) { $('msg').textContent = t; $('msg').classList.add('on'); msgT = s; } function poi(p) { $('poi').replaceChildren(Object.assign(document.createElement('b'), { textContent: p[1] }), p[2]); $('poi').classList.add('on'); poiT = G?.ride ? 12 : 8; }

function toggleDoors() {
  if (!G || G.done) return; if (G.open) { if (G.openT < 4) { message('I passeggeri stanno ancora salendo', 2); return; } G.open = false; G.m.locked = false; sound.doors(false); G.i++; const n = world.stops[G.i]; message(G.auto ? 'Prossima: ' + n.name : 'Porte chiuse, puoi partire', 2.5); setTimeout(() => sound.say('Prossima fermata: ' + n.say), 1600); return; }
  if (G.m.v > 0) { message('Prima ferma il tram', 2); return; }
  const st = world.stops[G.i], err = G.m.s - (st.s + HALF); if (Math.abs(err) > 8) { message(err < 0 ? `Mancano ${Math.round(-err)} m alla fermata` : `Hai superato la fermata di ${Math.round(err)} m`, 3); if (err > 8) serve(st, err); return; } serve(st, err);
}
function serve(st, err) { // apertura porte e valutazione della fermata
  const p = Math.max(0, Math.round(100 - Math.max(0, Math.abs(err) - .4) * 14)), late = Math.round(G.t - G.due[G.i]); G.res.push({ name: st.name, p, late }); G.m.locked = true; setNotch(-4);
  if (st.end) { finish(); return; } G.open = true; G.openT = 0; sound.doors(true); message(G.ride ? st.name : p >= 95 ? 'Fermata perfetta' : p >= 70 ? `Buona fermata, a ${Math.abs(err).toFixed(1)} m dal segnale` : `Fermata imprecisa, ${Math.abs(err).toFixed(1)} m`, 3); sound.say(st.say);
}
function finish() {
  G.done = true; mode = 'finale'; flyT = 0; $('hud').hidden = true; sound.say('Capolinea. Piazza del Nettuno.'); const r = G.res, prec = Math.round(r.reduce((s, x) => s + x.p, 0) / r.length), late = r[r.length - 1].late, punt = Math.max(0, Math.round(100 - Math.max(0, late - 15) * .7)), comf = Math.max(0, Math.round(100 - G.hard * 12)), lim = Math.max(0, Math.round(100 - G.over * 2.5)), bell = G.bell.length ? Math.round(100 * G.bell.reduce((a, b) => a + b, 0) / G.bell.length) : null, tot = Math.round(bell === null ? prec * .4 + punt * .2 + comf * .2 + lim * .2 : prec * .35 + punt * .2 + comf * .15 + lim * .15 + bell * .15);
  $('grade').textContent = G.auto ? 'Sei in piazza' : tot >= 92 ? 'Tranviere provetto' : tot >= 75 ? 'Bella corsa' : tot >= 50 ? 'Corsa da rodare' : 'Passeggeri scossi'; $('sum').textContent = G.auto ? 'Davanti a te il Nettuno, Palazzo d’Accursio e San Petronio.' : `${tot} punti su 100. Davanti a te il Nettuno, Palazzo d’Accursio e San Petronio.`;
  const rows = G.auto ? [] : [['Precisione alle fermate', prec], ['Puntualità', punt], ['Comfort', comf], ['Rispetto dei limiti', lim], ...(bell === null ? [] : [['Campana ai pedoni', bell]])]; $('rows').replaceChildren(...rows.flatMap(([a, b]) => [Object.assign(document.createElement('span'), { textContent: a }), Object.assign(document.createElement('b'), { textContent: b })])); setTimeout(() => { if (mode === 'finale') $('end').hidden = false; }, 9000);
}

function autopilot() {
  const m = G.m, st = world.stops[G.i]; if (G.open) { if (G.openT > 7) toggleDoors(); else setNotch(-4); return; }
  const d = st.s + HALF - m.s; if (m.v === 0 && Math.abs(d) < 2.5) { toggleDoors(); return; }
  let vt = limitAt(m.s) / 3.6 * .95; for (let k = 5; k < 130; k += 5) vt = Math.min(vt, Math.sqrt((limitAt(m.s + k) / 3.6 * .95) ** 2 + 2 * .6 * Math.max(0, k - 5))); vt = Math.min(vt, Math.sqrt(2 * .62 * Math.max(0, d - .1)));
  if (d < .25) { setNotch(-4); return; } const want = (Math.max(vt, d > .5 ? .7 : .3) - m.v) * 1.3; const n = Math.max(-4, Math.min(3, Math.round(want > 0 ? want * 3.2 : want * 3.1))); if (n !== m.notch) setNotch(n);
}

function simulate(dt) {
  const m = G.m; G.t += dt; if (G.auto) autopilot(); m.step(dt); crossing(); if (G.open) G.openT += dt;
  if (G.tip > 0 && !G.open && (G.tip -= dt) <= 0 && !tipped && !G.cross) message(low ? 'Trascina il dito per guardarti intorno, doppio tocco per tornare avanti' : 'Trascina con il mouse per guardarti intorno, doppio clic per tornare avanti', 6);
  if (m.s > world.end + 3 && !G.done) { m.s = world.end + 3; m.v = 0; serve(world.stops[world.stops.length - 1], 3); }
  const lim = limitAt(m.s), kmh = m.v * 3.6; if (kmh > lim + 3) { G.over += dt; if (!G.warn) { G.warn = true; message(`Limite ${lim} km/h: rallenta`, 2.5); } } else if (kmh < lim) G.warn = false;
  if (Math.abs(m.jerk) > 3.5 && m.v > 1 && !G.jolt) { G.hard++; G.jolt = true; } if (Math.abs(m.jerk) < 1) G.jolt = false;
  const st = world.stops[G.i]; if (!G.open && !G.done) { const d = st.s + HALF - m.s; if (d < -8 && m.v === 0) toggleDoors(); else if (!G.auto && m.v === 0 && Math.abs(d) < 8 && !G.hint) { G.hint = true; message('Apri le porte', 4); } if (m.v > 1) G.hint = false; if (d < -12 && !st.end && G.missed !== G.i) { G.missed = G.i; G.res.push({ name: st.name, p: 0, late: 0 }); message('Fermata saltata', 3); G.i++; } }
  if (G.poi < G.pois.length && m.s > G.pois[G.poi][0]) { poi(G.pois[G.poi++]); }
}

// pedoni distratti: si fermano sui binari finché non sentono la campana
function crossing() {
  const m = G.m, c = G.cross; if (!c) {
    if (G.open || m.v < 3 || m.s < G.nextCross || Math.abs(world.stops[G.i].s + HALF - m.s) < 85) return;
    const p = world.people.p.filter(p => p.s > m.s + 48 && p.s < m.s + 80 && !p.wait && p.to === undefined && Math.abs(p.lat) < 11).sort((a, b) => Math.abs(a.lat) - Math.abs(b.lat))[0]; if (!p) return;
    G.cross = { p, home: p.lat, done: false }; p.to = .35 * Math.sign(p.lat); p.sp = 2.6; if (!G.ride) message('Pedone sui binari: suona la campana!', 5); $('bell').classList.add('hot'); return;
  }
  const d = c.p.s - m.s; if (!c.done && G.auto && d < 42) ring(); if (!c.done && d < 13) { c.done = true; G.bell.push(0); c.p.to = c.home; c.p.sp = 6.5; message('Che spavento! La campana va suonata prima', 3); $('bell').classList.remove('hot'); }
  if (c.done && (Math.abs(c.p.lat - c.home) < .05)) { delete c.p.to; G.cross = null; G.nextCross = m.s + 130; }
}
function ring() { sound.bell(); const c = G?.cross; if (!c || c.done) return; c.done = true; G.bell.push(1); c.p.to = c.home; c.p.sp = 3.4; if (!G.ride) message('Il pedone si sposta', 2); $('bell').classList.remove('hot'); }

function hud(dt) {
  const m = G.m, n = next(), d = Math.max(0, n.s + HALF - m.s), kmh = Math.round(m.v * 3.6), lim = limitAt(m.s); $('kmh').textContent = kmh; $('lim').textContent = lim; $('speed').classList.toggle('over', kmh > lim + 3); $('next').textContent = n.name; $('nextlab').textContent = n.end ? 'Capolinea' : 'Prossima fermata'; world.tram.sign(G.open ? 'Fermata' : $('nextlab').textContent, G.open ? world.stops[G.i].name : n.name); $('dist').parentNode.classList.toggle('near', d < 60 && !G.open); $('dist').textContent = d > 100 ? Math.round(d / 10) * 10 + ' m' : d.toFixed(d < 10 ? 1 : 0).replace('.', ',') + ' m';
  const late = Math.round(G.t - G.due[Math.min(G.i + (G.open ? 1 : 0), G.due.length - 1)]); $('clocklab').textContent = late > 0 ? 'In ritardo' : 'Tempo'; $('time').classList.toggle('late', late > 5); $('clock').textContent = Math.abs(late) + ' s'; $('bar').style.width = (m.s - G.from) / (world.end - G.from) * 100 + '%'; $('doors').textContent = G.open ? 'Chiudi porte' : 'Apri porte'; $('doors').classList.toggle('hot', (G.open && G.openT > 4) || (!G.open && m.v === 0 && Math.abs(d) < 8));
  if ((msgT -= dt) < 0) $('msg').classList.remove('on'); if ((poiT -= dt) < 0) $('poi').classList.remove('on');
}

// ------------------------------------------------------------ camera
const pane = { x: 0, w: innerWidth }; let lift = 0, seat = 'sx', deskH = 212; // il banco copre il fondo dello schermo: l'orizzonte sale della metà
const V = (e, y, n) => new THREE.Vector3(e, y, -n);
const TITLE = { p: V(15, 1.75, 24), t: V(6, 9, -40) }, FLY = [[0, V(8, 3, 98), V(5, 5, 0)], [4.5, V(6.5, 3.6, 46), V(5, 6.4, -4)], [9, V(-3, 2.6, 12), V(7, 7.4, -12)], [16, V(-9, 3.4, -24), V(34, 17, -112)], [24, V(18, 9, -50), V(46, 22, -112)], [34, V(64, 7, -62), V(-4, 14, -38)], [44, V(30, 3, -44), V(4, 8, -4)], [54, V(17, 1.9, 20), V(5, 8, -12)]];
function camPath(t) { t = Math.min(t, 53.9); let i = 0; while (FLY[i + 1][0] < t) i++; const a = FLY[i], b = FLY[i + 1], k = (t - a[0]) / (b[0] - a[0]), f = k * k * (3 - 2 * k); camera.position.lerpVectors(a[1], b[1], f); camera.lookAt(new THREE.Vector3().lerpVectors(a[2], b[2], f)); }
function placeCamera(t) {
  const P = camera.aspect < 1; camera.fov = P ? 74 : 60; camera.clearViewOffset();
  world.tram.inside(mode === 'game' && view === 'posto'); if (mode === 'title') { const a = Math.sin(t * .00012) * 3; camera.position.copy(TITLE.p).add(new THREE.Vector3(a, 0, 0)); camera.lookAt(TITLE.t); camera.updateProjectionMatrix(); return; }
  if (mode === 'finale') { camPath(flyT); camera.updateProjectionMatrix(); return; }
  lift += ((side.on && !side.wide ? 46 : 0) - lift) * .08; camera.setViewOffset(pane.w, innerHeight, 0, deskH * .45 + lift, pane.w, innerHeight); const s = G.m.s, r = world.route, cab = view === 'cabina'; world.cab.g.visible = cab; world.tram.s[0].visible = !cab; for (const b of world.tram.bel) b.visible = !cab && view !== 'posto';
  if (view === 'posto') { // passeggero: due posti al finestrino a metà tram, o in piedi dietro la cabina
    const k = seat === 'sx' ? 1 : -1, up = seat === 'su', g = world.tram.s[up ? 0 : 2]; camera.fov = P ? 82 : 66; camera.position.set(up ? 1.25 : -.5, up ? 1.98 : 1.62, up ? 0 : -k * .7).applyEuler(g.rotation).add(g.position); camera.position.y += Math.sin(s * 1.9) * .005 * Math.min(1, G.m.v / 8);
    camera.rotation.set(look.y + (up ? -.06 : .05), g.rotation.y - Math.PI / 2 + look.x + (up ? 0 : k * (P ? .5 : .6)), 0, 'YXZ'); world.cab.g.visible = false; camera.updateProjectionMatrix(); return;
  }
  if (cab || view === 'finestrino') { const g = cab ? world.cab.g : world.tram.s[2], off = cab ? new THREE.Vector3(-1.05, 2.16, 0) : new THREE.Vector3(.4, 2.0, -1.3), yaw = cab ? 0 : 1.05; if (!cab) { camera.fov = P ? 78 : 64; } camera.position.copy(off).applyEuler(g.rotation).add(g.position); camera.rotation.set(look.y - (cab ? .035 : 0) + g.rotation.z * (cab ? 1 : 0), g.rotation.y - Math.PI / 2 + yaw + look.x, 0, 'YXZ'); if (cab) { camera.position.y += Math.sin(s * 1.9) * .004 * Math.min(1, G.m.v / 8); } }
  else { const hi = view !== 'inseguimento', back = hi ? 62 : 47, c = r.at(s - 16), b = r.at(s - back), h = Math.atan2(c.n - b.n, c.e - b.e) + look.x, R = hi ? 48 : 30, y = (hi ? 38 : 6.5) * (1 + look.y * -1.2); camera.position.set(c.e - Math.cos(h) * R, Math.max(1.5, y) + hump(s - 16), -(c.n - Math.sin(h) * R)); camera.lookAt(c.e, hump(s - 16) + (hi ? 2 : 3.6), -c.n); }
  camera.updateProjectionMatrix();
}
let cullN = 0;
function cull() { if (cullN++ % 15) return; for (const m of signMeshes) m.visible = m.position.distanceToSquared(camera.position) < 19600; }
function shadows() { cull(); const p = camera.position, d = new THREE.Vector3(); camera.getWorldDirection(d); d.y = 0; d.normalize(); const c = p.clone().addScaledVector(d, 62); c.y = 0; const step = 190 / sunL.shadow.mapSize.x * 8; c.x = Math.round(c.x / step) * step; c.z = Math.round(c.z / step) * step; sunL.target.position.copy(c); sunL.position.copy(c).addScaledVector(world.sun, 260); sunL.target.updateMatrixWorld(); lampL.position.copy(p).addScaledVector(d, 12); lampL.position.y += 4; renderer.shadowMap.needsUpdate = true; }

// ------------------------------------------------------------ vista laterale
// Ha uno spazio suo: in orizzontale una colonna a sinistra, e la strada occupa il resto; in verticale una fascia
// sopra il banco, solo alle fermate.
const side = { cam: new THREE.PerspectiveCamera(60, 1, .1, 6000), rt: null, on: false, n: 0, every: low ? 2 : 1, box: null, k: 1 }, flat = { s: new THREE.Scene(), c: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), m: new THREE.MeshBasicMaterial({ depthTest: false }) }; flat.s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), flat.m));
const HEAD = 30, near = () => { const st = G && world.stops[G.i]; return st && (G.open || Math.abs(st.s + HALF - G.m.s) < 42); };
function layout() { // decide dove vanno strada e vista laterale
  const wide = innerWidth > innerHeight * 1.15, on = mode === 'game' && view === 'cabina' && !!(wide || near()); if (on === side.on && (!on || (side.wide === wide && side.box))) return;
  side.on = on; side.wide = wide; side.box = null; $('sidebox').hidden = !on; $('hud').classList.toggle('side', on && wide); pane.x = 0; pane.w = innerWidth;
  if (on) {
    const W = Math.round(wide ? Math.min(innerWidth * .28, 400) : innerWidth), H = wide ? innerHeight : Math.round(Math.min(innerHeight * .27, 230)), solo = wide && innerWidth - W >= 700, top = wide ? 0 : innerHeight - deskH - 14 - H, g = 8;
    if (wide) { pane.x = W; pane.w = innerWidth - W; } $('hud').style.setProperty('--sw', W + 'px'); $('hud').classList.toggle('solo', solo); Object.assign($('sidebox').style, { left: '0', top: top + 'px', width: W + 'px', height: H + 'px' });
    const w = W - g * 2, h = (wide ? innerHeight - (solo ? g : deskH + 16) : H - g) - HEAD; side.box = [g, top + HEAD, w, h]; const r = Math.min(ratio, 1.5); side.rt?.dispose(); side.rt = new THREE.WebGLRenderTarget(w * r, h * r, { type: THREE.HalfFloatType, samples: low ? 0 : 4 }); flat.m.map = side.rt.texture; flat.m.needsUpdate = true; side.cam.aspect = w / h; side.cam.fov = h > w * 1.2 ? 74 : 60; side.cam.updateProjectionMatrix(); side.n = 0;
  }
  camera.aspect = pane.w / innerHeight;
}
function sideView() {
  if (!side.on) return; const st = world.stops[G.i], at = near();
  if (side.n++ % side.every === 0) {
    const g = world.cab.g, said = G.poi ? G.pois[G.poi - 1][2] : ''; side.k = at ? st.side || -1 : said.startsWith('A destra') ? -1 : 1; const k = side.k, c = side.cam, back = at && G.m.v < 6;
    c.position.set(back ? .3 : -1, back ? 2.3 : 2.1, -k * (back ? 2.05 : 1.35)).applyEuler(g.rotation).add(g.position); c.rotation.set(back ? -.1 : .06, g.rotation.y - Math.PI / 2 + k * (back ? 3.0 : 1.2), 0, 'YXZ'); $('sidelab').textContent = (back ? 'Porte, ' : 'Finestrino, ') + (k > 0 ? 'lato sinistro' : 'lato destro');
    g.visible = false; world.tram.s[0].visible = back; renderer.setRenderTarget(side.rt); renderer.render(scene, c); renderer.setRenderTarget(null); g.visible = true; world.tram.s[0].visible = false;
  }
  const [x, y, w, h] = side.box; renderer.autoClear = false; renderer.setScissorTest(true); renderer.setScissor(x, innerHeight - y - h, w, h); renderer.setViewport(x, innerHeight - y - h, w, h); renderer.render(flat.s, flat.c); renderer.setScissorTest(false); renderer.autoClear = true;
}

// ------------------------------------------------------------ ciclo
let acc = 0, frames = 0, slow = 0, otherS = 600, fn = 0;
function frame(t) {
  const dt = Math.min(.1, (t - last) / 1000 || 0); last = t; if (!document.hidden) { step(dt, t); } requestAnimationFrame(frame);
}
function step(dt, t) {
  if (mode === 'game' && !paused) { simulate(dt); } if (mode === 'finale') flyT += dt;
  const s = G ? G.m.s : -999; world.traffic.update(dt, s, LENGTH); world.people.update(dt, camera.position); world.rain.update(dt);
  otherS += dt * 7.5; if (otherS > world.back.length - 40) otherS = 120; world.other.place(world.back, otherS, 1, x => { const p = world.back.at(x); return groundAt(world.route, p.e, p.n); });
  if (G) { world.tram.place(world.route, s); world.cab.place(world.route, s); world.tram.doors(G.open || G.done ? world.stops[G.i]?.side || -1 : 0); sound.update(mode === 'game' ? G.m.v : 0, G.m.a, world.route.curvature(s) * 18); if (mode === 'game') hud(dt); }
  layout(); placeCamera(t); if (!low || fn++ % 2 === 0) shadows(); renderer.setViewport(pane.x, 0, pane.w, innerHeight); renderer.render(scene, camera); sideView();
  // se il dispositivo fatica si abbassa la risoluzione, poi si tolgono le ombre
  acc += dt; frames++; if (acc > 2) { const fps = frames / acc; acc = 0; frames = 0; if (fps < 26 && !fixed) { if (ratio > .8) { ratio = Math.max(.8, ratio * .8); resize(); } else { side.every = 3; if (++slow === 3) sunL.castShadow = false; } } }
}
let paused = false, fixed = false;
function resize() { side.box = null; renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); pane.x = 0; pane.w = innerWidth; side.on = false; $('sidebox').hidden = true; $('hud').classList.remove('side', 'solo'); camera.aspect = innerWidth / innerHeight; if (!$('hud').hidden) deskH = G?.ride ? 60 : $('desk').offsetHeight; camera.updateProjectionMatrix(); }

// ------------------------------------------------------------ comandi
function bind() {
  for (const id in LV) for (let k = 0; k <= LV[id].n; k++) { const i = Object.assign(document.createElement('i'), { textContent: LV[id].name(k) }); i.style.top = LV[id].at(k) * 100 + '%'; $(id).querySelector('.slot').append(i); }
  const manual = () => { if (G?.auto) { G.auto = false; $('auto').setAttribute('aria-pressed', false); message('Ora guidi tu', 2); } };
  for (const id in LV) {
    const L = $(id), drag = e => { const b = L.querySelector('.slot').getBoundingClientRect(), f = Math.max(0, Math.min(1, (e.clientY - b.top) / b.height)); manual(); const k = Math.round((id === 'pow' ? 1 - f : f) * LV[id].n); setNotch(id === 'pow' ? k : -k); };
    L.addEventListener('pointerdown', e => { L.setPointerCapture(e.pointerId); drag(e); }); L.addEventListener('pointermove', e => { if (L.hasPointerCapture(e.pointerId)) drag(e); });
  }
  let p = null; canvas.addEventListener('pointerdown', e => { p = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener('pointermove', e => { if (!p) return; tipped = true; look.x = Math.max(-2.6, Math.min(2.6, look.x + (e.clientX - p[0]) * .004)); look.y = Math.max(-.6, Math.min(.8, look.y + (e.clientY - p[1]) * .003)); p = [e.clientX, e.clientY]; }); const up = () => { p = null; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('dblclick', () => { look = { x: 0, y: 0 }; });
  const act = { doors: toggleDoors, bell: ring, cam: () => { view = VIEWS[(VIEWS.indexOf(view) + 1) % VIEWS.length]; look = { x: 0, y: 0 }; message('Vista: ' + view, 1.5); }, auto: () => { G.auto = !G.auto; $('auto').setAttribute('aria-pressed', G.auto); message(G.auto ? 'Guida automatica' : 'Ora guidi tu', 2); }, mute: () => { sound.muted = !sound.muted; for (const b of [$('mute'), $('mute2')]) { b.setAttribute('aria-pressed', sound.muted); b.textContent = sound.muted ? 'Muto' : 'Audio'; } } }; $('mute2').addEventListener('click', () => act.mute()); for (const k in act) $(k).addEventListener('click', e => { act[k](); if (e.detail) e.currentTarget.blur(); }); // senza fuoco sul pulsante lo spazio resta il freno di emergenza
  addEventListener('keydown', e => { if (mode !== 'game') return; const k = e.key.toLowerCase(), m = G.m; if (G.ride) { if (k === 'm') act.mute(); else if (k === 'v') sitAt({ sx: 'dx', dx: 'su', su: 'sx' }[seat]); return; } if (['arrowup', 'w'].includes(k)) { manual(); setNotch(m.notch + 1); } else if (['arrowdown', 's'].includes(k)) { manual(); setNotch(m.notch - 1); } else if (k === ' ') { if (e.target.tagName === 'BUTTON') return; manual(); setNotch(-5); } else if (k === 'p') act.doors(); else if (k === 'b') act.bell(); else if (k === 'v') act.cam(); else if (k === 'a') act.auto(); else if (k === 'm') act.mute(); else return; e.preventDefault(); });
  const sitAt = v => { seat = v; look = { x: 0, y: 0 }; for (const b of $('seats').querySelectorAll('[data-seat]')) b.setAttribute('aria-pressed', b.dataset.seat === v); }; for (const b of $('seats').querySelectorAll('[data-seat]')) b.addEventListener('click', () => sitAt(b.dataset.seat));
  const go = (auto, ride = false) => { sound.start(); if (time === 'ora') setTime(time); mode = 'game'; view = ride ? 'posto' : 'cabina'; look = { x: 0, y: 0 }; if (ride) sitAt('sx'); $('desk').hidden = ride; $('seats').hidden = !ride; $('start').hidden = true; $('end').hidden = true; $('hud').hidden = false; newGame(auto, ride); resize(); };
  $('drive').onclick = () => go(false); $('ride').onclick = () => go(true); $('sit').onclick = () => go(true, true); $('off').onclick = $('again').onclick = () => { $('hud').hidden = true; mode = 'title'; G = null; world.cab.g.visible = false; world.tram.visible = false; $('end').hidden = true; $('start').hidden = false; }; $('look').onclick = () => { $('end').hidden = true; if (flyT > 50) flyT = 9; };
  $('times').addEventListener('change', e => setTime(e.target.value)); $('sky').addEventListener('change', e => { sky = e.target.value; setTime(time); }); addEventListener('resize', resize); const vis = world.tram; $('drive').addEventListener('click', () => { vis.visible = true; }); for (const k of ['ride', 'sit']) $(k).addEventListener('click', () => { vis.visible = true; });
}

async function boot() {
  const data = await loadAll(), route = new Path(data.route.route), back = new Path(data.route.back), prog = async v => { $('load').value = v; await tick(); };
  BRIDGE.s = route.locate(256, 1302).s; document.fonts?.load && await Promise.race([document.fonts.load('600 40px "Barlow Condensed"').catch(() => { }), new Promise(r => setTimeout(r, 2500))]);
  await prog(54); const M = makeMaterials(); await prog(62);
  const SAY = { 'Matteotti · Stazione AV': 'Matteotti, stazione alta velocità', 'Indipendenza · 8 Agosto': 'Indipendenza, otto agosto', 'Piazza Maggiore · San Pietro': 'Piazza Maggiore, San Pietro' };
  const stops = data.route.stops.map(s => ({ ...s, say: SAY[s.name] || s.name })); const real = stops.slice(); stops.push({ name: 'Piazza del Nettuno', say: 'Piazza del Nettuno, capolinea', s: data.route.end - HALF, end: true });
  world = { route, back, stops, all: stops, mouth: { name: 'Via dell’Indipendenza', say: 'Via dell’Indipendenza', s: 1962 - HALF }, end: data.route.end, lim: limits(route) }; world.sky = buildSky(scene);
  const gr = buildGround(scene, data, route, back); scene.add(gr.side.mesh(M.brick)); await prog(70);
  const city = buildCity(scene, data, route, M); await prog(82); city.flush(); await prog(86); buildLandmarks(scene, route, data.route.landmarks, M); await prog(90);
  buildStops(scene, route, real, M); buildCatenary(scene, route, back, real, real[4].s - 22, M); buildTrees(scene, route, data.furniture.trees, low); world.fur = buildFurniture(scene, route, data.furniture, M, lanterns); world.life = buildLife(scene, data, route, back, city.fronts, M); await prog(95);
  world.traffic = new Traffic(scene, route, data.furniture.cars); world.people = new People(scene, route, real, low); world.tram = new TramBody(scene); world.other = new TramBody(scene); world.cab = new Cab(scene); world.cab.g.visible = false; world.tram.visible = false;
  world.rain = new Rain(scene, low); world.ground = gr.mats; setTime(time); bind(); nowText(); fetchWeather(); resize(); $('load').value = 100; $('load').hidden = true; $('drive').disabled = $('ride').disabled = $('sit').disabled = false; $('drive').textContent = 'Guida il tram';
  window.boloTram = { world, scene, camera, renderer, step, get G() { return G; }, set view(v) { view = v; }, set paused(v) { paused = v; }, set fixed(v) { fixed = v; }, set mode(v) { mode = v; }, set flyT(v) { flyT = v; }, setTime, set sky(v) { sky = v; setTime(time); }, set wx(v) { wx = v; setTime(time); nowText(); }, sunAt, nowLight, side, ring, simulate, resize, setRatio(r) { ratio = r; resize(); } };
  if (!new URLSearchParams(location.search).has('test')) requestAnimationFrame(frame);
}
boot().catch(e => { console.error(e); $('drive').textContent = 'Non riesco a caricare la città'; const p = document.createElement('p'); p.textContent = 'Ricarica la pagina. Se l’errore resta, il browser potrebbe non supportare WebGL.'; $('load').replaceWith(p); });
