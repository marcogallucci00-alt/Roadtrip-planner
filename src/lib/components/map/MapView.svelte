<script>
  import { onMount, untrack } from 'svelte';
  import { get } from 'svelte/store';
  import L from 'leaflet';
  import { stopIcon } from './markerIcon.js';
  import { dayColorHex, adaptDayColor } from '../../utils/format.js';
  import { isDarkMode } from '../../stores/uiStore.js';
  import MapPin from '@lucide/svelte/icons/map-pin';

  let {
    stops = [],
    routes = [], // [{ points: [[lat,lng],...], color, dashed, weight }]
    highlightedId = null,
    addMode = false,
    colorFor = null, // (stop) => hex color; defaults to per-day color
    onSelectStop = () => {},
    onMapClick = null,
    emptyHint = null,
  } = $props();

  // Esri's Light/Dark Gray Canvas: a muted, label-light basemap in a matching
  // light/dark pair, so routes and pins carry the colour and the map never
  // fights the app's theme. (CARTO's free raster basemaps, used before, now
  // answer every tile with an "API KEY REQUIRED" watermark.) The base layer
  // has no place names; the transparent "Reference" layer on top adds them.
  const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas';
  const TILE_ATTRIBUTION =
    'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

  function createBaseLayer(dark) {
    const name = dark ? 'World_Dark_Gray' : 'World_Light_Gray';
    // Esri has no imagery past z16: Leaflet stretches the z16 tiles beyond that.
    const opts = { maxZoom: 19, maxNativeZoom: 16, attribution: TILE_ATTRIBUTION };
    const base = L.tileLayer(`${ESRI}/${name}_Base/MapServer/tile/{z}/{y}/{x}`, opts);
    base.once('load', () => (tilesReady = true));
    return L.layerGroup([
      base,
      L.tileLayer(`${ESRI}/${name}_Reference/MapServer/tile/{z}/{y}/{x}`, { ...opts, attribution: '', pane: 'labels' }),
    ]);
  }

  let mapEl;
  let map;
  let tileLayer;
  let markersLayer;
  let routesLayer;
  const markerRefs = new Map();
  let lastHighlighted = null;
  let hasFitOnce = false;
  let tilesReady = $state(false);
  let userMoved = false;
  let lastFitList = null;

  function fitToStops(list) {
    if (!map) return;
    if (list.length) {
      map.fitBounds(L.latLngBounds(list.map((s) => [s.lat, s.lng])), { padding: [48, 48], maxZoom: 14, animate: false });
      hasFitOnce = true;
    } else if (!hasFitOnce) {
      map.setView([46.5, 10.5], 5.5);
    }
  }

  const resolveColor = (stop) => (colorFor ? colorFor(stop) : dayColorHex(stop.day, get(isDarkMode)));

  onMount(() => {
    map = L.map(mapEl, {
      zoomControl: false,
      attributionControl: true,
      minZoom: 3,
    }).setView([46.5, 10.5], 6);

    // Place names sit above the base tiles but below routes and pins.
    const labels = map.createPane('labels');
    labels.style.zIndex = '250';
    labels.style.pointerEvents = 'none';

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    tileLayer = createBaseLayer(get(isDarkMode)).addTo(map);

    routesLayer = L.layerGroup().addTo(map);
    markersLayer = L.layerGroup().addTo(map);

    map.on('click', (e) => {
      if (addMode && onMapClick) onMapClick({ lat: e.latlng.lat, lng: e.latlng.lng });
    });

    // Containers are often sized after first paint (flex layouts, panels,
    // modals): keep Leaflet's idea of the size current, and re-fit the stops
    // if the user hasn't started panning/zooming yet.
    const userEvents = ['mousedown', 'touchstart', 'wheel'];
    const markMoved = () => (userMoved = true);
    userEvents.forEach((ev) => mapEl.addEventListener(ev, markMoved, { passive: true }));
    const resizeObserver = new ResizeObserver(() => {
      if (!map) return;
      map.invalidateSize();
      if (!userMoved) fitToStops(stops);
    });
    resizeObserver.observe(mapEl);

    return () => {
      resizeObserver.disconnect();
      userEvents.forEach((ev) => mapEl.removeEventListener(ev, markMoved));
      map.remove();
      map = null;
    };
  });

  // Swap the basemap when the app theme changes.
  $effect(() => {
    const dark = $isDarkMode;
    if (!map) return;
    if (tileLayer) map.removeLayer(tileLayer);
    tileLayer = createBaseLayer(dark).addTo(map);
  });

  function applyHighlight(id) {
    if (lastHighlighted && markerRefs.has(lastHighlighted)) {
      const prevStop = stops.find((s) => s.id === lastHighlighted);
      if (prevStop) markerRefs.get(lastHighlighted).setIcon(stopIcon(resolveColor(prevStop), prevStop.category));
    }
    if (id && markerRefs.has(id)) {
      const stop = stops.find((s) => s.id === id);
      if (stop) {
        const marker = markerRefs.get(id);
        marker.setIcon(stopIcon(resolveColor(stop), stop.category, { active: true }));
        marker.setZIndexOffset(1000);
      }
    }
    lastHighlighted = id;
  }

  // Rebuild markers when the stop set changes.
  $effect(() => {
    const list = stops;
    void $isDarkMode; // pins use theme-specific day colours: rebuild on theme change
    if (!map || !markersLayer) return;
    markersLayer.clearLayers();
    markerRefs.clear();
    for (const stop of list) {
      const marker = L.marker([stop.lat, stop.lng], {
        icon: stopIcon(resolveColor(stop), stop.category),
        keyboard: true,
        title: stop.name,
      });
      marker.bindTooltip(stop.name, { direction: 'top', offset: [0, -16] });
      marker.on('click', () => onSelectStop(stop.id));
      marker.addTo(markersLayer);
      markerRefs.set(stop.id, marker);
    }
    lastHighlighted = null;
    // untrack: a highlight change must restyle one marker, not rebuild all and re-fit the view.
    untrack(() => applyHighlight(highlightedId));

    if (list !== lastFitList) {
      lastFitList = list;
      userMoved = false;
      fitToStops(list);
    }
  });

  // Just re-style markers when the highlight changes (no full rebuild).
  $effect(() => {
    const id = highlightedId;
    if (!map) return;
    applyHighlight(id);
    if (id && markerRefs.has(id)) {
      const stop = stops.find((s) => s.id === id);
      if (stop) map.panTo([stop.lat, stop.lng]);
    }
  });

  // Redraw route polylines. Each route gets a casing (white on the light map,
  // near-black on the dark one) beneath the coloured line so it stays legible.
  $effect(() => {
    const list = routes;
    const casing = $isDarkMode ? '#0b0c0f' : '#ffffff';
    if (!map || !routesLayer) return;
    routesLayer.clearLayers();
    for (const r of list) {
      if (!r.points?.length) continue;
      const weight = r.weight ?? 5;
      L.polyline(r.points, {
        color: casing,
        weight: weight + 4,
        opacity: r.dashed ? 0.5 : 0.85,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(routesLayer);
      L.polyline(r.points, {
        color: adaptDayColor(r.color || '#e8391d', $isDarkMode),
        weight,
        opacity: r.opacity ?? 0.95,
        dashArray: r.dashed ? '2 10' : null,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(routesLayer);
    }
  });

  $effect(() => {
    if (!mapEl) return;
    mapEl.classList.toggle('add-mode', !!addMode);
  });
</script>

<div class="map-wrap">
  <div class="map" bind:this={mapEl}></div>
  <div class="map-skeleton" class:gone={tilesReady} aria-hidden="true"></div>
  {#if addMode}
    <div class="add-hint"><MapPin size={13} strokeWidth={1.85} /> Tocca la mappa per aggiungere una tappa</div>
  {:else if emptyHint && stops.length === 0}
    <div class="add-hint subtle">{emptyHint}</div>
  {/if}
</div>

<style>
  .map-wrap {
    position: relative;
    width: 100%;
    height: 100%;
    min-height: 220px;
    background: var(--color-bg-sunken);
    /* Leaflet's own panes/controls use z-index up to 1000 — isolate so they
       can never stack above page chrome (modals, nav, toasts) that sits
       outside this box, no matter how the surrounding layout changes. */
    isolation: isolate;
  }

  .map {
    width: 100%;
    height: 100%;
  }

  /* Shimmering placeholder (with a faint grid, like unloaded tiles) until the first tiles arrive. */
  .map-skeleton {
    position: absolute;
    inset: 0;
    z-index: 350;
    pointer-events: none;
    background:
      linear-gradient(100deg, transparent 25%, color-mix(in srgb, var(--color-bg-elevated) 60%, transparent) 50%, transparent 75%) 0 0 / 250% 100%,
      linear-gradient(var(--color-border) 1px, transparent 1px) 0 0 / 64px 64px,
      linear-gradient(90deg, var(--color-border) 1px, transparent 1px) 0 0 / 64px 64px,
      var(--color-bg-sunken);
    animation: skeleton-sweep 1.6s ease-in-out infinite;
    transition: opacity 500ms ease;
  }
  .map-skeleton.gone {
    opacity: 0;
  }

  .map :global(.add-mode) {
    cursor: crosshair;
  }

  .add-hint {
    position: absolute;
    top: 12px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 0.4rem;
    background: var(--gradient-primary);
    color: var(--color-on-primary);
    font-size: 0.8rem;
    font-weight: 600;
    padding: 0.45rem 0.8rem;
    border-radius: var(--radius-full);
    box-shadow: var(--shadow-md);
    z-index: 400;
    pointer-events: none;
    white-space: nowrap;
  }

  .add-hint.subtle {
    background: var(--color-bg-elevated);
    color: var(--color-text-muted);
    border: 1px solid var(--color-border);
  }
</style>
