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
    background: color-mix(in srgb, var(--color-bg-elevated) 92%, transparent);
    backdrop-filter: blur(14px);
    border-top: 1px solid var(--color-border);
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
    position: relative;
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.22rem;
    background: none;
    border: none;
    color: var(--color-text-faint);
    cursor: pointer;
    font-size: 0.68rem;
    font-weight: 600;
    letter-spacing: 0.01em;
    transition: color var(--dur-fast) var(--ease-out);
  }

  .icon {
    display: flex;
    transition: transform var(--dur-base) var(--ease-out);
  }

  .item.active {
    color: var(--color-text);
  }
  .item.active::before {
    content: '';
    position: absolute;
    top: 0;
    left: 50%;
    width: 22px;
    height: 3px;
    margin-left: -11px;
    border-radius: 0 0 3px 3px;
    background: var(--color-accent);
  }
  .item.active .icon {
    color: var(--color-accent);
  }

  .item:active .icon {
    transform: scale(0.9);
  }
</style>
