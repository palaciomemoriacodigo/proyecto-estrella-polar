<script lang="ts">
  import { game } from '../state/game.svelte';
  import { href } from '../lib/router.svelte';
  import { indexOf } from '../engine/engine';
  import { t, tx, pct } from '../i18n/i18n';
  import Radar from '../ui/Radar.svelte';
  import type { Question, Text } from '../engine/types';

  let { id }: { id: string } = $props();

  const content = $derived(game.content!);
  const ix = $derived(indexOf(content));
  const lens = $derived(ix.lenses.get(id));
  const d = $derived(game.derived!);
  const p = $derived(lens ? d.progress[lens.id] : null);
  const reading = $derived(lens ? d.readings[lens.id] : null);
  const shown = $derived(p?.status === 'provisional' || p?.status === 'complete');
  const names = $derived(Object.fromEntries(content.dimensions.map((x) => [x.id, x.name])) as Record<string, Text>);
  const canClimb = $derived(lens ? game.nextFor(lens.id) !== null : false);

  function summary(q: Question): string {
    const a = game.state!.answers[q.id];
    if (!a) return game.state!.skipped.includes(q.id) ? t('answer.skipped') : t('answer.none');
    if (q.format === 'slider') return `${a.value} / ${q.max}`;
    return (a.options ?? []).map((o) => tx(q.options.find((x) => x.id === o)?.text)).join(' · ');
  }
</script>

{#if !lens || !p}
  <p>{t('lens.missing')} <a href={href({ name: 'tree' })}>{t('nav.tree')}</a></p>
{:else}
  <section class="stack rise">
    <a class="small" href={href({ name: 'tree' })}>← {t('nav.tree')}</a>
    <header>
      <h1>{tx(lens.name)}</h1>
      <p class="muted">{tx(lens.byline)} · <a href={href({ name: 'grimoire', id: lens.id })}>{t('lens.grimoire')}</a></p>
      <p class="lore">{tx(lens.tagline)}</p>
    </header>

    {#if lens.status === 'sealed'}
      <div class="panel">{t('lens.sealed.help')}</div>
    {:else}
      <div class="panel stack">
        <div class="spread">
          <span>{pct(p.progress)}</span>
          <span class="badge" class:lit={shown}>
            {p.status === 'complete' ? t('status.complete') : p.status === 'provisional' ? t('status.provisional') : t('status.open')}
          </span>
        </div>
        <div class="bar"><span style="width: {p.progress * 100}%"></span></div>
        {#if canClimb}
          <a class="btn primary" href={href({ name: 'climb', id: lens.id })}>{t('lens.climb')}</a>
        {/if}
      </div>

      {#if reading?.kind === 'radar' && lens.reading?.kind === 'radar'}
        <h2>{t('lens.reading')}</h2>
        <Radar
          values={reading.values}
          {names}
          lowest={shown ? reading.lowest : []}
          highest={shown ? reading.highest : []}
          label={t('lens.reading')}
        />
        {#if shown}
          <div class="grid2">
            <div class="panel">
              <h3>{tx(lens.reading.labels.highest)}</h3>
              <ul>{#each reading.highest as dim}<li>{tx(names[dim])}</li>{/each}</ul>
            </div>
            <div class="panel">
              <h3>{tx(lens.reading.labels.lowest)}</h3>
              <ul>{#each reading.lowest as dim}<li>{tx(names[dim])}</li>{/each}</ul>
            </div>
          </div>
          {#if reading.balance && lens.reading.balance}
            <div class="panel">
              <h3>{tx(lens.reading.labels.balance)}</h3>
              <p class="lore">{tx(lens.reading.balance.bands[reading.balance.band].text)}</p>
            </div>
          {/if}
          <p class="muted small">{t('lens.mirror')}</p>
        {:else}
          <p class="muted small">{t('lens.reading.pending')}</p>
        {/if}
      {/if}

      <h2>{t('lens.nodes')}</h2>
      {#each lens.nodes as n}
        {@const ns = d.nodes[n.id]}
        <div class="panel stack">
          <div class="spread">
            <h3>{tx(n.name)}</h3>
            <span class="badge" class:lit={ns.lit} class:frost={n.bridge}>
              {n.bridge ? t('node.bridge') + ' · ' : ''}{ns.lit ? t('node.lit') : `${ns.answered}/${ns.total}`}
            </span>
          </div>
          <ul class="qs">
            {#each n.questions as qid}
              {@const q = ix.questions.get(qid)!}
              <li>
                <span>{tx(q.text)}</span>
                <span class="spread small"><span class="muted">{summary(q)}</span><a href={href({ name: 'question', id: q.id })}>{t('answer.change')}</a></span>
              </li>
            {/each}
          </ul>
        </div>
      {/each}
    {/if}
  </section>
{/if}

<style>
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .grid2 h3 { margin-top: 0; }
  .grid2 ul { margin: 0; padding-left: 1.1em; }
  .qs { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
  .qs li { display: grid; gap: 2px; border-top: 1px solid var(--grieta); padding-top: 8px; }
  h3 { margin: 0; }
</style>
