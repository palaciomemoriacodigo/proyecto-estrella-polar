<script lang="ts">
  // Entrada de respuesta para cualquier formato. El estilo de juego cambia la
  // interfaz, no la puntuación: un slider en modo Explorador son toques.
  import { t, tx } from '../i18n/i18n';
  import type { Draft, Question, Style } from '../engine/types';
  import { game } from '../state/game.svelte';

  let { question, style, draft = $bindable() }: { question: Question; style: Style; draft: Draft } = $props();

  const steps = $derived(Array.from({ length: question.max - question.min + 1 }, (_, i) => question.min + i));
  const minLabel = $derived(question.labels ? tx(question.labels.min) : t('slider.min'));
  const maxLabel = $derived(question.labels ? tx(question.labels.max) : t('slider.max'));
  const chosen = $derived(draft.options ?? []);
  const limit = $derived(question.format === 'dilemma' ? 1 : (question.pick ?? question.options.length));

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
    <div class="taps" role="radiogroup" aria-label={tx(question.text)}>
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
      <output class:empty={draft.value === undefined}>{draft.value ?? '—'}</output>
      <input
        type="range"
        min={question.min}
        max={question.max}
        step="1"
        value={draft.value ?? Math.round((question.min + question.max) / 2)}
        class:untouched={draft.value === undefined}
        aria-label={tx(question.text)}
        oninput={(e) => (draft = { value: Number((e.currentTarget as HTMLInputElement).value) })}
        onpointerdown={(e) => (draft = { value: Number((e.currentTarget as HTMLInputElement).value) })}
      />
    </div>
  {/if}
  <div class="ends small muted"><span>{question.min} · {minLabel}</span><span>{maxLabel} · {question.max}</span></div>
{:else}
  <div class="options" class:single={question.format === 'dilemma'}>
    {#each question.options as o, i}
      {@const rank = chosen.indexOf(o.id)}
      <button type="button" class="chip" aria-pressed={rank >= 0} onclick={() => toggle(o.id)}>
        {#if question.format === 'rank' && rank >= 0}
          <span class="rank" aria-label={t('rank.position', { n: rank + 1 })}>{rank + 1}</span>
        {:else if i < 9}
          <span class="key" aria-hidden="true">{i + 1}</span>
        {/if}
        {tx(o.text)}
      </button>
    {/each}
  </div>
  {#if question.format !== 'dilemma'}
    <p class="small muted">{t('chips.count', { n: chosen.length, max: limit })}</p>
  {/if}
{/if}

<style>
  .taps { display: grid; grid-template-columns: repeat(auto-fit, minmax(44px, 1fr)); gap: 6px; }
  .tap { padding: 0; font-variant-numeric: tabular-nums; }
  .tap[aria-checked='true'] { background: var(--estrella); color: #23180a; border-color: var(--estrella-viva); box-shadow: var(--sombra-luz); }
  .slider { display: grid; gap: 10px; }
  output { font-family: var(--f-titulo); font-size: 2.4rem; text-align: center; color: var(--estrella); }
  output.empty { color: var(--grieta); }
  input[type='range'] { width: 100%; accent-color: var(--estrella); height: 44px; }
  input.untouched { opacity: 0.55; }
  .ends { display: flex; justify-content: space-between; margin-top: 6px; }
  .options { display: flex; flex-wrap: wrap; gap: 8px; }
  .options.single { display: grid; }
  .options .chip { text-align: left; justify-content: flex-start; }
  .key { font-size: 0.7rem; color: var(--ceniza); border: 1px solid var(--grieta); border-radius: 4px; padding: 0 4px; }
  .rank { font-weight: 700; color: #23180a; background: var(--estrella); border-radius: 99px; min-width: 1.5em; text-align: center; }
</style>
