<script>
  import { geocode } from '../../services/routingService.js';
  import Search from '@lucide/svelte/icons/search';
  import TriangleAlert from '@lucide/svelte/icons/triangle-alert';

  let { placeholder = 'Cerca un indirizzo o un luogo…', onSelect = () => {} } = $props();

  let query = $state('');
  let results = $state([]);
  let status = $state('idle'); // idle | loading | done | error
  let errorMessage = $state('');
  let open = $state(false);

  let debounceTimer;
  let requestController;

  function scheduleSearch(value) {
    clearTimeout(debounceTimer);
    if (requestController) requestController.abort();

    const trimmed = value.trim();
    if (trimmed.length < 3) {
      results = [];
      status = 'idle';
      return;
    }

    debounceTimer = setTimeout(async () => {
      status = 'loading';
      requestController = new AbortController();
      try {
        const found = await geocode(trimmed, { signal: requestController.signal });
        results = found;
        status = 'done';
        open = true;
      } catch (err) {
        if (err?.name === 'AbortError') return;
        status = 'error';
        errorMessage = err?.message || 'Ricerca non riuscita.';
      }
    }, 450);
  }

  function handleInput(e) {
    query = e.target.value;
    scheduleSearch(query);
  }

  function pick(result) {
    query = result.label;
    results = [];
    open = false;
    onSelect(result);
  }
</script>

<div class="search">
  <div class="input-row">
    <span class="icon" aria-hidden="true"><Search size={15} strokeWidth={1.85} /></span>
    <input
      type="text"
      value={query}
      oninput={handleInput}
      onfocus={() => (open = results.length > 0)}
      {placeholder}
      autocomplete="off"
    />
    {#if status === 'loading'}
      <span class="spinner" aria-hidden="true"></span>
    {/if}
  </div>

  {#if open && results.length > 0}
    <ul class="results">
      {#each results as result (result.label)}
        <li>
          <button type="button" onclick={() => pick(result)}>{result.label}</button>
        </li>
      {/each}
    </ul>
  {:else if status === 'error'}
    <p class="hint error"><TriangleAlert size={13} strokeWidth={1.85} /> {errorMessage}</p>
  {:else if status === 'done' && results.length === 0}
    <p class="hint">Nessun risultato per "{query}".</p>
  {/if}
</div>

<style>
  .search {
    position: relative;
  }

  .input-row {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.65rem 0.75rem;
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border-strong);
    background: var(--color-bg);
  }

  .input-row:focus-within {
    border-color: var(--color-primary);
  }

  input {
    flex: 1;
    min-width: 0;
    border: none;
    background: none;
    outline: none;
    /* 16px minimum: iOS Safari auto-zooms the page on focus below this size */
    font-size: 16px;
    color: var(--color-text);
  }

  .icon {
    display: flex;
    color: var(--color-text-faint);
  }

  .spinner {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 2px solid var(--color-border-strong);
    border-top-color: var(--color-primary);
    animation: spin 0.7s linear infinite;
    flex-shrink: 0;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  .results {
    position: absolute;
    top: calc(100% + 4px);
    left: 0;
    right: 0;
    background: var(--color-bg-elevated);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-lg);
    list-style: none;
    margin: 0;
    padding: 0.3rem;
    max-height: 240px;
    overflow-y: auto;
    z-index: 60;
  }

  .results button {
    width: 100%;
    text-align: left;
    background: none;
    border: none;
    padding: 0.55rem 0.6rem;
    border-radius: var(--radius-sm);
    font-size: 0.85rem;
    color: var(--color-text);
    cursor: pointer;
    line-height: 1.35;
  }
  .results button:hover {
    background: var(--color-bg-sunken);
  }

  .hint {
    margin-top: 0.4rem;
    font-size: 0.8rem;
    color: var(--color-text-faint);
  }
  .hint.error {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    color: var(--color-danger);
  }
</style>
