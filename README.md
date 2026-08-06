# 🧭 RoadTrip Planner

Pianifica road trip in auto: organizza le tappe giorno per giorno, vedile su mappa, calcola tempi/distanze/costi in base al tuo veicolo e ottieni un riepilogo completo del viaggio con percorso tracciato.

Gira interamente **lato client** — nessun account, nessun backend proprio. Tutti i dati restano sul dispositivo (IndexedDB) e l'app è installabile come **PWA**, utilizzabile offline dopo il primo caricamento.

## Stack

- **Vite + Svelte 5** (runes)
- **IndexedDB** (via [`idb`](https://github.com/jakearchibald/idb)) per la persistenza automatica di viaggi, tappe e veicoli
- **Leaflet.js** + tile **CARTO Voyager/Dark Matter** (basemap gratuiti costruiti su dati OpenStreetMap, chiaro/scuro in base al tema dell'app) per la mappa
- **OSRM** (server demo pubblico) per il calcolo dei percorsi auto, **Nominatim** per il geocoding — entrambi dietro `src/lib/services/routingService.js`, un livello di astrazione pensato per essere sostituito con un provider a pagamento senza toccare il resto dell'app
- **Open-Meteo** (gratuito, senza chiave) per le previsioni meteo di ogni giorno del viaggio
- **svelte-dnd-action** per il drag & drop delle tappe
- **vite-plugin-pwa** (Workbox) per manifest, service worker e cache offline dei tile mappa

## Avvio in locale

```bash
npm install
npm run dev
```

Apri l'URL mostrato in console — nota il percorso `/roadtrip-planner/` alla fine (es. `http://localhost:5173/roadtrip-planner/`): il progetto è configurato con quel percorso base per essere pubblicato su GitHub Pages (vedi sotto).

Per testare da un altro dispositivo sulla stessa rete (es. il telefono), avvia con `npm run dev -- --host` e usa l'IP di rete mostrato in console invece di `localhost`.

### Build di produzione

```bash
npm run build
npm run preview
```

`npm run preview` avvia un server statico locale che serve la build di produzione (incluso service worker) — è il modo più realistico per testare l'installazione PWA prima del deploy. Anche qui l'URL finale include `/roadtrip-planner/`.

## Pubblicare su GitHub Pages

Il repository include già un workflow (`.github/workflows/deploy.yml`) che builda e pubblica automaticamente su GitHub Pages a ogni push sul branch `main`. Serve solo:

```bash
git remote add origin https://github.com/<tuo-utente>/roadtrip-planner.git
git push -u origin main
```

Poi, una sola volta, su GitHub: **Settings → Pages → Source → "GitHub Actions"**. Dopo qualche minuto l'app sarà raggiungibile su `https://<tuo-utente>.github.io/roadtrip-planner/`, con HTTPS automatico — quindi anche con il vero funzionamento offline della PWA, raggiungibile da qualsiasi dispositivo senza bisogno che il PC sia acceso.

Se in futuro cambi il nome del repository, aggiorna la costante `BASE_PATH` in [`vite.config.js`](vite.config.js) di conseguenza.

## Installare l'app come PWA

**Desktop (Chrome/Edge)**
Apri l'app nel browser → icona di installazione nella barra degli indirizzi (o menu → "Installa RoadTrip Planner"). Si apre come finestra a sé stante.

**Android (Chrome)**
Apri l'app → menu ⋮ → "Aggiungi a schermata Home" / banner di installazione automatico.

**iOS (Safari)**
Apri l'app → icona Condividi → "Aggiungi a Home".

Dopo la prima apertura online, risorse statiche e tile mappa già visitati restano disponibili anche offline (cache gestita da Workbox).

## Struttura del progetto

```
src/
├── lib/
│   ├── db/            # wrapper IndexedDB (trips, stops, vehicles, routeLegs, kv)
│   ├── services/       # routingService.js (astrazione), osrmProvider, nominatimProvider,
│   │                    # vehicleService (calcolo costi), exportService (import/export JSON)
│   ├── stores/         # tripStore, vehicleStore, routeStore (calcolo reattivo tratte), uiStore
│   ├── components/
│   │   ├── map/         # MapView (Leaflet riutilizzabile), icone marker
│   │   ├── trip/        # DayColumn, StopCard, StopEditor, AddressSearch, TripForm
│   │   ├── vehicle/      # VehicleForm
│   │   ├── layout/       # TopBar, Sidebar, BottomNav, ThemeToggle
│   │   ├── onboarding/   # Onboarding primo avvio
│   │   └── ui/           # Button, Modal, EmptyState, ToastHost
│   └── utils/           # format.js, geo.js, id.js
└── views/               # PlannerView, MapFullView, VehicleView, SummaryView
```

## Funzionalità

- Gestione viaggi (nome, date o numero di giorni), più viaggi salvabili
- Tappe con nome, indirizzo, coordinate, giorno, orario indicativo, categoria (tappa notte / punto interesse / ristorante / tappa tecnica), note
- Aggiunta tappe via ricerca indirizzo o click diretto sulla mappa
- Drag & drop per riordinare le tappe nel giorno e spostarle tra giorni (desktop); su mobile il giorno si cambia dal menu a tendina della tappa
- Ottimizzazione automatica dell'ordine delle tappe di un giorno (euristica nearest-neighbor sulla distanza in linea d'aria, prima tappa fissa come punto di partenza)
- Eliminazione di un viaggio (con conferma) dal menu del viaggio in alto
- Duplicazione di un viaggio come modello (tappe incluse, date azzerate) dal menu del viaggio in alto
- Su mobile, swipe su una tappa per modificarla/eliminarla rapidamente, oltre al menu "..."
- Scelta "Con pedaggio" / "Senza pedaggio" per singola tratta (vedi limiti sotto), con costo pedaggio manuale — stima suggerita automaticamente in base alla distanza dalla tappa precedente, sempre modificabile — separato dal costo carburante
- Previsioni meteo dettagliate (temperatura percepita, probabilità di pioggia, vento) per ogni tappa salvata, non solo per il primo punto del giorno (Open-Meteo)
- Suggerimenti di pausa per le tratte di guida lunghe (oltre ~2h), con il nome del luogo indicativo a metà tratta (Nominatim)
- Mappa con marker colorati per giorno, filtri per giorno/categoria, vista giorno singolo o intero viaggio
- Veicolo personale (benzina, diesel, GPL, elettrico) con consumo/prezzo configurabili, costo calcolato per tratta, giorno e viaggio, anche pro capite
- Ricerca modello auto in un database di riferimento integrato (`src/lib/data/vehicleCatalog.js`, ~140 modelli) che precompila alimentazione e consumo — valori indicativi, sempre modificabili
- Suggerimento del prezzo carburante/energia in base alla posizione (geolocalizzazione browser + reverse geocoding del paese), con tabella di prezzi medi indicativi per paese (`src/lib/data/fuelPrices.js`)
- Riepilogo con totali, mappa dedicata al percorso completo del viaggio (tracciato stradale reale) e itinerario stampabile
- Export/import del viaggio in JSON
- Salvataggio automatico su ogni modifica, dark/light mode con rilevamento automatico o forzatura manuale

## Limiti dei servizi gratuiti usati

Questa app usa i server **demo pubblici** di OSRM e Nominatim: gratuiti, senza chiave API, ma pensati per uso leggero/di test, non per produzione con traffico reale.

- **Nominatim** (`nominatim.openstreetmap.org`): policy di utilizzo che limita le richieste a ~1/secondo; l'app serializza le chiamate rispettando questo limite e mette in coda le ricerche con debounce. Con molti utenti o ricerche molto frequenti conviene passare a un provider a pagamento (es. **LocationIQ**, **Mapbox Geocoding**, **Geoapify**) o a un'istanza Nominatim self-hosted.
- **OSRM demo** (`router.project-osrm.org`): nessuna garanzia di uptime/SLA, può essere lento o non rispondere, specialmente su richieste con molte tappe (percorso completo del viaggio). L'app gestisce questo con un **timeout di sicurezza** (12s) e un **fallback automatico** a una stima in linea d'aria (distanza haversine) quando il servizio non risponde, così l'interfaccia non resta mai bloccata — ma i tempi/distanze mostrati in quel caso sono solo stime (segnalate con "≈"). Per affidabilità in produzione: **OSRM self-hosted** (dati OpenStreetMap gratuiti, solo costo del server) oppure provider a pagamento come **Mapbox Directions**, **Google Routes API**, **GraphHopper**.
- **Con pedaggio / Senza pedaggio**: il profilo auto del server demo pubblico di OSRM **non supporta** il parametro `exclude=toll` né `alternatives=true` per ottenere un percorso alternativo (risponde con errore "Exclude flag combination is not supported", verificato anche per le alternative), quindi questa scelta per singola tratta **non cambia il tracciato stradale mostrato in mappa** — serve solo a calcolare correttamente i costi (l'app lo dichiara esplicitamente nell'interfaccia). Funzionerebbe automaticamente con un'istanza OSRM self-hosted con profilo configurato per le classi escludibili, o con un provider a pagamento (es. Mapbox Directions o OpenRouteService supportano l'esclusione dei pedaggi nativamente).
- **Tile mappa** (CARTO Voyager/Dark Matter, basati su OpenStreetMap): gratuiti per uso leggero; per un'app con molti utenti è consigliato un provider di tile dedicato (es. **MapTiler**, **Stadia Maps**, **Mapbox**) anche gratuito nei piani base.
- **Meteo** (`api.open-meteo.com`): copre circa 3 mesi indietro e ~15 giorni in avanti rispetto a oggi — per viaggi pianificati con più anticipo semplicemente non mostra la previsione (nessun errore, nessun dato inventato). Nessun limite di chiave/traffico per uso leggero.

Per cambiare provider, basta scrivere un nuovo modulo in `src/lib/services/` con la stessa interfaccia (`geocode`, `reverseGeocode`, `route`/`routeSequence`) e aggiornare `routingService.js` — il resto dell'app non cambia.

## Note su Lighthouse / PWA

`npm run build && npm run preview` è il modo corretto per misurare il punteggio PWA con Lighthouse: in `npm run dev` il service worker non è attivo (registrazione automatica solo in build di produzione).
