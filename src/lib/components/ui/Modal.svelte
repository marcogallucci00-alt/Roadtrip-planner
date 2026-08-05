<script>
  import { fade, fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import X from '@lucide/svelte/icons/x';

  let { open = false, title = '', onclose = () => {}, children, footer = undefined, size = 'md' } = $props();

  function handleKeydown(e) {
    if (e.key === 'Escape') onclose();
  }
</script>

<svelte:window onkeydown={open ? handleKeydown : undefined} />

{#if open}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="backdrop" transition:fade={{ duration: 160 }} onclick={(e) => e.target === e.currentTarget && onclose()}>
    <div
      class="sheet {size}"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      tabindex="-1"
      transition:fly={{ y: 28, duration: 240, opacity: 0, easing: cubicOut }}
    >
      <header>
        <h2>{title}</h2>
        <button class="close" onclick={onclose} aria-label="Chiudi"><X size={16} strokeWidth={1.85} /></button>
      </header>
      <div class="body scroll-y">
        {@render children?.()}
      </div>
      {#if footer}
        <footer>
          {@render footer?.()}
        </footer>
      {/if}
    </div>
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    background: rgba(6, 9, 17, 0.5);
    backdrop-filter: blur(2px);
    display: flex;
    align-items: flex-end;
    justify-content: center;
    z-index: 100;
  }

  @media (min-width: 720px) {
    .backdrop {
      align-items: center;
    }
  }

  .sheet {
    background: var(--color-bg-elevated);
    width: 100%;
    max-width: 560px;
    max-height: 88vh;
    display: flex;
    flex-direction: column;
    border-radius: var(--radius-lg) var(--radius-lg) 0 0;
    box-shadow: var(--shadow-lg);
  }

  @media (min-width: 720px) {
    .sheet {
      border-radius: var(--radius-lg);
      max-height: 82vh;
    }
  }

  .sheet.sm {
    max-width: 400px;
  }
  .sheet.lg {
    max-width: 760px;
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 1.1rem 1.25rem;
    border-bottom: 1px solid var(--color-border);
    flex-shrink: 0;
  }

  h2 {
    font-size: 1.05rem;
    font-weight: 700;
  }

  .close {
    background: var(--color-bg-sunken);
    border: none;
    color: var(--color-text-muted);
    width: 32px;
    height: 32px;
    border-radius: var(--radius-full);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.9rem;
    transition: background var(--dur-fast) var(--ease-out);
  }
  .close:hover {
    background: var(--color-danger-soft);
    color: var(--color-danger);
  }

  .body {
    padding: 1.25rem;
    overflow-y: auto;
  }

  footer {
    padding: 1rem 1.25rem;
    border-top: 1px solid var(--color-border);
    display: flex;
    gap: 0.6rem;
    justify-content: flex-end;
    flex-shrink: 0;
    padding-bottom: calc(1rem + var(--safe-bottom));
  }
</style>
