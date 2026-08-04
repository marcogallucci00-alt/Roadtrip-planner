<script>
  import { searchVehicleCatalog } from '../../data/vehicleCatalog.js';
  import { fuelTypeMeta } from '../../stores/vehicleStore.js';
  import Search from '@lucide/svelte/icons/search';
  import Database from '@lucide/svelte/icons/database';

  let { onSelect = () => {} } = $props();

  let query = $state('');
  let open = $state(false);
  let results = $derived(searchVehicleCatalog(query));

  function pick(entry) {
    onSelect(entry);
    query = '';
    open = false;
  }
</script>

<div class="catalog-search">
  <div class="input-row">
    <span class="icon" aria-hidden="true"><Search size={15} strokeWidth={1.85} /></span>
    <input
      type="text"
      bind:value={query}
      oninput={() => (open = true)}
      onfocus={() => (open = query.length >= 2)}
      placeholder="Cerca marca e modello (es. Volkswagen Golf)"
      autocomplete="off"
    />
  </div>

  {#if open && results.length > 0}
    <ul class="results">
      {#each results as entry (entry.make + entry.model)}
        <li>
          <button type="button" onclick={() => pick(entry)}>
            <span class="name">{entry.make} {entry.model}</span>
            <span class="specs">{fuelTypeMeta(entry.fuelType).label} · {entry.consumption} {fuelTypeMeta(entry.fuelType).unit}</span>
          </button>
        </li>
      {/each}
    </ul>
  {:else if open && query.trim().length >= 2}
    <p class="hint">Nessun modello trovato nel database di riferimento.</p>
  {/if}

  <p class="source">
    <Database size={11} strokeWidth={1.85} />
    Database di riferimento integrato nell'app (valori indicativi, modificabili sotto)
  </p>
</div>

<style>
  .catalog-search {
    position: relative;
  }

  .input-row {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.6rem 0.7rem;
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
    display: flex;
    flex-direction: column;
    width: 100%;
    text-align: left;
    background: none;
    border: none;
    padding: 0.45rem 0.6rem;
    border-radius: var(--radius-sm);
    cursor: pointer;
  }
  .results button:hover {
    background: var(--color-bg-sunken);
  }

  .name {
    font-size: 0.84rem;
    font-weight: 600;
    color: var(--color-text);
  }
  .specs {
    font-size: 0.74rem;
    color: var(--color-text-faint);
  }

  .hint {
    margin-top: 0.35rem;
    font-size: 0.78rem;
    color: var(--color-text-faint);
  }

  .source {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    margin-top: 0.35rem;
    font-size: 0.72rem;
    color: var(--color-text-faint);
  }
</style>
