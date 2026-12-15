<script>
  import { currentTrip, trips, selectTrip, deleteTrip, duplicateTrip } from '../../stores/tripStore.js';
  import { pushToast } from '../../stores/uiStore.js';
  import { formatDate } from '../../utils/format.js';
  import { tripTotals, routeProgress } from '../../stores/routeStore.js';
  import CountUp from '../ui/CountUp.svelte';
  import { stops as allStops } from '../../stores/tripStore.js';
  import { formatKm, formatDuration, formatCurrency } from '../../utils/format.js';
  import { activeView } from '../../stores/uiStore.js';
  import Settings from '@lucide/svelte/icons/settings';
  import ConfirmDialog from '../ui/ConfirmDialog.svelte';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Plus from '@lucide/svelte/icons/plus';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import Copy from '@lucide/svelte/icons/copy';

  let { onNewTrip = () => {}, onEditTrip = () => {} } = $props();
  let switcherOpen = $state(false);
  let tripPendingDelete = $state(/** @type {null | {id: string, name: string}} */ (null));

  function pick(id) {
    switcherOpen = false;
    if (id !== $currentTrip?.id) selectTrip(id);
  }

  function askDelete(trip) {
    switcherOpen = false;
    tripPendingDelete = trip;
  }

  async function confirmDelete() {
    const trip = tripPendingDelete;
    tripPendingDelete = null;
    if (!trip) return;
    await deleteTrip(trip.id);
    pushToast(`"${trip.name}" eliminato`);
  }

  async function handleDuplicate(trip) {
    switcherOpen = false;
    const copy = await duplicateTrip(trip.id);
    if (copy) pushToast(`"${copy.name}" creato`, { type: 'success' });
  }
</script>

<header class="topbar">
  <div class="trip-switch">
    <button class="trip-btn" onclick={() => (switcherOpen = !switcherOpen)}>
      <span class="trip-name">{$currentTrip?.name ?? 'RoadTrip Planner'}</span>
      {#if $currentTrip?.startDate}
        <span class="trip-dates">
          {formatDate($currentTrip.startDate)} – {formatDate($currentTrip.endDate)}
        </span>
      {/if}
      <ChevronDown class="chevron" size={15} strokeWidth={2} />
    </button>

    {#if switcherOpen}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div class="backdrop" onclick={() => (switcherOpen = false)}></div>
      <div class="dropdown">
        {#each $trips as trip (trip.id)}
          <div class="trip-row">
            <button class="trip-option" class:active={trip.id === $currentTrip?.id} onclick={() => pick(trip.id)}>
              {trip.name}
            </button>
            <button class="trip-delete trip-duplicate" onclick={() => handleDuplicate(trip)} aria-label="Duplica {trip.name}" title="Duplica come modello">
              <Copy size={13} strokeWidth={1.85} />
            </button>
            <button class="trip-delete" onclick={() => askDelete(trip)} aria-label="Elimina {trip.name}" title="Elimina viaggio">
              <Trash2 size={13} strokeWidth={1.85} />
            </button>
          </div>
        {/each}
        {#if $currentTrip}
          <button
            class="trip-option"
            onclick={() => {
              switcherOpen = false;
              onEditTrip();
            }}
          >
            <Pencil size={14} strokeWidth={1.85} /> Modifica viaggio
          </button>
        {/if}
        <button
          class="trip-option new"
          onclick={() => {
            switcherOpen = false;
            onNewTrip();
          }}
        >
          <Plus size={14} strokeWidth={2} /> Nuovo viaggio
        </button>
      </div>
    {/if}
  </div>

  {#if $currentTrip && $allStops.length > 0}
    <dl class="kpis" aria-label="Totali del viaggio">
      <div class="kpi"><dt>Distanza</dt><dd><CountUp value={$tripTotals.distanceKm} format={formatKm} /></dd></div>
      <div class="kpi"><dt>Guida</dt><dd><CountUp value={$tripTotals.durationMin} format={formatDuration} /></dd></div>
      <div class="kpi"><dt>Costo</dt><dd class="accent"><CountUp value={$tripTotals.cost} format={formatCurrency} /></dd></div>
    </dl>
  {/if}

  <div class="progress" class:on={$routeProgress.loading > 0} aria-hidden="true">
    <span style="transform: scaleX({$routeProgress.total ? $routeProgress.done / $routeProgress.total : 0})"></span>
  </div>

  <button class="gear" class:active={$activeView === 'settings'} onclick={() => activeView.set('settings')} aria-label="Impostazioni">
    <Settings size={17} strokeWidth={1.85} />
  </button>
</header>

<ConfirmDialog
  open={tripPendingDelete !== null}
  title="Eliminare il viaggio?"
  message={tripPendingDelete ? `"${tripPendingDelete.name}" e tutte le sue tappe verranno eliminati definitivamente. L'azione non può essere annullata.` : ''}
  confirmLabel="Elimina"
  danger={true}
  onConfirm={confirmDelete}
  onCancel={() => (tripPendingDelete = null)}
/>

<style>
  .topbar {
    min-height: var(--topbar-h);
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: var(--safe-top) 1rem 0;
    border-bottom: 1px solid var(--color-border);
    background: var(--color-bg-elevated);
    position: relative;
    z-index: 40;
  }

  @media (min-width: 900px) {
    .topbar {
      padding-inline: 1.5rem;
    }
  }

  .trip-switch {
    position: relative;
    min-width: 0;
    margin-right: auto;
  }

  .trip-btn {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    background: none;
    border: 1px solid transparent;
    cursor: pointer;
    padding: 0.3rem 0.55rem;
    margin-left: -0.55rem;
    border-radius: var(--radius-sm);
    max-width: 100%;
    text-align: left;
    color: var(--color-text);
    transition: background var(--dur-fast) var(--ease-out);
  }
  .trip-btn:hover {
    background: var(--color-bg-sunken);
  }

  .trip-name {
    font-weight: 700;
    font-size: 1rem;
    letter-spacing: -0.02em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .trip-dates {
    font-size: 0.74rem;
    font-weight: 600;
    color: var(--color-text-muted);
    white-space: nowrap;
    padding: 0.18rem 0.5rem;
    border-radius: var(--radius-full);
    background: var(--color-bg-sunken);
  }
  @media (max-width: 480px) {
    .trip-dates {
      display: none;
    }
  }

  .trip-btn :global(.chevron) {
    color: var(--color-text-faint);
    flex-shrink: 0;
  }

  .kpis {
    display: none;
    margin: 0;
    gap: 0;
  }
  @media (min-width: 760px) {
    .kpis {
      display: flex;
    }
  }
  .kpi {
    display: flex;
    flex-direction: column;
    gap: 0.05rem;
    padding: 0 1.1rem;
    border-left: 1px solid var(--color-border);
  }
  .kpi dt {
    font-size: var(--text-eyebrow);
    font-weight: 700;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: var(--color-text-faint);
  }
  .kpi dd {
    margin: 0;
    font-size: 1rem;
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  .kpi dd.accent {
    color: var(--color-accent);
  }

  /* Route-calculation progress: a hairline along the bottom edge of the bar. */
  .progress {
    position: absolute;
    left: 0;
    right: 0;
    bottom: -1px;
    height: 2px;
    overflow: hidden;
    opacity: 0;
    transition: opacity 300ms ease 250ms;
    pointer-events: none;
  }
  .progress.on {
    opacity: 1;
    transition-delay: 0s;
  }
  .progress span {
    display: block;
    height: 100%;
    transform-origin: left;
    background: linear-gradient(90deg, var(--color-accent), var(--color-primary-light));
    transition: transform 500ms var(--ease-out);
    position: relative;
  }
  .progress.on span::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.7), transparent);
    animation: scan 1.1s ease-in-out infinite;
  }
  @keyframes scan {
    from {
      transform: translateX(-100%);
    }
    to {
      transform: translateX(100%);
    }
  }

  .gear {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    flex-shrink: 0;
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border);
    background: var(--color-bg-elevated);
    color: var(--color-text-muted);
    cursor: pointer;
  }
  .gear.active {
    color: var(--color-accent);
    border-color: var(--color-accent);
  }
  @media (min-width: 900px) {
    .gear {
      display: none;
    }
  }

  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 45;
  }

  .dropdown {
    position: absolute;
    top: calc(100% + 8px);
    left: -0.55rem;
    min-width: 260px;
    background: var(--color-bg-elevated);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-lg);
    padding: 0.35rem;
    display: flex;
    flex-direction: column;
    gap: 0.1rem;
    z-index: 46;
  }

  .trip-row {
    display: flex;
    align-items: center;
    gap: 0.15rem;
  }

  .trip-option {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    text-align: left;
    background: none;
    border: none;
    padding: 0.55rem 0.6rem;
    border-radius: var(--radius-sm);
    font-size: 0.85rem;
    font-weight: 500;
    color: var(--color-text);
    cursor: pointer;
  }
  .trip-row .trip-option {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .trip-option:hover {
    background: var(--color-bg-sunken);
  }
  .trip-option.active {
    color: var(--color-accent);
    background: var(--color-accent-soft);
    font-weight: 600;
  }
  .trip-option.new {
    color: var(--color-accent);
    border-top: 1px solid var(--color-border);
    border-radius: 0 0 var(--radius-sm) var(--radius-sm);
    margin-top: 0.25rem;
    padding-top: 0.65rem;
  }

  .trip-delete {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    flex-shrink: 0;
    border: none;
    background: none;
    border-radius: var(--radius-sm);
    color: var(--color-text-faint);
    cursor: pointer;
  }
  .trip-delete:hover {
    background: var(--color-danger-soft);
    color: var(--color-danger);
  }
  .trip-duplicate:hover {
    background: var(--color-accent-soft);
    color: var(--color-accent);
  }
</style>
