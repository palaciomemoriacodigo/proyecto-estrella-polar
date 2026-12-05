<script lang="ts">
  // Entrada de respuesta para cualquier formato. El estilo de juego cambia la
  // interfaz, no la puntuación: un slider en modo Explorador son toques.
  import { t, tx } from '../i18n/i18n';
  import type { Draft, Question, Style } from '../engine/types';
  import { game } from '../state/game.svelte';

  let { question, style, draft = $bindable(), label }: { question: Question; style: Style; draft: Draft; label?: string } = $props();
  // El nombre accesible: el texto ya relleno si es una profundización (D89).
  const name = $derived(label ?? tx(question.text));

  const steps = $derived(Array.from({ length: question.max - question.min + 1 }, (_, i) => question.min + i));
  const minLabel = $derived(question.labels ? tx(question.labels.min) : t('slider.min'));
  const maxLabel = $derived(question.labels ? tx(question.labels.max) : t('slider.max'));
  const chosen = $derived(draft.options ?? []);
  const limit = $derived(question.format === 'dilemma' ? 1 : (question.pick ?? question.options.length));
  // Cuánto de la pista se llena (0–100 %).
  const fill = $derived(draft.value === undefined ? 0 : ((draft.value - question.min) / Math.max(1, question.max - question.min)) * 100);

  function toggle(id: string) {
    game.sfx('pick');
    if (question.format === 'dilemma') {
      draft = { options: [id] };
      return;
    }
    if (chosen.includes(id)) draft = { options: chosen.filter((o) => o !== id) };
    else if (chosen.length < limit) draft = { options: [...chosen, id] };
  }
</script>

{#if question.format === 'slider'}
  {#if style === 'explorador'}
    <div class="taps" role="radiogroup" aria-label={name}>
      {#each steps as v}
        <button
          type="button"
          class="tap"
          role="radio"
          aria-checked={draft.value === v}
          onclick={() => { draft = { value: v }; game.sfx('pick'); }}
        >{v}</button>
      {/each}
    </div>
  {:else}
    <div class="slider">
      <!-- Medallón con el valor elegido; la pista se llena del color de la región. -->
      <output class="medal" class:empty={draft.value === undefined}>{draft.value ?? '?'}</output>
      <input
        type="range"
        min={question.min}
        max={question.max}
        step="1"
        value={draft.value ?? Math.round((question.min + question.max) / 2)}
        class:untouched={draft.value === undefined}
        style:--fill="{fill}%"
        aria-label={name}
        oninput={(e) => (draft = { value: Number((e.currentTarget as HTMLInputElement).value) })}
        onpointerdown={(e) => (draft = { value: Number((e.currentTarget as HTMLInputElement).value) })}
      />
    </div>
  {/if}
  <div class="ends small muted"><span>{question.min} · {minLabel}</span><span>{maxLabel} · {question.max}</span></div>
{:else if question.format === 'dilemma'}
  <!-- Dilema: opciones de diálogo, como en un juego de rol. -->
  <div class="dialogue">
    {#each question.options as o, i}
      <button type="button" class="line" aria-pressed={chosen.includes(o.id)} onclick={() => toggle(o.id)}>
        <span class="caret" aria-hidden="true">▸</span>
        {#if i < 9}<span class="key" aria-hidden="true">{i + 1}</span>{/if}
        <span class="txt">{tx(o.text)}</span>
      </button>
    {/each}
  </div>
{:else}
  <p class="small muted hint">{question.format === 'rank' ? t('rank.hint', { max: limit }) : t('chips.hint', { max: limit })}</p>
  <div class="tiles">
    {#each question.options as o, i}
      {@const rank = chosen.indexOf(o.id)}
      <button type="button" class="tile" class:ranked={question.format === 'rank' && rank >= 0} aria-pressed={rank >= 0} onclick={() => toggle(o.id)}>
        {#if question.format === 'rank' && rank >= 0}
          <span class="medal-s" aria-label={t('rank.position', { n: rank + 1 })}>{rank + 1}</span>
        {:else if rank >= 0}
          <svg class="tick" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5 l3.2 3.2 l6.8 -7.4" /></svg>
        {:else if i < 9}
          <span class="key" aria-hidden="true">{i + 1}</span>
        {/if}
        <span class="txt">{tx(o.text)}</span>
      </button>
    {/each}
  </div>
  <p class="small muted count">
    {t('chips.count', { n: chosen.length, max: limit })}
    <span class="pips" aria-hidden="true">{#each Array(Math.min(limit, 12)) as _, k}<span class:on={k < chosen.length}></span>{/each}</span>
  </p>
{/if}

<style>
  /* Color de la región que se juega (lo pone la pantalla); turquesa si no hay. */
  .taps, .slider, .dialogue, .tiles { --r: var(--region, var(--estrella)); }

  /* Toques del modo Explorador: losetas cuadradas. */
  .taps { display: grid; grid-template-columns: repeat(auto-fit, minmax(44px, 1fr)); gap: 6px; }
  .tap { padding: 0; font-family: var(--f-titulo); font-weight: 800; font-size: 1.15rem; font-variant-numeric: tabular-nums; border-radius: 10px; }
  .tap[aria-checked='true'] { background: var(--r); color: var(--tinta); animation: pop 260ms cubic-bezier(0.2, 1.6, 0.4, 1); }

  /* Deslizador: medallón y pista gruesa con relleno del color de la región. */
  .slider { display: grid; gap: 14px; justify-items: center; }
  .medal {
    display: grid; place-items: center;
    width: 78px; height: 78px;
    border-radius: 50%;
    background: var(--tinta);
    border: 4px solid var(--r);
    box-shadow: 0 0 0 3px var(--tinta), 0 6px 0 3px var(--tinta);
    font-family: var(--f-titulo); font-weight: 800; font-size: 2.5rem; line-height: 1;
    color: var(--pergamino);
  }
  .medal.empty { border-color: var(--grieta); color: var(--grieta); }
  input[type='range'] { -webkit-appearance: none; appearance: none; width: 100%; height: 44px; background: transparent; cursor: pointer; }
  input[type='range']::-webkit-slider-runnable-track {
    height: 16px; border-radius: 99px; border: 2.5px solid var(--tinta);
    background: linear-gradient(to right, var(--r) var(--fill), var(--tinta) var(--fill));
    box-shadow: 0 3px 0 var(--tinta);
  }
  input[type='range']::-moz-range-track { height: 12px; border-radius: 99px; border: 2.5px solid var(--tinta); background: var(--tinta); }
  input[type='range']::-moz-range-progress { height: 12px; border-radius: 99px; background: var(--r); }
  input[type='range']::-webkit-slider-thumb {
    -webkit-appearance: none; appearance: none;
    width: 32px; height: 32px; margin-top: -10px;
    border-radius: 50%; background: var(--pergamino); border: 3.5px solid var(--tinta);
    box-shadow: 0 3px 0 var(--tinta);
  }
  input[type='range']::-moz-range-thumb { width: 26px; height: 26px; border-radius: 50%; background: var(--pergamino); border: 3.5px solid var(--tinta); }
  input.untouched::-webkit-slider-runnable-track { background: var(--tinta); }
  input.untouched::-moz-range-progress { background: transparent; }
  .ends { display: flex; justify-content: space-between; margin-top: 6px; width: 100%; }

  /* Dilema: líneas de diálogo; la elegida se marca con el color de la región y la flecha. */
  .dialogue { display: grid; gap: 8px; }
  .line {
    justify-content: flex-start; text-align: left; gap: 10px;
    background: var(--niebla);
    border: 2.5px solid var(--tinta);
    border-radius: 12px;
    box-shadow: inset 0 0 0 1.5px rgba(239, 230, 216, 0.1), 0 4px 0 var(--tinta);
    font-weight: 600;
    transition: transform 120ms ease, background 160ms ease;
  }
  .line .caret { width: 0.8em; color: var(--r); opacity: 0; transition: opacity 120ms ease; }
  .line:hover:not(:disabled), .line:focus-visible { transform: translateX(4px); background: #241b2e; }
  .line:hover .caret, .line:focus-visible .caret { opacity: 1; }
  .line[aria-pressed='true'] { background: var(--r); color: var(--tinta); transform: translateX(6px); animation: nudge 260ms cubic-bezier(0.2, 1.6, 0.4, 1); }
  .line[aria-pressed='true'] .caret { opacity: 1; color: var(--tinta); }
  .line[aria-pressed='true'] .key { border-color: var(--tinta); color: var(--tinta); }

  /* Fichas: losetas con sello de número; elegidas, del color de la región con una marca. */
  .tiles { display: flex; flex-wrap: wrap; gap: 9px; }
  .tile {
    justify-content: flex-start; text-align: left; gap: 8px;
    background: var(--niebla);
    border: 2.5px solid var(--tinta);
    border-radius: 12px;
    padding: 0.45em 0.95em 0.45em 0.6em;
    box-shadow: inset 0 0 0 1.5px rgba(239, 230, 216, 0.1), 0 4px 0 var(--tinta);
    font-weight: 600;
  }
  .tile:hover:not(:disabled) { background: #241b2e; transform: translateY(-2px); }
  .tile[aria-pressed='true'] {
    background: var(--r); color: var(--tinta);
    box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.35), 0 4px 0 var(--tinta);
    animation: pop 280ms cubic-bezier(0.2, 1.6, 0.4, 1);
  }
  .key {
    display: inline-grid; place-items: center;
    min-width: 1.45em; height: 1.45em;
    font-size: 0.72rem; font-weight: 800;
    color: var(--ceniza);
    border: 1.5px solid var(--grieta);
    border-radius: 5px;
  }
  .tick { width: 1.2em; height: 1.2em; flex: none; }
  .tick path { fill: none; stroke: var(--tinta); stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
  .medal-s {
    display: inline-grid; place-items: center; flex: none;
    width: 1.75em; height: 1.75em; border-radius: 50%;
    background: var(--pergamino); color: var(--tinta);
    border: 2.5px solid var(--tinta);
    font-family: var(--f-titulo); font-weight: 800; font-size: 0.95rem;
  }
  .hint { margin: 0; }
  .count { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .pips { display: inline-flex; gap: 4px; }
  .pips span { width: 10px; height: 10px; border-radius: 3px; border: 2px solid var(--grieta); transform: rotate(45deg); }
  .pips span.on { background: var(--r); border-color: var(--tinta); }

  @keyframes pop { 0% { transform: scale(0.9); } 60% { transform: scale(1.06); } 100% { transform: none; } }
  @keyframes nudge { 0% { transform: translateX(0); } 60% { transform: translateX(10px); } 100% { transform: translateX(6px); } }
</style>
