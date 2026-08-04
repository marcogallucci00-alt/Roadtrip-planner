<script>
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';
  import L from 'leaflet';
  import { stopIcon } from './markerIcon.js';
  import { dayColorHex } from '../../utils/format.js';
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

  // CARTO's free basemaps are built on OpenStreetMap data but render it in a
  // much cleaner, low-clutter style than the default OSM raster tiles — and
  // they come in a matching light/dark pair, so the map stops clashing with
  // the app's own theme.
  const TILE_LIGHT = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
  const TILE_DARK = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
  const TILE_ATTRIBUTION =
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

  let mapEl;
  let map;
  let tileLayer;
  let markersLayer;
  let routesLayer;
  const markerRefs = new Map();
  let lastHighlighted = null;
  let hasFitOnce = false;

  const resolveColor = (stop) => (colorFor ? colorFor(stop) : dayColorHex(stop.day));

  onMount(() => {
    map = L.map(mapEl, {
      zoomControl: false,
      attributionControl: true,
      minZoom: 3,
    }).setView([46.5, 10.5], 6);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    tileLayer = L.tileLayer(get(isDarkMode) ? TILE_DARK : TILE_LIGHT, {
      maxZoom: 20,
      subdomains: 'abcd',
      attribution: TILE_ATTRIBUTION,
    }).addTo(map);

    routesLayer = L.layerGroup().addTo(map);
    markersLayer = L.layerGroup().addTo(map);

    map.on('click', (e) => {
      if (addMode && onMapClick) onMapClick({ lat: e.latlng.lat, lng: e.latlng.lng });
    });

    return () => {
      map.remove();
      map = null;
    };
  });

  // Swap the basemap when the app theme changes.
  $effect(() => {
    const dark = $isDarkMode;
    if (!map) return;
    const url = dark ? TILE_DARK : TILE_LIGHT;
    if (tileLayer) map.removeLayer(tileLayer);
    tileLayer = L.tileLayer(url, { maxZoom: 20, subdomains: 'abcd', attribution: TILE_ATTRIBUTION }).addTo(map);
    tileLayer.bringToBack();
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
    if (!map || !markersLayer) return;
    markersLayer.clearLayers();
    markerRefs.clear();
    for (const stop of list) {
      const marker = L.marker([stop.lat, stop.lng], {
        icon: stopIcon(resolveColor(stop), stop.category),
        keyboard: true,
        title: stop.name,
      });
      marker.bindTooltip(stop.name, { direction: 'top', offset: [0, -32] });
      marker.on('click', () => onSelectStop(stop.id));
      marker.addTo(markersLayer);
      markerRefs.set(stop.id, marker);
    }
    lastHighlighted = null;
    applyHighlight(highlightedId);

    if (list.length) {
      const bounds = L.latLngBounds(list.map((s) => [s.lat, s.lng]));
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14 });
      hasFitOnce = true;
    } else if (!hasFitOnce) {
      map.setView([46.5, 10.5], 5.5);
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

  // Redraw route polylines. Each route gets a white casing beneath the
  // colored line so it stays legible over both light and dark tiles.
  $effect(() => {
    const list = routes;
    if (!map || !routesLayer) return;
    routesLayer.clearLayers();
    for (const r of list) {
      if (!r.points?.length) continue;
      const weight = r.weight ?? 5;
      L.polyline(r.points, {
        color: '#ffffff',
        weight: weight + 4,
        opacity: 0.9,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(routesLayer);
      L.polyline(r.points, {
        color: r.color || '#1f3e72',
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
