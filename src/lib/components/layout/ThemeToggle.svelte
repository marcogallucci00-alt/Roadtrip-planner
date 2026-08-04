<script>
  import { theme, cycleTheme } from '../../stores/uiStore.js';
  import Sun from '@lucide/svelte/icons/sun';
  import Moon from '@lucide/svelte/icons/moon';
  import Monitor from '@lucide/svelte/icons/monitor';

  const icons = { system: Monitor, light: Sun, dark: Moon };
  const labels = { system: 'Automatico', light: 'Chiaro', dark: 'Scuro' };
  let Icon = $derived(icons[$theme]);
</script>

<button class="theme-toggle" onclick={cycleTheme} title="Tema: {labels[$theme]} (clicca per cambiare)">
  <Icon size={17} strokeWidth={1.85} />
  <span class="visually-hidden">Tema: {labels[$theme]}</span>
</button>

<style>
  .theme-toggle {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border);
    background: var(--color-bg-elevated);
    color: var(--color-text-muted);
    cursor: pointer;
    transition:
      background var(--dur-fast) var(--ease-out),
      color var(--dur-fast) var(--ease-out);
  }
  .theme-toggle:hover {
    background: var(--color-primary-soft);
    color: var(--color-primary);
  }
  .theme-toggle:active {
    transform: rotate(-20deg) scale(0.92);
    transition: transform var(--dur-fast) var(--ease-bounce);
  }
</style>
