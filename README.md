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
| Leva di marcia e freno | frecce su/giù, `W` `S` | leva a destra |
| Freno di emergenza | spazio | posizione EM |
| Porte | `P` | Porte |
| Campana | `B` | Campana |
| Cambia vista | `V` | Vista |
| Guida automatica | `A` | Auto |
| Guardarsi intorno | trascinare | trascinare |

## Cosa è reale e cosa no

Reale, da [OpenStreetMap](https://www.openstreetmap.org/copyright) tramite [Overture Maps](https://overturemaps.org/)
(release 2026-12-16): tracciato dei binari, posizione delle fermate, pianta degli edifici, portici, strade, alberi,
lampioni e nomi dei negozi.

Modellati a mano sulle piante reali: Nettuno, San Petronio, Palazzo d'Accursio, Palazzo Re Enzo, Podestà,
Palazzo dei Notai, San Pietro, le Due Torri, Porta Galliera, la scalinata del Pincio, Garibaldi, il Sacro Cuore
e l'atrio della stazione.

Ricostruiti da descrizioni scritte, non da foto, lungo via dell'Indipendenza: Arena del Sole (tre arcate su colonne
binate, iscrizione, Apollo in cima), Palazzina Majani, Grand Hotel Majestic, Casa Stagni, San Benedetto, Palazzo
Maccaferri, palazzi Cavalieri, Finzi e Treves. Gli elementi principali seguono le fonti (Wikipedia, Bologna Welcome,
gaiaitalia.com, guidobarbi.it); proporzioni, dettagli minori e molte tinte sono stimati.

Stimati: le altezze dove mancano nei dati, e colori e disegno delle facciate, che sono generati per stile ed epoca.
Le facciate degli edifici comuni quindi somigliano a Bologna ma non sono copie del singolo palazzo.

## Struttura

- `src/main.js` ciclo di gioco, camera, comandi, punteggio
- `src/tram.js` modello del tram, cabina, dinamica di marcia
- `src/city.js` edifici, portici, suolo, binari · `src/facades.js` palazzi di via dell'Indipendenza · `src/landmarks.js` monumenti · `src/street.js` fermate, alberi, auto, persone, cielo
- `src/textures.js` facciate e pavimentazioni disegnate al volo · `src/audio.js` suoni
- `data/` dati già pronti · `tools/` script Python che li rigenerano

```bash
pip install pyarrow shapely numpy
python3 tools/fetch_overture.py .cache
python3 tools/build_city.py .cache
```

Three.js 0.170 è in `vendor/` (licenza MIT). I dati in `data/` derivano da OpenStreetMap e sono sotto licenza ODbL.
