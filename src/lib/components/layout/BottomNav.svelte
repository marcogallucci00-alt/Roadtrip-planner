<script>
  import { activeView, swipeProgress } from '../../stores/uiStore.js';
  import { NAV_ITEMS } from './navItems.js';

  const N = NAV_ITEMS.length;

  let trackEl = $state();
  let pressed = $state(false); // finger is down on the bar
  let dragging = $state(false); // ...and has moved: lens follows the finger
  let dragX = $state(0); // lens left edge while dragging, px from the track's start
  let hoverIndex = $state(-1);
  let startX = 0;
  let pointerId = null;

  let activeIndex = $derived(NAV_ITEMS.findIndex((i) => i.id === $activeView));
  /** Item the lens is currently "over" — drives the highlighted icon. */
  let litIndex = $derived(dragging ? hoverIndex : activeIndex);
  /** A page swipe elsewhere is steering the lens. */
  let driven = $derived($swipeProgress !== 0 && activeIndex >= 0);

  let lensStyle = $derived.by(() => {
    if (dragging) return `transform: translate3d(${dragX}px, 0, 0) scale(1.16, 1.12)`;
    if (driven) {
      // Positive progress = dragging toward the next page, so the lens moves with it.
      const pos = Math.min(N - 1, Math.max(0, activeIndex + $swipeProgress));
      return `transform: translate3d(${pos * 100}%, 0, 0) scale(1.08, 1.06)`;
    }
    if (activeIndex < 0) return 'transform: translate3d(0, 0, 0) scale(0.6); opacity: 0';
    return `transform: translate3d(${activeIndex * 100}%, 0, 0) scale(${pressed ? '1.1, 1.08' : '1'})`;
  });

  function metrics() {
    const r = trackEl.getBoundingClientRect();
    return { left: r.left, width: r.width / N };
  }
  function indexAt(clientX) {
    const m = metrics();
    return Math.min(N - 1, Math.max(0, Math.floor((clientX - m.left) / m.width)));
  }

  function handleDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pressed = true;
    dragging = false;
    startX = e.clientX;
    pointerId = e.pointerId;
    hoverIndex = indexAt(e.clientX);
    trackEl.parentElement.setPointerCapture(e.pointerId);
  }

  function handleMove(e) {
    if (!pressed || e.pointerId !== pointerId) return;
    const m = metrics();
    if (!dragging && Math.abs(e.clientX - startX) > 5) dragging = true;
    if (!dragging) return;
    dragX = Math.min((N - 1) * m.width, Math.max(0, e.clientX - m.left - m.width / 2));
    const idx = indexAt(e.clientX);
    if (idx !== hoverIndex) {
      hoverIndex = idx;
      navigator.vibrate?.(6);
    }
  }

  function handleUp(e) {
    if (!pressed || e.pointerId !== pointerId) return;
    const idx = indexAt(e.clientX);
    // Land the lens where the finger lifted so it glides into place from there.
    if (dragging) dragX = idx * metrics().width;
    pressed = false;
    dragging = false;
    hoverIndex = -1;
    pointerId = null;
    if (NAV_ITEMS[idx]) activeView.set(NAV_ITEMS[idx].id);
  }

  function handleCancel() {
    pressed = false;
    dragging = false;
    hoverIndex = -1;
    pointerId = null;
  }
</script>

<div class="dock" aria-hidden="false">
  <nav
    class="glass"
    class:pressed
    aria-label="Navigazione principale"
    onpointerdown={handleDown}
    onpointermove={handleMove}
    onpointerup={handleUp}
    onpointercancel={handleCancel}
  >
    <div class="track" bind:this={trackEl} style="--n: {N}">
      <span class="lens" class:dragging class:driven style={lensStyle} aria-hidden="true"></span>
      {#each NAV_ITEMS as item, i (item.id)}
        {@const Icon = item.icon}
        <button
          class="item"
          class:lit={litIndex === i}
          onclick={(e) => e.detail === 0 && activeView.set(item.id)}
          aria-current={$activeView === item.id ? 'page' : undefined}
        >
          <span class="icon" aria-hidden="true"><Icon size={21} strokeWidth={litIndex === i ? 2.2 : 1.8} /></span>
          <span class="label">{item.label}</span>
        </button>
      {/each}
    </div>
  </nav>
</div>

<style>
  .dock {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    padding: 0 12px calc(10px + var(--safe-bottom));
    display: flex;
    justify-content: center;
    pointer-events: none;
    z-index: 50;
  }

  @media (min-width: 900px) {
    .dock {
      display: none;
    }
  }

  /* iOS-26-style "liquid glass": a translucent, strongly blurred and
     saturated pill with an inner specular rim, floating above the content. */
  .glass {
    --glass-fill: color-mix(in srgb, var(--color-bg-elevated) 46%, transparent);
    --rim: rgba(255, 255, 255, 0.75);
    --rim-soft: rgba(255, 255, 255, 0.22);
    --lens-fill: rgba(255, 255, 255, 0.72);
    position: relative;
    width: min(100%, 460px);
    padding: 6px;
    border-radius: 999px;
    background: var(--glass-fill);
    -webkit-backdrop-filter: blur(26px) saturate(190%) brightness(1.05);
    backdrop-filter: blur(26px) saturate(190%) brightness(1.05);
    box-shadow:
      0 14px 36px rgba(15, 17, 21, 0.18),
      0 2px 8px rgba(15, 17, 21, 0.1),
      inset 0 1px 0 var(--rim),
      inset 0 -1px 0 var(--rim-soft),
      inset 0 0 0 1px rgba(255, 255, 255, 0.32);
    pointer-events: auto;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
    transition: transform 380ms cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  .glass.pressed {
    transform: scale(1.025);
  }
  /* specular highlight along the top edge */
  .glass::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.5), rgba(255, 255, 255, 0) 48%);
    opacity: 0.55;
    pointer-events: none;
  }

  :global(:root[data-theme='dark']) .glass {
    --glass-fill: rgba(30, 33, 40, 0.5);
    --rim: rgba(255, 255, 255, 0.22);
    --rim-soft: rgba(255, 255, 255, 0.05);
    --lens-fill: rgba(255, 255, 255, 0.16);
  }
  @media (prefers-color-scheme: dark) {
    :global(:root:not([data-theme='light'])) .glass {
      --glass-fill: rgba(30, 33, 40, 0.5);
      --rim: rgba(255, 255, 255, 0.22);
      --rim-soft: rgba(255, 255, 255, 0.05);
      --lens-fill: rgba(255, 255, 255, 0.16);
    }
  }

  .track {
    position: relative;
    display: grid;
    grid-template-columns: repeat(var(--n), 1fr);
  }

  /* The sliding lens behind the active item: springs between tabs, swells
     under the finger and stretches while being dragged. */
  .lens {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: calc(100% / var(--n));
    border-radius: 999px;
    background: linear-gradient(180deg, var(--lens-fill), color-mix(in srgb, var(--lens-fill) 60%, transparent));
    -webkit-backdrop-filter: blur(8px) saturate(160%);
    backdrop-filter: blur(8px) saturate(160%);
    box-shadow:
      0 4px 14px rgba(15, 17, 21, 0.14),
      inset 0 1px 1px rgba(255, 255, 255, 0.9),
      inset 0 -1px 1px rgba(15, 17, 21, 0.06);
    transition:
      transform 520ms cubic-bezier(0.34, 1.45, 0.64, 1),
      opacity 200ms ease;
    will-change: transform;
    pointer-events: none;
  }
  .lens.dragging,
  .lens.driven {
    transition: opacity 200ms ease;
  }
  :global(:root[data-theme='dark']) .lens {
    box-shadow:
      0 4px 14px rgba(0, 0, 0, 0.35),
      inset 0 1px 1px rgba(255, 255, 255, 0.28),
      inset 0 -1px 1px rgba(0, 0, 0, 0.25);
  }
  @media (prefers-color-scheme: dark) {
    :global(:root:not([data-theme='light'])) .lens {
      box-shadow:
        0 4px 14px rgba(0, 0, 0, 0.35),
        inset 0 1px 1px rgba(255, 255, 255, 0.28),
        inset 0 -1px 1px rgba(0, 0, 0, 0.25);
    }
  }

  .item {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.2rem;
    height: 56px;
    background: none;
    border: none;
    border-radius: 999px;
    color: var(--color-text-muted);
    cursor: pointer;
    font-size: 0.66rem;
    font-weight: 600;
    letter-spacing: 0.01em;
    transition: color var(--dur-base) var(--ease-out);
    -webkit-tap-highlight-color: transparent;
  }
  .item .icon {
    display: flex;
    transition: transform 420ms cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  .item.lit {
    color: var(--color-accent);
  }
  .item.lit .icon {
    transform: translateY(-1px) scale(1.12);
  }
  .item:focus-visible {
    outline: none;
    box-shadow: var(--shadow-focus);
  }

  /* Phone in landscape: icon-only, slimmer pill. */
  @media (max-height: 480px) and (orientation: landscape) {
    .label {
      display: none;
    }
    .item {
      height: 40px;
    }
    .dock {
      padding-bottom: calc(6px + var(--safe-bottom));
    }
  }
</style>
