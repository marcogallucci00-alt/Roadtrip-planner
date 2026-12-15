<script>
  import { onMount } from 'svelte';
  import { currentTrip, stopsByDay, stops, addStop, updateStop, deleteStop, duplicateStop, applyDayOrder } from '../lib/stores/tripStore.js';
  import { dayLegs, dayTotals, dayTransfers } from '../lib/stores/routeStore.js';
  import { dayWeather } from '../lib/stores/weatherStore.js';
  import { activeVehicle } from '../lib/stores/vehicleStore.js';
  import { highlightedStopId, pushToast } from '../lib/stores/uiStore.js';
  import DayColumn from '../lib/components/trip/DayColumn.svelte';
  import DayTabs from '../lib/components/trip/DayTabs.svelte';
  import MapView from '../lib/components/map/MapView.svelte';
  import Modal from '../lib/components/ui/Modal.svelte';
  import EmptyState from '../lib/components/ui/EmptyState.svelte';
  import Button from '../lib/components/ui/Button.svelte';
  import StopEditor from '../lib/components/trip/StopEditor.svelte';
  import { buildDayRoutes } from '../lib/utils/mapRoutes.js';
  import { optimizeStopOrder } from '../lib/utils/optimize.js';
  import MapPinned from '@lucide/svelte/icons/map-pinned';

  /** 'all' (desktop/tablet only) or a 1-based day number */
  let activeDay = $state(/** @type {'all' | number} */ ('all'));
  let editorState = $state(/** @type {null | {mode:'new', day:number} | {mode:'edit', stop:object}} */ (null));

  // Phones show one day at a time and have no map in this view (the Mappa
  // tab covers it); from 640px up the itinerary and a live map sit side by side.
  let compact = $state(false);
  onMount(() => {
    const mq = matchMedia('(max-width: 639px)');
    compact = mq.matches;
    const onChange = (e) => (compact = e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  });

  let dayCount = $derived($currentTrip?.daysCount ?? 1);
  let focusDay = $derived(activeDay === 'all' ? (compact ? 1 : 'all') : Math.min(activeDay, dayCount));
  let visibleDays = $derived(focusDay === 'all' ? Array.from({ length: dayCount }, (_, i) => i + 1) : [focusDay]);

  /** Where a stop in `day` starts from: the previous stop that day, or the last stop of the previous non-empty day. */
  function findPreviousStop(day, beforeStopId = null) {
    const dayStops = $stopsByDay[day - 1] ?? [];
    if (beforeStopId == null && dayStops.length) return dayStops[dayStops.length - 1];
    if (beforeStopId != null) {
      const idx = dayStops.findIndex((s) => s.id === beforeStopId);
      if (idx > 0) return dayStops[idx - 1];
    }
    for (let d = day - 2; d >= 0; d--) {
      const prev = $stopsByDay[d] ?? [];
      if (prev.length) return prev[prev.length - 1];
    }
    return null;
  }

  function openNew(day) {
    editorState = { mode: 'new', day, previousStop: findPreviousStop(day) };
  }
  function openEdit(id) {
    const stop = $stops.find((s) => s.id === id);
    if (stop) editorState = { mode: 'edit', stop, previousStop: findPreviousStop(stop.day, stop.id) };
  }
  function closeEditor() {
    editorState = null;
  }

  async function handleSubmit(data) {
    if (editorState.mode === 'new') {
      await addStop(data);
      pushToast('Tappa aggiunta', { type: 'success' });
    } else {
      await updateStop(editorState.stop.id, data);
      pushToast('Tappa aggiornata', { type: 'success' });
    }
    editorState = null;
  }

  async function handleDelete(id) {
    await deleteStop(id);
    pushToast('Tappa eliminata');
    editorState = null;
  }

  async function handleDuplicate(id) {
    await duplicateStop(id);
    pushToast('Tappa duplicata');
  }

  function selectStop(id) {
    highlightedStopId.set(id === $highlightedStopId ? null : id);
  }

  async function handleOptimize(day) {
    const dayStops = $stopsByDay[day - 1] ?? [];
    const optimized = optimizeStopOrder(dayStops);
    await applyDayOrder(day, optimized);
    pushToast('Ordine delle tappe ottimizzato', { type: 'success' });
  }

  let mapStops = $derived(visibleDays.flatMap((d) => $stopsByDay[d - 1] ?? []));

  let mapRoutes = $derived(buildDayRoutes(visibleDays, $dayLegs, $dayTransfers));

  let tripIsEmpty = $derived($stops.length === 0);
</script>

{#if $currentTrip}
  <div class="planner">
    <section class="panel" aria-label="Itinerario">
      {#if dayCount > 1}
        <div class="tabs-bar">
          <DayTabs dayCount={dayCount} activeDay={focusDay} showAll={!compact} onSelect={(d) => (activeDay = d)} />
        </div>
      {/if}

      <div class="panel-scroll scroll-y">
        {#if tripIsEmpty}
          <div class="hero">
            <EmptyState icon={MapPinned} title="Il viaggio inizia da qui" description="Aggiungi la prima tappa cercando un indirizzo o toccando la mappa. Percorsi, tempi e costi si calcolano da soli.">
              <Button onclick={() => openNew(focusDay === 'all' ? 1 : focusDay)}>Aggiungi la prima tappa</Button>
            </EmptyState>
          </div>
        {:else}
          <div class="days">
            {#each visibleDays as day (day)}
              <DayColumn
                {day}
                stops={$stopsByDay[day - 1] ?? []}
                legs={$dayLegs[day - 1] ?? []}
                transfer={$dayTransfers[day - 1]}
                totals={$dayTotals[day - 1]}
                weather={$dayWeather[day - 1]}
                vehicle={$activeVehicle}
                startDate={$currentTrip.startDate}
                highlightedId={$highlightedStopId}
                onSelectStop={selectStop}
                onEditStop={openEdit}
                onDuplicateStop={handleDuplicate}
                onDeleteStop={handleDelete}
                onReorder={applyDayOrder}
                onAddStop={openNew}
                onOptimize={handleOptimize}
              />
            {/each}
          </div>
        {/if}
      </div>
    </section>

    <div class="map-pane">
      <MapView stops={mapStops} routes={mapRoutes} highlightedId={$highlightedStopId} onSelectStop={selectStop} emptyHint="Le tappe appariranno qui" />
    </div>
  </div>

  <Modal
    open={editorState !== null}
    title={editorState?.mode === 'new' ? 'Nuova tappa' : 'Modifica tappa'}
    onclose={closeEditor}
    size="lg"
  >
    {#if editorState}
      <StopEditor
        initial={editorState.mode === 'edit' ? editorState.stop : null}
        dayCount={$currentTrip.daysCount}
        defaultDay={editorState.mode === 'new' ? editorState.day : 1}
        previousStop={editorState.previousStop}
        onSubmit={handleSubmit}
        onDelete={editorState.mode === 'edit' ? () => handleDelete(editorState.stop.id) : null}
        onCancel={closeEditor}
      />
    {/if}
  </Modal>
{/if}

<style>
  .planner {
    height: 100%;
    display: flex;
  }

  .panel {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    background: var(--color-bg);
  }

  .tabs-bar {
    flex-shrink: 0;
    background: var(--color-bg-elevated);
    border-bottom: 1px solid var(--color-border);
  }

  .panel-scroll {
    flex: 1;
    min-height: 0;
    padding: 0.75rem 0.9rem calc(1.5rem + var(--nav-clear));
  }

  .days {
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
  }

  .hero {
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .map-pane {
    display: none;
  }

  /* Itinerary + live map side by side from tablet up. */
  @media (min-width: 640px) {
    .panel {
      flex: 0 0 360px;
      border-right: 1px solid var(--color-border);
    }
    .map-pane {
      display: block;
      flex: 1;
      min-width: 0;
    }
    .map-pane :global(.leaflet-bottom) {
      bottom: var(--nav-clear);
    }
  }
  @media (min-width: 1100px) {
    .panel {
      flex-basis: 440px;
    }
  }
  @media (min-width: 1500px) {
    .panel {
      flex-basis: 480px;
    }
  }
</style>
