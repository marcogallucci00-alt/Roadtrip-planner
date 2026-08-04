<script>
  import { activeView } from '../../stores/uiStore.js';
  import { NAV_ITEMS } from './navItems.js';
  import Compass from '@lucide/svelte/icons/compass';
</script>

<aside class="sidebar" aria-label="Navigazione principale">
  <div class="brand">
    <span class="mark" aria-hidden="true"><Compass size={16} strokeWidth={2.25} /></span>
    <span class="name">RoadTrip Planner</span>
  </div>

  <nav>
    {#each NAV_ITEMS as item (item.id)}
      {@const Icon = item.icon}
      <button
        class="item"
        class:active={$activeView === item.id}
        onclick={() => activeView.set(item.id)}
        aria-current={$activeView === item.id ? 'page' : undefined}
      >
        <span class="icon" aria-hidden="true"><Icon size={17} strokeWidth={1.85} /></span>
        <span>{item.label}</span>
      </button>
    {/each}
  </nav>
</aside>

<style>
  .sidebar {
    display: none;
  }

  @media (min-width: 900px) {
    .sidebar {
      display: flex;
      flex-direction: column;
      width: 216px;
      flex-shrink: 0;
      background: var(--color-bg-elevated);
      border-right: 1px solid var(--color-border);
      padding: 1rem 0.75rem;
      gap: 1.25rem;
    }
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    padding: 0.25rem 0.4rem 0.75rem;
    border-bottom: 1px solid var(--color-border);
  }
  .mark {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: var(--radius-sm);
    background: var(--gradient-accent);
    color: #fff;
    box-shadow: var(--shadow-glow-accent);
    flex-shrink: 0;
  }
  .name {
    font-weight: 700;
    font-size: 0.92rem;
    letter-spacing: -0.01em;
    color: var(--color-text);
  }

  nav {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }

  .item {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.65rem;
    padding: 0.55rem 0.65rem;
    border-radius: var(--radius-sm);
    border: none;
    background: none;
    color: var(--color-text-muted);
    font-weight: 500;
    font-size: 0.86rem;
    cursor: pointer;
    text-align: left;
    transition:
      background var(--dur-fast) var(--ease-out),
      color var(--dur-fast) var(--ease-out),
      transform var(--dur-fast) var(--ease-out);
  }

  .item:hover {
    background: var(--color-bg-sunken);
    color: var(--color-text);
    transform: translateX(1px);
  }

  .item.active {
    background: var(--color-primary-soft);
    color: var(--color-primary);
    font-weight: 700;
  }

  .item.active::before {
    content: '';
    position: absolute;
    left: -0.75rem;
    top: 50%;
    transform: translateY(-50%);
    width: 3px;
    height: 60%;
    border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
    background: var(--gradient-accent);
  }

  .icon {
    display: flex;
    flex-shrink: 0;
  }
</style>
