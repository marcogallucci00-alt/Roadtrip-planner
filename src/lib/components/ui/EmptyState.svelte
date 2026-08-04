<script>
  import MapPin from '@lucide/svelte/icons/map-pin';

  let { icon = MapPin, title = '', description = '', children = undefined } = $props();
  let Icon = $derived(icon);
</script>

<div class="empty">
  <div class="icon"><Icon size={26} strokeWidth={1.6} /></div>
  <h3>{title}</h3>
  {#if description}<p>{description}</p>{/if}
  {#if children}
    <div class="actions">
      {@render children()}
    </div>
  {/if}
</div>

<style>
  .empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    padding: 2.25rem 1.5rem;
    gap: 0.35rem;
    color: var(--color-text-muted);
  }

  .icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 52px;
    height: 52px;
    border-radius: var(--radius-lg);
    background: var(--color-primary-soft);
    color: var(--color-primary);
    margin-bottom: 0.5rem;
  }

  h3 {
    font-size: 0.95rem;
    font-weight: 700;
    color: var(--color-text);
  }

  p {
    max-width: 32ch;
    font-size: 0.85rem;
    line-height: 1.5;
  }

  .actions {
    margin-top: 0.85rem;
    display: flex;
    gap: 0.6rem;
  }
</style>
