<script>
  import Modal from './Modal.svelte';

  let {
    open = false,
    title = 'Conferma',
    message = '',
    confirmLabel = 'Conferma',
    cancelLabel = 'Annulla',
    danger = false,
    onConfirm = () => {},
    onCancel = () => {},
  } = $props();
</script>

{#snippet footer()}
  <button class="btn cancel" onclick={onCancel}>{cancelLabel}</button>
  <button class="btn confirm" class:danger onclick={onConfirm}>{confirmLabel}</button>
{/snippet}

<Modal {open} {title} onclose={onCancel} size="sm" {footer}>
  <p class="message">{message}</p>
</Modal>

<style>
  .message {
    font-size: 0.9rem;
    color: var(--color-text-muted);
    line-height: 1.55;
  }

  .btn {
    padding: 0.6rem 1.1rem;
    border-radius: var(--radius-md);
    border: none;
    font-weight: 600;
    font-size: 0.85rem;
    cursor: pointer;
  }

  .cancel {
    background: var(--color-bg-sunken);
    color: var(--color-text-muted);
  }

  .confirm {
    background: var(--gradient-primary);
    color: var(--color-on-primary);
  }
  .confirm.danger {
    background: var(--color-danger);
    color: var(--color-on-accent);
  }
</style>
