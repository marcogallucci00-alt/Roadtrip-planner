<script>
  import { untrack } from 'svelte';
  import { dndzone } from 'svelte-dnd-action';
  import { flip } from 'svelte/animate';
  import StopCard from './StopCard.svelte';
  import { formatKm, formatDuration, formatCurrency, formatDayDate, formatDate, dayColorVar } from '../../utils/format.js';
  import { fuelTypeMeta } from '../../stores/vehicleStore.js';
  import Plus from '@lucide/svelte/icons/plus';
  import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import Fuel from '@lucide/svelte/icons/fuel';
  import Ticket from '@lucide/svelte/icons/ticket';
  import WandSparkles from '@lucide/svelte/icons/wand-sparkles';
  import { weatherCodeMeta } from '../../services/weatherService.js';
  import { stopWeather } from '../../stores/weatherStore.js';
  import { dayBreaks } from '../../stores/breakStore.js';
  import Coffee from '@lucide/svelte/icons/coffee';
  import Moon from '@lucide/svelte/icons/moon';
  import CircleCheck from '@lucide/svelte/icons/circle-check';
  import { recalculateRoutes } from '../../stores/routeStore.js';
  import { activeView } from '../../stores/uiStore.js';

  let {
    day,
    stops = [],
    legs = [],
    transfer = null,
    totals = null,
    vehicle = null,
    weather = null,
    startDate = null,
    highlightedId = null,
    onSelectStop = () => {},
    onEditStop = () => {},
    onDuplicateStop = () => {},
    onDeleteStop = () => {},
    onReorder = () => {},
    onAddStop = () => {},
    onOptimize = () => {},
  } = $props();

  let items = $state(untrack(() => stops));
  $effect(() => {
    items = stops;
  });

  function handleConsider(e) {
    items = e.detail.items;
  }
  function handleFinalize(e) {
    items = e.detail.items;
    onReorder(day, e.detail.items);
  }

  let dateLabel = $derived(startDate ? formatDate(formatDayDate(startDate, day)) : null);

  let expandedLegs = $state(new Set());
  function toggleLeg(key) {
    const next = new Set(expandedLegs);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    expandedLegs = next;
  }

  /** Short explanation of how a leg was computed, shown in the expanded detail. */
  function routingNote(leg, toStop) {
    const wantsNoToll = !!toStop?.avoidTolls;
    if (leg.estimated) return { tone: 'warn', text: "Stima in linea d'aria: nessun servizio di routing ha risposto.", retry: true };
    if (leg.fallbackFrom === 'ors') {
      return { tone: 'warn', text: `OpenRouteService non disponibile (${leg.error?.message ?? 'errore'}): tratta calcolata con OSRM.`, retry: true };
    }
    if (wantsNoToll && leg.tollsExcluded) return { tone: 'ok', text: 'Percorso senza autostrade a pedaggio (OpenRouteService).' };
    if (wantsNoToll && leg.tollAvoidFailed) return { tone: 'warn', text: 'Nessun percorso alternativo senza pedaggio: mostrato il percorso standard.' };
    if (wantsNoToll) return { tone: 'warn', text: 'Il tracciato non evita i pedaggi: serve una chiave OpenRouteService.', settings: true };
    return null;
  }

  function fuelAmount(distanceKm) {
    if (!vehicle) return null;
    return (distanceKm / 100) * vehicle.consumption;
  }
</script>

<section class="day-column" style="--day-color: {dayColorVar(day)}">
  <header>
    <span class="day-badge" aria-hidden="true">{day}</span>
    <div class="title">
      <h3>Giorno {day}</h3>
      <span class="subline">
        {#if dateLabel}<span class="date">{dateLabel}</span>{/if}
        {#if weather?.status === 'done'}
          {@const WeatherIcon = weatherCodeMeta(weather.code).icon}
          <span class="weather" title={weatherCodeMeta(weather.code).label}>
            <WeatherIcon size={13} strokeWidth={1.85} />
            {weather.tempMax}°<span class="temp-min">/{weather.tempMin}°</span>
          </span>
        {/if}
        {#if !dateLabel && weather?.status !== 'done'}
          <span class="date">{items.length} {items.length === 1 ? 'tappa' : 'tappe'}</span>
        {/if}
      </span>
    </div>
    {#if items.length >= 3}
      <button class="optimize-btn" onclick={() => onOptimize(day)} title="Riordina le tappe per ridurre la distanza">
        <WandSparkles size={13} strokeWidth={1.85} /> Ottimizza
      </button>
    {/if}
  </header>

  {#if totals && (items.length > 1 || transfer)}
    <div class="totals">
      {#if totals.pending && totals.distanceKm === 0}
        <span class="skeleton sk-chip">000 km</span>
        <span class="skeleton sk-chip">0 h 00 min</span>
        <span class="skeleton sk-chip">00,00 €</span>
      {:else}
        <span class="stat"><b>{formatKm(totals.distanceKm)}</b></span>
        <span class="stat"><b>{formatDuration(totals.durationMin)}</b></span>
        {#if vehicle && totals.cost > 0}
          <span class="stat cost"><b>{formatCurrency(totals.cost)}</b></span>
        {/if}
        {#if totals.tollKm > 0}
          <span class="stat" title="Chilometri su autostrada a pedaggio"><Ticket size={12} strokeWidth={1.85} /> {formatKm(totals.tollKm)}</span>
        {/if}
        {#if totals.hasEstimate}<span class="stat warn" title="Alcune tratte sono stime in linea d'aria">≈ stima</span>{/if}
        {#if totals.pending}<span class="pending-dot" title="Calcolo di alcune tratte in corso"></span>{/if}
      {/if}
    </div>
  {/if}

  {#if transfer}
    <div class="transfer">
      <Moon size={12} strokeWidth={1.85} />
      {#if transfer.status === 'loading'}
        <span class="skeleton sk-line">Trasferimento dal giorno precedente: calcolo in corso</span>
      {:else if transfer.status === 'error'}
        <span class="warn">Trasferimento dal giorno precedente: percorso non disponibile</span>
      {:else}
        <span>
          Da <b>{transfer.from.name}</b> · {formatKm(transfer.distanceKm)} · {formatDuration(transfer.durationMin)}
          {#if transfer.cost?.total > 0}· {formatCurrency(transfer.cost.total)}{/if}
          {#if transfer.estimated}<span title="Stima in linea d'aria">≈</span>{/if}
        </span>
      {/if}
    </div>
  {/if}

  <div class="list" use:dndzone={{ items, flipDurationMs: 180, morphDisabled: true }} onconsider={handleConsider} onfinalize={handleFinalize}>
    {#each items as stop, i (stop.id)}
      <div animate:flip={{ duration: 180 }}>
        <StopCard
          {stop}
          index={i + 1}
          highlighted={stop.id === highlightedId}
          weather={$stopWeather.get(stop.id)}
          onSelect={onSelectStop}
          onEdit={onEditStop}
          onDuplicate={onDuplicateStop}
          onDelete={onDeleteStop}
        />
        {#if legs[i]}
          {@const leg = legs[i]}
          {@const destStop = items[i + 1]}
          {@const legKey = `${stop.id}-${destStop?.id}`}
          {@const expanded = expandedLegs.has(legKey)}
          {@const tollCost = Number(destStop?.tollCost) || 0}
          {@const fuelCost = leg.cost?.total || 0}
          {@const legTotal = fuelCost + tollCost}
          {@const breakInfo = $dayBreaks[day - 1]?.[i]}
          {@const note = leg.status === 'done' ? routingNote(leg, destStop) : null}
          <div class="leg-connector">
            <span class="line" aria-hidden="true"></span>
            {#if leg.status === 'loading'}
              <span class="skeleton sk-line" aria-label="Calcolo della tratta in corso">00 km · 0 h 00 min</span>
            {:else if leg.status === 'error'}
              <span class="leg-text warn"><TriangleAlert size={11} strokeWidth={1.85} /> percorso non disponibile</span>
            {:else}
              <button class="leg-summary" onclick={() => toggleLeg(legKey)} aria-expanded={expanded}>
                <span class="leg-text">
                  {formatKm(leg.distanceKm)} · {formatDuration(leg.durationMin)}
                  {#if legTotal > 0}
                    · {formatCurrency(legTotal)}
                  {/if}
                  {#if leg.estimated}<span class="approx" title="Stima in linea d'aria">≈</span>{/if}
                  {#if leg.tollsExcluded}<span class="pill ok" title="Percorso senza pedaggi">no pedaggio</span>{:else if note?.tone === 'warn' && destStop?.avoidTolls}<span class="pill warn" title="Il percorso non evita i pedaggi">pedaggio non evitato</span>{/if}
                  {#if breakInfo}<Coffee size={11} strokeWidth={1.85} class="break-hint" />{/if}
                </span>
                <ChevronDown size={12} strokeWidth={2} class="chevron {expanded ? 'open' : ''}" />
              </button>
              {#if expanded}
                <div class="leg-detail">
                  {#if vehicle}
                    <div class="detail-row">
                      <Fuel size={12} strokeWidth={1.85} />
                      <span class="detail-label">Carburante ({fuelAmount(leg.distanceKm)?.toFixed(1)} {fuelTypeMeta(vehicle.fuelType).unit.split('/')[0]})</span>
                      <span class="detail-value">{formatCurrency(fuelCost)}</span>
                    </div>
                  {/if}
                  {#if tollCost > 0}
                    <div class="detail-row">
                      <Ticket size={12} strokeWidth={1.85} />
                      <span class="detail-label">Pedaggio</span>
                      <span class="detail-value">{formatCurrency(tollCost)}</span>
                    </div>
                  {/if}
                  {#if leg.tollKm != null}
                    <div class="detail-row">
                      <Ticket size={12} strokeWidth={1.85} />
                      <span class="detail-label">Su autostrada a pedaggio</span>
                      <span class="detail-value">{formatKm(leg.tollKm)}</span>
                    </div>
                  {/if}
                  {#if legTotal > 0}
                    <div class="detail-row total">
                      <span class="detail-label">Totale tratta</span>
                      <span class="detail-value">{formatCurrency(legTotal)}</span>
                    </div>
                    {#if vehicle?.occupants > 1}
                      <div class="detail-row">
                        <span class="detail-label">A persona ({vehicle.occupants})</span>
                        <span class="detail-value">{formatCurrency(legTotal / vehicle.occupants)}</span>
                      </div>
                    {/if}
                  {/if}
                  {#if breakInfo}
                    <div class="break-row">
                      <Coffee size={13} strokeWidth={1.85} />
                      <span>
                        {breakInfo.breakCount > 1 ? `${breakInfo.breakCount} pause consigliate` : 'Pausa consigliata'} dopo ~2h di guida
                        {#if breakInfo.status === 'done' && breakInfo.label}
                          , verso {breakInfo.label}
                        {/if}
                      </span>
                    </div>
                  {/if}
                  {#if note}
                    <div class="note {note.tone}">
                      {#if note.tone === 'ok'}<CircleCheck size={13} strokeWidth={1.85} />{:else}<TriangleAlert size={13} strokeWidth={1.85} />{/if}
                      <span>
                        {note.text}
                        {#if note.retry}<button class="link" onclick={recalculateRoutes}>Riprova</button>{/if}
                        {#if note.settings}<button class="link" onclick={() => activeView.set('settings')}>Apri impostazioni</button>{/if}
                      </span>
                    </div>
                  {/if}
                </div>
              {/if}
            {/if}
          </div>
        {/if}
      </div>
    {/each}

    {#if items.length === 0}
      <p class="empty">Nessuna tappa. Aggiungine una per iniziare la giornata.</p>
    {/if}
  </div>

  <button class="add-btn" onclick={() => onAddStop(day)}><Plus size={14} strokeWidth={2} /> Aggiungi tappa</button>
</section>

<style>
  .day-column {
    display: flex;
    flex-direction: column;
    background: var(--color-bg-sunken);
    border-radius: var(--radius-lg);
    padding-bottom: 0.25rem;
  }

  header {
    display: flex;
    align-items: center;
    gap: 0.7rem;
    padding: 0.9rem 0.9rem 0.4rem;
  }

  .day-badge {
    width: 30px;
    height: 30px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 10px;
    background: var(--day-color);
    color: #fff;
    font-weight: 800;
    font-size: 0.9rem;
  }

  .title {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }
  h3 {
    font-size: 0.98rem;
    letter-spacing: -0.02em;
  }

  .subline {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    margin-top: 0.05rem;
  }
  .date {
    font-size: 0.74rem;
    color: var(--color-text-muted);
    text-transform: capitalize;
    font-weight: 500;
  }
  .weather {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    font-size: 0.74rem;
    font-weight: 600;
    color: var(--color-text-muted);
  }
  .weather :global(svg) {
    color: var(--color-gold);
  }
  .temp-min {
    color: var(--color-text-faint);
    font-weight: 500;
  }

  .optimize-btn {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.35rem 0.65rem;
    border-radius: var(--radius-full);
    border: 1px solid var(--color-border-strong);
    background: var(--color-bg-elevated);
    color: var(--color-text-muted);
    font-weight: 600;
    font-size: 0.72rem;
    cursor: pointer;
    transition: all var(--dur-fast) var(--ease-out);
  }
  .optimize-btn:hover {
    border-color: var(--color-accent);
    color: var(--color-accent);
  }

  .totals {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.35rem;
    padding: 0.2rem 0.9rem 0.55rem;
  }
  .stat {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.18rem 0.55rem;
    border-radius: var(--radius-full);
    background: var(--color-bg-elevated);
    border: 1px solid var(--color-border);
    font-size: 0.74rem;
    color: var(--color-text-muted);
    font-weight: 500;
  }
  .stat b {
    font-weight: 700;
    color: var(--color-text);
  }
  .stat.cost b {
    color: var(--color-accent);
  }
  .stat.warn {
    color: var(--color-warning);
    background: var(--color-warning-soft);
    border-color: transparent;
    font-weight: 600;
  }
  .sk-chip {
    padding: 0.18rem 0.55rem;
    border-radius: var(--radius-full);
    font-size: 0.74rem;
  }
  .sk-line {
    font-size: 0.72rem;
    border-radius: 6px;
  }
  .pending-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--color-warning);
    animation: pulse 1.2s ease-in-out infinite;
  }
  @keyframes pulse {
    0%,
    100% {
      opacity: 0.4;
    }
    50% {
      opacity: 1;
    }
  }

  .transfer {
    display: flex;
    align-items: flex-start;
    gap: 0.45rem;
    margin: 0 0.9rem 0.4rem;
    padding: 0.4rem 0.6rem;
    border-radius: var(--radius-sm);
    border: 1px dashed var(--color-border-strong);
    font-size: 0.74rem;
    color: var(--color-text-muted);
    line-height: 1.4;
  }
  .transfer :global(svg) {
    margin-top: 0.15rem;
    flex-shrink: 0;
    color: var(--color-text-faint);
  }
  .transfer b {
    color: var(--color-text);
    font-weight: 600;
  }
  .transfer .warn {
    color: var(--color-warning);
  }

  .list {
    min-height: 56px;
    padding: 0 0.7rem;
    display: flex;
    flex-direction: column;
  }

  .leg-connector {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    column-gap: 0.5rem;
    padding: 0.2rem 0;
    padding-left: 2.2rem;
    font-size: 0.72rem;
    color: var(--color-text-faint);
    position: relative;
  }

  .line {
    position: absolute;
    left: 1.3rem;
    top: 0;
    bottom: 0;
    width: 0;
    border-left: 2px dotted color-mix(in srgb, var(--day-color) 55%, transparent);
  }

  .leg-text {
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    flex-wrap: wrap;
  }
  .leg-text.muted {
    font-style: italic;
  }
  .leg-text.warn {
    color: var(--color-warning);
  }
  .approx {
    color: var(--color-warning);
    font-weight: 700;
  }

  .pill {
    padding: 0.05rem 0.4rem;
    border-radius: var(--radius-full);
    font-size: 0.66rem;
    font-weight: 700;
  }
  .pill.ok {
    background: var(--color-success-soft);
    color: var(--color-success);
  }
  .pill.warn {
    background: var(--color-warning-soft);
    color: var(--color-warning);
  }

  .leg-summary {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    background: none;
    border: none;
    padding: 0.15rem 0;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .leg-summary:hover {
    color: var(--color-text-muted);
  }
  .leg-summary :global(.chevron) {
    transition: transform var(--dur-fast) var(--ease-out);
    flex-shrink: 0;
  }
  .leg-summary :global(.chevron.open) {
    transform: rotate(180deg);
  }
  .leg-summary :global(.break-hint) {
    color: var(--color-accent-2);
    flex-shrink: 0;
  }

  .leg-detail {
    flex-basis: 100%;
    margin: 0.3rem 0 0.3rem 0;
    padding: 0.6rem 0.7rem;
    border-radius: var(--radius-sm);
    background: var(--color-bg-elevated);
    border: 1px solid var(--color-border);
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    position: relative;
  }

  .detail-row {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.75rem;
    color: var(--color-text-muted);
  }
  .detail-label {
    flex: 1;
  }
  .detail-value {
    font-weight: 600;
    color: var(--color-text);
  }
  .detail-row.total {
    padding-top: 0.35rem;
    margin-top: 0.1rem;
    border-top: 1px solid var(--color-border);
  }
  .detail-row.total .detail-label {
    font-weight: 600;
    color: var(--color-text);
  }
  .detail-row.total .detail-value {
    color: var(--color-accent);
  }

  .break-row,
  .note {
    display: flex;
    align-items: flex-start;
    gap: 0.4rem;
    padding-top: 0.35rem;
    margin-top: 0.1rem;
    border-top: 1px solid var(--color-border);
    font-size: 0.74rem;
    color: var(--color-text-muted);
    line-height: 1.4;
  }
  .break-row :global(svg) {
    color: var(--color-accent-2);
    flex-shrink: 0;
  }
  .note :global(svg) {
    flex-shrink: 0;
    margin-top: 0.1rem;
  }
  .note.ok {
    color: var(--color-success);
  }
  .note.warn {
    color: var(--color-warning);
  }
  .link {
    background: none;
    border: none;
    padding: 0;
    margin-left: 0.25rem;
    color: var(--color-accent);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  .empty {
    font-size: 0.82rem;
    color: var(--color-text-faint);
    text-align: center;
    padding: 1.25rem 0.5rem;
  }

  .add-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.35rem;
    margin: 0.5rem 0.7rem 0.6rem;
    padding: 0.55rem;
    border-radius: var(--radius-md);
    border: 1px dashed var(--color-border-strong);
    background: transparent;
    color: var(--color-text-muted);
    font-weight: 600;
    font-size: 0.8rem;
    cursor: pointer;
    transition: all var(--dur-fast) var(--ease-out);
  }
  .add-btn:hover {
    border-color: var(--color-accent);
    color: var(--color-accent);
    background: var(--color-bg-elevated);
  }
</style>
