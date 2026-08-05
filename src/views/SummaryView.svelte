<script>
  import { untrack } from 'svelte';
  import { currentTrip, stopsByDay, stops as allStops } from '../lib/stores/tripStore.js';
  import { tripTotals, dayTotals } from '../lib/stores/routeStore.js';
  import { dayWeather } from '../lib/stores/weatherStore.js';
  import { routeSequence } from '../lib/services/routingService.js';
  import { exportTripToFile, importTripFromFile } from '../lib/services/exportService.js';
  import { weatherCodeMeta } from '../lib/services/weatherService.js';
  import { pushToast } from '../lib/stores/uiStore.js';
  import MapView from '../lib/components/map/MapView.svelte';
  import {
    formatKm,
    formatDuration,
    formatCurrency,
    formatDate,
    formatDayDate,
    categoryMeta,
  } from '../lib/utils/format.js';
  import Printer from '@lucide/svelte/icons/printer';
  import Download from '@lucide/svelte/icons/download';
  import Upload from '@lucide/svelte/icons/upload';
  import Ticket from '@lucide/svelte/icons/ticket';

  let fullRoute = $state({ points: [], loading: true, estimated: false });
  let fileInput = $state();
  let importing = $state(false);

  $effect(() => {
    const orderedStops = $stopsByDay.flat();
    let cancelled = false;
    if (orderedStops.length < 2) {
      fullRoute = { points: [], loading: false, estimated: false };
      return;
    }
    // untrack: reading fullRoute here only to preserve the previous polyline
    // while the new one loads — without untrack, this write-that-reads-itself
    // makes the effect depend on its own output and re-fire endlessly.
    fullRoute = untrack(() => ({ points: fullRoute.points, loading: true, estimated: false }));
    routeSequence(orderedStops.map((s) => ({ lat: s.lat, lng: s.lng }))).then((res) => {
      if (cancelled) return;
      fullRoute = { points: res.geometry, loading: false, estimated: res.estimated };
    });
    return () => {
      cancelled = true;
    };
  });

  async function handleExport() {
    if (!$currentTrip) return;
    await exportTripToFile($currentTrip);
    pushToast('Viaggio esportato in JSON', { type: 'success' });
  }

  async function handleImportFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    importing = true;
    try {
      await importTripFromFile(file);
      pushToast('Viaggio importato', { type: 'success' });
    } catch (err) {
      pushToast(err.message || 'Import non riuscito', { type: 'error' });
    } finally {
      importing = false;
    }
  }

  function handlePrint() {
    window.print();
  }
</script>

{#if $currentTrip}
  <div class="summary scroll-y">
    <section class="stats-grid">
      <div class="stat-card">
        <span class="value">{$allStops.length}</span>
        <span class="label">tappe</span>
      </div>
      <div class="stat-card">
        <span class="value">{$currentTrip.daysCount}</span>
        <span class="label">giorni</span>
      </div>
      <div class="stat-card">
        <span class="value">{formatKm($tripTotals.distanceKm)}</span>
        <span class="label">distanza totale</span>
      </div>
      <div class="stat-card">
        <span class="value">{formatDuration($tripTotals.durationMin)}</span>
        <span class="label">tempo di guida</span>
      </div>
      {#if $tripTotals.tollCost > 0}
        <div class="stat-card">
          <span class="value">{formatCurrency($tripTotals.fuelCost)}</span>
          <span class="label">carburante</span>
        </div>
        <div class="stat-card">
          <span class="value">{formatCurrency($tripTotals.tollCost)}</span>
          <span class="label">pedaggi</span>
        </div>
        <div class="stat-card">
          <span class="value total">{formatCurrency($tripTotals.cost)}</span>
          <span class="label">costo totale</span>
        </div>
      {:else}
        <div class="stat-card">
          <span class="value">{formatCurrency($tripTotals.cost)}</span>
          <span class="label">costo stimato</span>
        </div>
      {/if}
    </section>

    <div class="actions-row no-print">
      <button class="action" onclick={handlePrint}><Printer size={14} strokeWidth={1.85} /> Stampa itinerario</button>
      <button class="action" onclick={handleExport}><Download size={14} strokeWidth={1.85} /> Esporta JSON</button>
      <button class="action" onclick={() => fileInput.click()} disabled={importing}>
        <Upload size={14} strokeWidth={1.85} /> {importing ? 'Importazione…' : 'Importa JSON'}
      </button>
      <input type="file" accept="application/json" bind:this={fileInput} onchange={handleImportFile} class="visually-hidden" />
    </div>

    <section class="map-section no-print">
      <h2>Percorso completo del viaggio</h2>
      <div class="map-box">
        <MapView
          stops={$allStops}
          routes={fullRoute.points.length > 1 ? [{ points: fullRoute.points, color: '#ec3013', weight: 5 }] : []}
          emptyHint="Aggiungi almeno due tappe per vedere il percorso completo"
        />
        {#if fullRoute.loading}
          <div class="map-overlay">Calcolo del percorso…</div>
        {:else if fullRoute.estimated}
          <div class="map-overlay">≈ Percorso stimato in linea d'aria (routing non raggiungibile)</div>
        {/if}
      </div>
    </section>

    <section class="itinerary">
      <h2 class="print-title">{$currentTrip.name}</h2>
      {#each $stopsByDay as dayStops, idx (idx)}
        <div class="day-block">
          <div class="day-block-header">
            <h3>
              Giorno {idx + 1}
              {#if $currentTrip.startDate}<span class="day-date">· {formatDate(formatDayDate($currentTrip.startDate, idx + 1))}</span>{/if}
              {#if $dayWeather[idx]?.status === 'done'}
                {@const w = $dayWeather[idx]}
                {@const WeatherIcon = weatherCodeMeta(w.code).icon}
                <span class="day-weather no-print" title={weatherCodeMeta(w.code).label}>
                  <WeatherIcon size={13} strokeWidth={1.85} />
                  {w.tempMax}°/{w.tempMin}°
                </span>
              {/if}
            </h3>
            {#if dayStops.length > 1}
              <span class="day-total">
                {formatKm($dayTotals[idx]?.distanceKm)} · {formatDuration($dayTotals[idx]?.durationMin)}
                {#if $dayTotals[idx]?.cost > 0}
                  · {formatCurrency($dayTotals[idx].cost)}
                {/if}
              </span>
            {/if}
          </div>
          {#if dayStops.length === 0}
            <p class="empty">Nessuna tappa in programma</p>
          {:else}
            <ol>
              {#each dayStops as stop (stop.id)}
                {@const CatIcon = categoryMeta(stop.category).icon}
                <li>
                  {#if stop.time}<span class="time">{stop.time}</span>{/if}
                  <span class="cat" aria-hidden="true"><CatIcon size={13} strokeWidth={1.85} /></span>
                  <span class="name">{stop.name}</span>
                  {#if stop.tollCost > 0}
                    <span class="toll" title="Pedaggio per questa tratta"><Ticket size={11} strokeWidth={1.85} /> {formatCurrency(stop.tollCost)}</span>
                  {/if}
                  {#if stop.notes}<span class="notes">— {stop.notes}</span>{/if}
                </li>
              {/each}
            </ol>
          {/if}
        </div>
      {/each}
    </section>
  </div>
{/if}

<style>
  .summary {
    padding: 1rem;
    max-width: 860px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  h2 {
    font-size: 0.95rem;
    font-weight: 700;
    margin-bottom: 0.65rem;
  }

  .print-title {
    display: none;
  }

  .stats-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
    gap: 0.7rem;
  }

  .stat-card {
    background: var(--color-bg-elevated);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    padding: 0.9rem;
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    transition:
      box-shadow var(--dur-base) var(--ease-out),
      transform var(--dur-base) var(--ease-out);
  }
  .stat-card:hover {
    box-shadow: var(--shadow-md);
    transform: translateY(-2px);
  }

  .stat-card:has(.value.total) {
    background: var(--color-accent);
    border-color: transparent;
  }
  .stat-card:has(.value.total) .label {
    color: color-mix(in srgb, var(--color-on-accent) 65%, transparent);
  }
  .stat-card:has(.value.total) .value.total {
    color: var(--color-on-accent);
  }

  .value {
    font-size: 1.3rem;
    font-weight: 700;
    letter-spacing: -0.01em;
  }
  .value.total {
    color: var(--color-gold);
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .label {
    font-size: 0.74rem;
    color: var(--color-text-faint);
    font-weight: 600;
  }

  .actions-row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem;
  }

  .action {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.5rem 0.85rem;
    border-radius: var(--radius-md);
    border: 1px solid var(--color-border-strong);
    background: var(--color-bg-elevated);
    color: var(--color-text);
    font-weight: 600;
    font-size: 0.8rem;
    cursor: pointer;
    transition: background var(--dur-fast) var(--ease-out);
  }
  .action:hover:not(:disabled) {
    background: var(--color-bg-sunken);
  }
  .action:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .map-box {
    position: relative;
    height: 320px;
    border-radius: var(--radius-lg);
    overflow: hidden;
    border: 1px solid var(--color-border);
  }

  .map-overlay {
    position: absolute;
    top: 10px;
    left: 50%;
    transform: translateX(-50%);
    background: var(--color-bg-elevated);
    border: 1px solid var(--color-border);
    color: var(--color-text-muted);
    font-size: 0.78rem;
    font-weight: 600;
    padding: 0.4rem 0.8rem;
    border-radius: var(--radius-full);
    box-shadow: var(--shadow-md);
    z-index: 400;
  }

  .day-block {
    padding: 1rem 0;
    border-bottom: 1px solid var(--color-border);
  }
  .day-block:last-child {
    border-bottom: none;
  }

  .day-block-header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.5rem;
    margin-bottom: 0.5rem;
  }

  .day-block-header h3 {
    font-size: 0.88rem;
    font-weight: 700;
  }

  .day-date {
    font-weight: 500;
    color: var(--color-text-faint);
    text-transform: capitalize;
  }

  .day-weather {
    display: inline-flex;
    align-items: center;
    gap: 0.2rem;
    margin-left: 0.5rem;
    font-weight: 600;
    font-size: 0.78rem;
    color: var(--color-text-muted);
  }
  .day-weather :global(svg) {
    color: var(--color-gold);
  }

  .day-total {
    font-size: 0.76rem;
    color: var(--color-text-muted);
    font-weight: 600;
    white-space: nowrap;
  }

  .empty {
    font-size: 0.82rem;
    color: var(--color-text-faint);
  }

  ol {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }

  li {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.85rem;
    line-height: 1.5;
  }

  .cat {
    display: flex;
    color: var(--color-text-faint);
    flex-shrink: 0;
  }

  .time {
    font-weight: 700;
    color: var(--color-primary);
    font-variant-numeric: tabular-nums;
    flex-shrink: 0;
  }

  .name {
    font-weight: 600;
  }

  .notes {
    color: var(--color-text-faint);
    font-size: 0.8rem;
  }

  .toll {
    display: inline-flex;
    align-items: center;
    gap: 0.2rem;
    font-size: 0.74rem;
    font-weight: 600;
    color: var(--color-text-muted);
    background: var(--color-bg-sunken);
    padding: 0.1rem 0.4rem;
    border-radius: var(--radius-full);
    flex-shrink: 0;
  }
</style>
