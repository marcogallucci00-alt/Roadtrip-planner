# 🧭 RoadTrip Planner

Pianifica road trip in auto: organizza le tappe giorno per giorno, vedile su mappa, calcola tempi/distanze/costi in base al tuo veicolo e ottieni un riepilogo completo del viaggio con percorso tracciato.

Gira interamente **lato client** — nessun account, nessun backend proprio. Tutti i dati restano sul dispositivo (IndexedDB) e l'app è installabile come **PWA**, utilizzabile offline dopo il primo caricamento.

## Stack

- **Vite + Svelte 5** (runes)
- **IndexedDB** (via [`idb`](https://github.com/jakearchibald/idb)) per la persistenza automatica di viaggi, tappe e veicoli
- **Leaflet.js** + tile **OpenStreetMap** per la mappa
- **OSRM** (server demo pubblico) per il calcolo dei percorsi auto, **Nominatim** per il geocoding — entrambi dietro `src/lib/services/routingService.js`, un livello di astrazione pensato per essere sostituito con un provider a pagamento senza toccare il resto dell'app
- **svelte-dnd-action** per il drag & drop delle tappe
- **vite-plugin-pwa** (Workbox) per manifest, service worker e cache offline dei tile mappa

## Avvio in locale

```bash
npm install
npm run dev
```

Apri l'URL mostrato in console (di norma `http://localhost:5173`).

### Build di produzione

```bash
npm run build
npm run preview
```

`npm run preview` avvia un server statico locale che serve la build di produzione (incluso service worker) — è il modo più realistico per testare l'installazione PWA prima del deploy.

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
- **Tile OpenStreetMap** (`tile.openstreetmap.org`): policy d'uso che vieta un carico eccessivo; per un'app con molti utenti è consigliato un provider di tile dedicato (es. **MapTiler**, **Stadia Maps**, **Mapbox**) anche gratuito nei piani base.

Per cambiare provider, basta scrivere un nuovo modulo in `src/lib/services/` con la stessa interfaccia (`geocode`, `reverseGeocode`, `route`/`routeSequence`) e aggiornare `routingService.js` — il resto dell'app non cambia.

## Note su Lighthouse / PWA

`npm run build && npm run preview` è il modo corretto per misurare il punteggio PWA con Lighthouse: in `npm run dev` il service worker non è attivo (registrazione automatica solo in build di produzione).
