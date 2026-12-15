<script>
  import { currentTrip } from '../lib/stores/tripStore.js';
  import {
    vehicles,
    activeVehicle,
    createVehicle,
    updateVehicle,
    deleteVehicle,
    setActiveVehicle,
    fuelTypeMeta,
  } from '../lib/stores/vehicleStore.js';
  import { tripTotals } from '../lib/stores/routeStore.js';
  import { pushToast } from '../lib/stores/uiStore.js';
  import VehicleForm from '../lib/components/vehicle/VehicleForm.svelte';
  import Modal from '../lib/components/ui/Modal.svelte';
  import { formatCurrency, formatKm } from '../lib/utils/format.js';
  import Fuel from '@lucide/svelte/icons/fuel';
  import Flame from '@lucide/svelte/icons/flame';
  import Zap from '@lucide/svelte/icons/zap';
  import Plus from '@lucide/svelte/icons/plus';

  const FUEL_ICON = { benzina: Fuel, diesel: Fuel, gpl: Flame, elettrico: Zap };

  let formState = $state(/** @type {null | 'new' | string} */ (null)); // null | 'new' | vehicleId

  function closeForm() {
    formState = null;
  }

  async function handleSubmit(data) {
    if (formState === 'new') {
      const v = await createVehicle(data);
      if ($vehicles.length === 1) await setActiveVehicle(v.id);
      pushToast('Veicolo aggiunto', { type: 'success' });
    } else {
      await updateVehicle(formState, data);
      pushToast('Veicolo aggiornato', { type: 'success' });
    }
    closeForm();
  }

  async function handleDelete(id) {
    if ($vehicles.length <= 1) {
      pushToast('Serve almeno un veicolo salvato', { type: 'error' });
      return;
    }
    await deleteVehicle(id);
    pushToast('Veicolo eliminato');
  }

  let editingVehicle = $derived(formState && formState !== 'new' ? $vehicles.find((v) => v.id === formState) : null);
</script>

{#if $currentTrip}
  <div class="vehicle-view scroll-y">
    <header class="page-head">
      <span class="eyebrow">Costi di viaggio</span>
      <h1>Veicolo</h1>
    </header>

    <section class="summary-card">
      <span class="eyebrow light">Stima per questo viaggio</span>
      {#if $activeVehicle}
        <p class="using">
          Calcolata con <strong>{$activeVehicle.name}</strong> ({fuelTypeMeta($activeVehicle.fuelType).label})
        </p>
      {/if}
      <div class="stats">
        <div class="stat">
          <span class="value">{formatKm($tripTotals.distanceKm)}</span>
          <span class="stat-label">distanza totale</span>
        </div>
        <div class="stat">
          <span class="value">{formatCurrency($tripTotals.fuelCost)}</span>
          <span class="stat-label">carburante/energia</span>
        </div>
        {#if $tripTotals.tollCost > 0}
          <div class="stat">
            <span class="value">{formatCurrency($tripTotals.tollCost)}</span>
            <span class="stat-label">pedaggi</span>
          </div>
          <div class="stat">
            <span class="value total">{formatCurrency($tripTotals.cost)}</span>
            <span class="stat-label">costo totale</span>
          </div>
        {/if}
        {#if $activeVehicle && $activeVehicle.occupants > 1}
          <div class="stat">
            <span class="value">{formatCurrency($tripTotals.cost / $activeVehicle.occupants)}</span>
            <span class="stat-label">a persona ({$activeVehicle.occupants})</span>
          </div>
        {/if}
      </div>
      {#if $tripTotals.pending}
        <p class="hint">Calcolo dei percorsi in corso…</p>
      {/if}
      {#if $tripTotals.hasEstimate}
        <p class="hint">≈ alcune tratte sono stime in linea d'aria (servizio di routing non raggiungibile).</p>
      {/if}
    </section>

    <div class="list-header">
      <h2>I miei veicoli</h2>
      <button class="add-btn" onclick={() => (formState = 'new')}><Plus size={14} strokeWidth={2} /> Nuovo veicolo</button>
    </div>

    <div class="vehicle-list">
      {#each $vehicles as v (v.id)}
        {@const active = $currentTrip.activeVehicleId ? v.id === $currentTrip.activeVehicleId : v.id === $vehicles[0]?.id}
        {@const VIcon = FUEL_ICON[v.fuelType]}
        <div class="vehicle-card" class:active>
          <div class="icon"><VIcon size={18} strokeWidth={1.85} /></div>
          <div class="body">
            <div class="top">
              <span class="name">{v.name}</span>
              {#if active}<span class="badge">In uso</span>{/if}
            </div>
            <p class="specs">
              {fuelTypeMeta(v.fuelType).label} · {v.consumption} {fuelTypeMeta(v.fuelType).unit} · {formatCurrency(v.fuelPrice)}/{fuelTypeMeta(v.fuelType).priceUnit.split('/')[1]}
              {#if v.occupants > 1}· {v.occupants} persone{/if}
            </p>
          </div>
          <div class="actions">
            {#if !active}
              <button class="small" onclick={() => setActiveVehicle(v.id)}>Usa</button>
            {/if}
            <button class="small ghost" onclick={() => (formState = v.id)}>Modifica</button>
            <button class="small danger" onclick={() => handleDelete(v.id)}>Elimina</button>
          </div>
        </div>
      {/each}
    </div>
  </div>

  <Modal
    open={formState !== null}
    title={formState === 'new' ? 'Nuovo veicolo' : 'Modifica veicolo'}
    onclose={closeForm}
  >
    <VehicleForm
      initial={editingVehicle}
      submitLabel={formState === 'new' ? 'Aggiungi veicolo' : 'Salva modifiche'}
      onSubmit={handleSubmit}
      onCancel={closeForm}
    />
  </Modal>
{/if}

<style>
  .vehicle-view {
    height: 100%;
    padding: 1.5rem 1rem calc(3rem + var(--nav-clear));
    max-width: 760px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }
  @media (min-width: 900px) {
    .vehicle-view {
      padding: 2.25rem 2rem 4rem;
    }
  }

  .eyebrow {
    font-size: var(--text-eyebrow);
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--color-text-faint);
  }
  .eyebrow.light {
    color: rgba(255, 255, 255, 0.55);
  }
  h1 {
    font-size: 1.9rem;
    letter-spacing: -0.03em;
    margin-top: 0.2rem;
  }
  h2 {
    font-size: 1rem;
  }

  .summary-card {
    position: relative;
    overflow: hidden;
    background: var(--chrome-bg);
    border-radius: var(--radius-lg);
    padding: 1.4rem 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    color: #fff;
    box-shadow: var(--shadow-md);
  }

  .using {
    font-size: 0.82rem;
    color: rgba(255, 255, 255, 0.65);
  }
  .using strong {
    color: #fff;
  }

  .stats {
    display: flex;
    flex-wrap: wrap;
    gap: 1.25rem 2.25rem;
    margin-top: 0.6rem;
  }

  .stat {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }

  .value {
    font-size: 1.7rem;
    font-weight: 700;
    letter-spacing: -0.035em;
    line-height: 1.1;
    color: #fff;
  }
  .value.total {
    color: var(--color-primary-light);
  }

  .stat-label {
    font-size: 0.74rem;
    color: rgba(255, 255, 255, 0.55);
    font-weight: 500;
  }

  .hint {
    font-size: 0.76rem;
    color: rgba(255, 255, 255, 0.55);
  }

  .list-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 0.5rem;
  }

  .add-btn {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    background: var(--color-bg-elevated);
    color: var(--color-text);
    border: 1px solid var(--color-border-strong);
    padding: 0.5rem 0.85rem;
    border-radius: var(--radius-sm);
    font-weight: 600;
    font-size: 0.8rem;
    cursor: pointer;
  }
  .add-btn:hover {
    background: var(--color-bg-sunken);
  }

  .vehicle-list {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }

  .vehicle-card {
    display: flex;
    align-items: center;
    gap: 0.85rem;
    background: var(--color-bg-elevated);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    padding: 0.9rem 1rem;
    flex-wrap: wrap;
    box-shadow: var(--shadow-xs);
    transition:
      box-shadow var(--dur-base) var(--ease-out),
      border-color var(--dur-base) var(--ease-out);
  }
  .vehicle-card:hover {
    box-shadow: var(--shadow-md);
  }
  .vehicle-card.active {
    border-color: var(--color-text);
  }

  .icon {
    width: 40px;
    height: 40px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--color-bg-sunken);
    border-radius: 12px;
    color: var(--color-text);
  }

  .body {
    flex: 1;
    min-width: 160px;
  }

  .top {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .name {
    font-weight: 700;
    font-size: 0.92rem;
    letter-spacing: -0.01em;
  }

  .badge {
    font-size: 0.64rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--color-success);
    background: var(--color-success-soft);
    padding: 0.15rem 0.5rem;
    border-radius: var(--radius-full);
  }

  .specs {
    font-size: 0.78rem;
    color: var(--color-text-muted);
    margin-top: 0.15rem;
  }

  .actions {
    display: flex;
    gap: 0.4rem;
  }

  .small {
    padding: 0.45rem 0.75rem;
    border-radius: var(--radius-sm);
    border: none;
    background: var(--color-text);
    color: var(--color-bg-elevated);
    font-weight: 600;
    font-size: 0.76rem;
    cursor: pointer;
  }
  .small.ghost {
    background: var(--color-bg-sunken);
    color: var(--color-text-muted);
  }
  .small.danger {
    background: var(--color-danger-soft);
    color: var(--color-danger);
  }
</style>
