<script>
  import { currentTrip, stops as allStops, stopsByDay, addStop, updateStop, deleteStop, duplicateStop } from '../lib/stores/tripStore.js';
  import { dayLegs, dayTransfers } from '../lib/stores/routeStore.js';
  import { buildDayRoutes } from '../lib/utils/mapRoutes.js';
  import { stopWeather } from '../lib/stores/weatherStore.js';
  import { highlightedStopId, pushToast } from '../lib/stores/uiStore.js';
  import MapView from '../lib/components/map/MapView.svelte';
  import Modal from '../lib/components/ui/Modal.svelte';
  import StopEditor from '../lib/components/trip/StopEditor.svelte';
  import StopCard from '../lib/components/trip/StopCard.svelte';
  import EmptyState from '../lib/components/ui/EmptyState.svelte';
  import { CATEGORIES, dayColorVar } from '../lib/utils/format.js';
  import Globe from '@lucide/svelte/icons/globe';
  import Plus from '@lucide/svelte/icons/plus';
  import X from '@lucide/svelte/icons/x';

  let dayFilter = $state('all'); // 'all' | 1-based day number
  let categoryFilter = $state('all'); // 'all' | category id
  let addMode = $state(false);
  let pendingCoords = $state(/** @type {null | {lat:number,lng:number}} */ (null));
  let editStopId = $state(/** @type {null | string} */ (null));

  function matchesFilters(stop) {
    if (dayFilter !== 'all' && stop.day !== dayFilter) return false;
    if (categoryFilter !== 'all' && stop.category !== categoryFilter) return false;
    return true;
  }

  let filteredStops = $derived($allStops.filter(matchesFilters));

  let mapRoutes = $derived(
    buildDayRoutes(
      Array.from({ length: $currentTrip?.daysCount ?? 0 }, (_, i) => i + 1).filter((d) => dayFilter === 'all' || d === dayFilter),
      $dayLegs,
      $dayTransfers
    )
  );

  function selectStop(id) {
    highlightedStopId.set(id === $highlightedStopId ? null : id);
  }

  function handleMapClick(coords) {
    pendingCoords = coords;
  }

  function closeStopModal() {
    pendingCoords = null;
    editStopId = null;
    addMode = false;
  }

  async function handleAddSubmit(data) {
    await addStop(data);
    pushToast('Tappa aggiunta', { type: 'success' });
    closeStopModal();
  }

  let editorDefaultDay = $derived(dayFilter === 'all' ? 1 : dayFilter);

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

  async function handleDuplicate(id) {
    await duplicateStop(id);
    pushToast('Tappa duplicata');
  }

  async function handleDelete(id) {
    await deleteStop(id);
    pushToast('Tappa eliminata');
  }
</script>

{#if $currentTrip}
  <div class="map-full">
    <div class="filters scroll-x">
      <button class="chip" class:active={dayFilter === 'all'} onclick={() => (dayFilter = 'all')}>
        <Globe size={13} strokeWidth={1.85} /> Tutto il viaggio
      </button>
      {#each Array($currentTrip.daysCount) as _, i (i)}
        {@const d = i + 1}
        <button
          class="chip"
          class:active={dayFilter === d}
          style="--dot: {dayColorVar(d)}"
          onclick={() => (dayFilter = d)}
        >
          <span class="dot" aria-hidden="true"></span> Giorno {d}
        </button>
      {/each}
      <span class="divider" aria-hidden="true"></span>
      <button class="chip" class:active={categoryFilter === 'all'} onclick={() => (categoryFilter = 'all')}>
        Tutte le categorie
      </button>
      {#each CATEGORIES as cat (cat.id)}
        {@const CatIcon = cat.icon}
        <button class="chip" class:active={categoryFilter === cat.id} onclick={() => (categoryFilter = cat.id)}>
          <CatIcon size={13} strokeWidth={1.85} /> {cat.label}
        </button>
      {/each}
    </div>

    <div class="content">
      <aside class="list-pane scroll-y">
        {#if filteredStops.length === 0}
          <EmptyState title="Nessuna tappa qui" description="Cambia filtro oppure tocca la mappa per aggiungerne una." />
        {:else}
          {#each filteredStops as stop (stop.id)}
            <StopCard
              {stop}
              highlighted={stop.id === $highlightedStopId}
              weather={$stopWeather.get(stop.id)}
              onSelect={selectStop}
              onEdit={(id) => (editStopId = id)}
              onDuplicate={handleDuplicate}
              onDelete={handleDelete}
            />
          {/each}
        {/if}
      </aside>

      <div class="map-pane">
        <MapView
          stops={filteredStops}
          routes={mapRoutes}
          highlightedId={$highlightedStopId}
          addMode={addMode}
          onSelectStop={selectStop}
          onMapClick={handleMapClick}
          emptyHint="Nessuna tappa da mostrare con questi filtri"
        />

        <button class="fab" class:active={addMode} onclick={() => (addMode = !addMode)}>
          {#if addMode}
            <X size={14} strokeWidth={2} /> Annulla
          {:else}
            <Plus size={14} strokeWidth={2} /> Aggiungi qui
          {/if}
        </button>
      </div>
    </div>
  </div>

  <Modal open={pendingCoords !== null} title="Nuova tappa" onclose={closeStopModal} size="lg">
    {#if pendingCoords}
      <StopEditor
        initial={{ lat: pendingCoords.lat, lng: pendingCoords.lng }}
        dayCount={$currentTrip.daysCount}
        defaultDay={editorDefaultDay}
        previousStop={findPreviousStop(editorDefaultDay)}
        onSubmit={handleAddSubmit}
        onCancel={closeStopModal}
      />
    {/if}
  </Modal>

  <Modal open={editStopId !== null} title="Modifica tappa" onclose={closeStopModal} size="lg">
    {#if editStopId}
      {@const stop = $allStops.find((s) => s.id === editStopId)}
      {#if stop}
        <StopEditor
          initial={stop}
          dayCount={$currentTrip.daysCount}
          previousStop={findPreviousStop(stop.day, stop.id)}
          onSubmit={async (data) => {
            await updateStop(editStopId, data);
            pushToast('Tappa aggiornata', { type: 'success' });
            closeStopModal();
          }}
          onDelete={async () => {
            await deleteStop(editStopId);
            pushToast('Tappa eliminata');
            closeStopModal();
          }}
          onCancel={closeStopModal}
        />
      {/if}
    {/if}
  </Modal>
{/if}

<style>
  .map-full {
    height: 100%;
    display: flex;
    flex-direction: column;
  }

  .filters {
    display: flex;
    gap: 0.5rem;
    padding: 0.75rem 0.9rem;
    overflow-x: auto;
    flex-shrink: 0;
    border-bottom: 1px solid var(--color-border);
    background: var(--color-bg-elevated);
    scrollbar-width: none;
  }
  .filters::-webkit-scrollbar {
    display: none;
  }

  .chip {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.42rem 0.75rem;
    border-radius: var(--radius-full);
    border: 1px solid var(--color-border);
    background: var(--color-bg);
    color: var(--color-text-muted);
    font-weight: 600;
    font-size: 0.78rem;
    white-space: nowrap;
    cursor: pointer;
    transition: all var(--dur-fast) var(--ease-out);
  }
  .chip.active {
    border-color: var(--color-text);
    color: var(--color-bg-elevated);
    background: var(--color-text);
  }
  .chip.active .dot {
    box-shadow: 0 0 0 2px var(--color-bg-elevated);
  }
  .chip .dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--dot);
  }

  .divider {
    width: 1px;
    background: var(--color-border);
    flex-shrink: 0;
    margin: 0 0.2rem;
  }

  .content {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }

  @media (min-width: 640px) {
    .content {
      flex-direction: row;
    }
  }

  /* Tablet: narrower list pane alongside the map. Desktop widens it back out. */
  .list-pane {
    display: none;
  }
  @media (min-width: 640px) {
    .list-pane {
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
      width: 260px;
      flex-shrink: 0;
      padding: 0.9rem 0.9rem calc(0.9rem + var(--nav-clear));
      border-right: 1px solid var(--color-border);
    }
  }
  @media (min-width: 900px) {
    .list-pane {
      width: 320px;
    }
  }

  .map-pane {
    position: relative;
    flex: 1;
    min-height: 260px;
  }
  /* Zoom buttons and attribution must not hide behind the floating glass bar. */
  .map-pane :global(.leaflet-bottom) {
    bottom: var(--nav-clear);
  }

  .fab {
    position: absolute;
    left: 16px;
    bottom: calc(16px + var(--nav-clear));
    z-index: 450;
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.65rem 1rem;
    border-radius: var(--radius-full);
    border: none;
    background: var(--color-accent);
    color: var(--color-on-accent);
    font-weight: 700;
    font-size: 0.85rem;
    box-shadow: var(--shadow-lg);
    cursor: pointer;
    transition: all var(--dur-fast) var(--ease-out);
  }
  .fab.active {
    background: var(--color-danger);
  }
  .fab:active {
    transform: scale(0.96);
  }
</style>
