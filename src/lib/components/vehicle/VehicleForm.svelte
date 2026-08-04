<script>
  import { untrack } from 'svelte';
  import { FUEL_TYPES, fuelTypeMeta } from '../../stores/vehicleStore.js';
  import { suggestFuelPriceByLocation } from '../../services/vehicleService.js';
  import VehicleCatalogSearch from './VehicleCatalogSearch.svelte';
  import Locate from '@lucide/svelte/icons/locate';
  import CircleCheck from '@lucide/svelte/icons/circle-check';
  import TriangleAlert from '@lucide/svelte/icons/triangle-alert';

  let { initial = null, submitLabel = 'Salva veicolo', onSubmit = () => {}, onCancel = () => {} } = $props();

  let name = $state(untrack(() => initial?.name ?? ''));
  let fuelType = $state(untrack(() => initial?.fuelType ?? 'benzina'));
  let consumption = $state(untrack(() => initial?.consumption ?? 6.5));
  let fuelPrice = $state(untrack(() => initial?.fuelPrice ?? fuelTypeMeta('benzina').defaultPrice));
  let occupants = $state(untrack(() => initial?.occupants ?? 1));

  let meta = $derived(fuelTypeMeta(fuelType));
  let canSubmit = $derived(name.trim().length > 0 && consumption > 0 && fuelPrice > 0 && occupants >= 1);

  let locationStatus = $state('idle'); // idle | loading | done | error
  let locationMessage = $state('');

  function handleFuelChange(id) {
    // Swap in a sensible default price for the newly selected fuel type,
    // but only if the price still matches the previous type's default
    // (otherwise we'd clobber a value the user deliberately edited).
    const previousDefault = fuelTypeMeta(fuelType).defaultPrice;
    if (fuelPrice === previousDefault) {
      fuelPrice = fuelTypeMeta(id).defaultPrice;
    }
    fuelType = id;
  }

  function handleCatalogSelect(entry) {
    name = `${entry.make} ${entry.model}`;
    handleFuelChange(entry.fuelType);
    consumption = entry.consumption;
  }

  async function handleLocate() {
    locationStatus = 'loading';
    locationMessage = '';
    try {
      const result = await suggestFuelPriceByLocation();
      if (!result) {
        locationStatus = 'error';
        locationMessage = 'Impossibile determinare il paese dalla posizione rilevata.';
        return;
      }
      if (!result.prices) {
        locationStatus = 'error';
        locationMessage = `Nessun prezzo di riferimento per ${result.countryName}. Inseriscilo manualmente.`;
        return;
      }
      fuelPrice = result.prices[fuelType];
      locationStatus = 'done';
      locationMessage = `Prezzo indicativo per ${result.countryName}`;
    } catch (err) {
      locationStatus = 'error';
      locationMessage = err?.message || 'Rilevamento della posizione non riuscito.';
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!canSubmit) return;
    onSubmit({
      name: name.trim(),
      fuelType,
      consumption: Number(consumption),
      fuelPrice: Number(fuelPrice),
      occupants: Number(occupants),
    });
  }
</script>

<form class="vehicle-form" onsubmit={handleSubmit}>
  <div class="field">
    <span class="label">Cerca un modello esistente</span>
    <VehicleCatalogSearch onSelect={handleCatalogSelect} />
  </div>

  <label class="field">
    <span class="label">Nome veicolo</span>
    <input type="text" bind:value={name} placeholder="Es. Panda di famiglia" maxlength="50" required />
  </label>

  <div class="field">
    <span class="label">Alimentazione</span>
    <div class="fuel-grid">
      {#each FUEL_TYPES as ft (ft.id)}
        <button type="button" class="fuel-btn" class:active={fuelType === ft.id} onclick={() => handleFuelChange(ft.id)}>
          {ft.label}
        </button>
      {/each}
    </div>
  </div>

  <div class="row">
    <label class="field">
      <span class="label">Consumo medio ({meta.unit})</span>
      <input type="number" bind:value={consumption} min="0.1" step="0.1" required />
    </label>
    <label class="field">
      <span class="label">Prezzo ({meta.priceUnit})</span>
      <div class="price-row">
        <input type="number" bind:value={fuelPrice} min="0.01" step="0.01" required />
        <button
          type="button"
          class="locate-btn"
          onclick={handleLocate}
          disabled={locationStatus === 'loading'}
          title="Suggerisci il prezzo in base alla posizione"
        >
          <Locate size={15} strokeWidth={1.85} class={locationStatus === 'loading' ? 'spin' : ''} />
        </button>
      </div>
    </label>
  </div>

  {#if locationMessage}
    <p class="location-hint" class:error={locationStatus === 'error'}>
      {#if locationStatus === 'done'}
        <CircleCheck size={13} strokeWidth={1.85} />
      {:else}
        <TriangleAlert size={13} strokeWidth={1.85} />
      {/if}
      {locationMessage}
    </p>
  {/if}

  <label class="field">
    <span class="label">Persone a bordo (per il costo pro capite)</span>
    <input type="number" bind:value={occupants} min="1" max="9" step="1" required />
  </label>

  <div class="footer">
    <button type="button" class="cancel" onclick={onCancel}>Annulla</button>
    <button type="submit" class="submit" disabled={!canSubmit}>{submitLabel}</button>
  </div>
</form>

<style>
  .vehicle-form {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    flex: 1;
  }

  .label {
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--color-text-muted);
  }

  input {
    width: 100%;
    padding: 0.65rem 0.75rem;
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border-strong);
    background: var(--color-bg);
    color: var(--color-text);
    /* 16px minimum: iOS Safari auto-zooms the page on focus below this size */
    font-size: 16px;
  }
  input:focus-visible {
    border-color: var(--color-primary);
  }

  .row {
    display: flex;
    gap: 0.75rem;
  }
  .row .field {
    min-width: 0;
  }
  @media (max-width: 420px) {
    .row {
      flex-direction: column;
    }
  }

  .price-row {
    display: flex;
    gap: 0.4rem;
  }

  .locate-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    flex-shrink: 0;
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border-strong);
    background: var(--color-bg);
    color: var(--color-text-muted);
    cursor: pointer;
    transition: all var(--dur-fast) var(--ease-out);
  }
  .locate-btn:hover:not(:disabled) {
    border-color: var(--color-primary);
    color: var(--color-primary);
  }
  .locate-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  .locate-btn :global(.spin) {
    animation: spin 0.9s linear infinite;
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  .location-hint {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    font-size: 0.78rem;
    color: var(--color-success);
    margin-top: -0.5rem;
  }
  .location-hint.error {
    color: var(--color-warning);
  }

  .fuel-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 0.5rem;
  }

  .fuel-btn {
    padding: 0.6rem;
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border);
    background: var(--color-bg);
    color: var(--color-text-muted);
    font-weight: 600;
    font-size: 0.84rem;
    cursor: pointer;
    transition: all var(--dur-fast) var(--ease-out);
  }
  .fuel-btn.active {
    border-color: var(--color-primary);
    color: var(--color-primary);
    background: var(--color-primary-soft);
  }

  .footer {
    display: flex;
    justify-content: flex-end;
    gap: 0.6rem;
    padding-top: 0.25rem;
  }

  .cancel {
    background: var(--color-bg-sunken);
    border: none;
    padding: 0.6rem 1.1rem;
    border-radius: var(--radius-md);
    font-weight: 700;
    font-size: 0.85rem;
    color: var(--color-text-muted);
    cursor: pointer;
  }

  .submit {
    background: var(--gradient-primary);
    color: var(--color-on-primary);
    border: none;
    padding: 0.6rem 1.3rem;
    border-radius: var(--radius-md);
    font-weight: 700;
    font-size: 0.85rem;
    cursor: pointer;
  }
  .submit:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
</style>
