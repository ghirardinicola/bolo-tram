# BoloTram

**Si gioca qui: https://ghirardinicola.github.io/bolo-tram/** (gratis, nel browser)

<a href="https://ghirardinicola.github.io/bolo-tram/"><img src="qr/cartolina.png" width="360" alt="Cartolina di BoloTram con le Due Torri, il tram e il QR che apre il gioco"></a>

Per farlo provare a qualcuno basta mostrare la [cartolina con il QR](https://ghirardinicola.github.io/bolo-tram/qr/cartolina.png).

Simulatore di guida del tram di Bologna, in 3D nel browser. Si guida lungo via dell'Indipendenza e via Ugo Bassi,
passando davanti al Nettuno, e al capolinea si torna indietro sull'altro binario, in un giro senza fine.

Il gioco si apre su un sipario: si sceglie fra autista, passeggero e umarell.

Il resto della Linea Rossa, da Fiera Michelino a Emilio Lepido (12 km e 24 fermate), è nel codice ma non nel gioco pubblico:
si apre aggiungendo `?linea` all'indirizzo.

## Provarlo

Non c'è niente da compilare, ma serve un piccolo server locale (i moduli JavaScript non partono da `file://`):

```bash
python3 -m http.server 8000
# poi apri http://localhost:8000
```

| Comando | Tastiera | Touch |
|---|---|---|
| Marcia | freccia su, `W` | leva in su |
| Freno | freccia giù, `S` | leva in giù |
| Freno di emergenza | spazio | leva in fondo (EM) |
| Porte | `P` | pulsante che compare alla fermata |
| Campana | `B` | Campana |
| Cambia vista | `V` | Menu |
| Guida automatica | `A` | Menu |
| Audio | `M` | Menu |
| Guardarsi intorno | trascinare | trascinare |

La leva è una sola, come sui tram veri. In alto c'è una riga sola: la prossima fermata, che per un paio di secondi lascia il posto
agli avvisi. Tutto il resto sta nel Menu, che mette in pausa la corsa.

L'ora e il meteo sono sempre quelli veri di Bologna in quel momento (meteo da [Open-Meteo](https://open-meteo.com/) o, se non risponde, da [MET Norway](https://api.met.no/), CC BY 4.0).
La vista "cabina e lato" ha uno spazio suo: una colonna in orizzontale, una fascia sopra i comandi in verticale.
In alto si leggono i secondi e i metri che mancano alla fermata. Ogni fermata vale 100 punti, 60 per la precisione dell'arresto e 40 per l'orario; il punteggio della corsa è la media.
Si perdono punti oltre il limite di velocità, con le frenate d'emergenza e se non si suona a un pedone sui binari: in quel caso il tram frena da solo fino a fermarsi. Il record resta salvato nel browser. Con la guida automatica non si fanno punti.

**La gente** cambia da un posto all'altro, con l'ora di Bologna e con il tempo: le quantità sono nella tabella `ZONE` di `src/folla.js`, posto per posto.

**Da passeggero** si sceglie il finestrino, a sinistra o a destra, o una vista esterna, da fuori o dall’alto, e il tram va da solo. Lo sguardo gira da solo
verso i monumenti e sotto compare una didascalia da guida turistica; trascinando ci si guarda intorno fino alla tappa dopo. Le tappe sono in `src/guida.js`. È ancora in sviluppo.

**Dettagli della strada** (insegne, vetrine, dehors, selciato in rilievo) sono accesi da soli sul computer e spenti sul telefono;
si cambiano dal Menu e la scelta resta memorizzata. Coprono via dell'Indipendenza e via Ugo Bassi. Sul computer
aggiungono ombre più fini e riflessi sulle vetrine e sulla strada bagnata, che si spengono da soli se il gioco rallenta.

**Lingue**: italiano e inglese, annunci compresi. Il gioco segue la lingua del telefono e si cambia dal Menu. I testi inglesi sono in `src/lang.js`;
insegne, targhe e nomi delle fermate restano in italiano, come nella realtà.

## Cosa è reale e cosa no

Al ritorno le banchine di Piazza Maggiore e Ugo Bassi sono dove le mette OpenStreetMap; lunghezza e arredo sono approssimati.

Reale, da [OpenStreetMap](https://www.openstreetmap.org/copyright) tramite [Overture Maps](https://overturemaps.org/)
(release 2026-12-16): tracciato dei binari, posizione delle fermate, pianta degli edifici, portici, strade, alberi,
lampioni e nomi dei negozi.

Reali, dalla [Carta Tecnica Comunale](https://opendata.comune.bologna.it/explore/dataset/c_a944ctc_edifici_pl/) del Comune di Bologna (CC BY 4.0):
altezze di gronda e volumi degli edifici del centro, entro circa 950 m dal Nettuno.

Modellati a mano sulle piante reali: Nettuno, San Petronio, Palazzo d'Accursio, Palazzo Re Enzo, Podestà,
Palazzo dei Notai, San Pietro, le Due Torri, Porta Galliera, la scalinata del Pincio, Garibaldi, il Sacro Cuore
e l'atrio della stazione.

Da foto vere, raddrizzate e stese sulle facciate di via dell'Indipendenza: San Benedetto, Casa Stagni, Palazzo del Monte
di Pietà, Arena del Sole con le sue statue, Palazzina Majani e il palazzo davanti alla scalinata del Pincio. Autori e
licenze sono in [facades/CREDITS.md](facades/CREDITS.md). Il fianco di Casa Stagni sulla via è la foto del fronte su via
Rizzoli specchiata; i lati di Majani ripetono il suo fronte; il palazzo davanti al Pincio ripete due campate. Dalle foto
vengono anche la rampa balaustrata del Pincio, le ali basse dell'Arena e le tinte di una decina di palazzi.

Da foto anche i piani superiori di altri sedici palazzi fra via dell'Indipendenza e via Ugo Bassi, e il fianco di Palazzo
d'Accursio con la Fontana Vecchia. Di questi palazzi si vede una campata vera ripetuta per tutta la lunghezza: bordo e numero
esatto delle finestre possono non tornare, e l'isolato neogotico di fronte a quello fotografato usa la stessa foto. I portici sotto sono modellati
guardando le foto (altezza, passo degli archi, colori, e la forma di pilastri, colonne, zoccoli, capitelli e ghiere, in `src/portico.js`, con
misure stimate a occhio); le vetrine sono inventate. Posizione dei palazzi nelle foto dedotta da
targhe stradali, insegne e ordine degli isolati.

Ricostruito da descrizioni scritte, non da foto: Palazzo Maccaferri.

Il tram riprende dalle foto della stampa forme e colori di quello vero (bronzo, porte rosso scuro, musetto nero); nessuna
foto è inclusa nel gioco. L'interno segue le foto del tram ancora in fabbrica, pubblicate nel marzo 2025 (sedili
in finto legno a coppie, pannelli rossi, luci a striscia); disposizione dei posti e dettagli sono approssimati.

Le velocità massime sono quelle del [progetto di fattibilità](https://www.trambologna.it/wp-content/uploads/documenti-ufficiali/linea-rossa/00_elaborati-generali/B381-SF-ESE-RD001B.pdf):
20 km/h in centro, 30 a San Felice e nel centro di Borgo Panigale, 50 altrove, meno nelle curve (queste calcolate dal raggio).
Fuori dal centro i confini fra le zone sono riportati per distanza dal capolinea e possono sbagliare di qualche centinaio di metri. Sono valori di progetto, non limiti di esercizio.

Dai binari mappati mancano il ramo per il CAAB e la tratta di Corticella: qui non ci sono. Il tram non ha fili sopra di sé fra
Porta San Felice e via Matteotti, come quello vero. Porta San Felice, il canale scoperto in via Riva di Reno e il Reno a
Pontelungo hanno pianta reale e alzato stimato. Il piccolo dislivello dei cavalcavia e dei sottopassi non è riprodotto.

Stimati: le altezze fuori dal centro dove mancano nei dati, e colori e disegno delle facciate, che sono generati in cinque stili alternati lungo la via.
Nei dettagli della strada i nomi dei negozi e la loro posizione vengono da OpenStreetMap, e possono non essere aggiornati; grafica delle
insegne, vetrine, portoni, numeri civici, menù e pavimento dei portici sono inventati, e non c'è nessun marchio originale.
Tavolini, vasi, tende e bandiere sono inventati; i tavolini stanno davanti a bar e locali che esistono.
Le facciate degli edifici comuni quindi somigliano a Bologna ma non sono copie del singolo palazzo.

## L'umarell

Il terzo personaggio sta fermo in piazza del Nettuno, fra la fontana e i binari, con quattro amici pensionati alle transenne. Non guida:
guarda passare i tram dai due lati e ascolta i commenti in italiano alla bolognese o in inglese; un pulsante passa al dialetto e torna indietro. Trascinando ci si
volta fino al Nettuno, un tocco manda avanti il discorso. Codice in `src/umarell.js`; per aprirlo direttamente, `?umarell`.
Si apre con una parola chiave, `PAROLA` in `src/main.js`, chiesta una volta sola per telefono. La riceve in premio chi arriva
alla fermata Ugo Bassi, guidando o da passeggero, e da quel momento l'umarell è sbloccato.

- **Fatti veri**: servizio a cavalli dal 2 ottobre 1880, dalla stazione a piazza del Nettuno; servizio elettrico dall'11 febbraio 1904, con
  vetture verdi; ultima corsa il 3 novembre 1963, linea 13 per San Ruffillo, con il sindaco Dozza; binari in parte tolti e in parte
  coperti d'asfalto. Fonti: [Biblioteca Salaborsa](https://www.bibliotecasalaborsa.it/bolognaonline/events/lultimo_tram),
  [il Resto del Carlino](https://www.ilrestodelcarlino.it/bologna/cronaca/2013/11/05/977008-addio-tram-50-anni-fa.shtml),
  [Wikipedia](https://it.wikipedia.org/wiki/Rete_tranviaria_di_Bologna_(1880-1963)).
- **Via Indipendenza**: completata nel 1888 ([Wikipedia](https://it.wikipedia.org/wiki/Via_Indipendenza)); tram dalla stazione fino al
  1955-56; zona a traffico limitato dal 1985, dopo il referendum del 1984; primo fine settimana di T-Days il 17 e 18 settembre 2011
  ([il Fatto Quotidiano](https://www.ilfattoquotidiano.it/2011/09/17/successo-t-days-a-bologna-il-centro-torna-senzauto-come-25-anni-fa-photogallery/158160/)).
  L'umarell che ricorda il 1888 mente, e gli altri glielo dicono.
- **Posti**: dopo qualche racconto uno propone di spostarsi e si risponde sì o no: Nettuno, San Pietro, Garibaldi con l'Arena del Sole,
  Montagnola, e da capo (`PLACES` in `src/umarell.js`). Garibaldi inaugurato l'8 luglio 1900 dopo lunghe discussioni sul posto, con
  l'operetta di Testoni ([Biblioteca Salaborsa](https://www.bibliotecasalaborsa.it/bolognaonline/events/il_monumento_a_garibaldi)); castello di
  Galliera costruito e distrutto cinque volte ([Biblioteca Salaborsa](https://www.bibliotecasalaborsa.it/bolognaonline/objects/castello-di-galliera-b9114d)).
- **Dialetto**: frasi scritte per il gioco, con grafia e parole prese dai testi del [Sito Bolognese](https://www.bulgnais.com/). Riviste
  il 2 gennaio 2027.
- **Inventati**: gli umarell, i loro ricordi e le transenne.

## Struttura

- `src/main.js` ciclo di gioco, camera, comandi · `src/punti.js` tempi fra le fermate e punteggio
- `src/tram.js` modello del tram, posto di guida, dinamica di marcia
- `src/city.js` edifici, portici, suolo, binari · `src/facades.js` palazzi dalle foto · `src/landmarks.js` monumenti · `src/stops.js` fermate e fioriere · `src/street.js` alberi, auto, cielo · `src/people.js` passanti · `src/line.js` tratti fuori dal centro, caricati durante la corsa · `src/life.js` tavolini, vasi, tende
- `src/umarell.js` la vista dell'umarell: figure, battute, passaggio dei tram
- `src/rich.js` dettagli della strada, che si possono spegnere · `src/richtex.js` i loro disegni
- `src/textures.js` facciate e pavimentazioni disegnate al volo · `src/audio.js` suoni
- `facades/` facciate dalle foto · `data/` dati già pronti · `tools/` script Python che li rigenerano

```bash
pip install pyarrow shapely numpy
python3 tools/fetch_overture.py .cache
python3 tools/build_city.py .cache
python3 tools/apply_photos.py
python3 tools/fetch_overture.py .cache-linea linea
python3 tools/build_line.py .cache-linea
python3 tools/build_volumes.py .cache-comune
python3 tools/apply_facades.py
```

Per rifare le texture: `python3 tools/build_facades.py cartella_foto` (servono `opencv-python-headless` e `numpy`).

Three.js 0.170 è in `vendor/` (licenza MIT). I dati in `data/` derivano da OpenStreetMap e sono sotto licenza ODbL; le altezze del centro dalla Carta Tecnica Comunale del Comune di Bologna (CC BY 4.0).
