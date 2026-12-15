<script>
  import { onMount, untrack } from 'svelte';
  import { fly, fade } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { init as initTrips, isLoading, currentTrip, createTrip, updateTrip } from './lib/stores/tripStore.js';
  import { initVehicles } from './lib/stores/vehicleStore.js';
  import { initSettings } from './lib/stores/settingsStore.js';
  import { hasOnboarded, activeView, navDirection, swipeProgress, VIEW_ORDER } from './lib/stores/uiStore.js';
  import { swipePages } from './lib/utils/swipePages.js';
  import Splash from './lib/components/ui/Splash.svelte';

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
  let splashDone = $state(false);
  let tripModal = $state(/** @type {null | 'new' | 'edit'} */ (null));

  onMount(async () => {
    // Settings first: the routing provider must be known before legs are requested.
    await initSettings();
    const minSplash = new Promise((r) => setTimeout(r, 650)); // long enough to read as intentional, not a flash
    await Promise.all([initTrips(), initVehicles()]);
    await minSplash;
    ready = true;
  });

  // --- swipe between pages (phones/tablets; desktop has the sidebar) --------
  const SWIPE_VIEWS = VIEW_ORDER.slice(0, 4); // settings is reached from the gear, not by swiping
  let dragX = $state(0);
  let settling = $state(false);
  let desktop = $state(false);
  onMount(() => {
    const mq = matchMedia('(min-width: 900px)');
    desktop = mq.matches;
    const onChange = (e) => (desktop = e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  });

  const neighbour = (dir) => SWIPE_VIEWS[SWIPE_VIEWS.indexOf($activeView) + dir];

  const swipeOptions = {
    enabled: () => !desktop && !settling && SWIPE_VIEWS.includes($activeView) && !!$currentTrip,
    canGo: (dir) => !!neighbour(dir),
    onDrag(dx, progress) {
      dragX = dx;
      swipeProgress.set(progress);
    },
    onRelease(dir) {
      settling = true;
      if (dir === 0) {
        dragX = 0; // spring back
        swipeProgress.set(0);
        setTimeout(() => (settling = false), 260);
        return;
      }
      dragX = -dir * window.innerWidth; // slide the current page out...
      setTimeout(() => {
        // ...then swap: the next page flies in from the side it was dragged toward.
        settling = false;
        dragX = 0;
        swipeProgress.set(0);
        activeView.set(neighbour(dir));
      }, 200);
    },
  };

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

{#if !ready || $isLoading}
  <Splash />
{:else}
  {#if !$hasOnboarded && !$currentTrip}
    <Onboarding />
  {:else}
    <div class="shell">
      <Sidebar />
      <div class="main">
        <TopBar onNewTrip={() => (tripModal = 'new')} onEditTrip={() => (tripModal = 'edit')} />
        <div class="view" use:swipePages={swipeOptions}>
          {#key $activeView}
            <div
              class="page"
              class:settling
              style="transform: translate3d({dragX}px, 0, 0); opacity: {1 - Math.min(0.35, Math.abs(dragX) / 900)}"
              in:fly={{ x: $navDirection * 56, duration: 360, opacity: 0, easing: cubicOut }}
            >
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
          {/key}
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

  /* The glass bar floats over the content (views reserve room with
     --nav-clear where they scroll), so nothing is padded away here. */
  .view {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow: hidden;
    touch-action: pan-y;
  }

  .page {
    height: 100%;
    will-change: transform;
  }
  .page.settling {
    transition:
      transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1),
      opacity 220ms ease;
  }

  .no-trip {
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }
</style>
