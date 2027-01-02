// La guida turistica di chi viaggia da passeggero: dove sta ogni monumento, da quando a quando lo si guarda e che cosa se ne dice.
// at: est, nord e quota del punto da guardare. span: metri prima e dopo averlo di fianco. out: lo stesso, ma all'andata. only: 1 solo all'andata, -1 solo al ritorno.
// wiki: voce italiana e, se esiste, quella inglese.
const TOUR = [
  { at: [232, 1022, 6], span: [60, 30], name: 'Scalinata del Pincio', wiki: ['Scalinata_del_Pincio_(Bologna)', 'Park_of_Montagnola,_Bologna'], when: '1893-1896, Tito Azzolini e Attilio Muggia', text: 'L’ingresso monumentale alla Montagnola, una collina artificiale nata dalle macerie del castello di Galliera.' },
  { at: [148, 822, 9], span: [55, 2], only: -1, name: 'San Benedetto', wiki: ['Chiesa_di_San_Benedetto_(Bologna)', 'San_Benedetto,_Bologna'], when: 'Facciata del 1892', text: 'La chiesa guardava su via Galliera. Quando si aprì via dell’Indipendenza la facciata fu girata verso la strada nuova.' },
  { at: [101, 596, 7], span: [50, 0], out: [46, 5], name: 'Arena del Sole', wiki: ['Arena_del_Sole'], when: '1810, facciata di Gaetano Rubbi del 1888', text: 'Nacque come teatro all’aperto. In alto si legge ancora “Luogo dato agli spettacoli diurni”.' },
  { at: [131.5, 614, 5], span: [75, 15], out: [63, -6], name: 'Giuseppe Garibaldi', wiki: ['Monumento_a_Garibaldi_(Bologna)'], when: '1900, Arnaldo Zocchi', text: 'Bronzo su granito di Baveno. Sul posto dove metterlo si discusse tanto che Alfredo Testoni ci scrisse un’operetta.' },
  { at: [27, 172, 12], span: [62, 2], only: 1, name: 'Cattedrale di San Pietro', wiki: ['Cattedrale_di_San_Pietro_(Bologna)', 'Bologna_Cathedral'], when: 'Facciata del 1743-1747, Alfonso Torreggiani', text: 'La volle papa Benedetto XIV, bolognese. Il campanile, 70 metri, ne nasconde dentro uno più antico.' },
  { at: [13, 181, 9], span: [55, 2], only: -1, name: 'Grand Hotel Majestic', wiki: ['Grand_Hotel_Majestic_già_Baglioni'], when: 'Settecento, Alfonso Torreggiani', text: 'Era il seminario voluto da papa Benedetto XIV. È un albergo dal 1912.' },
  { at: [-2, 133, 10], span: [42, 2], name: 'Palazzina Majani', wiki: ['Palazzina_Majani', 'Palazzina_Majani,_Bologna'], when: '1908, Augusto Sezanne', text: 'Liberty bolognese: qui i cioccolatieri Majani avevano il loro caffè, chiuso nel 1953.' },
  { at: [5, -4, 7], span: [25, 10], out: [62, -2], name: 'Fontana del Nettuno', wiki: ['Fontana_del_Nettuno_(Bologna)', 'Fountain_of_Neptune,_Bologna'], when: '1563-1566, Giambologna e Tommaso Laureti', text: 'Il simbolo della città. Il suo tridente ispirò il marchio Maserati. Dietro, Palazzo d’Accursio e San Petronio.' },
  { at: [-67.5, 72.6, 4], span: [45, 2], out: [50, 6], name: 'Fontana Vecchia', wiki: ['Fontana_Vecchia_(Bologna)'], when: '1565, Tommaso Laureti', text: 'Addossata al fianco di Palazzo d’Accursio, è dello stesso architetto che disegnò la fontana del Nettuno.' },
];

export const wikiOf = (t, lang) => lang === 'en' && t.wiki[1] ? 'https://en.wikipedia.org/wiki/' + encodeURI(t.wiki[1]) : 'https://it.wikipedia.org/wiki/' + encodeURI(t.wiki[0]);

// Le tappe lungo un binario, in ordine e senza sovrapposizioni. Le progressive sono quelle dell'occhio di chi viaggia.
export function tour(path, dir) {
  const list = TOUR.filter(t => !t.only || t.only === dir).map(t => { const { s } = path.locate(t.at[0], t.at[1]); const [a, b] = dir > 0 && t.out || t.span; return { ...t, from: s - a, to: s + b }; }).sort((a, b) => a.to - b.to);
  for (let i = 1; i < list.length; i++) list[i].from = Math.max(list[i].from, list[i - 1].to + 2); return list;
}

// Lo sguardo: gira piano verso la tappa e cambia finestrino quando il monumento è dall'altra parte. Chi trascina o sceglie un posto lo ferma fino alla tappa dopo.
export class Guide {
  constructor(stops) { this.stops = stops; this.i = -1; this.now = null; this.free = null; this.x = 0; this.y = 0; this.k = 1; this.lean = 1; }
  at(s) { return this.now = this.stops.find(t => s >= t.from && s <= t.to) || null; }
  pause() { this.free = this.now || this.stops; }
  get off() { return this.free && (this.free === this.now || (this.free === this.stops && !this.now)); }
  // heading: verso del tram; eye: occhio [e, n, quota]; base: di quanto si guarda già avanti dal finestrino
  turn(dt, heading, eye, base) {
    if (this.free && !this.off) this.free = null; const ease = (v, to, rate, max) => { const d = (to - v) * (1 - Math.exp(-dt * rate)); return v + Math.max(-max * dt, Math.min(max * dt, d)); };
    if (!this.off) { let yaw = this.k * base, tilt = .07; const t = this.now;
      if (t) { const a = Math.atan2(t.at[1] - eye[1], t.at[0] - eye[0]) - heading, side = Math.atan2(Math.sin(a), Math.cos(a)), far = Math.hypot(t.at[0] - eye[0], t.at[1] - eye[1]); this.k = side > 0 ? 1 : -1; yaw = this.k * Math.max(.3, Math.min(2.1, Math.abs(side))); tilt = Math.max(-.05, Math.min(.42, Math.atan2(t.at[2] - eye[2], far))); }
      this.x = ease(this.x, yaw, 2, 1.1); this.y = ease(this.y, tilt, 2, .6); }
    this.lean = ease(this.lean, this.k, 2.5, 2); return this;
  }
}
