<script>
  import { orsKey, saveOrsKey } from '../lib/stores/settingsStore.js';
  import { routingProvider, routingIssue, testOrsKey } from '../lib/services/routingService.js';
  import { recalculateRoutes } from '../lib/stores/routeStore.js';
  import { theme, pushToast } from '../lib/stores/uiStore.js';
  import Sun from '@lucide/svelte/icons/sun';
  import Moon from '@lucide/svelte/icons/moon';
  import Monitor from '@lucide/svelte/icons/monitor';
  import Eye from '@lucide/svelte/icons/eye';
  import EyeOff from '@lucide/svelte/icons/eye-off';
  import ExternalLink from '@lucide/svelte/icons/external-link';
  import CircleCheck from '@lucide/svelte/icons/circle-check';
  import CircleAlert from '@lucide/svelte/icons/circle-alert';
  import RefreshCw from '@lucide/svelte/icons/refresh-cw';

  let draft = $state($orsKey);
  let visible = $state(false);
  let testing = $state(false);
  let verdict = $state(/** @type {null | {ok: boolean, message?: string}} */ (null));

  $effect(() => {
    draft = $orsKey;
  });

  let dirty = $derived(draft.trim() !== $orsKey);

  async function handleTest() {
    testing = true;
    verdict = null;
    verdict = await testOrsKey(draft);
    testing = false;
  }

  async function handleSave() {
    await saveOrsKey(draft);
    verdict = null;
    pushToast(draft.trim() ? 'Chiave salvata: i percorsi useranno OpenRouteService' : 'Chiave rimossa: percorsi con OSRM demo', { type: 'success' });
  }

  async function handleRemove() {
    draft = '';
    await handleSave();
  }

  function handleRecalc() {
    recalculateRoutes();
    pushToast('Ricalcolo dei percorsi avviato');
  }

  const THEMES = [
    { id: 'system', label: 'Automatico', icon: Monitor },
    { id: 'light', label: 'Chiaro', icon: Sun },
    { id: 'dark', label: 'Scuro', icon: Moon },
  ];
</script>

<div class="settings scroll-y">
  <header class="page-head">
    <span class="eyebrow">Preferenze</span>
    <h1>Impostazioni</h1>
  </header>

  <section class="card">
    <div class="card-head">
      <div>
        <h2>Motore dei percorsi</h2>
        <p class="lead">
          Con una chiave gratuita di OpenRouteService il percorso <strong>"Senza pedaggio"</strong> viene davvero
          ricalcolato evitando le autostrade a pagamento, e l'app conosce i chilometri a pedaggio di ogni tratta.
        </p>
      </div>
      <span class="badge" class:on={$routingProvider === 'ors'}>
        <span class="dot" aria-hidden="true"></span>
        {$routingProvider === 'ors' ? 'OpenRouteService attivo' : 'OSRM demo'}
      </span>
    </div>

    <label class="field">
      <span class="label">Chiave API OpenRouteService</span>
      <div class="key-row">
        <input
          type={visible ? 'text' : 'password'}
          bind:value={draft}
          placeholder="Incolla qui la tua chiave"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
        />
        <button type="button" class="icon-btn" onclick={() => (visible = !visible)} aria-label={visible ? 'Nascondi chiave' : 'Mostra chiave'}>
          {#if visible}<EyeOff size={16} strokeWidth={1.85} />{:else}<Eye size={16} strokeWidth={1.85} />{/if}
        </button>
      </div>
    </label>

    {#if verdict}
      <p class="verdict" class:ok={verdict.ok} role="status">
        {#if verdict.ok}
          <CircleCheck size={15} strokeWidth={2} /> Chiave valida: OpenRouteService risponde correttamente.
        {:else}
          <CircleAlert size={15} strokeWidth={2} /> {verdict.message}
        {/if}
      </p>
    {:else if $routingIssue && $routingProvider === 'ors'}
      <p class="verdict" role="status"><CircleAlert size={15} strokeWidth={2} /> {$routingIssue.message} I percorsi stanno usando OSRM come ripiego.</p>
    {/if}

    <div class="actions">
      <button class="btn primary" onclick={handleSave} disabled={!dirty}>Salva chiave</button>
      <button class="btn" onclick={handleTest} disabled={!draft.trim() || testing}>{testing ? 'Verifica…' : 'Verifica chiave'}</button>
      {#if $orsKey}
        <button class="btn ghost" onclick={handleRemove}>Rimuovi</button>
      {/if}
      <button class="btn ghost push" onclick={handleRecalc}><RefreshCw size={14} strokeWidth={1.85} /> Ricalcola percorsi</button>
    </div>

    <ol class="steps">
      <li>Crea un account gratuito su <a href="https://account.heigit.org/" target="_blank" rel="noopener noreferrer">account.heigit.org <ExternalLink size={11} strokeWidth={2} /></a> (il servizio di OpenRouteService)</li>
      <li>Genera un token API gratuito dal tuo profilo</li>
      <li>Incollalo qui e premi <em>Verifica chiave</em></li>
    </ol>

    <p class="fine">
      La chiave resta solo su questo dispositivo (IndexedDB) e viene inviata esclusivamente a
      <code>api.heigit.org</code>; non è inclusa negli export JSON. Piano gratuito: 2.000 richieste al giorno,
      40 al minuto — l'app rispetta il limite e mette in cache ogni tratta. Se il servizio non risponde, le tratte
      ripiegano su OSRM e poi su una stima in linea d'aria.
    </p>
  </section>

  <section class="card">
    <h2>Aspetto</h2>
    <div class="segmented" role="radiogroup" aria-label="Tema">
      {#each THEMES as t (t.id)}
        {@const Icon = t.icon}
        <button role="radio" aria-checked={$theme === t.id} class:active={$theme === t.id} onclick={() => theme.set(t.id)}>
          <Icon size={15} strokeWidth={1.85} /> {t.label}
        </button>
      {/each}
    </div>
  </section>
</div>

<style>
  .settings {
    height: 100%;
    padding: 1.5rem 1rem calc(2rem + var(--nav-clear));
    max-width: 760px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }
  @media (min-width: 900px) {
    .settings {
      padding: 2.25rem 2rem 3rem;
    }
  }

  .eyebrow {
    font-size: var(--text-eyebrow);
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--color-text-faint);
  }
  h1 {
    font-size: 1.9rem;
    letter-spacing: -0.03em;
    margin-top: 0.2rem;
  }

  .card {
    background: var(--color-bg-elevated);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    padding: 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
    box-shadow: var(--shadow-xs);
  }
  .card-head {
    display: flex;
    gap: 1rem;
    justify-content: space-between;
    align-items: flex-start;
    flex-wrap: wrap;
  }
  .card-head > div {
    flex: 1 1 320px;
  }
  h2 {
    font-size: 1.02rem;
    margin-bottom: 0.3rem;
  }
  .lead {
    font-size: 0.86rem;
    line-height: 1.55;
    color: var(--color-text-muted);
  }

  .badge {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.3rem 0.7rem;
    border-radius: var(--radius-full);
    background: var(--color-warning-soft);
    color: var(--color-warning);
    font-size: 0.74rem;
    font-weight: 700;
    white-space: nowrap;
  }
  .badge .dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: currentColor;
  }
  .badge.on {
    background: var(--color-success-soft);
    color: var(--color-success);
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
  .key-row {
    display: flex;
    gap: 0.5rem;
  }
  input {
    flex: 1;
    min-width: 0;
    padding: 0.7rem 0.8rem;
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border-strong);
    background: var(--color-bg);
    font-size: 16px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  input:focus-visible {
    border-color: var(--color-accent);
    box-shadow: 0 0 0 3px var(--color-accent-soft);
  }
  .icon-btn {
    width: 44px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border-strong);
    background: var(--color-bg-elevated);
    color: var(--color-text-muted);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .verdict {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    padding: 0.65rem 0.8rem;
    border-radius: var(--radius-sm);
    background: var(--color-danger-soft);
    color: var(--color-danger);
    font-size: 0.82rem;
    font-weight: 600;
    line-height: 1.4;
  }
  .verdict :global(svg) {
    flex-shrink: 0;
    margin-top: 0.1rem;
  }
  .verdict.ok {
    background: var(--color-success-soft);
    color: var(--color-success);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .btn {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.6rem 1rem;
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border-strong);
    background: var(--color-bg-elevated);
    color: var(--color-text);
    font-weight: 600;
    font-size: 0.84rem;
    cursor: pointer;
    transition: background var(--dur-fast) var(--ease-out);
  }
  .btn:hover:not(:disabled) {
    background: var(--color-bg-sunken);
  }
  .btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .btn.primary {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-on-accent);
  }
  .btn.primary:hover:not(:disabled) {
    background: var(--color-accent-hover);
  }
  .btn.ghost {
    border-color: transparent;
    background: transparent;
    color: var(--color-text-muted);
  }
  .btn.push {
    margin-left: auto;
  }

  .steps {
    margin: 0;
    padding-left: 1.2rem;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: 0.84rem;
    color: var(--color-text-muted);
  }
  .steps a {
    display: inline-flex;
    align-items: center;
    gap: 0.2rem;
    font-weight: 600;
  }

  .fine {
    font-size: 0.76rem;
    line-height: 1.55;
    color: var(--color-text-faint);
    padding-top: 0.75rem;
    border-top: 1px solid var(--color-border);
  }
  code {
    font-size: 0.95em;
    padding: 0.05rem 0.3rem;
    border-radius: 4px;
    background: var(--color-bg-sunken);
  }

  .segmented {
    display: inline-flex;
    align-self: flex-start;
    padding: 3px;
    gap: 2px;
    border-radius: var(--radius-sm);
    background: var(--color-bg-sunken);
  }
  .segmented button {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.5rem 0.9rem;
    border: none;
    border-radius: 6px;
    background: transparent;
    color: var(--color-text-muted);
    font-weight: 600;
    font-size: 0.83rem;
    cursor: pointer;
  }
  .segmented button.active {
    background: var(--color-bg-elevated);
    color: var(--color-text);
    box-shadow: var(--shadow-sm);
  }
</style>
