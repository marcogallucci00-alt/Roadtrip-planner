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

  let {
    day,
    stops = [],
    legs = [],
    totals = null,
    vehicle = null,
    startDate = null,
    highlightedId = null,
    onSelectStop = () => {},
    onEditStop = () => {},
    onDuplicateStop = () => {},
    onDeleteStop = () => {},
    onReorder = () => {},
    onAddStop = () => {},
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

  function fuelAmount(distanceKm) {
    if (!vehicle) return null;
    return (distanceKm / 100) * vehicle.consumption;
  }
</script>

<section class="day-column">
  <header style="--day-color: {dayColorVar(day)}">
    <div class="title">
      <span class="day-num"><span class="day-dot" aria-hidden="true"></span>Giorno {day}</span>
      {#if dateLabel}<span class="date">{dateLabel}</span>{/if}
    </div>
    {#if totals}
      <div class="totals">
        {#if totals.pending && totals.distanceKm === 0}
          <span class="pending">calcolo…</span>
        {:else if items.length > 1}
          <span>{formatKm(totals.distanceKm)}</span>
          <span class="sep">·</span>
          <span>{formatDuration(totals.durationMin)}</span>
          {#if vehicle && totals.cost > 0}
            <span class="sep">·</span>
            <span class="cost">{formatCurrency(totals.cost)}</span>
          {/if}
          {#if totals.pending}<span class="pending-dot" title="Calcolo di alcune tratte in corso"></span>{/if}
        {/if}
      </div>
    {/if}
  </header>

  <div class="list scroll-y" use:dndzone={{ items, flipDurationMs: 180, morphDisabled: true }} onconsider={handleConsider} onfinalize={handleFinalize}>
    {#each items as stop, i (stop.id)}
      <div animate:flip={{ duration: 180 }}>
        <StopCard
          {stop}
          highlighted={stop.id === highlightedId}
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
          <div class="leg-connector">
            <span class="line" aria-hidden="true"></span>
            {#if leg.status === 'loading'}
              <span class="leg-text muted">calcolo tratta…</span>
            {:else if leg.status === 'error'}
              <span class="leg-text warn"><TriangleAlert size={11} strokeWidth={1.85} /> percorso non disponibile</span>
            {:else}
              <button class="leg-summary" onclick={() => toggleLeg(legKey)} aria-expanded={expanded}>
                <span class="leg-text">
                  {formatKm(leg.distanceKm)} · {formatDuration(leg.durationMin)}
                  {#if legTotal > 0}
                    · {formatCurrency(legTotal)}
                  {/if}
                  {#if leg.estimated}<span title="Stima in linea d'aria: servizio di routing non raggiungibile">≈</span>{/if}
                </span>
                {#if leg.cost || vehicle || tollCost > 0}
                  <ChevronDown size={12} strokeWidth={2} class="chevron {expanded ? 'open' : ''}" />
                {/if}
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
    min-height: 0;
    height: 100%;
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.85rem 0.9rem 0.6rem;
    flex-shrink: 0;
  }

  .title {
    display: flex;
    flex-direction: column;
  }

  .day-num {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    font-weight: 700;
    font-size: 0.88rem;
  }

  .day-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--day-color);
    flex-shrink: 0;
  }

  .date {
    font-size: 0.72rem;
    color: var(--color-text-faint);
    text-transform: capitalize;
  }

  .totals {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    font-size: 0.75rem;
    color: var(--color-text-muted);
    font-weight: 600;
  }

  .sep {
    opacity: 0.5;
  }

  .cost {
    color: var(--color-primary);
    font-weight: 700;
  }

  .pending {
    font-style: italic;
    color: var(--color-text-faint);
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

  .list {
    flex: 1;
    min-height: 80px;
    overflow-y: auto;
    padding: 0 0.7rem;
    display: flex;
    flex-direction: column;
  }

  .leg-connector {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    column-gap: 0.5rem;
    padding: 0.25rem 0;
    padding-left: 1.35rem;
    font-size: 0.72rem;
    color: var(--color-text-faint);
  }

  .line {
    width: 1.5px;
    height: 14px;
    background: var(--color-border-strong);
    flex-shrink: 0;
    margin-left: -1.35rem;
  }

  .leg-text.muted {
    font-style: italic;
  }
  .leg-text.warn {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    color: var(--color-warning);
  }

  .leg-summary {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    background: none;
    border: none;
    padding: 0;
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

  .leg-detail {
    flex-basis: 100%;
    margin-top: 0.35rem;
    margin-left: 1.35rem;
    padding: 0.5rem 0.6rem;
    border-radius: var(--radius-sm);
    background: var(--color-bg-elevated);
    border: 1px solid var(--color-border);
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
  }

  .detail-row {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.74rem;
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
    padding-top: 0.3rem;
    margin-top: 0.1rem;
    border-top: 1px solid var(--color-border);
  }
  .detail-row.total .detail-label {
    font-weight: 600;
    color: var(--color-text);
  }
  .detail-row.total .detail-value {
    color: var(--color-primary);
  }

  .empty {
    font-size: 0.82rem;
    color: var(--color-text-faint);
    text-align: center;
    padding: 1.5rem 0.5rem;
  }

  .add-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.35rem;
    margin: 0.6rem;
    padding: 0.5rem;
    border-radius: var(--radius-md);
    border: 1px dashed var(--color-border-strong);
    background: transparent;
    color: var(--color-text-muted);
    font-weight: 600;
    font-size: 0.8rem;
    cursor: pointer;
    flex-shrink: 0;
    transition: all var(--dur-fast) var(--ease-out);
  }
  .add-btn:hover {
    border-color: var(--color-primary);
    color: var(--color-primary);
    background: var(--color-primary-soft);
  }
</style>
