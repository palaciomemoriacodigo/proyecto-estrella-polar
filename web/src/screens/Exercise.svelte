<script lang="ts">
  // Ejercicio guiado de una rama (D67): pasos en orden, cada uno con su espacio para
  // escribir. Lo escrito se guarda en las notas de la partida (nada sale del navegador).
  import { game } from '../state/game.svelte';
  import { href } from '../lib/router.svelte';
  import { t, tx } from '../i18n/i18n';
  import Emblem from '../ui/Emblem.svelte';
  import Icon from '../ui/Icon.svelte';
  import Say from '../ui/Say.svelte';
  import { exerciseDone, noteKey, regionColor } from '../ui/ideas';

  let { id }: { id: string } = $props();

  const content = $derived(game.content!);
  const ex = $derived((content.exercises ?? []).find((x) => x.id === id));
  const lens = $derived(ex ? content.lenses.find((l) => l.id === ex.lens) : undefined);
  const done = $derived(ex ? exerciseDone(ex) : 0);
  const notes = $derived(game.state!.notes);
</script>

{#if !ex || !lens}
  <section class="stack">
    <a class="small" href={href({ name: 'plan' })}>← {t('plan.title')}</a>
    <p>{t('exercise.missing')}</p>
  </section>
{:else}
  <section class="stack rise exercise" style:--c={regionColor(ex.lens)}>
    <div class="spread small no-print">
      <a href={href({ name: 'plan' })}>← {t('plan.title')}</a>
      <a href={href({ name: 'lens', id: lens.id })}>{tx(lens.name)}</a>
    </div>
    <header class="head">
      <Emblem icon={lens.icon} color={regionColor(ex.lens)} glyph={tx(lens.name).charAt(0)} size={56} />
      <div>
        <p class="kicker small">{t('lens.exercise')} · <Icon name="reloj" size={14} /> {t(`effort.${ex.effort}`)}</p>
        <h1>{tx(ex.title)}</h1>
      </div>
    </header>
    <p class="lore">{tx(ex.intro)}</p>
    {#if ex.source}
      <p class="small no-print">{t('idea.source')}: <a href={ex.source.url} target="_blank" rel="noopener noreferrer" onclick={() => game.openSource(`${ex.id}:src`)}>{ex.source.label}</a></p>
    {/if}
    <p class="muted small">{t('exercise.progress', { n: done, total: ex.steps.length })}</p>

    <!-- Los pasos sí son una secuencia: van numerados. -->
    <ol class="steps">
      {#each ex.steps as st, i (st.id)}
        {@const key = noteKey(ex, st.id)}
        <li class="panel step" class:filled={(notes[key] ?? '').trim()}>
          <span class="num" aria-hidden="true">{i + 1}</span>
          <label class="stack">
            <span class="prompt">{tx(st.prompt)}</span>
            {#if st.hint}<span class="muted small">{tx(st.hint)}</span>{/if}
            <textarea rows="3" maxlength="1000" value={notes[key] ?? ''} oninput={(e) => game.note(key, e.currentTarget.value)}></textarea>
          </label>
        </li>
      {/each}
    </ol>

    {#if done === ex.steps.length}
      <Say mood="happy" size={52}>
        <p><strong>{t('exercise.done')}</strong></p>
        {#if ex.outro}<p>{tx(ex.outro)}</p>{/if}
      </Say>
    {/if}

    <div class="row no-print">
      <button onclick={() => print()}>{t('cenital.print')}</button>
      <a class="btn ghost" href={href({ name: 'plan' })}>{t('plan.title')}</a>
    </div>
    <p class="muted small">{t('exercise.private')}</p>
  </section>
{/if}

<style>
  .head { display: flex; gap: 14px; align-items: center; }
  .head h1 { margin: 0; }
  .kicker { margin: 0; color: var(--c); font-weight: 700; display: flex; align-items: center; gap: 4px; }
  .steps { list-style: none; padding: 0; margin: 0; display: grid; gap: 14px; }
  .step { display: grid; grid-template-columns: auto 1fr; gap: 12px; align-items: start; }
  .num {
    width: 34px; height: 34px; display: grid; place-items: center; border-radius: 50%;
    background: var(--piedra); border: 2.5px solid var(--tinta); font-family: var(--f-titulo); font-weight: 800;
  }
  .filled .num { background: var(--c); color: var(--tinta); }
  .prompt { font-family: var(--f-lore); font-size: 1.12rem; color: var(--pergamino); }
  textarea { min-height: 84px; }
  @media print {
    textarea { border: 1px solid #999; min-height: 120px; }
  }
</style>
