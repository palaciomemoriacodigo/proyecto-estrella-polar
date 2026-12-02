<script lang="ts">
  import Emblem from '../ui/Emblem.svelte';
  import Brazier from '../ui/Brazier.svelte';
  import SceneStrip from '../ui/SceneStrip.svelte';
  import { claimScene } from '../lib/scene.svelte';
  import { game } from '../state/game.svelte';
  import { href } from '../lib/router.svelte';
  import { indexOf } from '../engine/engine';
  import { t, tx, pct } from '../i18n/i18n';
  import ReadingView from '../ui/ReadingView.svelte';
  import type { Question } from '../engine/types';

  let { id }: { id: string } = $props();

  const content = $derived(game.content!);
  const ix = $derived(indexOf(content));
  const lens = $derived(ix.lenses.get(id));
  const d = $derived(game.derived!);
  const p = $derived(lens ? d.progress[lens.id] : null);
  const reading = $derived(lens ? d.readings[lens.id] : null);
  const shown = $derived(p?.status === 'provisional' || p?.status === 'complete');
  const regionGroup = $derived(lens ? content.groups.find((g) => g.id === lens.group) : undefined);
  const region = $derived(regionGroup?.color);
  const canClimb = $derived(lens ? game.nextFor(lens.id) !== null : false);

  $effect(() => claimScene(lens?.group));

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
    <header class="lens-head">
      {#if regionGroup?.biome}<SceneStrip group={regionGroup} seed={lens.id} height={112} />{/if}
      <div class="title-row" class:over={regionGroup?.biome}>
        <Emblem icon={lens.icon} color={region} glyph={tx(lens.name).charAt(0)} state={lens.status === 'sealed' ? 'sealed' : p.status === 'complete' ? 'done' : 'active'} size={72} />
        <h1>{tx(lens.name)}</h1>
        <p class="muted">{tx(lens.byline)} · <a href={href({ name: 'grimoire', id: lens.id })}>{t('lens.grimoire')}</a></p>
      </div>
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

      {#if reading && lens.reading}
        <h2>{t('lens.reading')}</h2>
        <ReadingView {lens} {reading} {shown} />
        {#if shown}
          <p class="muted small">{t('lens.mirror')}</p>
        {:else}
          <p class="muted small">{t('lens.reading.pending')}</p>
        {/if}
      {/if}

      <h2>{t('lens.nodes')}</h2>
      {#each lens.nodes as n}
        {@const ns = d.nodes[n.id]}
        <div class="panel stack node" class:lit={ns.lit} style:--rc={region}>
          <div class="node-head">
            <Brazier color={region} size={34} state={ns.lit ? 'lit' : ns.answered ? 'embers' : 'off'} frac={ns.answered / ns.total} />
            <h3>{tx(n.name)}</h3>
            <span class="badge" class:lit={ns.lit} class:frost={n.bridge}>
              {n.bridge ? t('node.bridge') + ' · ' : ''}{ns.lit ? t('node.lit') : `${ns.answered}/${ns.total}`}
            </span>
          </div>
          {#if n.bridge}
            <p class="muted small also">
              {t('node.also')} {n.lenses.filter((x) => x !== lens.id).map((x) => tx(ix.lenses.get(x)?.name)).join(' · ')}
            </p>
          {/if}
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
  .title-row { display: grid; grid-template-columns: auto 1fr; grid-template-rows: auto auto; column-gap: 14px; align-items: center; }
  .title-row > :global(svg) { grid-row: span 2; }
  .title-row h1, .title-row p { margin: 0; grid-column: 2; }
  /* Con viñeta, el emblema se monta sobre su borde, como un avatar sobre una portada. */
  .title-row.over { grid-template-rows: 50px auto auto; margin-top: -42px; padding-left: 12px; align-items: end; }
  .title-row.over > :global(svg) { grid-row: 1 / span 3; align-self: start; filter: drop-shadow(0 4px 0 var(--tinta)); }
  .title-row.over h1 { grid-row: 2; }
  .title-row.over p { grid-row: 3; }
  .lens-head .lore { margin-top: 12px; }
  .qs { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
  .qs li { display: grid; gap: 2px; border-top: 1px solid var(--grieta); padding-top: 8px; }
  h3 { margin: 0; }
  .node-head { display: grid; grid-template-columns: auto 1fr auto; gap: 10px; align-items: center; }
  .node-head :global(.brazier) { margin: -6px 0 0; }
  .node.lit { box-shadow: inset 0 0 0 2px var(--rc), 0 6px 0 var(--tinta); }
  .also { margin: -4px 0 0; color: var(--escarcha); }
</style>
