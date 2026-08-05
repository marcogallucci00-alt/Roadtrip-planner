<script>
  import { currentTrip, trips, selectTrip, deleteTrip, duplicateTrip } from '../../stores/tripStore.js';
  import { pushToast } from '../../stores/uiStore.js';
  import { formatDate } from '../../utils/format.js';
  import ThemeToggle from './ThemeToggle.svelte';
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

  <ThemeToggle />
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
    justify-content: space-between;
    padding: var(--safe-top) 1rem 0;
    border-bottom: 2px solid var(--color-border);
    background: var(--color-bg-elevated);
    position: relative;
    z-index: 40;
  }

  .trip-switch {
    position: relative;
  }

  .trip-btn {
    display: flex;
    align-items: baseline;
    gap: 0.45rem;
    background: none;
    border: none;
    cursor: pointer;
    padding: 0.35rem 0.5rem;
    border-radius: var(--radius-sm);
    max-width: 60vw;
  }
  .trip-btn:hover {
    background: var(--color-bg-sunken);
  }

  .trip-name {
    font-weight: 700;
    font-size: 0.95rem;
    letter-spacing: -0.01em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .trip-dates {
    font-size: 0.76rem;
    color: var(--color-text-faint);
    white-space: nowrap;
  }

  .trip-btn :global(.chevron) {
    color: var(--color-text-faint);
    align-self: center;
  }

  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 45;
  }

  .dropdown {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    min-width: 240px;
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
    padding: 0.5rem 0.55rem;
    border-radius: var(--radius-sm);
    font-size: 0.83rem;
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
    color: var(--color-primary);
    background: var(--color-primary-soft);
    font-weight: 600;
  }
  .trip-option.new {
    color: var(--color-primary);
    border-top: 1px solid var(--color-border);
    margin-top: 0.15rem;
    padding-top: 0.55rem;
  }

  .trip-delete {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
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
    background: var(--color-primary-soft);
    color: var(--color-primary);
  }
</style>
