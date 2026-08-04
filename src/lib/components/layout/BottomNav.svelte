<script>
  import { activeView } from '../../stores/uiStore.js';
  import { NAV_ITEMS } from './navItems.js';
</script>

<nav class="bottom-nav" aria-label="Navigazione principale">
  {#each NAV_ITEMS as item (item.id)}
    {@const Icon = item.icon}
    <button
      class="item"
      class:active={$activeView === item.id}
      onclick={() => activeView.set(item.id)}
      aria-current={$activeView === item.id ? 'page' : undefined}
    >
      <span class="icon" aria-hidden="true"><Icon size={19} strokeWidth={1.85} /></span>
      <span class="label">{item.label}</span>
    </button>
  {/each}
</nav>

<style>
  .bottom-nav {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    height: calc(var(--bottom-nav-h) + var(--safe-bottom));
    padding-bottom: var(--safe-bottom);
    display: flex;
    background: var(--color-bg-elevated);
    border-top: 1px solid var(--color-border);
    box-shadow: 0 -4px 20px rgba(31, 62, 114, 0.06);
    z-index: 50;
  }

  @media (min-width: 900px) {
    .bottom-nav {
      display: none;
    }
  }

  /* Phone in landscape: vertical space is scarce, so drop to a slim
     icon-only bar instead of the portrait icon+label stack. */
  @media (max-height: 480px) and (orientation: landscape) {
    .bottom-nav {
      height: calc(40px + var(--safe-bottom));
    }
    .label {
      display: none;
    }
  }

  .item {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.2rem;
    background: none;
    border: none;
    color: var(--color-text-faint);
    cursor: pointer;
    font-size: 0.7rem;
    font-weight: 600;
    transition: color var(--dur-fast) var(--ease-out);
  }

  .icon {
    display: flex;
    padding: 0.2rem 0.55rem;
    border-radius: var(--radius-full);
    transition:
      background var(--dur-base) var(--ease-bounce),
      transform var(--dur-base) var(--ease-bounce);
  }

  .item.active {
    color: var(--color-primary);
  }

  .item.active .icon {
    background: var(--color-primary-soft);
    transform: translateY(-2px) scale(1.08);
  }

  .item:active .icon {
    transform: scale(0.92);
  }
</style>
