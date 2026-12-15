<script>
  import { untrack } from 'svelte';
  import MapView from '../map/MapView.svelte';
  import AddressSearch from './AddressSearch.svelte';
  import { CATEGORIES, formatCurrency } from '../../utils/format.js';
  import { reverseGeocode, routeLeg, routingProvider } from '../../services/routingService.js';
  import { haversineKm } from '../../utils/geo.js';
  import { formatKm, formatDuration } from '../../utils/format.js';
  import { activeView } from '../../stores/uiStore.js';
  import { stopWeather } from '../../stores/weatherStore.js';
  import { weatherCodeMeta } from '../../services/weatherService.js';
  import Droplets from '@lucide/svelte/icons/droplets';
  import Wind from '@lucide/svelte/icons/wind';
  import Sun from '@lucide/svelte/icons/sun';

  // Rough indicative average for Italian toll motorways (class A car), used
  // only to suggest a starting value — the real toll depends on the exact
  // entry/exit and vehicle class, so it's always just a pre-fill, never
  // computed or shown as an authoritative price. With OpenRouteService the
  // rate is applied to the kilometres that are really tolled; without it, to
  // the straight-line distance (a much cruder guess).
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

  let pinStops = $derived(lat != null && lng != null ? [{ id: 'pin', lat, lng, day, category }] : []);
  let canSubmit = $derived(name.trim().length > 0 && lat != null && lng != null);

  // Real route from the previous stop to the pinned point (and, with ORS, the
  // toll-free alternative), so the choice below is made on actual numbers.
  let preview = $state(/** @type {{status:'idle'|'loading'|'done', normal?:object, noToll?:object|null}} */ ({ status: 'idle' }));

  $effect(() => {
    const prev = previousStop;
    const toLat = lat;
    const toLng = lng;
    const withOrs = $routingProvider === 'ors';
    if (!prev || toLat == null || toLng == null) {
      preview = { status: 'idle' };
      return;
    }
    let cancelled = false;
    preview = { status: 'loading' };
    const timer = setTimeout(async () => {
      const from = { lat: prev.lat, lng: prev.lng };
      const to = { lat: toLat, lng: toLng };
      const [normal, noToll] = await Promise.all([
        routeLeg(from, to, { avoidTolls: false }),
        withOrs ? routeLeg(from, to, { avoidTolls: true }) : Promise.resolve(null),
      ]);
      if (!cancelled) preview = { status: 'done', normal, noToll };
    }, 450);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  });

  let normalLeg = $derived(preview.status === 'done' ? preview.normal : null);
  let noTollLeg = $derived(preview.status === 'done' ? preview.noToll : null);
  /** True only if the toll-free route really differs / avoids tolls. */
  let noTollWorks = $derived(!!noTollLeg && noTollLeg.tollsExcluded);

  let tollEstimate = $derived.by(() => {
    if (avoidTolls || !previousStop || lat == null || lng == null) return null;
    if (normalLeg?.tollKm != null) return Math.round(normalLeg.tollKm * TOLL_RATE_PER_KM * 10) / 10;
    return Math.round(haversineKm({ lat: previousStop.lat, lng: previousStop.lng }, { lat, lng }) * TOLL_RATE_PER_KM * 10) / 10;
  });
  let tollEstimateBasis = $derived(
    normalLeg?.tollKm != null
      ? `${formatKm(normalLeg.tollKm)} a pedaggio sul percorso reale`
      : "distanza in linea d'aria dalla tappa precedente"
  );

  function delta(a, b) {
    const km = a.distanceKm - b.distanceKm;
    const min = a.durationMin - b.durationMin;
    const sign = (n) => (n >= 0 ? '+' : '−');
    return `${sign(km)}${formatKm(Math.abs(km))} · ${sign(min)}${formatDuration(Math.abs(min))}`;
  }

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

  <div class="field">
    <span class="label">Percorso per arrivare qui</span>
    <div class="route-toggle">
      <button type="button" class:active={!avoidTolls} onclick={() => setRouteType(false)}>
        <strong>Con pedaggio</strong>
        <span class="opt-meta">
          {#if preview.status === 'loading'}calcolo…{:else if normalLeg}{formatKm(normalLeg.distanceKm)} · {formatDuration(normalLeg.durationMin)}{:else}più veloce{/if}
        </span>
      </button>
      <button type="button" class:active={avoidTolls} onclick={() => setRouteType(true)}>
        <strong>Senza pedaggio</strong>
        <span class="opt-meta">
          {#if preview.status === 'loading'}calcolo…{:else if noTollLeg && noTollWorks}{formatKm(noTollLeg.distanceKm)} · {formatDuration(noTollLeg.durationMin)}{:else}strade ordinarie{/if}
        </span>
      </button>
    </div>
    {#if preview.status === 'done' && noTollLeg && noTollWorks && normalLeg}
      <span class="field-hint ok">Senza pedaggio: {delta(noTollLeg, normalLeg)} rispetto al percorso con pedaggio. Il tracciato in mappa cambia di conseguenza.</span>
    {:else if preview.status === 'done' && noTollLeg?.tollAvoidFailed}
      <span class="field-hint warn">Non esiste un percorso alternativo senza pedaggio per questa tratta: verrà usato quello standard.</span>
    {:else if $routingProvider !== 'ors'}
      <span class="field-hint">
        Con il servizio gratuito OSRM il tracciato non cambia: la scelta incide solo sui costi.
        <button type="button" class="link" onclick={() => { onCancel(); activeView.set('settings'); }}>Attiva OpenRouteService</button>
        per un percorso davvero senza pedaggio.
      </span>
    {:else if normalLeg?.fallbackFrom}
      <span class="field-hint warn">OpenRouteService non risponde ({normalLeg.error?.message}): anteprima calcolata con il servizio di ripiego.</span>
    {/if}
  </div>

  {#if !avoidTolls}
    <label class="field">
      <span class="label">Pedaggio per la tratta fino a qui (€)</span>
      <div class="toll-input-row">
        <input type="number" bind:value={tollCost} min="0" step="0.01" placeholder="0" />
        {#if tollEstimate != null}
          <button type="button" class="estimate-btn" onclick={applyEstimate}>Usa stima ({formatCurrency(tollEstimate)})</button>
        {/if}
      </div>
      <span class="field-hint">Facoltativo: costo autostradale pagato per arrivare a questa tappa, si somma al costo carburante nel riepilogo{tollEstimate != null ? ` — stima su: ${tollEstimateBasis}` : ''}</span>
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

  .route-toggle {
    display: flex;
    gap: 0.4rem;
  }

  .route-toggle button {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.15rem;
    padding: 0.6rem 0.75rem;
    border-radius: var(--radius-sm);
    border: 1.5px solid var(--color-border);
    background: var(--color-bg);
    color: var(--color-text-muted);
    font-size: 0.82rem;
    text-align: left;
    cursor: pointer;
    transition: all var(--dur-fast) var(--ease-out);
  }
  .route-toggle button strong {
    font-weight: 700;
  }
  .route-toggle button .opt-meta {
    font-size: 0.72rem;
    font-weight: 500;
    color: var(--color-text-faint);
  }
  .route-toggle button.active {
    border-color: var(--color-accent);
    color: var(--color-text);
    background: var(--color-accent-soft);
  }
  .route-toggle button.active .opt-meta {
    color: var(--color-text-muted);
  }
  .field-hint.ok {
    color: var(--color-success);
    font-weight: 600;
  }
  .field-hint.warn {
    color: var(--color-warning);
    font-weight: 600;
  }
  .link {
    background: none;
    border: none;
    padding: 0;
    color: var(--color-accent);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
    text-decoration: underline;
    text-underline-offset: 2px;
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
