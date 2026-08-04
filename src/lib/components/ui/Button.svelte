<script>
  let {
    variant = 'primary', // primary | accent | secondary | ghost | danger
    size = 'md', // sm | md | lg
    fullWidth = false,
    iconOnly = false,
    type = 'button',
    disabled = false,
    onclick = undefined,
    children,
    ...rest
  } = $props();
</script>

<button
  {type}
  {disabled}
  {onclick}
  class="btn {variant} {size}"
  class:full-width={fullWidth}
  class:icon-only={iconOnly}
  {...rest}
>
  {@render children?.()}
</button>

<style>
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    border: 1px solid transparent;
    border-radius: var(--radius-md);
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
    transition:
      background var(--dur-fast) var(--ease-out),
      border-color var(--dur-fast) var(--ease-out),
      transform var(--dur-fast) var(--ease-out),
      box-shadow var(--dur-fast) var(--ease-out),
      opacity var(--dur-fast) var(--ease-out);
  }

  .btn:active:not(:disabled) {
    transform: scale(0.96);
  }

  .btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .md {
    padding: 0.6rem 1.1rem;
    font-size: 0.9375rem;
  }
  .sm {
    padding: 0.4rem 0.75rem;
    font-size: 0.8125rem;
    border-radius: var(--radius-sm);
  }
  .lg {
    padding: 0.8rem 1.4rem;
    font-size: 1rem;
  }

  .icon-only.sm {
    padding: 0.4rem;
  }
  .icon-only.md {
    padding: 0.6rem;
  }
  .icon-only.lg {
    padding: 0.8rem;
  }

  .full-width {
    width: 100%;
  }

  .primary {
    background: var(--gradient-primary);
    color: var(--color-on-primary);
    box-shadow: var(--shadow-sm);
  }
  .primary:hover:not(:disabled) {
    box-shadow: var(--shadow-glow-primary);
    transform: translateY(-1px);
  }

  .accent {
    background: var(--gradient-accent);
    color: var(--color-on-accent);
    box-shadow: var(--shadow-sm);
  }
  .accent:hover:not(:disabled) {
    box-shadow: var(--shadow-glow-accent);
    transform: translateY(-1px);
  }

  .secondary {
    background: var(--color-bg-elevated);
    color: var(--color-text);
    border-color: var(--color-border-strong);
  }
  .secondary:hover:not(:disabled) {
    background: var(--color-bg-sunken);
    box-shadow: var(--shadow-sm);
  }

  .ghost {
    background: transparent;
    color: var(--color-text-muted);
  }
  .ghost:hover:not(:disabled) {
    background: var(--color-bg-sunken);
    color: var(--color-text);
  }

  .danger {
    background: var(--color-danger-soft);
    color: var(--color-danger);
  }
  .danger:hover:not(:disabled) {
    background: var(--color-danger);
    color: white;
  }
</style>
