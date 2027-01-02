// Due lingue: l'italiano è quello scritto nel codice, l'inglese sta qui. La lingua segue il telefono e si cambia dal Menu.
const EN = {
  // avvio
  'Guida il tram lungo via dell’Indipendenza e via Ugo Bassi, passando davanti al Nettuno.': 'Drive the Bologna tram along Via dell’Indipendenza and Via Ugo Bassi, past the Fountain of Neptune.',
  'Percorso': 'Route', 'Partenza': 'Start', 'Arrivo': 'Destination', 'Il Nettuno': 'Neptune', 'Emilio Lepido, capolinea': 'Emilio Lepido, last stop',
  'PREPARO LA CITTÀ…': 'BUILDING THE CITY…', 'NON RIESCO A CARICARE': 'COULD NOT LOAD', 'TOCCA PER APRIRE': 'TAP TO OPEN', 'IL SIPARIO': 'THE CURTAIN', 'SCEGLI CHI SEI': 'WHO ARE YOU?', 'AUTISTA': 'DRIVER', 'PASSEGGERO': 'PASSENGER', 'UMARELL': 'UMARELL',
  'Tocca per aprire il sipario': 'Tap to open the curtain', 'Autista: guida il tram': 'Driver: drive the tram', 'Passeggero: sali e guarda la città': 'Passenger: hop on and enjoy the city', 'Umarell: guarda passare i tram': 'Umarell: watch the trams go by',
 'Non riesco a caricare la città: tocca per ricaricare': 'The city could not be loaded: tap to reload',
  'Crediti': 'Credits', 'Edifici, portici e binari: © OpenStreetMap, tramite Overture Maps. Altezze: Comune di Bologna, CC BY 4.0. Foto delle facciate: Wikimedia Commons,': 'Buildings, porticoes and tracks: © OpenStreetMap, via Overture Maps. Heights: Comune di Bologna, CC BY 4.0. Facade photos: Wikimedia Commons,',
  'autori e licenze': 'authors and licences', '. Meteo:': '. Weather:', 'e': 'and',
  'A Bologna ora: {0}': 'In Bologna now: {0}', '. Leggo il meteo…': '. Checking the weather…', '. Meteo reale non disponibile.': '. Live weather is not available.', '. Il meteo reale funziona solo sul sito pubblico.': '. Live weather only works on the public site.',
  'sereno': 'clear', 'poco nuvoloso': 'partly cloudy', 'nuvoloso': 'cloudy', 'coperto': 'overcast', 'nebbia': 'fog', 'pioggia': 'rain', 'neve': 'snow', 'variabile': 'changeable', 'temporale': 'thunderstorm',
  // comandi
  'Vista dalla cabina del tram': 'View from the tram cab', 'Cambia vista': 'Change view', 'Guida automatica': 'Autopilot', 'Togli l’audio': 'Turn sound off', 'Accendi l’audio': 'Turn sound on',
  'Insegne e vetrine': 'Signs and shop windows', 'Togli insegne e vetrine': 'Hide signs and shop windows', 'Mostra insegne e vetrine': 'Show signs and shop windows', 'Preparo…': 'Loading…', 'Esci': 'Exit', 'Riprendi': 'Resume',
  'Sinistra': 'Left', 'Da fuori': 'Outside', 'Dall’alto': 'Above', 'Destra': 'Right', 'Campana': 'Bell', 'Apri porte': 'Open doors', 'Chiudi porte': 'Close doors', 'Marcia': 'Power', 'Freno': 'Brake', 'Leva: su marcia, giù freno': 'Lever: up for power, down for brake',
  'Vista: {0}': 'View: {0}', 'cabina': 'cab', 'cabina e lato': 'cab and side', 'finestrino': 'window',
  'Porte, lato sinistro': 'Doors, left side', 'Porte, lato destro': 'Doors, right side', 'Finestrino, lato sinistro': 'Window, left side', 'Finestrino, lato destro': 'Window, right side',
  // avvisi
  'Goditi la città': 'Enjoy the city', 'Il tram parte da solo: goditi la città': 'The tram drives itself: enjoy the city', 'Alza la leva per partire': 'Push the lever up to start', 'Chiudi le porte per partire': 'Close the doors to start',
  'I passeggeri stanno ancora salendo': 'Passengers are still boarding', 'Prossima: {0}': 'Next: {0}', 'Porte chiuse, puoi partire': 'Doors closed, you can go', 'Prossima fermata:': 'Next stop:', 'Prima ferma il tram': 'Stop the tram first',
  'Mancano {0} m alla fermata': '{0} m short of the stop', 'Hai superato la fermata di {0} m': '{0} m past the stop', 'Perfetta, {0} m: {1} punti': 'Perfect, {0} m: {1} points', 'Buona, {0} m: {1} punti': 'Good, {0} m: {1} points', 'In ritardo, {0} m: {1} punti': 'Late, {0} m: {1} points', 'Imprecisa, {0} m: {1} punti': 'Off target, {0} m: {1} points',
  'Apri le porte': 'Open the doors', 'Fermata saltata': 'Stop missed', 'Suona la campana!': 'Ring the bell!', 'Frenata d’emergenza: suona prima!': 'Emergency brake: ring earlier!', 'Rallenta: perdi punti': 'Slow down: losing points', 'Ora guidi tu': 'You are driving',
  'Fermata': 'Stop', 'Capolinea': 'Last stop', 'Prossima fermata': 'Next stop', 'Capolinea.': 'Last stop.', '{0} punti su 100': '{0} points out of 100', '{0} punti su 100, record {1}': '{0} points out of 100, best {1}', 'Nuovo record: {0} punti su 100': 'New record: {0} points out of 100', 'Si torna indietro': 'Now back the other way',
  // fine corsa
  'Hai attraversato Bologna fino a Borgo Panigale, al capolinea Emilio Lepido.': 'You crossed Bologna all the way to Borgo Panigale and the Emilio Lepido terminus.',
  'Hai percorso via dell’Indipendenza e via Ugo Bassi. Ora uno sguardo alla piazza che hai costeggiato.': 'You travelled along Via dell’Indipendenza and Via Ugo Bassi. Now a look at the square you passed.',
  'Davanti a te il Nettuno, Palazzo d’Accursio e San Petronio.': 'In front of you: Neptune, Palazzo d’Accursio and San Petronio.',
  'Guardati intorno': 'Look around', 'Resta in piazza': 'Stay in the square', 'Rifai la corsa': 'Ride again',
  'Sei a Borgo Panigale': 'You are in Borgo Panigale', 'Sei in via Ugo Bassi': 'You are in Via Ugo Bassi', 'Sei in piazza': 'You are in the square', 'Tranviere provetto': 'Expert tram driver', 'Bella corsa': 'Nice run', 'Corsa da rodare': 'Needs practice', 'Passeggeri scossi': 'Shaken passengers',
  '{0} punti su 100. {1}': '{0} points out of 100. {1}', 'Precisione alle fermate': 'Stopping accuracy', 'Puntualità': 'Punctuality', 'Oltre il limite': 'Over the limit', 'Frenate brusche': 'Hard braking', 'Pedoni non avvisati': 'Pedestrians not warned',
  // racconti per chi viaggia
  'Fiera di Bologna': 'Bologna Trade Fair', 'Si parte accanto al quartiere fieristico, al capolinea Michelino.': 'We start beside the exhibition centre, at the Michelino terminus.',
  'A destra, le torri bianche disegnate da Kenzō Tange.': 'On the right, the white towers designed by Kenzō Tange.',
  'Alle tue spalle le torri bianche del Fiera District, disegnate da Kenzō Tange.': 'Behind you, the white towers of the Fiera District, designed by Kenzō Tange.',
  'Ex Officine Minganti': 'Former Minganti works', 'A destra. La fabbrica di macchine utensili della Bolognina, oggi centro commerciale.': 'On the right. Once the machine-tool factory of the Bolognina district, now a shopping centre.',
  'La Bolognina': 'Bolognina', 'Il quartiere operaio cresciuto dietro la ferrovia a fine Ottocento.': 'The working-class district that grew up behind the railway in the late 1800s.',
  'Chiesa del Sacro Cuore': 'Church of the Sacred Heart', 'A sinistra. Mattoni rossi e una grande cupola, visibile da tutta la stazione.': 'On the left. Red brick and a great dome, visible from all over the station.',
  'Ponte di via Matteotti': 'Via Matteotti bridge', 'Sotto di te i binari di Bologna Centrale. Davanti, il centro storico.': 'Below you, the tracks of Bologna Centrale. Ahead, the old town.',
  'A destra. Una delle porte delle mura, ricostruita nel Seicento.': 'On the right. One of the old city gates, rebuilt in the 1600s.',
  'Scalinata del Pincio': 'Pincio staircase', 'A sinistra. L’ingresso monumentale alla Montagnola, inaugurato nel 1896.': 'On the left. The monumental entrance to Montagnola park, opened in 1896.',
  'Aperta a fine Ottocento per unire Piazza Maggiore alla stazione. Per questo è così dritta.': 'Opened in the late 1800s to link Piazza Maggiore with the station. That is why it is so straight.',
  'I portici': 'The porticoes', 'I portici di Bologna sono Patrimonio dell’Umanità UNESCO dal 2021.': 'The porticoes of Bologna have been a UNESCO World Heritage Site since 2021.',
  'A destra. Guardava su via Galliera: nel 1892 la facciata fu girata verso la strada nuova.': 'On the right. It used to face Via Galliera: in 1892 the facade was turned towards the new street.',
  'Garibaldi e l’Arena del Sole': 'Garibaldi and the Arena del Sole', 'Il monumento a cavallo a sinistra, lo storico teatro a destra.': 'The equestrian monument on the left, the historic theatre on the right.',
  'A destra. Teatro all’aperto nato nel 1810. La facciata è del 1888.': 'On the right. Founded as an open-air theatre in 1810. The facade dates from 1888.',
  'Cattedrale di San Pietro': 'San Pietro Cathedral', 'A sinistra, con la facciata settecentesca direttamente su via dell’Indipendenza.': 'On the left, its 18th-century facade directly on Via dell’Indipendenza.',
  'A destra. Era il seminario voluto da papa Benedetto XIV. È un albergo dal 1912.': 'On the right. Once the seminary commissioned by Pope Benedict XIV. A hotel since 1912.',
  'Dritto davanti a te: il Nettuno del Giambologna, Palazzo d’Accursio e San Petronio.': 'Straight ahead: Giambologna’s Neptune, Palazzo d’Accursio and San Petronio.',
  'A sinistra. Il Nettuno del Giambologna, Palazzo d’Accursio e San Petronio.': 'On the left. Giambologna’s Neptune, Palazzo d’Accursio and San Petronio.',
  'A destra, in stile Liberty, di Augusto Sezanne. Era il caffè dei cioccolatieri Majani.': 'On the right, in Art Nouveau style, by Augusto Sezanne. It was the café of the Majani chocolate makers.',
  'A destra. Il mercato coperto di via Ugo Bassi, del 1910, riaperto nel 1949 dopo la guerra.': 'On the right. Via Ugo Bassi’s covered market, built in 1910 and reopened in 1949 after the war.',
  'Canale di Reno': 'Reno canal', 'A sinistra. Un tratto del canale è stato scoperchiato e inaugurato a novembre 2025.': 'On the left. A stretch of the canal was uncovered and opened in November 2025.',
  'A destra. Il palazzo dello sport del 1956, casa del basket bolognese.': 'On the right. The 1956 sports arena, home of Bologna basketball.',
  'A sinistra. Nata nel Duecento, rifatta nel 1334 e restaurata nel 1805 per la visita di Napoleone.': 'On the left. First built in the 1200s, rebuilt in 1334 and restored in 1805 for Napoleon’s visit.',
  'Di nuovo sotto i fili': 'Back under the wires', 'In centro il tram va a batteria. Da qui in poi torna la linea aerea.': 'In the centre the tram runs on batteries. From here on the overhead line is back.',
  'A destra. È intitolato a Carlo Alberto Pizzardi.': 'On the right. The city’s main hospital, named after Carlo Alberto Pizzardi.',
  'A destra. Ex area militare: dalla fine degli anni Cinquanta il bosco è cresciuto da solo.': 'On the right. A former military area: the wood has grown by itself since the late 1950s.',
  'Il ponte della via Emilia sul Reno. Riccardo Bacchelli ci ha ambientato Il diavolo al Pontelungo.': 'The Via Emilia bridge over the Reno. Riccardo Bacchelli set his novel Il diavolo al Pontelungo here.',
  'A sinistra. La fabbrica è a Borgo Panigale dal 1935. Dopo la guerra arrivarono i motori, a partire dal Cucciolo.': 'On the left. The factory has been in Borgo Panigale since 1935. Engines came after the war, starting with the Cucciolo.',
  // gli umarell in piazza
  'A Bologna i tram c’erano già!': 'Bologna had trams before!',
  'Ma sì! Nel 1880, con i cavalli.': 'Of course! In 1880, pulled by horses.',
  'Andavano dalla stazione al Nettuno. Proprio qui!': 'They ran from the station to Neptune. Right here!',
  'Io i binari li avrei messi più in là.': 'I would have put the tracks further over.',
  'Dopo, nel 1904, sono diventati elettrici.': 'Then, in 1904, they went electric.',
  'Ed erano verdi!': 'And they were green!',
  'Io ho visto tutti i lavori, dal primo giorno.': 'I watched all the works, from day one.',
  'E adesso che hanno finito, che cosa guardiamo?': 'And now they’ve finished, what do we watch?',
  'I tram!': 'The trams!',
  'L’ultimo viaggio è stato nel 1963.': 'The last run was in 1963.',
  'Andava a San Ruffillo. C’era anche il sindaco Dozza.': 'It went to San Ruffillo. Mayor Dozza was there too.',
  'E io ero un bambino.': 'And I was a little boy.',
  'Poi hanno tolto i binari.': 'Then they took the tracks away.',
  'E adesso li hanno rimessi!': 'And now they’ve put them back!',
  'Era meglio tenere quelli che c’erano.': 'Better to have kept the old ones.',
  'Ho aspettato il tram più di 60 anni.': 'I waited over 60 years for the tram.',
  'Sarà in ritardo.': 'It must be running late.',
  'Il Gigante li ha visti tutti.': 'The Giant has seen them all.',
  'Anche quelli con i cavalli.': 'Even the horse-drawn ones.',
  'Ecco, arriva!': 'Here it comes!',
  'Viene da via Indipendenza, pian pianino.': 'It’s coming from Via Indipendenza, nice and slow.',
  'Fatevi più in là, che passa!': 'Move over, it’s coming through!',
  'Ce n’è un altro!': 'There’s another one!',
  'Viene da via Ugo Bassi.': 'It’s coming from Via Ugo Bassi.',
  'Guarda com’è lungo!': 'Look how long it is!',
  'E i fili, dove sono?': 'And where are the wires?',
  'Qui va senza fili.': 'It runs without wires here.',
  'Non fa neanche rumore.': 'It doesn’t even make a noise.',
  'Ma che bello!': 'Isn’t it lovely!',
  'Piove, ma io sto qui.': 'It’s raining, but I’m staying.',
  'C’è la neve, e lui va lo stesso.': 'It’s snowing, and it still runs.',
  'Con questa nebbia non si vede niente.': 'You can’t see a thing in this fog.',
  'È tardi. Un altro e poi vado a casa.': 'It’s late. One more and I’m going home.',
};
const KEY = 'lingua', stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
let now = ['it', 'en'].includes(stored()) ? stored() : /^it\b/i.test(navigator.language || 'it') ? 'it' : 'en';
export const lang = () => now;
export const T = (s, ...v) => (now === 'en' && EN[s] || s).replace(/\{(\d)\}/g, (_, k) => v[k]);

// Testi scritti nella pagina: si tiene l'originale italiano e si riscrive a ogni cambio. Quelli riscritti dal gioco escono da soli dalla lista.
const nodes = [], labels = [];
export function page() {
  if (!nodes.length) {
    for (const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); w.nextNode();) { const n = w.currentNode, k = n.data.trim(); if (k in EN) nodes.push([n, n.data, k]); }
    for (const e of document.querySelectorAll('[aria-label]')) labels.push([e, e.getAttribute('aria-label')]);
  }
  document.documentElement.lang = now; for (const [n, raw, k] of nodes) n.data = raw.replace(k, () => T(k)); for (const [e, k] of labels) e.setAttribute('aria-label', T(k));
}
export function setLang(l) { now = l; try { localStorage.setItem(KEY, l); } catch { /* resta per questa volta */ } page(); }
