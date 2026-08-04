<script>
  import { untrack } from 'svelte';

  let {
    initial = {},
    submitLabel = 'Crea viaggio',
    onSubmit = () => {},
  } = $props();

  // `initial` only seeds the form once: each edit session mounts a fresh
  // instance of this component, so re-reading it reactively isn't needed.
  let name = $state(untrack(() => initial.name ?? ''));
  let useDates = $state(untrack(() => initial.startDate != null || !initial.daysCount));
  let startDate = $state(untrack(() => initial.startDate ?? ''));
  let endDate = $state(untrack(() => initial.endDate ?? ''));
  let manualDays = $state(untrack(() => initial.daysCount ?? 5));
  let avoidTolls = $state(untrack(() => initial.avoidTolls ?? false));

  let computedDays = $derived.by(() => {
    if (!useDates || !startDate || !endDate) return null;
    const start = new Date(startDate + 'T00:00:00');
    const end = new Date(endDate + 'T00:00:00');
    const diff = Math.round((end - start) / 86400000) + 1;
    return diff > 0 ? diff : null;
  });

  let daysCount = $derived(useDates ? computedDays : manualDays);
  let canSubmit = $derived(name.trim().length > 0 && daysCount && daysCount > 0 && daysCount <= 60);

  function handleSubmit(e) {
    e.preventDefault();
    if (!canSubmit) return;
    onSubmit({
      name: name.trim(),
      startDate: useDates ? startDate : null,
      endDate: useDates ? endDate : null,
      daysCount,
      avoidTolls,
    });
  }
</script>

<form onsubmit={handleSubmit} class="trip-form">
  <label class="field">
    <span>Nome del viaggio</span>
    <input type="text" bind:value={name} placeholder="Es. Islanda in 10 giorni" maxlength="60" required />
  </label>

  <div class="mode-toggle" role="tablist">
    <button type="button" class:active={useDates} onclick={() => (useDates = true)}>Con date</button>
    <button type="button" class:active={!useDates} onclick={() => (useDates = false)}>Solo n. giorni</button>
  </div>

  {#if useDates}
    <div class="row">
      <label class="field">
        <span>Data inizio</span>
        <input type="date" bind:value={startDate} required={useDates} />
      </label>
      <label class="field">
        <span>Data fine</span>
        <input type="date" bind:value={endDate} min={startDate || undefined} required={useDates} />
      </label>
    </div>
    {#if startDate && endDate && !computedDays}
      <p class="hint error">La data di fine deve essere dopo la data di inizio.</p>
    {:else if computedDays}
      <p class="hint">{computedDays} {computedDays === 1 ? 'giorno' : 'giorni'} di viaggio</p>
    {/if}
  {:else}
    <label class="field">
      <span>Numero di giorni</span>
      <input type="number" bind:value={manualDays} min="1" max="60" required />
    </label>
  {/if}

  <label class="toll-toggle">
    <input type="checkbox" bind:checked={avoidTolls} />
    <span class="toll-text">
      <span class="toll-title">Evita autostrade a pedaggio</span>
      <span class="toll-desc"
        >Chiede al servizio di routing gratuito un percorso senza autostrade a pedaggio. Non è garantito per ogni
        tratta: se non disponibile, verrà mostrato comunque il percorso migliore.</span
      >
    </span>
  </label>

  <button type="submit" class="submit" disabled={!canSubmit}>{submitLabel}</button>
</form>

<style>
  .trip-form {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    font-size: 0.8rem;
    font-weight: 700;
    color: var(--color-text-muted);
    flex: 1;
  }

  input {
    padding: 0.65rem 0.75rem;
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border-strong);
    background: var(--color-bg);
    color: var(--color-text);
    font-size: 0.95rem;
    font-weight: 500;
  }

  input:focus-visible {
    border-color: var(--color-primary);
  }

  .row {
    display: flex;
    gap: 0.75rem;
  }

  .mode-toggle {
    display: flex;
    background: var(--color-bg-sunken);
    border-radius: var(--radius-md);
    padding: 0.25rem;
    gap: 0.25rem;
  }

  .mode-toggle button {
    flex: 1;
    border: none;
    background: none;
    padding: 0.5rem;
    border-radius: var(--radius-sm);
    font-weight: 700;
    font-size: 0.82rem;
    color: var(--color-text-muted);
    cursor: pointer;
    transition: all var(--dur-fast) var(--ease-out);
  }

  .mode-toggle button.active {
    background: var(--color-bg-elevated);
    color: var(--color-primary);
    box-shadow: var(--shadow-sm);
  }

  .hint {
    font-size: 0.82rem;
    color: var(--color-text-muted);
    margin-top: -0.4rem;
  }
  .hint.error {
    color: var(--color-danger);
  }

  .toll-toggle {
    display: flex;
    align-items: flex-start;
    gap: 0.65rem;
    padding: 0.7rem 0.75rem;
    border-radius: var(--radius-md);
    background: var(--color-bg-sunken);
    cursor: pointer;
  }

  .toll-toggle input {
    width: 16px;
    height: 16px;
    margin-top: 0.15rem;
    accent-color: var(--color-primary);
    flex-shrink: 0;
  }

  .toll-text {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }

  .toll-title {
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--color-text);
  }

  .toll-desc {
    font-size: 0.76rem;
    font-weight: 500;
    color: var(--color-text-faint);
    line-height: 1.4;
  }

  .submit {
    margin-top: 0.25rem;
    padding: 0.8rem;
    border-radius: var(--radius-md);
    border: none;
    background: var(--gradient-primary);
    color: var(--color-on-primary);
    font-weight: 700;
    font-size: 0.95rem;
    cursor: pointer;
    transition:
      background var(--dur-fast) var(--ease-out),
      opacity var(--dur-fast) var(--ease-out);
  }
  .submit:hover:not(:disabled) {
    background: var(--color-primary-hover);
  }
  .submit:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
</style>
