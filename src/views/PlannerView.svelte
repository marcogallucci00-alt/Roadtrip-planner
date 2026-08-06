<script>
  import { currentTrip, stopsByDay, stops, addStop, updateStop, deleteStop, duplicateStop, applyDayOrder } from '../lib/stores/tripStore.js';
  import { dayLegs, dayTotals } from '../lib/stores/routeStore.js';
  import { dayWeather } from '../lib/stores/weatherStore.js';
  import { activeVehicle } from '../lib/stores/vehicleStore.js';
  import { highlightedStopId, pushToast } from '../lib/stores/uiStore.js';
  import DayColumn from '../lib/components/trip/DayColumn.svelte';
  import DayTabs from '../lib/components/trip/DayTabs.svelte';
  import MapView from '../lib/components/map/MapView.svelte';
  import Modal from '../lib/components/ui/Modal.svelte';
  import StopEditor from '../lib/components/trip/StopEditor.svelte';
  import { dayColorHex } from '../lib/utils/format.js';
  import { optimizeStopOrder } from '../lib/utils/optimize.js';

  let activeDay = $state(1);
  let editorState = $state(/** @type {null | {mode:'new', day:number} | {mode:'edit', stop:object}} */ (null));

  function findPreviousStop(day, beforeStopId = null) {
    const dayStops = $stopsByDay[day - 1] ?? [];
    if (beforeStopId == null) return dayStops[dayStops.length - 1] ?? null;
    const idx = dayStops.findIndex((s) => s.id === beforeStopId);
    return idx > 0 ? dayStops[idx - 1] : null;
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

  let mapRoutes = $derived(
    $dayLegs
      .map((legs) => ({ points: legs.flatMap((l) => l.geometry ?? []) }))
      .filter((r) => r.points.length > 1)
      .map((r, idx) => ({ ...r, color: dayColorHex(idx + 1) }))
  );
</script>

{#if $currentTrip}
  <div class="planner">
    <div class="mobile-tabs">
      <DayTabs dayCount={$currentTrip.daysCount} {activeDay} onSelect={(d) => (activeDay = d)} />
    </div>

    <div class="board-wrap">
      <div class="board">
        {#each $stopsByDay as dayStops, idx (idx)}
          {@const day = idx + 1}
          <div class="col" class:mobile-hidden={day !== activeDay}>
            <DayColumn
              {day}
              stops={dayStops}
              legs={$dayLegs[idx] ?? []}
              totals={$dayTotals[idx]}
              weather={$dayWeather[idx]}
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
          </div>
        {/each}
      </div>

      <div class="map-pane">
        <MapView stops={$stops} routes={mapRoutes} highlightedId={$highlightedStopId} onSelectStop={selectStop} />
      </div>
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
    flex-direction: column;
  }

  /* Phone: one day at a time, switched via the tab strip above the board.
     Tablet and up (≥640px): all day columns show side by side in a
     horizontally-scrolling board — there's enough width that flipping
     through tabs one day at a time would waste the extra space. */

  .mobile-tabs {
    display: block;
  }
  @media (min-width: 640px) {
    .mobile-tabs {
      display: none;
    }
  }

  .board-wrap {
    flex: 1;
    min-height: 0;
    display: flex;
    gap: 1rem;
  }
  @media (min-width: 640px) {
    .board-wrap {
      padding: 0.75rem;
    }
  }
  @media (min-width: 900px) {
    .board-wrap {
      padding: 1rem;
    }
  }

  .board {
    flex: 1;
    min-height: 0;
    display: flex;
    gap: 1rem;
    overflow-x: auto;
    padding: 0 0.9rem 0.75rem;
  }
  @media (min-width: 640px) {
    .board {
      padding: 0;
    }
  }
  @media (min-width: 900px) {
    .board {
      flex: 1 1 56%;
    }
  }

  .col {
    flex: 0 0 100%;
    min-width: 0;
  }
  @media (max-width: 639px) {
    .col {
      display: flex;
      flex-direction: column;
      height: 100%;
    }
    .col.mobile-hidden {
      display: none;
    }
  }
  @media (min-width: 640px) {
    .col {
      flex: 0 0 300px;
    }
  }

  .map-pane {
    display: none;
  }
  @media (min-width: 900px) {
    .map-pane {
      display: block;
      flex: 1 1 44%;
      min-width: 320px;
      border-radius: var(--radius-lg);
      overflow: hidden;
      border: 1px solid var(--color-border);
    }
  }
</style>
