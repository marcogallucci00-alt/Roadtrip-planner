<script>
  import { toasts, dismissToast } from '../../stores/uiStore.js';
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import X from '@lucide/svelte/icons/x';
  import CircleCheck from '@lucide/svelte/icons/circle-check';
  import CircleAlert from '@lucide/svelte/icons/circle-alert';
  import Info from '@lucide/svelte/icons/info';

  const ICONS = { success: CircleCheck, error: CircleAlert, info: Info };
</script>

<div class="toast-host">
  {#each $toasts as toast (toast.id)}
    {@const Icon = ICONS[toast.type] ?? Info}
    <div class="toast {toast.type}" transition:fly={{ y: 20, duration: 220, easing: cubicOut }} role="status">
      <span class="icon"><Icon size={17} strokeWidth={1.85} /></span>
      <span class="message">{toast.message}</span>
      <button onclick={() => dismissToast(toast.id)} aria-label="Chiudi notifica"><X size={14} strokeWidth={1.85} /></button>
    </div>
  {/each}
</div>

<style>
  .toast-host {
    position: fixed;
    left: 50%;
    bottom: calc(var(--bottom-nav-h) + var(--safe-bottom) + 0.75rem);
    transform: translateX(-50%);
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    z-index: 200;
    width: min(92vw, 420px);
    pointer-events: none;
  }

  @media (min-width: 900px) {
    .toast-host {
      bottom: 1.25rem;
    }
  }

  .toast {
    pointer-events: auto;
    display: flex;
    align-items: center;
    gap: 0.65rem;
    background: var(--color-bg-elevated);
    color: var(--color-text);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    padding: 0.7rem 0.9rem;
    box-shadow: var(--shadow-lg);
    font-size: 0.875rem;
  }

  .icon {
    display: flex;
    flex-shrink: 0;
    color: var(--color-primary);
  }

  .message {
    flex: 1;
  }

  .toast.error {
    border-color: var(--color-danger);
    background: var(--color-danger-soft);
    color: var(--color-danger);
  }
  .toast.error .icon {
    color: var(--color-danger);
  }

  .toast.success {
    border-color: var(--color-success);
  }
  .toast.success .icon {
    color: var(--color-success);
  }

  .toast button {
    display: flex;
    background: none;
    border: none;
    color: inherit;
    opacity: 0.6;
    cursor: pointer;
    flex-shrink: 0;
  }
  .toast button:hover {
    opacity: 1;
  }
</style>
