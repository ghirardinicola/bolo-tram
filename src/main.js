import * as THREE from 'three';
import { Path, BRIDGE, hump, groundAt } from './route.js';
import { makeMaterials, uniforms } from './textures.js';
import { buildLife } from './life.js';
import { buildCity, buildGround, lanterns, signMats, signMeshes } from './city.js';
import { loadFacades } from './facades.js';
import { buildLandmarks } from './landmarks.js';
import { buildStops, buildPlanters, facing } from './stops.js';
import { buildCatenary, buildTrees, buildFurniture, buildSky, Traffic, Rain } from './street.js';
import { People } from './people.js';
import { Marciapiedi, ingiro } from './folla.js';
import { Line, buildOver } from './line.js';
import { Rich, FROM, TO } from './rich.js';
import { T, lang, setLang, page } from './lang.js';
import { Sipario } from './sipario.js';
import { TramBody, Cab, Motion, LENGTH, NOTCH_MIN, NOTCH_MAX } from './tram.js';
import { Sound } from './audio.js';
import { Umarell } from './umarell.js';
import { Guide, tour, wikiOf } from './guida.js';
import { Roofs } from './tetti.js';
import { legTime, stopPoints, total, best } from './punti.js';

const $ = id => document.getElementById(id), low = matchMedia('(pointer:coarse)').matches || innerWidth < 800;
const HALF = LENGTH / 2;

// ------------------------------------------------------------ caricamento
const tick = () => new Promise(r => setTimeout(r, 0));
async function loadAll() {
  const names = ['route', 'linea', 'buildings', 'far', 'ground', 'furniture', 'facades'], o = {}; let n = 0;
  await Promise.all(names.map(async k => { const r = await fetch(`data/${k}.json`); if (!r.ok) throw new Error(k); o[k] = await r.json(); sipario.load = 5 + ++n * 6; }));
  o.route = o.route[0]; o.linea = o.linea[0]; await loadFacades(o.facades[0]); o.furniture = Object.fromEntries(o.furniture.map(f => [f.k, f.v])); return o;
}

const canvas = $('view'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' });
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
  const w = sky === 'pioggia' ? { cloud: 1, kind: 'pioggia' } : sky === 'reale' ? wx || { cloud: .5 } : { cloud: 0 }, c = Math.max(w.cloud, w.kind ? .95 : 0) ** 1.6, day = 1 - t.night, o = { ...t, over: Math.min(1, c * 1.25), kind: w.kind, far: w.kind === 'nebbia' ? 420 : w.kind ? 1500 : 3600 };
  if (c > .05) { const g = mixC('#14171f', '#a9b2b8', day), h = mixC('#22242c', '#c3c9cc', day); o.top = mixC(t.top, g, c * .95); o.hor = mixC(t.hor, h, c * .9); o.si = t.si * (1 - .86 * c); o.cloud = Math.max(t.cloud, c * .5) * (1 - .4 * c); o.glow = t.glow.map(v => v * (1 - .9 * c)); o.hemi = [mixC(t.hemi[0], '#c9d0d6', c * .7), mixC(t.hemi[1], '#8f8a86', c * .6), t.hemi[2] * (1 + .05 * c)]; } return o;
}
const WMO = k => k === 0 ? 'sereno' : k <= 2 ? 'poco nuvoloso' : k === 3 ? 'coperto' : k === 45 || k === 48 ? 'nebbia' : (k >= 71 && k <= 77) || k === 85 || k === 86 ? 'neve' : k >= 95 ? 'temporale' : k >= 51 ? 'pioggia' : 'variabile';
const KIND = { pioggia: 'pioggia', temporale: 'pioggia', neve: 'neve', nebbia: 'nebbia' }, ask = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error(r.status); return r.json(); };
const METNO = k => /thunder/.test(k) ? 'temporale' : /snow|sleet/.test(k) ? 'neve' : /rain/.test(k) ? 'pioggia' : /fog/.test(k) ? 'nebbia' : /clearsky/.test(k) ? 'sereno' : /fair|partly/.test(k) ? 'poco nuvoloso' : 'coperto';
const SOURCES = [
  async () => { const c = (await ask('https://api.open-meteo.com/v1/forecast?latitude=44.494&longitude=11.343&current=temperature_2m,weather_code,cloud_cover&timezone=Europe%2FRome')).current; return [WMO(c.weather_code), c.temperature_2m, c.cloud_cover]; },
  async () => { const t = (await ask('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=44.494&lon=11.343')).properties.timeseries[0].data, i = t.instant.details; return [METNO(t.next_1_hours.summary.symbol_code), i.air_temperature, i.cloud_area_fraction]; }];
let asking = true, tries = 0;
async function fetchWeather() { // due servizi, e qualche nuovo tentativo se la rete non va; il meteo già letto resta valido
  let got = false; asking = true; for (const f of SOURCES) try { const [name, temp, cloud] = await f(); wx = { cloud: Math.max(cloud / 100, name === 'coperto' ? .88 : 0), name, temp: Math.round(temp), kind: KIND[name] }; got = true; break; } catch { /* si prova il prossimo */ }
  asking = false; nowText(); if (got) { tries = 0; if (world) setTime(time); } else if (tries++ < 3) setTimeout(fetchWeather, 15000 * tries);
}
function nowText() { const h = new Date().toLocaleTimeString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' }), site = /github\.io$|^localhost$/.test(location.hostname); $('now').textContent = T('A Bologna ora: {0}', h) + (wx ? `, ${wx.temp}°, ${T(wx.name)}.` : T(asking ? '. Leggo il meteo…' : site ? '. Meteo reale non disponibile.' : '. Il meteo reale funziona solo sul sito pubblico.')); }
let world, time = 'ora'; // Il gioco pubblico si limita a via dell'Indipendenza e via Ugo Bassi; con ?linea nell'indirizzo torna tutta la Linea Rossa
const WHOLE = new URLSearchParams(location.search).has('linea'), UGO = 3200; for (const e of document.querySelectorAll(WHOLE ? '.due' : '.linea')) e.remove(); if (WHOLE) { $('to').hidden = $('tratta').hidden = false; document.querySelector('[name=to][value=nettuno]').checked = true; } page();
const picked = n => document.querySelector(`[name=${n}]:checked`)?.value || 'indipendenza';
function setTime(k) {
  time = k; const t = weather(k === 'ora' ? nowLight() : TIMES[k]), wet = t.kind === 'pioggia', a = t.az * Math.PI / 180, e = t.el * Math.PI / 180, d = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), -Math.sin(a) * Math.cos(e)), u = world.sky.u;
  world.sun = d; sunL.color.set(t.sun); sunL.intensity = t.si; hemi.color.set(t.hemi[0]); hemi.groundColor.set(t.hemi[1]); hemi.intensity = t.hemi[2]; renderer.toneMappingExposure = t.exp; uniforms.uNight.value = t.night;
  u.top.value.set(t.top); u.hor.value.set(t.hor); u.sun.value.copy(d); u.sunC.value.setRGB(...t.glow); u.cloud.value = t.cloud; u.over.value = t.over; scene.fog.color.set(t.hor); if (t.night > .9) scene.fog.color.multiplyScalar(.5); scene.fog.far = t.far; scene.fog.near = t.far * .1; world.rain.set(t.kind === 'nebbia' ? null : t.kind, t.night); world.people.busy = ingiro(k === 'ora' ? +new Date().toLocaleString('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit' }) % 24 : k === 'notte' ? 23 : 12, t.kind); world.people.umb.visible = !!t.kind && t.kind !== 'nebbia'; sound.raining = wet; world.wet = wet; world.kind = t.kind;
  for (const m of Object.values(world.ground)) { m.userData.r ??= m.roughness; m.roughness = wet ? .22 : m.userData.r; m.metalness = wet ? .12 : 0; m.color.set(wet ? '#8d9296' : t.kind === 'neve' ? '#f4f6f8' : '#fff'); }
  world.fur.halo.material.opacity = world.fur.small.material.opacity = t.night; world.fur.pool.visible = t.night > .5; world.line.setNight(t.night); world.fur.pool.material.opacity = .42; lampL.intensity = t.night > .5 ? 160 : 0; world.rich.light(t.night, wet, t.hor); world.tram.night(t.night); world.other.night(t.night); for (const m of signMats) m.emissiveIntensity = .08 + .6 * t.night;
  world.sky.mesh.position.set(0, 0, 0); const pm = new THREE.PMREMGenerator(renderer), sc = new THREE.Scene(); scene.remove(world.sky.mesh); sc.add(world.sky.mesh); const rt = pm.fromScene(sc, 0, .1, 9000); scene.add(world.sky.mesh); world.env?.dispose(); world.env = rt; scene.environment = rt.texture; scene.environmentIntensity = .45; pm.dispose(); shadowAt = null;
}

// ------------------------------------------------------------ cosa si vede dal finestrino
const POI = [
  [-1500, 'Fiera di Bologna', 'Si parte accanto al quartiere fieristico, al capolinea Michelino.'],
  [-620, 'Fiera District', 'A destra, le torri bianche disegnate da Kenzō Tange.'],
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
  [3170, 'Mercato delle Erbe', 'A destra. Il mercato coperto di via Ugo Bassi, del 1910, riaperto nel 1949 dopo la guerra.'],
  [3810, 'Canale di Reno', 'A sinistra. Un tratto del canale è stato scoperchiato e inaugurato a novembre 2025.'],
  [3950, 'PalaDozza', 'A destra. Il palazzo dello sport del 1956, casa del basket bolognese.'],
  [4395, 'Porta San Felice', 'A sinistra. Nata nel Duecento, rifatta nel 1334 e restaurata nel 1805 per la visita di Napoleone.'],
  [4640, 'Di nuovo sotto i fili', 'In centro il tram va a batteria. Da qui in poi torna la linea aerea.'],
  [5540, 'Ospedale Maggiore', 'A destra. È intitolato a Carlo Alberto Pizzardi.'],
  [5990, 'Prati di Caprara', 'A destra. Ex area militare: dalla fine degli anni Cinquanta il bosco è cresciuto da solo.'],
  [7230, 'Pontelungo', 'Il ponte della via Emilia sul Reno. Riccardo Bacchelli ci ha ambientato Il diavolo al Pontelungo.'],
  [9400, 'Ducati', 'A sinistra. La fabbrica è a Borgo Panigale dal 1935. Dopo la guerra arrivarono i motori, a partire dal Cucciolo.'],
]; // il quarto valore segna i racconti solo per chi viaggia da passeggero

// ------------------------------------------------------------ stato di gioco
const sound = new Sound(); let G = null, view = 'cabina', look = { x: 0, y: 0 }, last = 0, shadowAt = null, mode = 'title', flyT = 0;
const VIEWS = ['cabina', 'cabina e lato', 'finestrino']; let both = false;

// velocità del progetto di fattibilità della Linea Rossa (B381-SF-ESE-RD001B, tabella C): 20 km/h in centro, 30 a San Felice
// e nel centro di Borgo Panigale, 50 altrove. Le progressive del progetto partono da Emilio Lepido: qui sono riportate per distanza.
function limits(path, away = s => s) { // limite di zona, ridotto nelle curve; away porta la progressiva su quella dell'andata
  const n = Math.ceil((path.length - path.start) / 5) + 1, L = new Array(n); const zone = s => s < 1630 ? 50 : s < 3990 ? 20 : s < 4600 ? 30 : s < 7580 ? 50 : s < 8950 ? 30 : 50;
  for (let i = 0; i < n; i++) { const s = path.start + i * 5, k = path.curvature(s); L[i] = Math.min(zone(away(s)), k > .004 ? Math.max(15, Math.round(Math.sqrt(.8 / k) * 3.6 / 5) * 5) : 99); }
  const o = L.slice(); for (let i = 0; i < n; i++) for (let j = -3; j <= 7; j++) if (L[i + j] !== undefined) o[i] = Math.min(o[i], L[i + j]); return o;
}
const limitAt = s => { const L = world.dir > 0 ? world.lim : world.limB; return L[Math.max(0, Math.min(L.length - 1, Math.round((s - world.path.start) / 5)))]; };
// Al ritorno si viaggia sull'altro binario, che ha progressive sue e crescenti nel verso di marcia: città, passanti e auto
// restano misurati sull'andata, e qui si passa dall'una all'altra.
const onRoute = (s, path = world.path) => { if (path === world.route) return s; const p = world.back.at(s); return world.route.locate(p.e, p.n).s; };
const onBack = s => { const p = world.route.at(s); return world.back.locate(p.e, p.n).s; };
const mirror = t => world.dir > 0 ? t : t.replace(/\b(destra|sinistra|right|left)\b/g, w => ({ destra: 'sinistra', sinistra: 'destra', right: 'left', left: 'right' })[w]);

function newGame(auto, ride = false, dir = 1) {
  // da via dell'Indipendenza si parte a porte chiuse, subito dopo la fermata della stazione
  const from = picked('from'), short = from === 'indipendenza', far = picked('to') === 'lepido', bassi = picked('to') === 'bassi', real = world.real; world.far = far; world.bassi = bassi; world.dir = dir; world.path = dir > 0 ? world.route : world.back; otherS = null; const list = far ? [...real.slice(0, -1), { ...real[real.length - 1], end: true }] : bassi ? [...real.filter(s => s.s < UGO), { ...real.find(s => s.name === 'Ugo Bassi'), end: true }] : [...real.filter(s => s.s < world.piazza.s), world.piazza];
  world.stops = short ? [world.mouth, ...list.filter(s => s.s > world.mouth.s)] : list.slice(list.findIndex(s => s.name === { stalingrado: 'Stalingrado', fiera: 'Fiera Michelino', sanfelice: 'Porta San Felice' }[from])); world.end = world.stops[world.stops.length - 1].s + HALF;
  if (dir < 0) { world.stops = world.returns; world.end = world.stops[world.stops.length - 1].s + HALF; }
  const stops = world.stops, front = stops[0].s + HALF, legs = stops.map((st, i) => i ? legTime(stops[i - 1].s + HALF, st.s + HALF, limitAt) : 0);
  G = { ride, loop: short && bassi, guide: ride ? new Guide(tour(world.path, dir)) : null, pois: ride ? (dir > 0 ? POI.filter(p => p[0] < 1790 || p[0] > 3300) : []) : dir > 0 ? POI.filter(p => !p[3]) : world.poiB, m: new Motion(front), from: front, i: short ? 1 : 0, t: 0, auto, open: !short, openT: 0, legs, left: legs[short ? 1 : 0], moved: false, res: [], over: 0, fast: 0, hard: 0, hit: 0, brake: false, poi: 0, said: -1, done: false, doorAnim: 1, cross: null, nextCross: front + 45, };
  G.m.locked = !short; for (const p of G.pois) if (p[0] < front + 2) G.poi++; setNotch(-4); $('auto').setAttribute('aria-pressed', auto); $('poi').classList.remove('on', 'guida'); shown = null; seatK = 0; message(ride && dir < 0 ? 'Si torna indietro' : ride ? 'Goditi la città' : auto ? 'Il tram parte da solo: goditi la città' : short ? 'Alza la leva per partire' : 'Chiudi le porte per partire', 2.5); if (dir > 0 && !short) poi(G.pois[Math.max(0, G.poi - 1)]);
}
const next = () => world.stops[G.i + (G.open ? 1 : 0)] || world.stops[world.stops.length - 1];
// Una leva sola, come sui tram veri: in su la marcia, al centro folle, in giù il freno fino all'emergenza.
const notchName = n => n > 0 ? 'P' + n : n === 0 ? 'N' : n === NOTCH_MIN ? 'EM' : 'F' + -n;
function setNotch(n) {
  n = Math.max(NOTCH_MIN, Math.min(NOTCH_MAX, n)); if (G) G.m.notch = n;
  const L = $('lev'), k = L.querySelector('.knob'); k.style.top = (NOTCH_MAX - n) / (NOTCH_MAX - NOTCH_MIN) * 100 + '%'; k.textContent = notchName(n); k.className = 'knob' + (n > 0 ? ' p' : n < 0 ? ' f' : '');
  L.setAttribute('aria-valuenow', n); L.setAttribute('aria-valuetext', notchName(n));
}
// in alto c'è una riga sola: la prossima fermata, oppure per un paio di secondi un avviso
let msgT = 0, poiT = 0; function message(t, s = 2) { $('next').textContent = T(t); $('line').classList.add('say'); msgT = Math.min(s, 2.5); } function poi(p) { if (!G?.ride) return; $('poi').replaceChildren(Object.assign(document.createElement('b'), { textContent: T(p[1]) }), mirror(T(p[2]))); $('poi').classList.add('on'); poiT = 7; }

function toggleDoors() {
  if (!G || G.done) return; if (G.open) { if (G.openT < 4) { message('I passeggeri stanno ancora salendo', 2); return; } G.open = false; sound.doors(false); if (world.stops[G.i].end) { turn(); return; } G.m.locked = false; G.i++; G.left = G.legs[G.i]; const n = world.stops[G.i]; message(G.auto ? T('Prossima: {0}', n.name) : 'Porte chiuse, puoi partire', 2.5); setTimeout(() => sound.say(lang(), T('Prossima fermata:'), n.say), 1600); return; }
  if (G.m.v > 0) { message('Prima ferma il tram', 2); return; }
  const st = world.stops[G.i], err = G.m.s - (st.s + HALF); if (Math.abs(err) > 8) { message(err < 0 ? T('Mancano {0} m alla fermata', Math.round(-err)) : T('Hai superato la fermata di {0} m', Math.round(err)), 3); if (err > 8) serve(st, err); return; } serve(st, err);
}
function serve(st, err) { // apertura porte e valutazione della fermata
  const p = stopPoints(err, G.left); if (!G.auto) G.res.push(p); G.brake = false; G.m.locked = true; setNotch(-4); if (st.name === 'Ugo Bassi') reward();
  if (st.end && !G.loop) { finish(); return; } G.open = true; G.openT = 0; sound.doors(true); if (st.end) { if (!G.auto && G.res.length) { const { tot } = total(G), b = best(tot); G.sum = b.isNew ? T('Nuovo record: {0} punti su 100', tot) : b.old === null ? T('{0} punti su 100', tot) : T('{0} punti su 100, record {1}', tot, b.old); } message(G.sum || 'Capolinea', 2.5); sound.say(lang(), T('Capolinea.'), st.say); return; } message(G.auto ? st.name : T(p.prec < 70 ? 'Imprecisa, {0} m: {1} punti' : p.punt < 100 ? 'In ritardo, {0} m: {1} punti' : p.prec >= 95 ? 'Perfetta, {0} m: {1} punti' : 'Buona, {0} m: {1} punti', num(Math.abs(err)), p.tot), 2.5); sound.say(lang(), '', st.say);
}
// L'umarell si apre con una parola chiave, ricordata dal telefono. È un gioco, non una protezione: chi legge il codice la trova.
const PAROLA = 'Lavor', same = v => v?.trim().toLowerCase() === PAROLA.toLowerCase(); let free = false; // free: sbloccato anche se il telefono non ricorda niente
const known = () => { try { return free || same(localStorage.getItem('umarell')); } catch { return free; } }, unlock = () => { free = true; try { localStorage.setItem('umarell', PAROLA); } catch { /* vale per questa volta */ } };
// chi arriva in via Ugo Bassi, guidando o da passeggero, la riceve in premio, una volta sola
let prizeT = 0; function reward() { if (known()) return; unlock(); $('segreta').textContent = PAROLA; $('premio').hidden = false; clearTimeout(prizeT); prizeT = setTimeout(() => { $('premio').hidden = true; }, 20000); }
// al capolinea il tram non gira: si cambia cabina e si riparte sull'altro binario, e così via senza fine
function turn() { G.turning = true; curtain(() => { if (!G) return; const { auto, ride } = G; look = { x: 0, y: 0 }; if (time === 'ora') setTime(time); newGame(auto, ride, -world.dir); }); }
const sipario = new Sipario($('sipario')); let busy = false; async function curtain(change, stage) { while (busy) await new Promise(r => setTimeout(r, 100)); busy = true; try { await sipario.swap(change, stage); } finally { busy = false; } }
const num = v => v.toFixed(1).replace('.', lang() === 'it' ? ',' : '.');
function finish() {
  G.done = true; mode = 'finale'; flyT = 0; $('hud').hidden = true; sound.say(lang(), T('Capolinea.'), world.far ? 'Emilio Lepido.' : world.bassi ? 'Ugo Bassi.' : 'Piazza del Nettuno.'); const where = T(world.far ? 'Hai attraversato Bologna fino a Borgo Panigale, al capolinea Emilio Lepido.' : world.bassi ? 'Hai percorso via dell’Indipendenza e via Ugo Bassi. Ora uno sguardo alla piazza che hai costeggiato.' : 'Davanti a te il Nettuno, Palazzo d’Accursio e San Petronio.'); $('look').textContent = T(world.far ? 'Guardati intorno' : 'Resta in piazza'); const { prec, punt, lost, tot } = total(G);
  $('grade').textContent = T(G.auto ? (world.far ? 'Sei a Borgo Panigale' : world.bassi ? 'Sei in via Ugo Bassi' : 'Sei in piazza') : tot >= 92 ? 'Tranviere provetto' : tot >= 75 ? 'Bella corsa' : tot >= 50 ? 'Corsa da rodare' : 'Passeggeri scossi'); $('sum').textContent = G.auto ? where : T('{0} punti su 100. {1}', tot, where);
  const rows = G.auto ? [] : [['Precisione alle fermate', prec], ['Puntualità', punt], ...[['Oltre il limite', lost.over], ['Frenate brusche', lost.hard], ['Pedoni non avvisati', lost.hit]].filter(r => r[1]).map(([a, b]) => [a, '−' + b])]; $('rows').replaceChildren(...rows.flatMap(([a, b]) => [Object.assign(document.createElement('span'), { textContent: T(a) }), Object.assign(document.createElement('b'), { textContent: b })])); setTimeout(() => { if (mode === 'finale') $('end').hidden = false; }, 9000);
}

function autopilot() {
  const m = G.m, st = world.stops[G.i]; if (G.open) { if (G.openT > 7) toggleDoors(); else setNotch(-4); return; }
  const d = st.s + HALF - m.s; if (m.v === 0 && Math.abs(d) < 2.5) { toggleDoors(); return; }
  let vt = limitAt(m.s) / 3.6 * .95; for (let k = 5; k < 130; k += 5) vt = Math.min(vt, Math.sqrt((limitAt(m.s + k) / 3.6 * .95) ** 2 + 2 * .6 * Math.max(0, k - 5))); vt = Math.min(vt, Math.sqrt(2 * .62 * Math.max(0, d - .1)));
  if (d < .25) { setNotch(-4); return; } const want = (Math.max(vt, d > .5 ? .7 : .3) - m.v) * 1.3; const n = Math.max(-4, Math.min(3, Math.round(want > 0 ? want * 3.2 : want * 3.1))); if (n !== m.notch) setNotch(n);
}

function simulate(dt) {
  if (G.turning) return; const m = G.m; G.t += dt; if (!G.open && (G.moved ||= m.v > 0)) G.left -= dt; if (G.auto) autopilot(); if (G.brake) { if (m.v > 0) { if (m.notch !== NOTCH_MIN) setNotch(NOTCH_MIN); } else { G.brake = false; setNotch(-4); } } m.step(dt); crossing(); if (G.open) G.openT += dt;
  if (m.s > world.end + 3 && !G.done && !G.open) { m.s = world.end + 3; m.v = 0; serve(world.stops[world.stops.length - 1], 3); }
  const lim = limitAt(m.s), kmh = m.v * 3.6; if (kmh > lim + 3) { G.fast += dt; if (G.fast > 2 && !G.auto) { if (!G.over || G.fast - dt <= 2) message('Rallenta: perdi punti', 2); G.over += dt; } } else G.fast = 0;
  if (Math.abs(m.jerk) > 3.5 && m.v > 1 && !G.jolt) { if (!G.brake && !G.auto) G.hard++; G.jolt = true; } if (Math.abs(m.jerk) < 1) G.jolt = false;
  const st = world.stops[G.i]; if (!G.open && !G.done) { const d = st.s + HALF - m.s; if (d < -8 && m.v === 0) toggleDoors(); else if (!G.auto && m.v === 0 && Math.abs(d) < 8 && !G.hint) { G.hint = true; message('Apri le porte', 4); } if (m.v > 1) G.hint = false; if (d < -12 && !st.end && G.missed !== G.i) { G.missed = G.i; if (!G.auto) G.res.push({ prec: 0, punt: 0, tot: 0 }); message('Fermata saltata', 3); G.i++; G.left = G.legs[G.i]; } }
  if (G.poi < G.pois.length && m.s > G.pois[G.poi][0]) { poi(G.pois[G.poi++]); }
}

// pedoni distratti: si fermano sui binari finché non sentono la campana. Se non suoni in tempo il tram frena da solo fino a fermarsi
const stopping = v => 7 + v * .6 + v * v / 4.8; // metri per fermarsi in emergenza, con un po' di margine
function crossing() {
  const m = G.m, c = G.cross; if (!c) {
    if (G.open || m.v < 3 || m.s < G.nextCross || Math.abs(world.stops[G.i].s + HALF - m.s) < 85) return;
    const at = onRoute(m.s), L = world.dir > 0 ? 0 : world.route.locate(...(({ e, n }) => [e, n])(world.back.at(m.s + Math.max(48, stopping(m.v) + m.v * 4) + 16))).lat, far = p => (p.s - at) * world.dir, lo = Math.max(48, stopping(m.v) + m.v * 4);
    const p = world.people.p.filter(p => far(p) > lo && far(p) < lo + 32 && !p.wait && !p.hid && !p.port && p.v && p.to === undefined && Math.abs(p.lat) < 11).sort((a, b) => Math.abs(a.lat - L) - Math.abs(b.lat - L))[0]; if (!p) return;
    G.cross = { p, home: p.lat, done: false }; p.to = L + .35 * Math.sign(p.lat - L); p.sp = 2.6; if (!G.ride) message('Suona la campana!', 2.5); $('bell').classList.add('hot'); return;
  }
  const d = (c.p.s - onRoute(m.s)) * world.dir; if (!c.done && G.auto && d < 42) ring(); if (!c.done && d < stopping(m.v)) { c.done = true; if (!G.auto) { G.hit++; G.brake = m.v > 0; } c.p.to = c.home; c.p.sp = 6.5; message('Frenata d’emergenza: suona prima!', 2.5); $('bell').classList.remove('hot'); }
  if (c.done && (Math.abs(c.p.lat - c.home) < .05)) { delete c.p.to; G.cross = null; G.nextCross = m.s + (world.far ? 420 : 130); }
}
function ring() { sound.bell(); const c = G?.cross; if (!c || c.done) return; c.done = true; c.p.to = c.home; c.p.sp = 3.4; $('bell').classList.remove('hot'); }

function hud(dt) {
  const m = G.m, n = next(), d = Math.max(0, n.s + HALF - m.s), kmh = Math.round(m.v * 3.6), lim = limitAt(m.s); $('kmh').textContent = kmh; $('lim').textContent = lim; $('speed').classList.toggle('over', kmh > lim + 3); if (msgT > 0 && (msgT -= dt) <= 0) $('line').classList.remove('say'); if (msgT <= 0) $('next').textContent = G.open ? G.sum || world.stops[G.i].name : n.name; const left = Math.ceil(G.left), C = $('time'); C.hidden = G.open || G.auto; C.textContent = (left < 0 ? '−' + -left : left) + ' s'; C.className = left < 0 ? 'late' : left <= 10 ? 'near' : ''; world.tram.sign(T(G.open ? 'Fermata' : n.end ? 'Capolinea' : 'Prossima fermata'), G.open ? world.stops[G.i].name : n.name); $('dist').classList.toggle('near', d < 60 && !G.open); $('dist').textContent = G.open ? '' : d > 100 ? Math.round(d / 10) * 10 + ' m' : d.toFixed(d < 10 ? 1 : 0).replace('.', lang() === 'it' ? ',' : '.') + ' m';
  $('bar').style.width = (m.s - G.from) / (world.end - G.from) * 100 + '%'; $('doors').textContent = T(G.open ? 'Chiudi porte' : 'Apri porte'); const stop = G.open || (m.v === 0 && Math.abs(d) < 8 && G.i > 0 && !G.auto); $('doors').hidden = !stop; $('bell').hidden = stop; $('doors').classList.toggle('hot', stop && (!G.open || G.openT > 4));
  if ((poiT -= dt) < 0 && !(G.guide && G.guide.now)) $('poi').classList.remove('on');
}

// da passeggero lo sguardo va da solo verso i monumenti, e sotto compare la loro didascalia
const AHEAD = () => camera.aspect < 1 ? .42 : .55; let shown = null, seatK = 0;
function guideStep(dt) {
  const u = G.guide, g = world.tram.s[2], t = u.at(G.m.s - HALF); if (t !== shown) { shown = t; if (t) { const row = (tag, text) => Object.assign(document.createElement(tag), { textContent: text }); $('poi').replaceChildren(row('b', T(t.name)), row('i', T(t.when)), row('span', T(t.text)), Object.assign(row('a', 'Wikipedia'), { href: wikiOf(t, lang()), target: '_blank', rel: 'noopener', ariaLabel: T('{0} su Wikipedia', T(t.name)) })); $('poi').classList.add('on', 'guida'); } else { $('poi').classList.remove('on'); } }
  if (view !== 'posto') return; if (!u.off && (look.x || look.y)) { u.x += look.x; u.y += look.y; look = { x: 0, y: 0 }; }
  u.turn(dt, g.rotation.y, [g.position.x, -g.position.z, g.position.y + 1.62], AHEAD()); if (u.k !== seatK) { seatK = u.k; seat = u.k > 0 ? 'sx' : 'dx'; markSeat(); }
}
const markSeat = () => { for (const b of $('seats').querySelectorAll('[data-seat]')) b.setAttribute('aria-pressed', b.dataset.seat === seat); };

// ------------------------------------------------------------ camera
const pane = { x: 0, w: innerWidth }; let lift = 0, seat = 'sx', deskH = 212; // i comandi stanno in fondo allo schermo: l’orizzonte sale un po’
const V = (e, y, n) => new THREE.Vector3(e, y, -n);
const TITLE = { p: V(15, 1.75, 24), t: V(6, 9, -40) }, FLY = [[0, V(8, 3, 98), V(5, 5, 0)], [4.5, V(6.5, 3.6, 46), V(5, 6.4, -4)], [9, V(-3, 2.6, 12), V(7, 7.4, -12)], [16, V(-9, 3.4, -24), V(34, 17, -112)], [24, V(18, 9, -50), V(46, 22, -112)], [34, V(64, 7, -62), V(-4, 14, -38)], [44, V(30, 3, -44), V(4, 8, -4)], [54, V(17, 1.9, 20), V(5, 8, -12)]];
function camPath(t) { t = Math.min(t, 53.9); let i = 0; while (FLY[i + 1][0] < t) i++; const a = FLY[i], b = FLY[i + 1], k = (t - a[0]) / (b[0] - a[0]), f = k * k * (3 - 2 * k); camera.position.lerpVectors(a[1], b[1], f); camera.lookAt(new THREE.Vector3().lerpVectors(a[2], b[2], f)); }
const out = { view: '', s: 0, h: 0, R: 30, at: null }; let camDt = 0;
function placeCamera(t) {
  out.at = null; camera.near = .12;
  const P = camera.aspect < 1; camera.fov = P ? 74 : 60; camera.clearViewOffset();
  const seated = view === 'posto' || view === 'finestrino'; world.tram.inside(mode === 'game' && seated); if (mode === 'title') { const a = Math.sin(t * .00012) * 3; camera.position.copy(TITLE.p).add(new THREE.Vector3(a, 0, 0)); camera.lookAt(TITLE.t); camera.updateProjectionMatrix(); return; }
  if (mode === 'umarell') { uma().camera(camera, look); return; }
  if (mode === 'finale') { if (world.far) { const c = world.route.at(G.m.s - 14), a = flyT * .07 - 2.2; camera.position.set(c.e + Math.cos(a) * 27, 7 + 2 * Math.sin(flyT * .11), -c.n + Math.sin(a) * 27); camera.lookAt(c.e, 2.4, -c.n); } else camPath(flyT); camera.updateProjectionMatrix(); return; }
  lift += ((side.on && !side.wide ? 46 : 0) - lift) * .08; camera.setViewOffset(pane.w, innerHeight, 0, deskH * .12 + lift, pane.w, innerHeight); const s = G.m.s, r = world.path, cab = view === 'cabina'; world.cab.g.visible = cab; world.tram.s[0].visible = !cab; for (const b of world.tram.bel) b.visible = !cab && !seated;
  if (seated) { // passeggero (il finestrino di chi guida è lo stesso, a sinistra): due posti al finestrino a metà tram
    const u = view === 'posto' && G.guide, k = u ? u.lean : 1, g = world.tram.s[2]; camera.fov = P ? 82 : 66; camera.position.set(-.74, 1.62, -k * .74).applyEuler(g.rotation).add(g.position); camera.position.y += Math.sin(s * 1.9) * .005 * Math.min(1, G.m.v / 8);
    camera.rotation.set(look.y + (u ? u.y : .07), g.rotation.y - Math.PI / 2 + look.x + (u ? u.x : AHEAD()), 0, 'YXZ'); world.cab.g.visible = false; camera.updateProjectionMatrix(); return;
  }
  if (cab) { const g = world.cab.g; world.cab.fit(camera, pane.w, innerHeight); camera.position.set(-1.05, 2.16, 0).applyEuler(g.rotation).add(g.position); camera.position.y += Math.sin(s * 1.9) * .004 * Math.min(1, G.m.v / 8); camera.rotation.set(look.y - .035 + g.rotation.z, g.rotation.y - Math.PI / 2 + look.x, 0, 'YXZ'); }
  else { // da fuori e dall'alto si gira attorno al tram, senza mai entrare nei palazzi
    const hi = view !== 'inseguimento', c = r.at(s - 16), b = r.at(s - (hi ? 62 : 47)), y0 = hump(s - 16) + (hi ? 2 : 3.6), dritto = Math.atan2(c.n - b.n, c.e - b.e), y1 = Math.max(1.5, 6.5 * (1 - look.y * 1.2)) + hump(s - 16); out.at = [c.e, c.n];
    if (!hi) look.x = world.roofs.turn(c.e, c.n, y1, dritto, look.x); const to = dritto + look.x;
    if (out.view !== view || Math.abs(s - out.s) > 30) { out.h = to; out.R = 30; world.roofs.tilt = null; } Object.assign(out, { view, s }); out.h += Math.atan2(Math.sin(to - out.h), Math.cos(to - out.h)) * (1 - Math.exp(-camDt * 9)); const h = out.h, end = h + 3 * Math.atan2(Math.sin(to - h), Math.cos(to - h)); // end: dove si sarà fra poco, per muoversi in anticipo
    let d, y; if (hi) { const p = world.roofs.above(c.e, c.n, y0, h, end, 60, Math.max(.24, .64 - look.y * .75), camDt); d = 60 * Math.cos(p); y = y0 + 60 * Math.sin(p); camera.near = 1; }
    else { y = y1; const k = world.roofs.arm(c.e, c.n, y, h, end, 30); out.R += (k - out.R) * (1 - Math.exp(-camDt * (k < out.R ? 12 : 2.5))); d = out.R = Math.min(out.R, world.roofs.arm(c.e, c.n, y, h, h, 30)); camera.near = .3; }
    camera.position.set(c.e - Math.cos(h) * d, y, -(c.n - Math.sin(h) * d)); camera.lookAt(c.e, y0, -c.n);
  }
  camera.updateProjectionMatrix();
}
let cullN = 0;
function cull() { if (cullN++ % 15) return; for (const m of signMeshes) m.visible = !world.rich.hides(m) && m.position.distanceToSquared(camera.position) < 19600; }
function shadows() { cull(); const p = camera.position, d = new THREE.Vector3(); camera.getWorldDirection(d); d.y = 0; d.normalize(); const c = out.at ? new THREE.Vector3(out.at[0], 0, -out.at[1]) /* girando attorno al tram le ombre restano ferme */ : p.clone().addScaledVector(d, 62); c.y = 0; const step = 190 / sunL.shadow.mapSize.x * 8; c.x = Math.round(c.x / step) * step; c.z = Math.round(c.z / step) * step; sunL.target.position.copy(c); sunL.position.copy(c).addScaledVector(world.sun, 260); sunL.target.updateMatrixWorld(); lampL.position.copy(p).addScaledVector(d, 12); lampL.position.y += 4; renderer.shadowMap.needsUpdate = true; }

// ------------------------------------------------------------ l'umarell
// Costruito la prima volta che lo si sceglie. I due tram della scena passano a turno, uno per binario; non c'è niente da guidare.
const uma = () => world.uma ??= new Umarell(scene, world);
function watch(dt) {
  const u = uma(), night = uniforms.uNight.value; if (!paused) { u.update(dt, { kind: world.kind, night }); world.tram.place(world.route, u.way ? 60 : u.s); world.other.place(world.back, u.way ? u.s : 60, 1, () => 0); world.tram.visible = !u.way; world.other.visible = !!u.way; sound.update(u.v, 0, u.loud > .6 ? u.path.curvature(u.s - 17) * 18 : 0, u.loud); }
  $('andoma').hidden = !u.asking || paused; const L = u.line, box = $('dice'); if (box.hidden !== !L || L && box.was !== L) { box.was = L; box.hidden = !L; if (L) { say(L); } }
}
let dialect = false; // in che lingua parlano: la propria o il bolognese
function say(L) { // una riga sola: in italiano la versione alla bolognese, in inglese la traduzione, e a richiesta il dialetto
  const it = lang() === 'it', b = $('battuta'), p = $('parlata'); p.textContent = dialect ? T('In italiano') : T('In dialetto'); $('si').textContent = dialect ? 'Sé, andän' : T('Sì, andiamo'); $('no').textContent = dialect ? 'Nå, a stän qué' : T('No, stiamo qui'); if (!L) return; b.textContent = dialect ? L.dia : it ? L.pop : T(L.it); b.lang = dialect ? 'egl' : lang();
}
function bubble() { // il fumetto sta sopra chi parla; se è fuori vista scende in basso, senza punta
  const u = uma(), box = $('dice'); if (!u.line || box.hidden) return; const at = u.mouth(camera), w = box.offsetWidth, h = box.offsetHeight, m = 10; box.classList.toggle('lontano', !at);
  const x = at ? at[0] * innerWidth : innerWidth / 2, left = Math.max(m, Math.min(innerWidth - w - m, x - w / 2)), top = at ? Math.max(64, at[1] * innerHeight - h - 14) : innerHeight - h - 24; box.style.transform = `translate(${left}px,${top}px)`; box.style.setProperty('--punta', Math.max(18, Math.min(w - 18, x - left)) + 'px');
}

// ------------------------------------------------------------ vista laterale
// Si accende dal menu e ha uno spazio suo: in orizzontale una colonna a sinistra, in verticale una fascia sopra i comandi.
const side = { cam: new THREE.PerspectiveCamera(60, 1, .1, 6000), rt: null, on: false, n: 0, every: low ? 2 : 1, box: null, k: 1 }, flat = { s: new THREE.Scene(), c: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), m: new THREE.MeshBasicMaterial({ depthTest: false }) }; flat.s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), flat.m));
const HEAD = 30, near = () => { const st = G && world.stops[G.i]; return st && (G.open || Math.abs(st.s + HALF - G.m.s) < 42); };
function layout() { // decide dove vanno strada e vista laterale
  const wide = innerWidth > innerHeight * 1.15, on = mode === 'game' && view === 'cabina' && both; if (on === side.on && (!on || (side.wide === wide && side.box))) return;
  side.on = on; side.wide = wide; side.box = null; $('sidebox').hidden = !on; $('hud').classList.toggle('side', on && wide); pane.x = 0; pane.w = innerWidth;
  if (on) {
    const W = Math.round(wide ? Math.min(innerWidth * .28, 400) : innerWidth), H = wide ? innerHeight : Math.round(Math.min(innerHeight * .27, 230)), solo = wide && innerWidth - W >= 450, top = wide ? 0 : innerHeight - deskH - 14 - H, g = 8;
    if (wide) { pane.x = W; pane.w = innerWidth - W; } $('hud').style.setProperty('--sw', W + 'px'); $('hud').classList.toggle('largo', solo); Object.assign($('sidebox').style, { left: '0', top: top + 'px', width: W + 'px', height: H + 'px' });
    const w = W - g * 2, h = (wide ? innerHeight - (solo ? g : deskH + 16) : H - g) - HEAD; side.box = [g, top + HEAD, w, h]; const r = Math.min(ratio, 1.5); side.rt?.dispose(); side.rt = new THREE.WebGLRenderTarget(w * r, h * r, { type: THREE.HalfFloatType, stencilBuffer: true, samples: low ? 0 : 4 }); flat.m.map = side.rt.texture; flat.m.needsUpdate = true; side.cam.aspect = w / h; side.cam.fov = h > w * 1.2 ? 74 : 60; side.cam.updateProjectionMatrix(); side.n = 0;
  }
  camera.aspect = pane.w / innerHeight;
}
function sideView() {
  if (!side.on) return; const st = world.stops[G.i], at = near();
  if (side.n++ % side.every === 0) {
    const g = world.cab.g, said = G.poi ? G.pois[G.poi - 1][2] : ''; side.k = at ? st.side || -1 : (said.startsWith('A destra') ? -1 : 1) * world.dir; const k = side.k, c = side.cam, back = at && G.m.v < 6;
    c.position.set(back ? .3 : -1, back ? 2.3 : 2.1, -k * (back ? 2.05 : 1.35)).applyEuler(g.rotation).add(g.position); c.rotation.set(back ? -.1 : .2, g.rotation.y - Math.PI / 2 + k * (back ? 3.0 : 1.2), 0, 'YXZ'); $('sidelab').textContent = T((back ? 'Porte, ' : 'Finestrino, ') + (k > 0 ? 'lato sinistro' : 'lato destro'));
    g.visible = false; world.tram.s[0].visible = back; renderer.setRenderTarget(side.rt); renderer.render(scene, c); renderer.setRenderTarget(null); g.visible = true; world.tram.s[0].visible = false;
  }
  const [x, y, w, h] = side.box; renderer.autoClear = false; renderer.setScissorTest(true); renderer.setScissor(x, innerHeight - y - h, w, h); renderer.setViewport(x, innerHeight - y - h, w, h); renderer.render(flat.s, flat.c); renderer.setScissorTest(false); renderer.autoClear = true;
}

// ------------------------------------------------------------ ciclo
const ahead = new THREE.Vector3(); let warm = 0, acc = 0, frames = 0, slow = 0, otherS = null, fn = 0;
function frame(t) {
  const raw = (t - last) / 1000 || 0; last = t; if (!document.hidden) step(Math.min(.1, raw), t, raw); requestAnimationFrame(frame);
}
function step(dt, t, raw = dt) {
  if (mode === 'title' && warm++ > 2) return; // dietro il sipario la città aspetta ferma: basta averla disegnata una volta
  if (mode === 'game' && !paused) { simulate(dt); } if (mode === 'finale') flyT += dt; if (mode === 'umarell') watch(dt);
  const s = G ? G.m.s : mode === 'umarell' ? uma().s0 : -999, rs = G ? onRoute(s) : s, fore = !G || world.dir > 0, span = fore ? rs : rs - 29; if (G) world.line.update(rs); const mid = !G || (rs > -900 && rs < 4200); world.core.visible = mid; if (mid) world.traffic.update(dt, span, LENGTH); world.line.traffic(dt, span, LENGTH); world.people.update(dt, camera.position, side.on ? null : camera.getWorldDirection(ahead)); world.rain.update(dt);
  // il tram che arriva in senso opposto riparte sempre davanti a noi, sul binario che non usiamo
  if (mode !== 'umarell') { const own = world.route.at(G ? rs : 2900), rail = fore ? world.back : world.route, at = fore ? rail.locate(own.e, own.n).s : rs; otherS = (otherS ?? at - 300) + dt * 7.5; if (otherS > Math.min(at + 160, rail.length - 40) || otherS < at - 1200) otherS = Math.max(60, at - 850); world.other.place(rail, otherS, 1, x => { const p = rail.at(x); return groundAt(world.route, p.e, p.n); }); }
  if (G) { world.tram.place(world.path, s); world.cab.place(world.path, s); world.tram.doors(G.open || G.done ? world.stops[G.i]?.side || -1 : 0); sound.update(mode === 'game' ? G.m.v : 0, G.m.a, world.path.curvature(s) * 18); if (mode === 'game') { hud(raw); if (G.guide && !paused) guideStep(dt); } }
  layout(); camDt = raw; placeCamera(t); if (!out.at) out.view = ''; world.sky.follow(camera.position); if (!low || fn++ % 2 === 0) shadows(); if (mode === 'umarell') bubble(); world.rich.frame(camera, [world.cab.g, world.rain.mesh]); renderer.setViewport(pane.x, 0, pane.w, innerHeight); renderer.render(scene, camera); sideView();
  // se il dispositivo fatica si abbassa la risoluzione, poi si tolgono le ombre
  acc += dt; frames++; if (acc > 2) { const fps = frames / acc; acc = 0; frames = 0; if (fps < 26 && !fixed) { if (world.rich.on && world.rich.fx) world.rich.fx = false; else if (ratio > .8) { ratio = Math.max(.8, ratio * .8); resize(); world.people.slim(); } else { side.every = 3; if (++slow === 3) sunL.castShadow = false; } } }
}
let paused = false, fixed = false;
function resize() { side.box = null; renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); pane.x = 0; pane.w = innerWidth; side.on = false; $('sidebox').hidden = true; $('hud').classList.remove('side', 'largo'); camera.aspect = innerWidth / innerHeight; if (!$('hud').hidden) deskH = G?.ride ? 60 : $('desk').offsetHeight; camera.updateProjectionMatrix(); }

// ------------------------------------------------------------ comandi
let closeMenu = () => { }, umarell = () => { };
function bind() {
  const manual = () => { if (G?.auto) { G.auto = false; $('auto').setAttribute('aria-pressed', false); message('Ora guidi tu', 1.5); } };
  const L = $('lev'), drag = e => { const b = L.querySelector('.slot').getBoundingClientRect(), f = Math.max(0, Math.min(1, (e.clientY - b.top) / b.height)); manual(); setNotch(Math.round(NOTCH_MAX - f * (NOTCH_MAX - NOTCH_MIN))); };
  L.addEventListener('pointerdown', e => { L.setPointerCapture(e.pointerId); drag(e); }); L.addEventListener('pointermove', e => { if (L.hasPointerCapture(e.pointerId)) drag(e); });
  let p = null, tap = null; canvas.addEventListener('pointerdown', e => { p = [e.clientX, e.clientY]; tap = [...p]; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener('pointermove', e => { if (!p) return; G?.guide?.pause(); const giro = mode === 'umarell' ? 3.3 : view === 'cabina' ? 1.5 : 2.6; /* dalla cabina non ci si volta verso le casse dietro */ look.x = Math.max(-giro, Math.min(giro, look.x + (e.clientX - p[0]) * .004)); look.y = Math.max(-.6, Math.min(.8, look.y + (e.clientY - p[1]) * .003)); p = [e.clientX, e.clientY]; }); const up = () => { p = null; }; canvas.addEventListener('pointerup', e => { if (mode === 'umarell' && !paused && tap && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 8) uma().skip(); up(); }); canvas.addEventListener('pointercancel', up); canvas.addEventListener('dblclick', () => { look = { x: 0, y: 0 }; });
  const muteLabel = () => { $('mute').textContent = T(sound.muted ? 'Accendi l’audio' : 'Togli l’audio'); }, other = () => { $('lingua').lang = lang() === 'it' ? 'en' : 'it'; $('lingua').textContent = lang() === 'it' ? 'English' : 'Italiano'; }; other();
  $('lingua').onclick = () => { setLang(lang() === 'it' ? 'en' : 'it'); other(); muteLabel(); richLabel(); nowText(); if (world.uma) say(world.uma.line); $('poi').classList.remove('on'); shown = null; msgT = .001; };
  const act = { doors: toggleDoors, bell: ring, cam: () => { const k = VIEWS[(VIEWS.indexOf(both ? VIEWS[1] : view) + 1) % VIEWS.length]; both = k === VIEWS[1]; view = both ? VIEWS[0] : k; look = { x: 0, y: 0 }; message(T('Vista: {0}', T(k)), 1.5); }, auto: () => { G.auto = !G.auto; $('auto').setAttribute('aria-pressed', G.auto); message(G.auto ? 'Guida automatica' : 'Ora guidi tu', 2); }, mute: () => { sound.muted = !sound.muted; muteLabel(); } }; for (const k in act) $(k).addEventListener('click', e => { act[k](); if (e.detail) e.currentTarget.blur(); }); // senza fuoco sul pulsante lo spazio resta il freno di emergenza
  document.addEventListener('visibilitychange', () => { sound.c?.[document.hidden ? 'suspend' : 'resume'](); }); // silenzio mentre si legge un'altra pagina
  addEventListener('keydown', e => { if (mode !== 'game') return; const k = e.key.toLowerCase(), m = G.m; if (G.ride) { if (k === 'm') act.mute(); else if (k === 'v') sitAt({ sx: 'dx', dx: 'fuori', fuori: 'alto', alto: 'sx' }[seat]); return; } if (['arrowup', 'w'].includes(k)) { manual(); setNotch(m.notch + 1); } else if (['arrowdown', 's'].includes(k)) { manual(); setNotch(m.notch - 1); } else if (k === ' ') { if (e.target.tagName === 'BUTTON') return; manual(); setNotch(-5); } else if (k === 'p') act.doors(); else if (k === 'b') act.bell(); else if (k === 'v') act.cam(); else if (k === 'a') act.auto(); else if (k === 'm') act.mute(); else return; e.preventDefault(); });
  const sitAt = v => { seat = v; view = { fuori: 'inseguimento', alto: 'dall’alto' }[v] || 'posto'; // le viste esterne sono solo di chi viaggia
    look = { x: 0, y: 0 }; const u = G?.guide; if (u && view === 'posto') { u.k = seatK = v === 'sx' ? 1 : -1; u.x = u.k * AHEAD(); u.y = .07; u.lean = u.k; u.pause(); } markSeat(); }; for (const b of $('seats').querySelectorAll('[data-seat]')) b.addEventListener('click', () => sitAt(b.dataset.seat));
  const go = (auto, ride = false) => { if (busy) return; sound.start(); $('start').hidden = true; curtain(async () => { const at = { indipendenza: 1962, stalingrado: 290, fiera: -1509, sanfelice: 4405 }[picked('from')]; if (world.line.wanted(at).some(t => !world.line.live.get(t.k)?.fur)) await world.line.ready(at); world.tram.visible = true; otherS = null; if (time === 'ora') setTime(time); mode = 'game'; view = ride ? 'posto' : 'cabina'; look = { x: 0, y: 0 }; if (ride) sitAt('sx'); $('desk').hidden = ride; $('seats').hidden = !ride; $('end').hidden = true; $('hud').hidden = false; closeMenu(); both = false; newGame(auto, ride); $('cam').hidden = $('auto').hidden = ride; resize(); }); };
  $('drive').onclick = () => go(false); $('sit').onclick = () => go(true, true); $('off').onclick = $('again').onclick = async () => { if (busy) return; closeMenu(); $('premio').hidden = true; await curtain(() => { nowText(); fetchWeather(); $('hud').hidden = true; if (mode === 'umarell') { uma().stop(); $('dice').hidden = $('andoma').hidden = $('parlata').hidden = true; $('hud').classList.remove('umarell'); world.other.visible = true; } mode = 'title'; G = null; world.cab.g.visible = false; world.tram.visible = false; $('end').hidden = true; sound.update(0, 0, 0); }, true); $('start').hidden = false; };
  umarell = () => { // l'umarell non ha comandi: solo il Menu
    if (busy) return; sound.start(); $('start').hidden = true; return curtain(() => { if (time === 'ora') setTime(time); G = null; otherS = null; mode = 'umarell'; look = { x: 0, y: 0 }; both = false; $('end').hidden = true; $('hud').hidden = false; $('hud').classList.add('umarell'); $('poi').classList.remove('on'); $('desk').hidden = true; $('seats').hidden = true; closeMenu(); world.cab.g.visible = false; world.tram.inside(false); world.tram.visible = true; world.tram.doors(0); uma().start(); say(); $('parlata').hidden = false; resize(); });
  };
  const ask = () => { if (busy) return; if (known()) return umarell(); $('chiave').value = ''; $('sbagliata').textContent = ''; $('parola').hidden = false; $('chiave').focus(); }, leave = () => { $('parola').hidden = true; };
  $('preso').onclick = () => { $('premio').hidden = true; };
  $('uma').onclick = ask; $('lascia').onclick = leave; $('parola').onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') leave(); }; $('parola').onkeyup = e => e.stopPropagation();
  $('parola').onsubmit = e => { e.preventDefault(); if (!same($('chiave').value)) { $('sbagliata').textContent = T('Mo no! Riprova.'); $('chiave').select(); return; } unlock(); $('chiave').blur(); leave(); umarell(); };
  $('parlata').onclick = () => { dialect = !dialect; say(uma().line); };
  $('no').onclick = () => uma().answer(false);
  $('si').onclick = () => { const u = uma(); if (busy || !u.asking) return; const to = u.after; u.answer(true); $('andoma').hidden = true; curtain(() => { if (mode !== 'umarell') return; look = { x: 0, y: 0 }; u.go(to); }); };
  sipario.buttons([$('drive'), $('sit'), $('uma')]);
  $('apri').onclick = async () => { if (busy) return; busy = true; sound.start(); sound.bell(); $('apri').hidden = true; await sipario.slide(1, 1.1); $('palco').hidden = false; busy = false; };
  $('look').onclick = () => { $('end').hidden = true; if (flyT > 50) flyT = 9; };
  const menu = on => { $('menu').hidden = !on; paused = on; $('menub').setAttribute('aria-expanded', on); $('cam').hidden = $('auto').hidden = !G || G.ride; if (on) sound.update(0, 0, 0); }; closeMenu = () => menu(false);
  $('menub').onclick = () => menu($('menu').hidden); $('resume').onclick = closeMenu; $('cam').addEventListener('click', closeMenu); $('auto').addEventListener('click', closeMenu); $('rich').onclick = () => setRich(!world.rich.on); canvas.addEventListener('pointerdown', () => { if (!$('menu').hidden) closeMenu(); }); addEventListener('resize', resize);
  // da Porta San Felice si va solo verso Borgo Panigale
  if (WHOLE) $('from').addEventListener('change', e => { const only = e.target.value === 'sanfelice', n = document.querySelector('[name=to][value=nettuno]'); n.disabled = only; if (only) document.querySelector('[name=to][value=lepido]').checked = true; });
}

const saved = v => { try { if (v) localStorage.setItem('dettagli', v); v = localStorage.getItem('dettagli'); return v === 'si' || v === 'no' ? v : null; } catch { return null; } };
async function setRich(on) { // dal menu: la prima volta costruisce, poi è immediato
  const b = $('rich'); b.disabled = true; b.textContent = T('Preparo…'); await tick();
  try { await world.rich.set(on); saved(on ? 'si' : 'no'); setTime(time); } catch (e) { console.warn('dettagli', e); saved('no'); } b.disabled = false; richLabel(); resize();
}
const richLabel = () => { $('rich').textContent = T(world.rich.on ? 'Togli insegne e vetrine' : 'Mostra insegne e vetrine'); };

async function boot() {
  const data = await loadAll(), route = new Path(data.linea.route, data.linea.s0), back = new Path(data.linea.back), core = new THREE.Group(), prog = async v => { sipario.load = v; await tick(); };
  BRIDGE.s = route.locate(256, 1302).s; document.fonts?.load && await Promise.race([document.fonts.load('600 40px "Barlow Condensed"').catch(() => { }), new Promise(r => setTimeout(r, 2500))]);
  await prog(54); const M = makeMaterials(); await prog(62);
  const SAY = { 'Matteotti · Stazione AV': 'Matteotti, stazione alta velocità', 'Indipendenza · 8 Agosto': 'Indipendenza, otto agosto', 'Piazza Maggiore · San Pietro': 'Piazza Maggiore, San Pietro' };
  const real = data.linea.stops.map(s => ({ ...s, say: SAY[s.name] || s.name.replace(' · ', ', ') })), inner = real.filter(s => s.s > 0 && s.s < data.route.end), piazza = { name: 'Piazza del Nettuno', say: 'Piazza del Nettuno, capolinea', s: data.route.end - HALF, end: true }; scene.add(core);
  world = { route, back, core, real, piazza, stops: real, mouth: { name: 'Via dell’Indipendenza', say: 'Via dell’Indipendenza', s: 1962 - HALF }, end: data.route.end, lim: limits(route), dir: 1, path: route }; world.limB = limits(back, s => onRoute(s, back)); world.sky = buildSky(scene); world.roofs = new Roofs();
  const gr = buildGround(scene, data, route, back); scene.add(gr.side.mesh(M.brick)); await prog(70);
  const city = buildCity(core, data, route, M); await prog(82); city.flush(); await prog(86); world.roofs.add(data.buildings); world.roofs.landmarks(data.route.landmarks); buildLandmarks(core, route, data.route.landmarks, M); await prog(90);
  // ritorno: stesse fermate sull'altro binario, le banchine stanno in stops.js; quella di 8 Agosto è già in mezzo ai due binari
  const named = n => real.find(s => s.name === n), home = (st, side, more) => ({ ...st, s: onBack(st.s), side, end: false, ...more }), bassi = named('Ugo Bassi'), duomo = { ...named('Piazza Maggiore · San Pietro'), s: 2681.5 }; // da OpenStreetMap: la banchina del ritorno è sfalsata di una sessantina di metri
  world.returns = [home(bassi, -1), home(duomo, -1), home(named('Indipendenza · 8 Agosto'), 1), home(world.mouth, -1, { end: true })];
  world.poiB = [...POI.filter(p => p[0] > 1940 && p[0] < UGO && ![2020, 2110, 2815].includes(p[0])).map(p => [Math.min(p[0] + 110, 3270), p[1], p[2]]), [3010, 'Piazza del Nettuno', 'A sinistra. Il Nettuno del Giambologna, Palazzo d’Accursio e San Petronio.']].map(([s, ...p]) => [onBack(s), ...p]).sort((a, b) => a[0] - b[0]);
  buildStops(scene, route, real, M, back); buildPlanters(core, route, back, M); buildCatenary(scene, route, back, real, route.start, inner[4].s - 22, M); buildCatenary(scene, route, back, real, 4440, route.length, M); buildOver(scene, data.linea.over, M); buildTrees(core, route, data.furniture.trees, low); world.fur = buildFurniture(core, route, data.furniture, M, lanterns, city.fronts); world.life = buildLife(core, data, route, back, city.fronts, M); await prog(95);
  world.traffic = new Traffic(core, route, data.furniture.cars); world.people = new People(scene, route, [...inner, ...facing(route, back)], low, new Marciapiedi(route, back, city.fronts, world.roofs)); world.line = new Line({ scene, route, back, M, ground: gr, list: data.linea.tratti, people: world.people, stops: real, low, dark: 0, roofs: world.roofs }); world.tram = new TramBody(scene); world.other = new TramBody(scene); world.cab = new Cab(scene); world.cab.g.visible = false; world.tram.visible = false;
  // dettagli della strada: accesi da soli sul computer, sul telefono solo se richiesti
  world.rich = new Rich({ root: scene, scene: core, renderer, route, back, M, ground: gr.mats, fronts: [...city.fronts, ...city.sides], shops: data.furniture.shops, life: world.life, sun: sunL, low, old: new Set(signMeshes.filter(m => { const s = route.locate(m.position.x, -m.position.z).s; return s > FROM && s < TO; })) });
  const wish = saved() ?? (matchMedia('(pointer:coarse)').matches ? 'no' : 'si'); if (wish === 'si') await world.rich.set(true).catch(e => console.warn('dettagli', e)); richLabel();
  world.rain = new Rain(scene, low); world.ground = gr.mats; setTime(time); bind(); nowText(); fetchWeather(); resize(); sipario.ready = true;
  if (new URLSearchParams(location.search).has('umarell')) $('uma').click();
  window.boloTram = { umarell, look(x, y) { look = { x, y }; }, world, scene, camera, renderer, step, get G() { return G; }, set view(v) { view = v; }, set both(v) { both = v; }, set paused(v) { paused = v; }, set fixed(v) { fixed = v; }, set mode(v) { mode = v; }, set flyT(v) { flyT = v; }, setTime, set sky(v) { sky = v; setTime(time); }, set wx(v) { wx = v; setTime(time); nowText(); }, sunAt, nowLight, side, ring, simulate, resize, setRatio(r) { ratio = r; resize(); } };
  if (!new URLSearchParams(location.search).has('test')) requestAnimationFrame(frame);
}
boot().catch(e => { console.error(e); sipario.fail = true; $('apri').setAttribute('aria-label', T('Non riesco a caricare la città: tocca per ricaricare')); $('apri').onclick = () => location.reload(); });
