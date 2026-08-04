<script>
  import { untrack } from 'svelte';
  import MapView from '../map/MapView.svelte';
  import AddressSearch from './AddressSearch.svelte';
  import { CATEGORIES } from '../../utils/format.js';
  import { reverseGeocode } from '../../services/routingService.js';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';

  let {
    initial = null,
    dayCount = 1,
    defaultDay = 1,
    onSubmit = () => {},
    onDelete = null,
    onCancel = () => {},
  } = $props();

  // `initial`/`defaultDay` only seed the form once: the modal remounts this
  // component fresh for each add/edit session.
  let name = $state(untrack(() => initial?.name ?? ''));
  let address = $state(untrack(() => initial?.address ?? ''));
  let lat = $state(untrack(() => initial?.lat ?? null));
  let lng = $state(untrack(() => initial?.lng ?? null));
  let day = $state(untrack(() => initial?.day ?? defaultDay));
  let time = $state(untrack(() => initial?.time ?? ''));
  let category = $state(untrack(() => initial?.category ?? 'poi'));
  let notes = $state(untrack(() => initial?.notes ?? ''));
  let tollCost = $state(untrack(() => initial?.tollCost ?? 0));
  let avoidTolls = $state(untrack(() => initial?.avoidTolls ?? false));
  let locating = $state(false);
  let showAdvanced = $state(untrack(() => (initial?.tollCost ?? 0) > 0 || !!initial?.avoidTolls));

  let pinStops = $derived(lat != null && lng != null ? [{ id: 'pin', lat, lng, day, category }] : []);
  let canSubmit = $derived(name.trim().length > 0 && lat != null && lng != null);

  function handleAddressSelect(result) {
    address = result.label;
    lat = result.lat;
    lng = result.lng;
    if (!name.trim()) name = result.label.split(',')[0];
  }

  async function handleMapClick({ lat: newLat, lng: newLng }) {
    lat = newLat;
    lng = newLng;
    locating = true;
    try {
      const label = await reverseGeocode(newLat, newLng);
      if (label) {
        address = label;
        if (!name.trim()) name = label.split(',')[0];
      }
    } catch {
      // Reverse geocoding is best-effort: keep the pin even if it fails.
    } finally {
      locating = false;
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!canSubmit) return;
    onSubmit({
      name: name.trim(),
      address,
      lat,
      lng,
      day: Number(day),
      time: time || null,
      category,
      notes,
      tollCost: Number(tollCost) || 0,
      avoidTolls,
    });
  }
</script>

<form class="stop-editor" onsubmit={handleSubmit}>
  <div class="field">
    <span class="label">Luogo</span>
    <AddressSearch onSelect={handleAddressSelect} />
    <div class="mini-map">
      <MapView stops={pinStops} addMode={true} onMapClick={handleMapClick} emptyHint="Oppure tocca la mappa per scegliere il punto" />
    </div>
    {#if locating}
      <p class="hint">Recupero indirizzo…</p>
    {:else if address}
      <p class="hint address">{address}</p>
    {/if}
  </div>

  <label class="field">
    <span class="label">Nome tappa</span>
    <input type="text" bind:value={name} placeholder="Es. Duomo di Milano" maxlength="80" required />
  </label>

  <div class="row">
    <label class="field">
      <span class="label">Giorno</span>
      <select bind:value={day}>
        {#each Array(dayCount) as _, i (i)}
          <option value={i + 1}>Giorno {i + 1}</option>
        {/each}
      </select>
    </label>
    <label class="field">
      <span class="label">Orario (indicativo)</span>
      <input type="time" bind:value={time} />
    </label>
  </div>

  <button type="button" class="advanced-toggle" class:open={showAdvanced} onclick={() => (showAdvanced = !showAdvanced)}>
    <ChevronDown size={15} strokeWidth={2} />
    Altre opzioni (pedaggi)
  </button>

  {#if showAdvanced}
    <label class="field">
      <span class="label">Pedaggio per la tratta fino a qui (€)</span>
      <input type="number" bind:value={tollCost} min="0" step="0.5" placeholder="0" />
      <span class="field-hint">Facoltativo: costo autostradale pagato per arrivare a questa tappa, si somma al costo carburante nel riepilogo</span>
    </label>

    <label class="toll-toggle">
      <input type="checkbox" bind:checked={avoidTolls} />
      <span class="toll-text">
        <span class="toll-title">Evita pedaggi per questa tratta</span>
        <span class="toll-desc"
          >Chiede al servizio di routing gratuito un percorso senza autostrade a pedaggio per arrivare qui. Non è
          garantito: se non disponibile, viene mostrato comunque il percorso migliore.</span
        >
      </span>
    </label>
  {/if}

  <div class="field">
    <span class="label">Categoria</span>
    <div class="categories">
      {#each CATEGORIES as cat (cat.id)}
        {@const CatIcon = cat.icon}
        <button
          type="button"
          class="cat-btn"
          class:active={category === cat.id}
          style="--cat-color: var({cat.colorVar})"
          onclick={() => (category = cat.id)}
        >
          <CatIcon size={14} strokeWidth={1.85} />
          {cat.label}
        </button>
      {/each}
    </div>
  </div>

  <label class="field">
    <span class="label">Note</span>
    <textarea bind:value={notes} rows="3" placeholder="Orari di apertura, prenotazioni, promemoria…"></textarea>
  </label>

  <div class="footer">
    {#if onDelete}
      <button type="button" class="delete" onclick={onDelete}>Elimina</button>
    {/if}
    <div class="spacer"></div>
    <button type="button" class="cancel" onclick={onCancel}>Annulla</button>
    <button type="submit" class="submit" disabled={!canSubmit}>Salva</button>
  </div>
</form>

<style>
  .stop-editor {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }

  .label {
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--color-text-muted);
  }

  input,
  select,
  textarea {
    padding: 0.65rem 0.75rem;
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border-strong);
    background: var(--color-bg);
    color: var(--color-text);
    /* 16px minimum: iOS Safari auto-zooms the page on focus below this size */
    font-size: 16px;
    resize: vertical;
  }
  input:focus-visible,
  select:focus-visible,
  textarea:focus-visible {
    border-color: var(--color-primary);
  }

  .mini-map {
    height: 190px;
    border-radius: var(--radius-md);
    overflow: hidden;
    border: 1px solid var(--color-border);
  }

  .hint {
    font-size: 0.8rem;
    color: var(--color-text-faint);
  }
  .hint.address {
    color: var(--color-text-muted);
  }

  .field-hint {
    font-size: 0.74rem;
    color: var(--color-text-faint);
    line-height: 1.4;
  }

  .advanced-toggle {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    align-self: flex-start;
    background: none;
    border: none;
    padding: 0.2rem 0;
    margin-top: -0.4rem;
    color: var(--color-text-faint);
    font-weight: 600;
    font-size: 0.8rem;
    cursor: pointer;
  }
  .advanced-toggle:hover {
    color: var(--color-text-muted);
  }
  .advanced-toggle :global(svg) {
    transition: transform var(--dur-fast) var(--ease-out);
  }
  .advanced-toggle.open :global(svg) {
    transform: rotate(180deg);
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

  .row {
    display: flex;
    gap: 0.75rem;
  }
  .row .field {
    flex: 1;
    min-width: 0;
  }
  @media (max-width: 420px) {
    .row {
      flex-direction: column;
    }
  }

  .categories {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 0.5rem;
  }
  @media (min-width: 640px) {
    .categories {
      grid-template-columns: repeat(4, 1fr);
    }
  }

  .cat-btn {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.55rem 0.7rem;
    border-radius: var(--radius-sm);
    border: 1.5px solid var(--color-border);
    background: var(--color-bg);
    color: var(--color-text-muted);
    font-size: 0.82rem;
    font-weight: 600;
    cursor: pointer;
    transition: all var(--dur-fast) var(--ease-out);
  }
  .cat-btn.active {
    border-color: var(--cat-color);
    color: var(--cat-color);
    background: color-mix(in srgb, var(--cat-color) 12%, transparent);
  }

  .footer {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    padding-top: 0.25rem;
  }

  .spacer {
    flex: 1;
  }

  .delete {
    background: none;
    border: none;
    color: var(--color-danger);
    font-weight: 600;
    font-size: 0.85rem;
    cursor: pointer;
    padding: 0.5rem;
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
