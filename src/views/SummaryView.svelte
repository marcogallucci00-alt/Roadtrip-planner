<script>
  import { currentTrip, stopsByDay, stops as allStops } from '../lib/stores/tripStore.js';
  import { tripTotals, dayTotals, dayLegs, dayTransfers } from '../lib/stores/routeStore.js';
  import { dayWeather } from '../lib/stores/weatherStore.js';
  import { activeVehicle } from '../lib/stores/vehicleStore.js';
  import { exportTripToFile, importTripFromFile } from '../lib/services/exportService.js';
  import { weatherCodeMeta } from '../lib/services/weatherService.js';
  import { pushToast } from '../lib/stores/uiStore.js';
  import MapView from '../lib/components/map/MapView.svelte';
  import CountUp from '../lib/components/ui/CountUp.svelte';
  import { buildDayRoutes } from '../lib/utils/mapRoutes.js';
  import {
    formatKm,
    formatDuration,
    formatCurrency,
    formatDate,
    formatDayDate,
    categoryMeta,
    dayColorVar,
  } from '../lib/utils/format.js';
  import Printer from '@lucide/svelte/icons/printer';
  import Download from '@lucide/svelte/icons/download';
  import Upload from '@lucide/svelte/icons/upload';
  import Ticket from '@lucide/svelte/icons/ticket';

  let fileInput = $state();
  let importing = $state(false);

  // The overview map reuses the very same legs the planner shows (cached,
  // per-day colours, estimates dashed) instead of asking the router for one
  // giant multi-waypoint route that could disagree with the per-day totals.
  let fullRoutes = $derived(buildDayRoutes(Array.from({ length: $currentTrip?.daysCount ?? 0 }, (_, i) => i + 1), $dayLegs, $dayTransfers));

  let loadingLegs = $derived($tripTotals.pending);
  let anyEstimate = $derived($tripTotals.hasEstimate);

  let perPerson = $derived($activeVehicle?.occupants > 1 ? $tripTotals.cost / $activeVehicle.occupants : null);
  let maxDayCost = $derived(Math.max(0.01, ...$dayTotals.map((d) => d.cost)));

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
    <div class="wrap">
      <header class="hero">
        <div>
          <span class="eyebrow">Riepilogo viaggio</span>
          <h1>{$currentTrip.name}</h1>
          <p class="meta">
            {$currentTrip.daysCount} {$currentTrip.daysCount === 1 ? 'giorno' : 'giorni'} · {$allStops.length} tappe
            {#if $currentTrip.startDate}· {formatDate($currentTrip.startDate)} – {formatDate($currentTrip.endDate)}{/if}
          </p>
        </div>
        <div class="actions-row no-print">
          <button class="action" onclick={handlePrint}><Printer size={14} strokeWidth={1.85} /> Stampa</button>
          <button class="action" onclick={handleExport}><Download size={14} strokeWidth={1.85} /> Esporta</button>
          <button class="action" onclick={() => fileInput.click()} disabled={importing}>
            <Upload size={14} strokeWidth={1.85} /> {importing ? 'Importazione…' : 'Importa'}
          </button>
          <input type="file" accept="application/json" bind:this={fileInput} onchange={handleImportFile} class="visually-hidden" />
        </div>
      </header>

      <section class="kpis" aria-label="Totali">
        <div class="kpi">
          <span class="label">Distanza</span>
          <span class="value">{#if loadingLegs && $tripTotals.distanceKm === 0}<span class="skeleton sk-num">000 km</span>{:else}<CountUp value={$tripTotals.distanceKm} format={formatKm} />{/if}</span>
        </div>
        <div class="kpi">
          <span class="label">Tempo di guida</span>
          <span class="value">{#if loadingLegs && $tripTotals.durationMin === 0}<span class="skeleton sk-num">0 h 00 min</span>{:else}<CountUp value={$tripTotals.durationMin} format={formatDuration} />{/if}</span>
        </div>
        <div class="kpi">
          <span class="label">Carburante</span>
          <span class="value">{#if loadingLegs && $tripTotals.fuelCost === 0}<span class="skeleton sk-num">00,00 €</span>{:else}<CountUp value={$tripTotals.fuelCost} format={formatCurrency} />{/if}</span>
        </div>
        <div class="kpi">
          <span class="label">Pedaggi</span>
          <span class="value"><CountUp value={$tripTotals.tollCost} format={formatCurrency} /></span>
          {#if $tripTotals.tollKm > 0}<span class="sub">{formatKm($tripTotals.tollKm)} a pedaggio{$tripTotals.tollCost === 0 ? ' · importi da inserire' : ''}</span>{/if}
        </div>
        <div class="kpi total">
          <span class="label">Costo totale</span>
          <span class="value">{#if loadingLegs && $tripTotals.cost === 0}<span class="skeleton sk-num">00,00 €</span>{:else}<CountUp value={$tripTotals.cost} format={formatCurrency} />{/if}</span>
          {#if perPerson != null}<span class="sub">{formatCurrency(perPerson)} a persona</span>{/if}
        </div>
      </section>

      {#if loadingLegs || anyEstimate}
        <p class="status no-print" role="status">
          {#if loadingLegs}Calcolo dei percorsi in corso: i totali si aggiornano man mano.{:else}Alcune tratte sono stime in linea d'aria perché il servizio di routing non ha risposto.{/if}
        </p>
      {/if}

      <section class="map-section no-print">
        <h2>Percorso completo</h2>
        <div class="map-box">
          <MapView stops={$allStops} routes={fullRoutes} emptyHint="Aggiungi almeno due tappe per vedere il percorso completo" />
          {#if $currentTrip.daysCount > 1}
            <div class="legend">
              {#each Array($currentTrip.daysCount) as _, i (i)}
                <span class="legend-item"><span class="swatch" style="background: {dayColorVar(i + 1)}"></span>G{i + 1}</span>
              {/each}
            </div>
          {/if}
        </div>
      </section>

      {#if $currentTrip.daysCount > 1}
        <section class="breakdown no-print">
          <h2>Costi per giorno</h2>
          <ul>
            {#each $dayTotals as d, idx (idx)}
              <li>
                <span class="bd-day"><span class="swatch" style="background: {dayColorVar(idx + 1)}"></span>Giorno {idx + 1}</span>
                <span class="bd-bar"><span style="width: {(d.cost / maxDayCost) * 100}%; background: {dayColorVar(idx + 1)}"></span></span>
                <span class="bd-km">{formatKm(d.distanceKm)}</span>
                <span class="bd-cost">{formatCurrency(d.cost)}</span>
              </li>
            {/each}
          </ul>
        </section>
      {/if}

      <section class="itinerary">
        <h2 class="print-title">{$currentTrip.name}</h2>
        <h2 class="no-print">Itinerario</h2>
        {#each $stopsByDay as dayStops, idx (idx)}
          <div class="day-block" style="--day-color: {dayColorVar(idx + 1)}">
            <div class="day-block-header">
              <h3>
                <span class="day-badge">{idx + 1}</span>
                Giorno {idx + 1}
                {#if $currentTrip.startDate}<span class="day-date">{formatDate(formatDayDate($currentTrip.startDate, idx + 1))}</span>{/if}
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
                    · <b>{formatCurrency($dayTotals[idx].cost)}</b>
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
                    <span class="time">{stop.time ?? ''}</span>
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
  </div>
{/if}

<style>
  .summary {
    height: 100%;
  }
  .wrap {
    max-width: 980px;
    margin: 0 auto;
    padding: 1.5rem 1rem calc(3rem + var(--nav-clear));
    display: flex;
    flex-direction: column;
    gap: 1.6rem;
  }
  @media (min-width: 900px) {
    .wrap {
      padding: 2.25rem 2rem 4rem;
      gap: 2rem;
    }
  }

  .hero {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem 2rem;
    align-items: flex-end;
    justify-content: space-between;
  }
  .eyebrow {
    font-size: var(--text-eyebrow);
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--color-text-faint);
  }
  h1 {
    font-size: clamp(1.7rem, 4vw, 2.6rem);
    letter-spacing: -0.035em;
    line-height: 1.05;
    margin-top: 0.3rem;
  }
  .meta {
    margin-top: 0.5rem;
    font-size: 0.88rem;
    color: var(--color-text-muted);
  }

  h2 {
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: var(--color-text-faint);
    margin-bottom: 0.8rem;
  }
  .print-title {
    display: none;
  }

  .kpis {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 0.75rem;
  }
  .kpi.total {
    grid-column: span 2;
  }
  @media (min-width: 640px) {
    .kpis {
      grid-template-columns: repeat(6, 1fr);
    }
    .kpi {
      grid-column: span 2;
    }
    .kpi.total {
      grid-column: span 2;
    }
  }
  @media (min-width: 900px) {
    .kpis {
      grid-template-columns: repeat(5, 1fr);
    }
    .kpi,
    .kpi.total {
      grid-column: auto;
    }
  }

  .kpi {
    background: var(--color-bg-elevated);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    padding: 1rem 1.05rem;
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    box-shadow: var(--shadow-xs);
  }
  .kpi .label {
    font-size: var(--text-eyebrow);
    font-weight: 700;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: var(--color-text-faint);
  }
  .kpi .value {
    font-size: 1.55rem;
    font-weight: 700;
    letter-spacing: -0.035em;
    line-height: 1.1;
  }
  .sk-num {
    border-radius: 6px;
  }
  .kpi.total .skeleton {
    background-color: rgba(255, 255, 255, 0.12);
  }
  .kpi .sub {
    font-size: 0.74rem;
    color: var(--color-text-muted);
    font-weight: 500;
  }
  .kpi.total {
    background: var(--chrome-bg);
    border-color: transparent;
  }
  .kpi.total .label,
  .kpi.total .sub {
    color: rgba(255, 255, 255, 0.6);
  }
  .kpi.total .value {
    color: #fff;
  }

  .status {
    font-size: 0.8rem;
    color: var(--color-warning);
    background: var(--color-warning-soft);
    padding: 0.6rem 0.85rem;
    border-radius: var(--radius-sm);
    font-weight: 500;
  }

  .actions-row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .action {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.55rem 0.9rem;
    border-radius: var(--radius-sm);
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
    height: 380px;
    border-radius: var(--radius-lg);
    overflow: hidden;
    border: 1px solid var(--color-border);
    box-shadow: var(--shadow-sm);
  }
  .legend {
    position: absolute;
    left: 12px;
    top: 12px;
    z-index: 400;
    display: flex;
    gap: 0.6rem;
    padding: 0.4rem 0.7rem;
    border-radius: var(--radius-full);
    background: color-mix(in srgb, var(--color-bg-elevated) 90%, transparent);
    backdrop-filter: blur(6px);
    box-shadow: var(--shadow-sm);
    font-size: 0.72rem;
    font-weight: 700;
  }
  .legend-item {
    display: flex;
    align-items: center;
    gap: 0.3rem;
  }
  .swatch {
    display: inline-block;
    width: 9px;
    height: 9px;
    border-radius: 3px;
    flex-shrink: 0;
  }

  .breakdown ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    background: var(--color-bg-elevated);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    overflow: hidden;
  }
  .breakdown li {
    display: grid;
    grid-template-columns: 6.5rem 1fr 4.5rem 5.5rem;
    align-items: center;
    gap: 0.9rem;
    padding: 0.75rem 1rem;
    font-size: 0.84rem;
  }
  .breakdown li + li {
    border-top: 1px solid var(--color-border);
  }
  .bd-day {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-weight: 600;
  }
  .bd-bar {
    height: 6px;
    border-radius: var(--radius-full);
    background: var(--color-bg-sunken);
    overflow: hidden;
  }
  .bd-bar span {
    display: block;
    height: 100%;
    border-radius: var(--radius-full);
  }
  .bd-km {
    color: var(--color-text-muted);
    text-align: right;
  }
  .bd-cost {
    font-weight: 700;
    text-align: right;
  }
  @media (max-width: 520px) {
    .breakdown li {
      grid-template-columns: 5.5rem 1fr 5rem;
    }
    .bd-km {
      display: none;
    }
  }

  .day-block {
    padding: 1.1rem 0;
    border-top: 1px solid var(--color-border);
  }
  .day-block-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0.4rem 1rem;
    margin-bottom: 0.7rem;
  }
  .day-block-header h3 {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    font-size: 0.98rem;
  }
  .day-badge {
    width: 26px;
    height: 26px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 8px;
    background: var(--day-color);
    color: #fff;
    font-size: 0.8rem;
    font-weight: 800;
  }
  .day-date {
    font-weight: 500;
    font-size: 0.8rem;
    color: var(--color-text-muted);
    text-transform: capitalize;
  }
  .day-weather {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    font-weight: 600;
    font-size: 0.78rem;
    color: var(--color-text-muted);
  }
  .day-weather :global(svg) {
    color: var(--color-gold);
  }
  .day-total {
    font-size: 0.8rem;
    color: var(--color-text-muted);
    font-weight: 500;
    white-space: nowrap;
  }
  .day-total b {
    color: var(--color-text);
  }

  .empty {
    font-size: 0.82rem;
    color: var(--color-text-faint);
  }

  ol {
    list-style: none;
    margin: 0;
    padding: 0 0 0 0.4rem;
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    border-left: 2px solid color-mix(in srgb, var(--day-color) 35%, transparent);
    margin-left: 0.8rem;
  }
  li {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    font-size: 0.88rem;
    line-height: 1.5;
    padding: 0.3rem 0 0.3rem 0.7rem;
  }
  .time {
    width: 2.6rem;
    flex-shrink: 0;
    font-weight: 700;
    color: var(--color-text);
    font-variant-numeric: tabular-nums;
  }
  .cat {
    display: flex;
    color: var(--color-text-faint);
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
    padding: 0.1rem 0.45rem;
    border-radius: var(--radius-full);
    flex-shrink: 0;
  }
</style>
