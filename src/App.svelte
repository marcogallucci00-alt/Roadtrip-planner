<script>
  import { onMount } from 'svelte';
  import { init as initTrips, isLoading, currentTrip, createTrip, updateTrip } from './lib/stores/tripStore.js';
  import { initVehicles } from './lib/stores/vehicleStore.js';
  import { initSettings } from './lib/stores/settingsStore.js';
  import { hasOnboarded, activeView } from './lib/stores/uiStore.js';

  import Onboarding from './lib/components/onboarding/Onboarding.svelte';
  import TopBar from './lib/components/layout/TopBar.svelte';
  import Sidebar from './lib/components/layout/Sidebar.svelte';
  import BottomNav from './lib/components/layout/BottomNav.svelte';
  import ToastHost from './lib/components/ui/ToastHost.svelte';
  import Modal from './lib/components/ui/Modal.svelte';
  import EmptyState from './lib/components/ui/EmptyState.svelte';
  import Button from './lib/components/ui/Button.svelte';
  import TripForm from './lib/components/trip/TripForm.svelte';
  import Compass from '@lucide/svelte/icons/compass';

  import PlannerView from './views/PlannerView.svelte';
  import MapFullView from './views/MapFullView.svelte';
  import VehicleView from './views/VehicleView.svelte';
  import SummaryView from './views/SummaryView.svelte';
  import SettingsView from './views/SettingsView.svelte';

  let ready = $state(false);
  let tripModal = $state(/** @type {null | 'new' | 'edit'} */ (null));

  onMount(async () => {
    // Settings first: the routing provider must be known before legs are requested.
    await initSettings();
    await Promise.all([initTrips(), initVehicles()]);
    ready = true;
  });

  const views = {
    planner: PlannerView,
    map: MapFullView,
    vehicle: VehicleView,
    summary: SummaryView,
    settings: SettingsView,
  };

  async function handleNewTrip(data) {
    await createTrip(data);
    tripModal = null;
  }

  async function handleEditTrip(data) {
    await updateTrip(data);
    tripModal = null;
  }
</script>

{#if ready && !$isLoading}
  {#if !$hasOnboarded && !$currentTrip}
    <Onboarding />
  {:else}
    <div class="shell">
      <Sidebar />
      <div class="main">
        <TopBar onNewTrip={() => (tripModal = 'new')} onEditTrip={() => (tripModal = 'edit')} />
        <div class="view scroll-y">
          {#if $activeView === 'settings'}
            <SettingsView />
          {:else if $currentTrip}
            {@const View = views[$activeView]}
            <View />
          {:else}
            <div class="no-trip">
              <EmptyState icon={Compass} title="Nessun viaggio selezionato" description="Crea un nuovo viaggio per iniziare a pianificare.">
                <Button onclick={() => (tripModal = 'new')}>Nuovo viaggio</Button>
              </EmptyState>
            </div>
          {/if}
        </div>
      </div>
      <BottomNav />
    </div>

    <Modal open={tripModal === 'new'} title="Nuovo viaggio" onclose={() => (tripModal = null)}>
      <TripForm submitLabel="Crea viaggio" onSubmit={handleNewTrip} />
    </Modal>

    <Modal open={tripModal === 'edit'} title="Modifica viaggio" onclose={() => (tripModal = null)}>
      {#if $currentTrip}
        <TripForm initial={$currentTrip} submitLabel="Salva modifiche" onSubmit={handleEditTrip} />
      {/if}
    </Modal>
  {/if}

  <ToastHost />
{/if}

<style>
  .shell {
    height: 100%;
    display: flex;
  }

  .main {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .view {
    flex: 1;
    min-height: 0;
    padding-bottom: calc(var(--bottom-nav-h) + var(--safe-bottom));
  }

  .no-trip {
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  @media (min-width: 900px) {
    .view {
      padding-bottom: 0;
    }
  }

  @media (max-height: 480px) and (orientation: landscape) {
    .view {
      padding-bottom: calc(40px + var(--safe-bottom));
    }
  }
</style>
