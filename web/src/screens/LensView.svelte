<script lang="ts">
  import Emblem from '../ui/Emblem.svelte';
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
    <header class="lens-head">
      <Emblem icon={lens.icon} color={content.groups.find((g) => g.id === lens.group)?.color} glyph={tx(lens.name).charAt(0)} state={lens.status === 'sealed' ? 'sealed' : p.status === 'complete' ? 'done' : 'active'} size={64} />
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
        <div class="panel stack">
          <div class="spread">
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
  .lens-head { display: grid; grid-template-columns: auto 1fr; column-gap: 14px; align-items: center; }
  .lens-head > :global(svg) { grid-row: span 2; }
  .lens-head h1, .lens-head p { margin: 0; }
  .lens-head .lore { grid-column: 1 / -1; margin-top: 10px; }
  .qs { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
  .qs li { display: grid; gap: 2px; border-top: 1px solid var(--grieta); padding-top: 8px; }
  h3 { margin: 0; }
  .also { margin: -4px 0 0; color: var(--escarcha); }
</style>
