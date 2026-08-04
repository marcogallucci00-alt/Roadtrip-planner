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

<div class="onboarding" transition:fade={{ duration: 200 }}>
  <div class="backdrop" aria-hidden="true">
    <span class="glow glow-coral"></span>
    <span class="glow glow-gold"></span>
    <span class="glow glow-blue"></span>
  </div>

  <div class="stage">
    <div class="hero">
      <div class="brand">
        <span class="mark" aria-hidden="true"><Compass size={20} strokeWidth={2.25} /></span>
        <span class="name">RoadTrip Planner</span>
      </div>
      <h1>Il tuo prossimo viaggio,<br />pianificato alla perfezione</h1>
      <ul class="points">
        {#each points as p (p.text)}
          {@const Icon = p.icon}
          <li>
            <span class="point-icon"><Icon size={16} strokeWidth={1.85} /></span>
            <span>{p.text}</span>
          </li>
        {/each}
      </ul>
      <p class="note">Nessun account richiesto: i dati restano sul dispositivo, anche offline.</p>
    </div>

    <div class="panel">
      <h2>Crea il tuo primo viaggio</h2>
      <TripForm submitLabel="Crea viaggio" onSubmit={handleCreate} />
    </div>
  </div>
</div>

<style>
  .onboarding {
    position: fixed;
    inset: 0;
    z-index: 500;
    overflow-y: auto;
    background: linear-gradient(160deg, #14274d 0%, #0d1b38 55%, #0a1428 100%);
  }

  .backdrop {
    position: fixed;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
  }

  .glow {
    position: absolute;
    border-radius: 50%;
    filter: blur(70px);
    opacity: 0.55;
    animation: drift 16s ease-in-out infinite alternate;
  }
  .glow-coral {
    width: 420px;
    height: 420px;
    top: -10%;
    right: -8%;
    background: radial-gradient(circle, var(--color-accent) 0%, transparent 70%);
  }
  .glow-gold {
    width: 320px;
    height: 320px;
    bottom: 5%;
    left: -6%;
    background: radial-gradient(circle, var(--color-gold) 0%, transparent 70%);
    animation-delay: -6s;
  }
  .glow-blue {
    width: 380px;
    height: 380px;
    bottom: -15%;
    right: 10%;
    background: radial-gradient(circle, var(--color-primary-light) 0%, transparent 70%);
    animation-delay: -11s;
    opacity: 0.4;
  }

  @keyframes drift {
    to {
      transform: translate(4%, 4%) scale(1.08);
    }
  }

  .stage {
    position: relative;
    min-height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2rem;
    padding: 3rem 1.5rem 2.5rem;
  }

  @media (min-width: 860px) {
    .stage {
      flex-direction: row;
      align-items: center;
      justify-content: center;
      gap: 4.5rem;
      padding: 2rem;
    }
  }

  .hero {
    display: flex;
    flex-direction: column;
    gap: 1.1rem;
    max-width: 420px;
    color: #fff;
    text-align: center;
  }

  @media (min-width: 860px) {
    .hero {
      text-align: left;
    }
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    justify-content: center;
  }
  @media (min-width: 860px) {
    .brand {
      justify-content: flex-start;
    }
  }

  .mark {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    border-radius: var(--radius-sm);
    background: var(--gradient-accent);
    color: #fff;
    box-shadow: var(--shadow-glow-accent);
  }
  .name {
    font-weight: 700;
    font-size: 0.95rem;
    color: rgba(255, 255, 255, 0.85);
    letter-spacing: 0.02em;
  }

  h1 {
    font-size: 1.85rem;
    font-weight: 800;
    letter-spacing: -0.02em;
    line-height: 1.2;
  }

  @media (min-width: 860px) {
    h1 {
      font-size: 2.3rem;
    }
  }

  .points {
    list-style: none;
    margin: 0.4rem 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }

  .points li {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    font-size: 0.9rem;
    color: rgba(255, 255, 255, 0.82);
    justify-content: center;
  }
  @media (min-width: 860px) {
    .points li {
      justify-content: flex-start;
    }
  }

  .point-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    flex-shrink: 0;
    border-radius: var(--radius-sm);
    background: rgba(255, 255, 255, 0.12);
    color: #fff;
  }

  .note {
    font-size: 0.8rem;
    color: rgba(255, 255, 255, 0.55);
    line-height: 1.5;
    margin-top: 0.3rem;
  }

  .panel {
    width: 100%;
    max-width: 420px;
    background: var(--color-bg-elevated);
    border-radius: var(--radius-lg);
    padding: 1.75rem;
    box-shadow: var(--shadow-lg);
    display: flex;
    flex-direction: column;
    gap: 1.1rem;
    animation: pop-in var(--dur-slow) var(--ease-bounce) both;
  }

  @keyframes pop-in {
    from {
      opacity: 0;
      transform: translateY(16px) scale(0.97);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  .panel h2 {
    font-size: 1.1rem;
    font-weight: 700;
    color: var(--color-text);
  }
</style>
