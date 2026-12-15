<script>
  import { activeView } from '../../stores/uiStore.js';
  import { routingProvider } from '../../services/routingService.js';
  import { NAV_ITEMS, SETTINGS_ITEM } from './navItems.js';
  import ThemeToggle from './ThemeToggle.svelte';
  import Compass from '@lucide/svelte/icons/compass';

  const SettingsIcon = SETTINGS_ITEM.icon;
</script>

<aside class="sidebar" aria-label="Navigazione principale">
  <div class="brand">
    <span class="mark" aria-hidden="true"><Compass size={17} strokeWidth={2.25} /></span>
    <span class="name">RoadTrip<span class="thin"> Planner</span></span>
  </div>

  <span class="eyebrow">Viaggio</span>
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

  <div class="foot">
    <div class="engine" title={$routingProvider === 'ors' ? 'Percorsi calcolati con OpenRouteService' : 'Percorsi calcolati con OSRM (server demo)'}>
      <span class="led" class:on={$routingProvider === 'ors'} aria-hidden="true"></span>
      <span>{$routingProvider === 'ors' ? 'OpenRouteService' : 'OSRM demo'}</span>
    </div>
    <div class="foot-row">
      <button
        class="item"
        class:active={$activeView === SETTINGS_ITEM.id}
        onclick={() => activeView.set(SETTINGS_ITEM.id)}
        aria-current={$activeView === SETTINGS_ITEM.id ? 'page' : undefined}
      >
        <span class="icon" aria-hidden="true"><SettingsIcon size={17} strokeWidth={1.85} /></span>
        <span>{SETTINGS_ITEM.label}</span>
      </button>
      <ThemeToggle variant="chrome" />
    </div>
  </div>
</aside>

<style>
  .sidebar {
    display: none;
  }

  @media (min-width: 900px) {
    .sidebar {
      display: flex;
      flex-direction: column;
      width: var(--sidebar-w);
      flex-shrink: 0;
      background: var(--chrome-bg);
      color: var(--chrome-text);
      padding: 1.1rem 0.8rem 0.9rem;
      gap: 0.5rem;
    }
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    padding: 0.2rem 0.5rem 1.4rem;
  }
  .mark {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: 10px;
    background: var(--color-accent);
    color: #fff;
    flex-shrink: 0;
  }
  .name {
    font-weight: 800;
    font-size: 0.98rem;
    letter-spacing: -0.02em;
    color: var(--chrome-text);
  }
  .thin {
    font-weight: 400;
    color: var(--chrome-text-muted);
  }

  .eyebrow {
    padding: 0 0.6rem 0.3rem;
    font-size: var(--text-eyebrow);
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--chrome-text-muted);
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
    gap: 0.7rem;
    width: 100%;
    padding: 0.6rem 0.65rem;
    border-radius: var(--radius-sm);
    border: none;
    background: none;
    color: var(--chrome-text-muted);
    font-weight: 500;
    font-size: 0.88rem;
    cursor: pointer;
    text-align: left;
    transition:
      background var(--dur-fast) var(--ease-out),
      color var(--dur-fast) var(--ease-out);
  }
  .item:hover {
    background: var(--chrome-bg-hover);
    color: var(--chrome-text);
  }
  .item.active {
    background: rgba(255, 255, 255, 0.1);
    color: #fff;
    font-weight: 600;
  }
  .item.active::before {
    content: '';
    position: absolute;
    left: -0.8rem;
    top: 50%;
    transform: translateY(-50%);
    width: 3px;
    height: 55%;
    border-radius: 0 3px 3px 0;
    background: var(--color-accent);
  }
  .item:focus-visible {
    box-shadow: 0 0 0 2px var(--chrome-bg), 0 0 0 4px var(--color-accent);
  }

  .icon {
    display: flex;
    flex-shrink: 0;
  }

  .foot {
    margin-top: auto;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    border-top: 1px solid var(--chrome-border);
    padding-top: 0.8rem;
  }
  .foot-row {
    display: flex;
    align-items: center;
    gap: 0.3rem;
  }
  .foot-row .item {
    flex: 1;
  }

  .engine {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.1rem 0.65rem;
    font-size: 0.72rem;
    font-weight: 600;
    color: var(--chrome-text-muted);
  }
  .led {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #f0a04b;
  }
  .led.on {
    background: #4ade80;
    box-shadow: 0 0 0 3px rgba(74, 222, 128, 0.18);
  }
</style>
