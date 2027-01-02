// L'umarell: un pensionato bolognese fermo fra il Nettuno e i binari, che guarda passare i tram insieme agli amici.
import * as THREE from 'three';
import { Kit } from './people.js';
import { Buf, rgb } from './geo.js';
import { LENGTH } from './tram.js';

// ------------------------------------------------------------ che cosa dicono
// [chi parla, bolognese, italiano]. L'inglese sta in lang.js, con la frase italiana come chiave. Grafia e parole seguono i testi
// del Sito Bolognese (bulgnais.com). Date e fatti: README, sezione "L'umarell".
// Ogni battuta: chi parla, bolognese, italiano (è anche la chiave dell'inglese), italiano alla bolognese
const TALK = { // discorsi fra un tram e l'altro: girano in ordine, così la storia si sente tutta
  storia: [
    [[1, 'A Bulåggna i tranvâi ai êren bèle!', 'A Bologna i tram c’erano già!', 'A Bologna i tranvài c’erano bèle, ve’!'], [0, 'Mo sé! Dal 1880, coi cavâl.', 'Ma sì! Nel 1880, con i cavalli.', 'Mo sì! Nel 1880, coi cavalli.'], [1, 'I andèven dala Staziån al Żigànt. Pròpi qué!', 'Andavano dalla stazione al Nettuno. Proprio qui!', 'Andavan dalla stazione al Gigante. Propri qua!']],
    [[0, 'Coi T-Days qué as andèva såul a pî.', 'Con i T-Days qui si andava solo a piedi.', 'Coi T-Days qua ci si andava solo a piedi.'],
      [1, 'Mo prémma ai êren äl mâchin. E che fómm!', 'Ma prima c’erano le macchine. E che fumo!', 'Mo prima c’era pieno di macchine. E che fumo!'],
      [2, 'E prémma anc ai êren i tranvâi, só e żå par Galîra Nôva.', 'E prima ancora c’erano i tram, su e giù per via Indipendenza.', 'E prima ancora c’erano i tranvài, su e giù per l’Indipendenza.'],
      [0, 'A m i arcôrd anca mé: ai êra un cínno.', 'Me li ricordo anch’io: ero un bambino.', 'A me mi ricordo anch’io: ero un cinno.'],
      [1, 'E mé a m arcôrd quand i an avêrt la strè, dal 1888!', 'E io mi ricordo quando hanno aperto la strada, nel 1888!', 'E io mi ricordo quando han aperto la strada, nel 1888!'],
      [2, 'Dal 1888? Mo s’t an êr gnanc nèd!', 'Nel 1888? Ma se non eri neanche nato!', 'Nel 1888? Mo se non eri gnanca nato!'],
      [0, 'Mo va bän a caghèr!', 'Ma va’ a cagare!', 'Mo va’ ben a cagare!']],
    [[2, 'Mé i binèri ai arêv méss pió in là.', 'Io i binari li avrei messi più in là.', 'Io i binari ce li avrei messi più in là.']],
    [[0, 'Dåpp, dal 1904, i én dvintè elètric.', 'Dopo, nel 1904, sono diventati elettrici.', 'Dopo, nel 1904, son diventati elettrici.'], [2, 'E i êren vîrd!', 'Ed erano verdi!', 'E eran verdi!']],
    [[1, 'Mé ai ò vésst tótt i lavurîr, dal prémm dé.', 'Io ho visto tutti i lavori, dal primo giorno.', 'Io li ho visti tutti, i lavori, dal primo dì.'], [2, 'E adès ch’i an finé, cs’avaggna da guardèr?', 'E adesso che hanno finito, che cosa guardiamo?', 'E adesso che han finito, cosa c’è da guardare?'], [1, 'I tranvâi!', 'I tram!', 'I tranvài!']],
    [[0, 'L ûltum viâż l é stè dal 1963.', 'L’ultimo viaggio è stato nel 1963.', 'L’ultimo viaggio l’han fatto nel 1963.'], [1, 'L andèva a San Rafèl. Ai êra anc al séndic Dozza.', 'Andava a San Ruffillo. C’era anche il sindaco Dozza.', 'Andava a San Ruffillo. C’era anche il sindaco Dozza.'], [0, 'E mé ai êra un cínno.', 'E io ero un bambino.', 'E io ero un cinno.']],
    [[2, 'Pò i an cavè vî i binèri.', 'Poi hanno tolto i binari.', 'Poi i binari li han cavati via.'], [1, 'E adès i i an turnè a métter!', 'E adesso li hanno rimessi!', 'E adesso li han tornati a mettere!'], [2, 'L êra méi tgnîr quî ch’ai êren.', 'Era meglio tenere quelli che c’erano.', 'Era mei tenere quelli che c’erano.']],
    [[0, 'Ai ò asptè al tranvâi pió ed 60 ân.', 'Ho aspettato il tram più di 60 anni.', 'È più di 60 anni che aspetto il tranvài.'], [2, 'Al srà in ritèrd.', 'Sarà in ritardo.', 'Sarà in ritardo.']],
    [[1, 'Al Żigànt al i à vésst tótt.', 'Il Gigante li ha visti tutti.', 'Il Gigante li ha visti tutti, lui.'], [0, 'Anc quî coi cavâl.', 'Anche quelli con i cavalli.', 'Anche quelli coi cavalli.']],
  ],
  indipendenza: [[[0, 'Ècco, l arîva!', 'Ecco, arriva!', 'Ecco che arriva!'], [1, 'Al vén da Galîra Nôva, pian pianén.', 'Viene da via Indipendenza, pian pianino.', 'Vien giù dall’Indipendenza, pian pianino.']], [[1, 'Ècco, l arîva!', 'Ecco, arriva!', 'Ecco che arriva!'], [2, 'Fèv pió in là, ch’al pâsa!', 'Fatevi più in là, che passa!', 'Fatevi più in là, che passa!']]],
  bassi: [[[2, 'Ai n é un èter!', 'Ce n’è un altro!', 'Ce n’è un altro!'], [0, 'Al vén da Ûgo Bâsi.', 'Viene da via Ugo Bassi.', 'Vien da Ugo Bassi.']]],
  passa: [[[1, 'Guèrda cum l é lóng!', 'Guarda com’è lungo!', 'Guarda mo’ com’è lungo!']], [[0, 'E i fîl, in duv èni?', 'E i fili, dove sono?', 'E i fili, dove sono?'], [1, 'Qué al và sänza fîl.', 'Qui va senza fili.', 'Qua va senza fili.']], [[2, 'An fà gnanc armåur.', 'Non fa neanche rumore.', 'Non fa gnanca rumore.']], [[0, 'Mo che bèl!', 'Ma che bello!', 'Mo che bello!']]],
  pioggia: [[[2, 'Al piôv, mo mé a stâg qué.', 'Piove, ma io sto qui.', 'Piove, mo io sto qua.']]], neve: [[[2, 'Ai é la naiv, e ló al và l istàss.', 'C’è la neve, e lui va lo stesso.', 'C’è la neve, e lui va lo stesso.']]], nebbia: [[[2, 'Con sta nabbia an s vadd gnínta.', 'Con questa nebbia non si vede niente.', 'Con sta nebbia non si vede un tubo.']]],
  notte: [[[0, 'L é tèrd. Un èter e pò a vâg a cà.', 'È tardi. Un altro e poi vado a casa.', 'È tardi. Un altro e poi vado a casa.']]],
};

// ------------------------------------------------------------ le figure
// Guardano verso +x, mani dietro la schiena. Testa e braccio destro sono a parte: la testa segue il tram, il braccio indica.
const LOOKS = [ // e, n: posto in piazza
  { e: -.35, n: 57.2, h: .97, coat: '#8a7b66', leg: '#3c3a38', skin: '#dca88c', hair: '#dcd8d0', hat: 'coppola', hatc: '#5a5347', glasses: true },
  { e: .6, n: 58, h: .93, coat: '#3a424d', leg: '#57534b', skin: '#e2b196', hair: '#c9c5bd', hat: 'cappello', hatc: '#3a3532', baffi: true },
  { e: 1.75, n: 57.4, h: 1, coat: '#5c5f4e', leg: '#2e3440', skin: '#d8a283', hair: '#eeeae2', hat: null, glasses: true, pancia: 1.14 },
  { e: 2.75, n: 58.1, h: .95, coat: '#6b4540', leg: '#45403a', skin: '#e0ad90', hair: '#b9b4ab', hat: 'coppola', hatc: '#6f6a60', umb: true },
];
const V = (...a) => new THREE.Vector3(...a), UP = V(0, 1, 0), WHITE = [1, 1, 1];
function limb(K, a, b, r0, r1, col) { const A = V(...a), D = V(...b).sub(A), L = D.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, D.normalize())); K.add(new THREE.CylinderGeometry(r1, r0, L, 10), col, { at: A.addScaledVector(D, L / 2).toArray(), rot: [e.x, e.y, e.z] }); for (const [p, r] of [[a, r0], [b, r1]]) K.add(new THREE.SphereGeometry(r, 10, 7), col, { at: p }); }
const turn = (pts, seg = 18) => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), seg), ball = new THREE.SphereGeometry(1, 16, 12);

function figure(t, mat) {
  const g = new THREE.Group(), K = new Kit(), dark = rgb(t.coat, .62), P = t.pancia || 1;
  // giaccone dritto, un po' curvo in avanti
  K.add(turn([[.01, .68], [.205, .68], [.215, .76], [.208 * P, .96], [.2 * P, 1.1], [.208, 1.24], [.198, 1.35], [.13, 1.43], [.07, 1.47]]), t.coat, { k: [.72 * P, 1, 1], rot: [0, 0, -.05], at: [-.035, 0, 0] });
  for (const s of [-1, 1]) { K.add(ball, t.coat, { at: [.02, 1.35, s * .17], k: [.085, .085, .08] }); K.add(new THREE.BoxGeometry(.012, .1, .1), dark, { at: [.13 * P, .86, s * .1], rot: [0, -s * .5, -.05] }); }
  K.add(new THREE.BoxGeometry(.008, .7, .012), dark, { at: [.152 * P, 1.02, 0], rot: [0, 0, .05] }); K.add(new THREE.TorusGeometry(.078, .026, 7, 16), dark, { at: [.03, 1.46, 0], rot: [Math.PI / 2, 0, 0] }); K.add(new THREE.BoxGeometry(.008, .24, .006), dark, { at: [-.19, .8, 0], rot: [0, 0, -.05] }); // abbottonatura, collo, spacco
  K.add(new THREE.CylinderGeometry(.05, .056, .1, 10), t.skin, { at: [.035, 1.49, 0] });
  for (const s of [-1, 1]) { // calzoni larghi e scarpe comode
    limb(K, [-.02, .74, s * .085], [.0, .42, s * .1], .1, .078, t.leg); limb(K, [0, .42, s * .1], [-.01, .1, s * .105], .078, .066, t.leg); K.add(ball, '#2b211b', { at: [.045, .055, s * .11], k: [.14, .05, .055] }); K.add(new THREE.BoxGeometry(.26, .025, .1), '#14110f', { at: [.045, .013, s * .11] });
  }
  const arm = (K, s, o = [0, 0, 0]) => { const q = p => p.map((v, i) => v - o[i]); limb(K, q([.01, 1.34, s * .205]), q([-.13, 1.08, s * .25]), .058, .052, t.coat); limb(K, q([-.13, 1.08, s * .25]), q([-.2, .94, s * .06]), .05, .042, t.coat); K.add(ball, t.skin, { at: q([-.215, .92, s * .015]), k: [.034, .045, .05] }); };
  arm(K, -1);
  const body = new THREE.Mesh(K.geometry(), mat); g.add(body);
  const A = new Kit(), O = [.01, 1.34, .205]; arm(A, 1, O); const back = new THREE.Mesh(A.geometry(), mat); back.position.set(...O); g.add(back); // z positiva è la destra di chi guarda verso +x
  const I = new Kit(); limb(I, [0, 0, 0], [.24, -.1, .02], .058, .05, t.coat); limb(I, [.24, -.1, .02], [.48, .03, -.01], .048, .04, t.coat); I.add(ball, t.skin, { at: [.545, .06, -.01], k: [.05, .035, .034] }); limb(I, [.57, .068, -.01], [.66, .095, -.01], .012, .01, t.skin); const point = new THREE.Mesh(I.geometry(), mat); point.position.set(...O); point.visible = false; g.add(point);
  const H = new Kit(); // testa, con il perno alla base del collo
  H.add(ball, t.skin, { at: [.02, .135, 0], k: [.1, .122, .085] }); H.add(ball, t.skin, { at: [.05, .06, 0], k: [.062, .05, .056] }); H.add(ball, t.skin, { at: [.125, .118, 0], k: [.03, .026, .018] }); H.add(ball, t.hair, { at: [-.022, .125, 0], k: [.088, .088, .091] });
  for (const s of [-1, 1]) { H.add(ball, t.skin, { at: [.01, .125, s * .088], k: [.02, .036, .012] }); H.add(ball, '#2a221d', { at: [.109, .148, s * .035], k: [.007, .009, .011] }); H.add(new THREE.BoxGeometry(.016, .012, .042), t.hair, { at: [.112, .174, s * .036] }); if (t.glasses) { H.add(new THREE.TorusGeometry(.025, .004, 6, 14), '#2b2320', { at: [.127, .146, s * .036], rot: [0, Math.PI / 2, 0] }); H.add(new THREE.BoxGeometry(.12, .006, .005), '#2b2320', { at: [.068, .15, s * .083] }); } }
  H.add(new THREE.BoxGeometry(.008, .008, .044), '#8f4d42', { at: [.11, .07, 0] }); if (t.baffi) H.add(ball, t.hair, { at: [.115, .088, 0], k: [.02, .013, .042] });
  if (t.hat === 'coppola') { H.add(new THREE.SphereGeometry(1, 18, 8, 0, 6.3, 0, 1.65), t.hatc, { at: [.008, .185, 0], k: [.132, .07, .115], rot: [0, 0, -.08] }); H.add(new THREE.CylinderGeometry(.075, .075, .012, 14), t.hatc, { at: [.105, .178, 0], rot: [0, 0, -.2] }); }
  if (t.hat === 'cappello') { H.add(new THREE.CylinderGeometry(.165, .17, .012, 22), t.hatc, { at: [.01, .192, 0], k: [1.08, 1, 1] }); H.add(new THREE.CylinderGeometry(.085, .108, .1, 18), t.hatc, { at: [.008, .245, 0], k: [1.12, 1, 1] }); H.add(new THREE.CylinderGeometry(.1085, .1105, .026, 18), '#15120f', { at: [.008, .212, 0], k: [1.12, 1, 1] }); }
  const head = new THREE.Mesh(H.geometry(), mat); head.position.set(.035, 1.5, 0); head.rotation.order = 'YXZ'; g.add(head);
  let umb = null; if (t.umb) { const U = new Buf(); U.lathe(0, 1.95, 0, [[.56, 0], [.44, .14], [.2, .25], [.01, .3]], 10, rgb('#2a3350')); U.cyl(0, 1.05, 0, .012, .012, 1.15, 6, rgb('#222')); umb = U.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide })); umb.matrixAutoUpdate = true; umb.position.set(.16, 0, -.16); g.add(umb); }
  g.traverse(o => { o.castShadow = true; o.receiveShadow = true; }); g.position.set(t.e, 0, -t.n); g.scale.setScalar(t.h); return { g, head, back, point, umb, t, yaw: 0, hand: 0 };
}

// ------------------------------------------------------------ la scena
const EYE = [.9, 52.4], NORD = Math.PI / 2 + .1, GAP = 26; // dove sta chi guarda, dove guarda a riposo, secondi fra una coda e il muso dopo
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class Umarell {
  constructor(scene, { route, back, people }) {
    this.route = route; this.back = back; this.g = new THREE.Group(); scene.add(this.g); this.on = false; this.g.visible = false; this.turnNo = {};
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86 }); this.men = LOOKS.map(t => { const f = figure(t, mat); this.g.add(f.g); return f; });
    // transenne fra loro e i binari
    const B = new Buf(), c = rgb('#a9afb2'); for (let k = -3; k < 3; k++) { const x = 1.1 + (k + .5) * 2.3, n = 59.6; for (const y of [.18, 1.06]) B.box(x, y, n, 2.16, .04, .04, 0, c); for (let j = 0; j <= 12; j++) B.box(x - 1.06 + j * 2.12 / 12, .18, n, j % 12 ? .014 : .042, .9, j % 12 ? .014 : .042, 0, c); for (const s of [-.8, .8]) { B.box(x + s, 0, n, .05, .2, .05, 0, c); B.box(x + s, 0, n, .06, .03, .62, 0, c); } }
    this.g.add(B.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4, metalness: .7 })));
    // progressive, sui due binari, dei punti più vicini a loro
    this.near = [route.locate(EYE[0], 74).s, back.locate(-4, 70).s]; for (const p of people.p) if (p.e !== undefined && Math.hypot(p.e - 1, p.n - 57) < 11) p.e -= 19; // i passanti girano al largo
  }
  start() { this.on = true; this.g.visible = true; this.t = 0; this.way = 0; this.s = this.near[0] - 120; this.v = 5; this.turnNo = {}; this.queue = []; this.line = null; this.wait = 1.5; this.told = ''; this.yaw = NORD; for (const m of this.men) { m.yaw = NORD; m.hand = 0; } }
  stop() { this.on = false; this.g.visible = false; this.line = null; }
  get s0() { return this.way ? this.near[0] + 400 : this.s; } // per il traffico: il tram sul binario d'andata
  get path() { return this.way ? this.back : this.route; }
  next(kind) { const L = TALK[kind], k = this.turnNo[kind] = ((this.turnNo[kind] ?? -1) + 1) % L.length; return L[k]; }
  get long() { return TALK.storia[((this.turnNo.storia ?? -1) + 1) % TALK.storia.length].length > 3; } // un racconto lungo non comincia con un tram in arrivo
  talk(kind) { this.queue = [...this.next(kind)]; }
  skip() { if (this.line) { this.line = null; this.wait = 0; } else this.wait = 0; } // un tocco fa andare avanti il discorso
  update(dt, { kind, night }) {
    this.t += dt; const d = this.s - this.near[this.way], past = d - LENGTH; // d: metri dal punto davanti a loro, misurati dal muso
    const want = d > -55 && past < 12 ? 3.9 : 5.5; this.v += clamp(want - this.v, -.5 * dt, .5 * dt); this.s += this.v * dt; if (past > 130 + GAP) if (this.tale && (this.queue.length || this.line)) this.s -= this.v * dt; else { // il prossimo tram aspetta che finiscano il racconto
      this.way = 1 - this.way; this.s = this.near[this.way] - 165; this.told = ''; }
    // quello che il tram sta facendo decide l'argomento: l'arrivo interrompe i ricordi solo a battuta finita
    const say = d > -75 && d < -45 ? (this.way ? 'bassi' : 'indipendenza') : d > -12 && past < 0 ? 'passa' : ''; if (say && this.told !== say) { if (this.tale && this.queue.length) this.turnNo.storia--; this.tale = false; // un ricordo interrotto si riprende da capo
       this.told = say; this.talk(say); this.wait = Math.min(this.wait, .4); }
    if (this.line) { if ((this.line.t -= dt) <= 0) { this.line = null; this.wait = this.queue.length ? .35 : 2.6; } }
    else if ((this.wait -= dt) <= 0) {
      if (!this.queue.length) { if (d > -110 && d < -45 || d > -45 && past < 0 && this.told !== 'passa' || d < 0 && this.long) { this.wait = .5; return this.pose(dt, d, past, kind); }
        const n = this.turnNo.fuori = (this.turnNo.fuori ?? 0) + 1, out = TALK[kind] ? kind : night > .7 ? 'notte' : null; this.tale = !(out && n % 4 === 2); this.talk(this.tale ? 'storia' : out); }
      const [who, dia, it, pop] = this.queue.shift(); this.line = { who, dia, it, pop, t: 2 + it.length * .062 }; this.men[who].hand = /arîva|Guèrda|pió in là|Żigànt|binèri/.test(dia) ? 1 : 0;
    }
    this.pose(dt, d, past, kind);
  }
  pose(dt, d, past, kind) { // sguardi e gesti
    const p = this.path.at(clamp(this.s - 6, 1, this.path.length)), q = this.path.at(clamp(this.s - LENGTH / 2, 1, this.path.length)), view = d > -190 && past < 45, ease = 1 - Math.exp(-dt * 2.2), T = d > 0 ? q : p; this.pos = [q.e, q.n];
    const to = view ? Math.atan2(T.n - EYE[1], T.e - EYE[0]) : NORD; this.yaw += clamp(wrap(to - this.yaw), -1, 1) * ease * .55; this.yaw = clamp(this.yaw, NORD - .2, NORD + .14);
    this.men.forEach((m, i) => {
      const L = this.line, talks = L && L.who === i, base = NORD + [.05, -.06, .16, .22][i], other = L && !talks ? this.men[L.who].t : talks ? this.men[(i + 1) % 3].t : null, close = d > -30 && past < 6; // col tram davanti si guarda il tram, se no chi parla
      const aim = other && !close ? Math.atan2(other.n - m.t.n, other.e - m.t.e) : view ? Math.atan2(T.n - m.t.n, T.e - m.t.e) : base; m.yaw += clamp(wrap(aim - m.yaw), -1, 1) * ease; m.g.rotation.y = base + Math.sin(this.t * .31 + i * 2) * .05; m.g.rotation.z = Math.sin(this.t * .5 + i * 1.7) * .008;
      m.head.rotation.set(0, clamp(wrap(m.yaw - m.g.rotation.y), -1.15, 1.15), talks ? Math.sin(this.t * 9) * .035 : Math.sin(this.t * .8 + i) * .02);
      const h = talks && m.hand; m.back.visible = !h; m.point.visible = !!h; if (h) m.point.rotation.set(0, clamp(wrap(to - m.g.rotation.y), -.6, .6), .05 + Math.sin(this.t * 5) * .05); if (m.umb) m.umb.visible = kind === 'pioggia' || kind === 'neve';
    });
  }
  // distanza del tram, per il rumore
  get loud() { return this.pos ? clamp(1.25 - Math.hypot(this.pos[0] - EYE[0], this.pos[1] - EYE[1]) / 75, 0, 1) : 0; }
  camera(cam, look) { const P = cam.aspect < 1; cam.fov = P ? 72 : 52; cam.position.set(EYE[0], 1.74 + Math.sin(this.t * .9) * .004, -EYE[1]); cam.rotation.set(look.y + (P ? .03 : .05), this.yaw - Math.PI / 2 + look.x, 0, 'YXZ'); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
  mouth(cam) { // dove sta la testa di chi parla, in frazioni di schermo; null se è fuori vista
    const m = this.men[this.line.who], v = m.head.getWorldPosition(V()); v.y += .42; v.project(cam); return v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1 ? [(v.x + 1) / 2, (1 - v.y) / 2] : null;
  }
}
