<script>
  import { categoryMeta } from '../../utils/format.js';
  import { weatherCodeMeta } from '../../services/weatherService.js';
  import GripVertical from '@lucide/svelte/icons/grip-vertical';
  import MoreVertical from '@lucide/svelte/icons/more-vertical';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Copy from '@lucide/svelte/icons/copy';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import StickyNote from '@lucide/svelte/icons/sticky-note';

  let {
    stop,
    index = null,
    highlighted = false,
    weather = null,
    onSelect = () => {},
    onEdit = () => {},
    onDuplicate = () => {},
    onDelete = () => {},
  } = $props();

  let weatherTitle = $derived.by(() => {
    if (weather?.status !== 'done') return '';
    const parts = [weatherCodeMeta(weather.code).label];
    if (weather.feelsMax != null) parts.push(`percepita ${weather.feelsMax}°`);
    if (weather.rainChance != null) parts.push(`pioggia ${weather.rainChance}%`);
    return parts.join(' · ');
  });

  let meta = $derived(categoryMeta(stop.category));
  let CategoryIcon = $derived(meta.icon);
  let menuOpen = $state(false);

  // Swipe-to-reveal: drag the card left to expose edit/delete shortcuts
  // underneath, the mobile-native alternative to the "..." menu.
  const ACTION_WIDTH = 128;
  let swipeX = $state(0);
  let swiping = $state(false);
  let pointerId = null;
  let startX = 0;
  let baseX = 0;
  let dragged = false;

  function handlePointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('[data-dnd-handle], .menu')) return;
    pointerId = e.pointerId;
    startX = e.clientX;
    baseX = swipeX;
    dragged = false;
  }

  function handlePointerMove(e) {
    if (e.pointerId !== pointerId) return;
    const dx = e.clientX - startX;
    if (!dragged) {
      if (Math.abs(dx) < 8) return;
      dragged = true;
      swiping = true;
      e.currentTarget.setPointerCapture(pointerId);
    }
    swipeX = Math.min(0, Math.max(-ACTION_WIDTH, baseX + dx));
    e.preventDefault();
  }

  function handlePointerUp(e) {
    if (e.pointerId !== pointerId) return;
    pointerId = null;
    swiping = false;
    if (dragged) {
      swipeX = swipeX < -ACTION_WIDTH / 2 ? -ACTION_WIDTH : 0;
    }
  }

  function closeSwipe() {
    swipeX = 0;
  }

  function handleCardClick() {
    if (dragged) {
      dragged = false;
      return;
    }
    if (swipeX !== 0) {
      closeSwipe();
      return;
    }
    onSelect(stop.id);
  }
</script>

<div class="stop-card-shell">
  <div class="swipe-actions" aria-hidden={swipeX === 0}>
    <button
      type="button"
      class="swipe-btn edit"
      onclick={() => {
        closeSwipe();
        onEdit(stop.id);
      }}
      aria-label="Modifica tappa"
    >
      <Pencil size={17} strokeWidth={1.85} />
    </button>
    <button
      type="button"
      class="swipe-btn delete"
      onclick={() => {
        closeSwipe();
        onDelete(stop.id);
      }}
      aria-label="Elimina tappa"
    >
      <Trash2 size={17} strokeWidth={1.85} />
    </button>
  </div>

  <div
    class="stop-card"
    class:highlighted
    class:dragging={swiping}
    style="--swipe-x: {swipeX}px"
    onclick={handleCardClick}
    onpointerdown={handlePointerDown}
    onpointermove={handlePointerMove}
    onpointerup={handlePointerUp}
    onpointercancel={handlePointerUp}
    role="button"
    tabindex="0"
    onkeydown={(e) => e.key === 'Enter' && onSelect(stop.id)}
  >
    <div class="handle" data-dnd-handle aria-hidden="true"><GripVertical size={15} strokeWidth={1.85} /></div>

    <div class="icon" style="--cat-color: var({meta.colorVar})" aria-hidden="true">
      <CategoryIcon size={15} strokeWidth={1.85} />
      {#if index != null}<span class="idx">{index}</span>{/if}
    </div>

    <div class="body">
      <div class="top-row">
        <span class="name">{stop.name}</span>
        {#if weather?.status === 'done'}
          {@const WeatherIcon = weatherCodeMeta(weather.code).icon}
          <span class="weather-chip" title={weatherTitle}>
            <WeatherIcon size={12} strokeWidth={1.85} />
            {weather.tempMax}°
          </span>
        {/if}
        {#if stop.time}<span class="time">{stop.time}</span>{/if}
      </div>
      {#if stop.address}<p class="address">{stop.address}</p>{/if}
      {#if stop.notes}
        <p class="notes"><StickyNote size={11} strokeWidth={1.85} /> {stop.notes}</p>
      {/if}
    </div>

    <div class="menu">
      <button
        class="menu-btn"
        onclick={(e) => {
          e.stopPropagation();
          menuOpen = !menuOpen;
        }}
        aria-label="Azioni tappa"
      >
        <MoreVertical size={15} strokeWidth={1.85} />
      </button>
      {#if menuOpen}
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <div class="backdrop" onclick={(e) => { e.stopPropagation(); menuOpen = false; }}></div>
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <div class="dropdown" onclick={(e) => e.stopPropagation()}>
          <button
            onclick={() => {
              menuOpen = false;
              onEdit(stop.id);
            }}><Pencil size={14} strokeWidth={1.85} /> Modifica</button
          >
          <button
            onclick={() => {
              menuOpen = false;
              onDuplicate(stop.id);
            }}><Copy size={14} strokeWidth={1.85} /> Duplica</button
          >
          <button
            class="danger"
            onclick={() => {
              menuOpen = false;
              onDelete(stop.id);
            }}><Trash2 size={14} strokeWidth={1.85} /> Elimina</button
          >
        </div>
      {/if}
    </div>
  </div>
</div>

<style>
  .stop-card-shell {
    position: relative;
    border-radius: var(--radius-md);
    overflow: hidden;
  }

  .swipe-actions {
    position: absolute;
    inset: 0;
    display: flex;
    justify-content: flex-end;
    align-items: stretch;
    pointer-events: none;
    visibility: hidden;
  }
  .swipe-actions[aria-hidden='false'] {
    pointer-events: auto;
    visibility: visible;
  }

  .swipe-btn {
    width: 64px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    cursor: pointer;
    flex-shrink: 0;
  }
  .swipe-btn.edit {
    background: var(--color-primary);
    color: var(--color-on-primary);
  }
  .swipe-btn.delete {
    background: var(--color-danger);
    color: var(--color-on-accent);
  }

  .stop-card {
    position: relative;
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    background: var(--color-bg-elevated);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    padding: 0.65rem 0.55rem 0.65rem 0.4rem;
    box-shadow: var(--shadow-xs);
    cursor: pointer;
    touch-action: pan-y;
    transform: translateX(var(--swipe-x, 0px));
    transition:
      border-color var(--dur-fast) var(--ease-out),
      box-shadow var(--dur-fast) var(--ease-out),
      transform var(--dur-fast) var(--ease-bounce);
  }

  .stop-card.dragging {
    transition: none;
  }

  .stop-card:hover {
    border-color: var(--color-border-strong);
    box-shadow: var(--shadow-sm);
    transform: translateX(var(--swipe-x, 0px)) translateY(-1px);
  }

  .stop-card.highlighted {
    border-color: var(--color-accent);
    box-shadow: 0 0 0 3px var(--color-accent-soft);
  }

  .handle {
    display: flex;
    cursor: grab;
    color: var(--color-text-faint);
    padding-top: 0.3rem;
    touch-action: none;
    flex-shrink: 0;
  }

  .icon {
    position: relative;
    width: 32px;
    height: 32px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 10px;
    background: color-mix(in srgb, var(--cat-color) 13%, transparent);
    color: var(--cat-color);
  }
  .idx {
    position: absolute;
    top: -5px;
    right: -5px;
    min-width: 15px;
    height: 15px;
    padding: 0 3px;
    border-radius: var(--radius-full);
    background: var(--color-text);
    color: var(--color-bg-elevated);
    font-size: 0.62rem;
    font-weight: 800;
    line-height: 15px;
    text-align: center;
  }

  .body {
    flex: 1;
    min-width: 0;
  }

  .top-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.5rem;
  }

  .name {
    font-weight: 600;
    font-size: 0.9rem;
    letter-spacing: -0.01em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--color-text);
  }

  .time {
    font-size: 0.73rem;
    font-weight: 700;
    color: var(--color-text);
    padding: 0.05rem 0.4rem;
    border-radius: var(--radius-xs);
    background: var(--color-bg-sunken);
    flex-shrink: 0;
    font-variant-numeric: tabular-nums;
  }

  .weather-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.15rem;
    font-size: 0.72rem;
    font-weight: 600;
    color: var(--color-text-muted);
    flex-shrink: 0;
  }

  .address,
  .notes {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    font-size: 0.76rem;
    color: var(--color-text-faint);
    margin-top: 0.15rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .notes :global(svg) {
    flex-shrink: 0;
  }

  .menu {
    position: relative;
    flex-shrink: 0;
  }

  .menu-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    background: none;
    border: none;
    color: var(--color-text-faint);
    width: 24px;
    height: 24px;
    border-radius: var(--radius-sm);
    cursor: pointer;
  }
  .menu-btn:hover {
    background: var(--color-bg-sunken);
    color: var(--color-text);
  }

  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 55;
  }

  .dropdown {
    position: absolute;
    right: 0;
    top: calc(100% + 4px);
    background: var(--color-bg-elevated);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-lg);
    padding: 0.3rem;
    display: flex;
    flex-direction: column;
    min-width: 150px;
    z-index: 56;
  }

  .dropdown button {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    text-align: left;
    background: none;
    border: none;
    padding: 0.45rem 0.55rem;
    border-radius: var(--radius-sm);
    font-size: 0.81rem;
    font-weight: 500;
    color: var(--color-text);
    cursor: pointer;
  }
  .dropdown button:hover {
    background: var(--color-bg-sunken);
  }
  .dropdown button.danger {
    color: var(--color-danger);
  }
</style>
