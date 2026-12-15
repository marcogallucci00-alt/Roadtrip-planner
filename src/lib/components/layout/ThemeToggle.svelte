<script>
  import { theme, cycleTheme } from '../../stores/uiStore.js';
  import Sun from '@lucide/svelte/icons/sun';
  import Moon from '@lucide/svelte/icons/moon';
  import Monitor from '@lucide/svelte/icons/monitor';

  let { variant = 'default' } = $props();

  const icons = { system: Monitor, light: Sun, dark: Moon };
  const labels = { system: 'Automatico', light: 'Chiaro', dark: 'Scuro' };
  let Icon = $derived(icons[$theme]);
</script>

<button class="theme-toggle {variant}" onclick={cycleTheme} title="Tema: {labels[$theme]} (clicca per cambiare)">
  <Icon size={16} strokeWidth={1.85} />
  <span class="visually-hidden">Tema: {labels[$theme]}</span>
</button>

<style>
  .theme-toggle {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    flex-shrink: 0;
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
    background: var(--color-bg-sunken);
    color: var(--color-text);
  }
  .theme-toggle.chrome {
    border-color: transparent;
    background: transparent;
    color: var(--chrome-text-muted);
  }
  .theme-toggle.chrome:hover {
    background: var(--chrome-bg-hover);
    color: var(--chrome-text);
  }
</style>
