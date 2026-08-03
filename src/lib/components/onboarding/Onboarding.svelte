<script>
  import { fade } from 'svelte/transition';
  import TripForm from '../trip/TripForm.svelte';
  import { createTrip } from '../../stores/tripStore.js';
  import { completeOnboarding } from '../../stores/uiStore.js';
  import Compass from '@lucide/svelte/icons/compass';
  import Route from '@lucide/svelte/icons/route';
  import Fuel from '@lucide/svelte/icons/fuel';
  import Map from '@lucide/svelte/icons/map';

  async function handleCreate(data) {
    await createTrip(data);
    completeOnboarding();
  }

  const points = [
    { icon: Route, text: 'Organizza le tappe giorno per giorno' },
    { icon: Map, text: 'Visualizzale su mappa con il percorso reale' },
    { icon: Fuel, text: 'Calcola tempi, distanze e costi con il tuo veicolo' },
  ];
</script>

<div class="onboarding" transition:fade={{ duration: 160 }}>
  <div class="panel">
    <div class="brand">
      <span class="mark" aria-hidden="true"><Compass size={18} strokeWidth={2.25} /></span>
      <span class="name">RoadTrip Planner</span>
    </div>

    <div class="intro">
      <h1>Crea il tuo primo viaggio</h1>
      <ul class="points">
        {#each points as p (p.text)}
          <li>
            <svelte:component this={p.icon} size={15} strokeWidth={1.85} />
            <span>{p.text}</span>
          </li>
        {/each}
      </ul>
      <p class="note">Nessun account richiesto: i dati restano sul dispositivo, anche offline.</p>
    </div>

    <TripForm submitLabel="Crea viaggio" onSubmit={handleCreate} />
  </div>
</div>

<style>
  .onboarding {
    position: fixed;
    inset: 0;
    z-index: 500;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow-y: auto;
    background: var(--color-bg);
    padding: 1.5rem;
  }

  .panel {
    width: 100%;
    max-width: 420px;
    background: var(--color-bg-elevated);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    padding: 1.75rem;
    box-shadow: var(--shadow-md);
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 0.55rem;
  }
  .mark {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: var(--radius-sm);
    background: var(--color-primary);
    color: #fff;
  }
  .name {
    font-weight: 700;
    font-size: 0.95rem;
    color: var(--color-text);
  }

  .intro {
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
    padding-bottom: 1.1rem;
    border-bottom: 1px solid var(--color-border);
  }

  h1 {
    font-size: 1.25rem;
    font-weight: 700;
    letter-spacing: -0.01em;
    line-height: 1.25;
    color: var(--color-text);
  }

  .points {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }

  .points li {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    font-size: 0.84rem;
    color: var(--color-text-muted);
  }
  .points li :global(svg) {
    color: var(--color-primary);
    flex-shrink: 0;
  }

  .note {
    font-size: 0.78rem;
    color: var(--color-text-faint);
    line-height: 1.5;
  }
</style>
