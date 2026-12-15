<script>
  import { fade } from 'svelte/transition';
  /** Brand loading screen: a route draws itself between two pins. */
</script>

<div class="splash" role="status" aria-label="Caricamento in corso" out:fade|global={{ duration: 380 }}>
  <div class="stage">
    <svg viewBox="0 0 200 120" class="route" aria-hidden="true">
      <path class="road-casing" d="M20 92 C 60 92, 52 30, 100 40 S 150 96, 180 28" />
      <path class="road" d="M20 92 C 60 92, 52 30, 100 40 S 150 96, 180 28" pathLength="1" />
      <circle class="pin start" cx="20" cy="92" r="7" />
      <g class="pin end">
        <circle cx="180" cy="28" r="9" />
        <circle cx="180" cy="28" r="3.2" class="eye" />
      </g>
    </svg>
    <div class="word">RoadTrip<span>Planner</span></div>
  </div>
  <div class="bar" aria-hidden="true"><span></span></div>
</div>

<style>
  .splash {
    position: fixed;
    inset: 0;
    z-index: 200;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2.2rem;
    background: var(--color-bg);
    color: var(--color-text);
  }

  .stage {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1.1rem;
    animation: rise 700ms var(--ease-out) both;
  }

  .route {
    width: min(62vw, 300px);
    overflow: visible;
  }
  .road-casing {
    fill: none;
    stroke: var(--color-bg-sunken);
    stroke-width: 9;
    stroke-linecap: round;
  }
  .road {
    fill: none;
    stroke: var(--color-accent);
    stroke-width: 4;
    stroke-linecap: round;
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
    animation: draw 1.5s 0.15s cubic-bezier(0.65, 0, 0.35, 1) infinite;
  }
  .pin.start {
    fill: var(--color-text);
    stroke: var(--color-bg);
    stroke-width: 3;
  }
  .pin.end circle:first-child {
    fill: var(--color-accent);
    stroke: var(--color-bg);
    stroke-width: 3;
  }
  .pin.end .eye {
    fill: var(--color-bg);
  }
  .pin.end {
    transform-origin: 180px 28px;
    animation: pop 1.5s 0.15s infinite;
  }

  .word {
    font-weight: 800;
    font-size: 1.25rem;
    letter-spacing: -0.03em;
  }
  .word span {
    font-weight: 400;
    color: var(--color-text-muted);
    margin-left: 0.25rem;
  }

  .bar {
    width: 120px;
    height: 3px;
    border-radius: 3px;
    background: var(--color-bg-sunken);
    overflow: hidden;
  }
  .bar span {
    display: block;
    width: 40%;
    height: 100%;
    border-radius: inherit;
    background: var(--color-accent);
    animation: slide 1.1s ease-in-out infinite;
  }

  @keyframes draw {
    0% {
      stroke-dashoffset: 1;
    }
    70%,
    100% {
      stroke-dashoffset: 0;
    }
  }
  @keyframes pop {
    0%,
    62% {
      transform: scale(0.4);
      opacity: 0;
    }
    78% {
      transform: scale(1.25);
      opacity: 1;
    }
    90%,
    100% {
      transform: scale(1);
      opacity: 1;
    }
  }
  @keyframes slide {
    0% {
      transform: translateX(-110%);
    }
    100% {
      transform: translateX(280%);
    }
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
  }
</style>
