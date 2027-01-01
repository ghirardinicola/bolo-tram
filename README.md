# BoloTram

Simulatore di guida del tram di Bologna, in 3D nel browser. Si guida dalla cabina lungo
via dell'Indipendenza, fin dove si aprono il Nettuno e Piazza Maggiore. Si può anche scegliere la corsa lunga da
via Stalingrado: 2,7 km e 7 fermate.

## Provarlo

Non c'è niente da compilare, ma serve un piccolo server locale (i moduli JavaScript non partono da `file://`):

```bash
python3 -m http.server 8000
# poi apri http://localhost:8000
```

| Comando | Tastiera | Touch |
|---|---|---|
| Marcia (leva gialla a sinistra) | freccia su, `W` | trascinare in su |
| Freno (leva rossa a destra) | freccia giù, `S` | trascinare in giù |
| Freno di emergenza | spazio | leva rossa su EM |
| Porte | `P` | Porte |
| Campana | `B` | Campana |
| Cambia vista | `V` | Vista |
| Guida automatica | `A` | Auto |
| Guardarsi intorno | trascinare | trascinare |

All'apertura l'ora e il meteo sono quelli veri di Bologna in quel momento (meteo da [Open-Meteo](https://open-meteo.com/));
si possono anche scegliere a mano. La vista laterale ha uno spazio suo: una colonna in orizzontale, una fascia sopra il banco
alle fermate in verticale. Se un pedone sta per attraversare, la campana lo fa fermare e conta nel punteggio.

**Da passeggero** si sceglie il posto (finestrino a sinistra, a destra o in piedi davanti) e il tram va da solo, con qualche
racconto in più sui palazzi.

## Cosa è reale e cosa no

Reale, da [OpenStreetMap](https://www.openstreetmap.org/copyright) tramite [Overture Maps](https://overturemaps.org/)
(release 2026-12-16): tracciato dei binari, posizione delle fermate, pianta degli edifici, portici, strade, alberi,
lampioni e nomi dei negozi.

Modellati a mano sulle piante reali: Nettuno, San Petronio, Palazzo d'Accursio, Palazzo Re Enzo, Podestà,
Palazzo dei Notai, San Pietro, le Due Torri, Porta Galliera, la scalinata del Pincio, Garibaldi, il Sacro Cuore
e l'atrio della stazione.

Da foto vere, raddrizzate e stese sulle facciate di via dell'Indipendenza: San Benedetto, Casa Stagni, Palazzo del Monte
di Pietà, Arena del Sole con le sue statue, Palazzina Majani e il palazzo davanti alla scalinata del Pincio. Autori e
licenze sono in [facades/CREDITS.md](facades/CREDITS.md). Il fianco di Casa Stagni sulla via è la foto del fronte su via
Rizzoli specchiata; i lati di Majani ripetono il suo fronte; il palazzo davanti al Pincio ripete due campate. Dalle foto
vengono anche la rampa balaustrata del Pincio, le ali basse dell'Arena e le tinte di una decina di palazzi.

Ricostruiti da descrizioni scritte, non da foto: Grand Hotel Majestic, Palazzo Maccaferri, palazzi Cavalieri, Finzi e Treves.

Il tram riprende dalle foto della stampa forme e colori di quello vero (bronzo, porte rosso scuro, musetto nero); nessuna
foto è inclusa nel gioco. L'interno è immaginato: non ho trovato foto utilizzabili come riferimento.

Le velocità massime sono quelle del [progetto di fattibilità](https://www.trambologna.it/wp-content/uploads/documenti-ufficiali/linea-rossa/00_elaborati-generali/B381-SF-ESE-RD001B.pdf):
20 km/h in centro, 50 fuori, meno nelle curve (queste calcolate dal raggio). Sono valori di progetto, non limiti di esercizio.

Stimati: le altezze dove mancano nei dati, e colori e disegno delle facciate, che sono generati in cinque stili alternati lungo la via.
Tavolini, vasi, tende e bandiere sono inventati; i tavolini stanno davanti a bar e locali che esistono.
Le facciate degli edifici comuni quindi somigliano a Bologna ma non sono copie del singolo palazzo.

## Struttura

- `src/main.js` ciclo di gioco, camera, comandi, punteggio
- `src/tram.js` modello del tram, cabina, dinamica di marcia
- `src/city.js` edifici, portici, suolo, binari · `src/facades.js` palazzi di via dell'Indipendenza · `src/landmarks.js` monumenti · `src/street.js` fermate, alberi, auto, cielo · `src/people.js` passanti · `src/life.js` tavolini, vasi, tende
- `src/textures.js` facciate e pavimentazioni disegnate al volo · `src/audio.js` suoni
- `facades/` facciate dalle foto · `data/` dati già pronti · `tools/` script Python che li rigenerano

```bash
pip install pyarrow shapely numpy
python3 tools/fetch_overture.py .cache
python3 tools/build_city.py .cache
python3 tools/apply_photos.py
```

Per rifare le texture: `python3 tools/build_facades.py cartella_foto` (servono `opencv-python-headless` e `numpy`).

Three.js 0.170 è in `vendor/` (licenza MIT). I dati in `data/` derivano da OpenStreetMap e sono sotto licenza ODbL.
