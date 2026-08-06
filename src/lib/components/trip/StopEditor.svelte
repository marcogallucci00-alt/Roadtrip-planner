<script>
  import { untrack } from 'svelte';
  import MapView from '../map/MapView.svelte';
  import AddressSearch from './AddressSearch.svelte';
  import { CATEGORIES, formatCurrency } from '../../utils/format.js';
  import { reverseGeocode } from '../../services/routingService.js';
  import { haversineKm } from '../../utils/geo.js';
  import { stopWeather } from '../../stores/weatherStore.js';
  import { weatherCodeMeta } from '../../services/weatherService.js';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import Droplets from '@lucide/svelte/icons/droplets';
  import Wind from '@lucide/svelte/icons/wind';
  import Sun from '@lucide/svelte/icons/sun';

  // Rough indicative average for Italian toll motorways (class A car), used
  // only to suggest a starting value — the real toll depends on the exact
  // entry/exit and vehicle class, so it's always just a pre-fill, never
  // computed or shown as an authoritative price.
  const TOLL_RATE_PER_KM = 0.08;

  let {
    initial = null,
    dayCount = 1,
    defaultDay = 1,
    previousStop = null,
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

  let tollEstimate = $derived(
    !avoidTolls && previousStop && lat != null && lng != null
      ? Math.round(haversineKm({ lat: previousStop.lat, lng: previousStop.lng }, { lat, lng }) * TOLL_RATE_PER_KM * 10) / 10
      : null
  );

  function setRouteType(noToll) {
    avoidTolls = noToll;
    if (noToll) tollCost = 0;
  }

  function applyEstimate() {
    if (tollEstimate != null) tollCost = tollEstimate;
  }

  let weather = $derived(initial?.id ? $stopWeather.get(initial.id) : null);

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

  {#if weather?.status === 'done'}
    {@const WeatherIcon = weatherCodeMeta(weather.code).icon}
    <div class="weather-panel">
      <div class="weather-main">
        <WeatherIcon size={22} strokeWidth={1.75} />
        <div class="weather-temps">
          <span class="weather-now">{weather.tempMax}°<span class="weather-min">/{weather.tempMin}°</span></span>
          <span class="weather-label">{weatherCodeMeta(weather.code).label}</span>
        </div>
      </div>
      <div class="weather-stats">
        {#if weather.feelsMax != null}
          <span class="weather-stat"><Sun size={12} strokeWidth={1.85} /> Percepita {weather.feelsMax}°</span>
        {/if}
        {#if weather.rainChance != null}
          <span class="weather-stat"><Droplets size={12} strokeWidth={1.85} /> Pioggia {weather.rainChance}%</span>
        {/if}
        {#if weather.windMax != null}
          <span class="weather-stat"><Wind size={12} strokeWidth={1.85} /> Vento {weather.windMax} km/h</span>
        {/if}
      </div>
    </div>
  {/if}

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
    Percorso e pedaggi
  </button>

  {#if showAdvanced}
    <div class="field">
      <span class="label">Percorso per arrivare qui</span>
      <div class="route-toggle">
        <button type="button" class:active={!avoidTolls} onclick={() => setRouteType(false)}>Con pedaggio</button>
        <button type="button" class:active={avoidTolls} onclick={() => setRouteType(true)}>Senza pedaggio</button>
      </div>
      <span class="field-hint">
        {#if avoidTolls}
          Tratta pensata per strade urbane/extraurbane, senza autostrada a pedaggio.
        {:else}
          Tratta con autostrada a pedaggio.
        {/if}
        Il tracciato mostrato in mappa resta lo stesso in entrambi i casi — il servizio di routing gratuito non
        supporta il ricalcolo del percorso; questa scelta serve a calcolare correttamente i costi del tratto.
      </span>
    </div>

    {#if !avoidTolls}
      <label class="field">
        <span class="label">Pedaggio per la tratta fino a qui (€)</span>
        <div class="toll-input-row">
          <input type="number" bind:value={tollCost} min="0" step="0.5" placeholder="0" />
          {#if tollEstimate != null}
            <button type="button" class="estimate-btn" onclick={applyEstimate}>Usa stima ({formatCurrency(tollEstimate)})</button>
          {/if}
        </div>
        <span class="field-hint">Facoltativo: costo autostradale pagato per arrivare a questa tappa, si somma al costo carburante nel riepilogo{tollEstimate != null ? ' — la stima è calcolata sulla distanza in linea d\'aria dalla tappa precedente' : ''}</span>
      </label>
    {/if}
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

  .weather-panel {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.7rem 0.8rem;
    border-radius: var(--radius-md);
    background: var(--color-bg-sunken);
  }

  .weather-main {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    color: var(--color-gold);
  }

  .weather-temps {
    display: flex;
    flex-direction: column;
    color: var(--color-text);
  }

  .weather-now {
    font-weight: 700;
    font-size: 0.95rem;
  }

  .weather-min {
    color: var(--color-text-faint);
    font-weight: 500;
  }

  .weather-label {
    font-size: 0.74rem;
    color: var(--color-text-muted);
  }

  .weather-stats {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem 0.9rem;
  }

  .weather-stat {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    font-size: 0.76rem;
    color: var(--color-text-muted);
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

  .route-toggle {
    display: flex;
    gap: 0.4rem;
  }

  .route-toggle button {
    flex: 1;
    padding: 0.55rem 0.6rem;
    border-radius: var(--radius-sm);
    border: 1.5px solid var(--color-border);
    background: var(--color-bg);
    color: var(--color-text-muted);
    font-weight: 600;
    font-size: 0.82rem;
    cursor: pointer;
    transition: all var(--dur-fast) var(--ease-out);
  }
  .route-toggle button.active {
    border-color: var(--color-primary);
    color: var(--color-primary);
    background: var(--color-primary-soft);
  }

  .toll-input-row {
    display: flex;
    gap: 0.5rem;
    align-items: center;
  }
  .toll-input-row input {
    flex: 1;
  }

  .estimate-btn {
    flex-shrink: 0;
    padding: 0.55rem 0.7rem;
    border-radius: var(--radius-sm);
    border: 1px dashed var(--color-border-strong);
    background: transparent;
    color: var(--color-text-muted);
    font-weight: 600;
    font-size: 0.76rem;
    white-space: nowrap;
    cursor: pointer;
    transition: all var(--dur-fast) var(--ease-out);
  }
  .estimate-btn:hover {
    border-color: var(--color-primary);
    border-style: solid;
    color: var(--color-primary);
    background: var(--color-primary-soft);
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
