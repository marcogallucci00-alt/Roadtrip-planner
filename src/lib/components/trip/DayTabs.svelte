<script>
  import { dayColorVar } from '../../utils/format.js';

  let { dayCount = 1, activeDay = 1, onSelect = () => {} } = $props();
</script>

<div class="day-tabs" role="tablist">
  {#each Array(dayCount) as _, i (i)}
    {@const d = i + 1}
    <button
      role="tab"
      class="tab"
      class:active={activeDay === d}
      style="--dot: {dayColorVar(d)}"
      aria-selected={activeDay === d}
      onclick={() => onSelect(d)}
    >
      <span class="dot" aria-hidden="true"></span>
      Giorno {d}
    </button>
  {/each}
</div>

<style>
  .day-tabs {
    display: flex;
    gap: 0.5rem;
    padding: 0.7rem 0.9rem;
    overflow-x: auto;
    flex-shrink: 0;
    scrollbar-width: none;
  }
  .day-tabs::-webkit-scrollbar {
    display: none;
  }

  .tab {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.45rem 0.75rem;
    border-radius: var(--radius-full);
    border: 1px solid var(--color-border);
    background: var(--color-bg-elevated);
    color: var(--color-text-muted);
    font-weight: 600;
    font-size: 0.8rem;
    white-space: nowrap;
    cursor: pointer;
    transition: all var(--dur-fast) var(--ease-out);
  }

  .tab.active {
    border-color: var(--dot);
    background: var(--dot);
    color: var(--color-bg);
  }
  .tab.active .dot {
    background: var(--color-bg);
  }

  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--dot);
    flex-shrink: 0;
  }
</style>
