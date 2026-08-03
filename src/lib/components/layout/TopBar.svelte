<script>
  import { currentTrip, trips, selectTrip } from '../../stores/tripStore.js';
  import { formatDate } from '../../utils/format.js';
  import ThemeToggle from './ThemeToggle.svelte';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Plus from '@lucide/svelte/icons/plus';

  let { onNewTrip = () => {}, onEditTrip = () => {} } = $props();
  let switcherOpen = $state(false);

  function pick(id) {
    switcherOpen = false;
    if (id !== $currentTrip?.id) selectTrip(id);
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
          <button class="trip-option" class:active={trip.id === $currentTrip?.id} onclick={() => pick(trip.id)}>
            {trip.name}
          </button>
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

<style>
  .topbar {
    height: var(--topbar-h);
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 1rem;
    border-bottom: 1px solid var(--color-border);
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
    min-width: 220px;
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
</style>
