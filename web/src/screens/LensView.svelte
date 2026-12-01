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
  const region = $derived(lens ? content.groups.find((g) => g.id === lens.group)?.color : undefined);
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
    <header class="lens-head" style:--c={region ?? 'var(--estrella)'}>
      <!-- Banda de paisaje del color de la región, como la portada de un nivel. -->
      <div class="banner">
        <Emblem icon={lens.icon} color={region} glyph={tx(lens.name).charAt(0)} state={lens.status === 'sealed' ? 'sealed' : p.status === 'complete' ? 'done' : 'active'} size={64} />
        <h1>{tx(lens.name)}</h1>
        <p class="byline">{tx(lens.byline)} · <a href={href({ name: 'grimoire', id: lens.id })}>{t('lens.grimoire')}</a></p>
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
  .banner {
    display: grid;
    grid-template-columns: auto 1fr;
    column-gap: 14px;
    align-items: center;
    padding: 16px 16px 40px;
    border: 2px solid var(--tinta);
    border-radius: 14px;
    box-shadow: inset 0 0 0 1.5px rgba(239, 230, 216, 0.1), 0 6px 0 var(--tinta);
    background:
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 40' preserveAspectRatio='none'%3E%3Cpath d='M0 40V24l30-14 26 12 34-18 40 20 30-10 36 16 44-22 38 18 30-8 40 14 30-12 22 8v20z' fill='%230a070d'/%3E%3C/svg%3E") bottom / 100% 34px no-repeat,
      radial-gradient(90% 140% at 10% 0%, color-mix(in srgb, var(--c) 36%, transparent), transparent 75%),
      var(--niebla);
  }
  .banner > :global(svg) { grid-row: span 2; }
  .banner h1 { text-shadow: 3px 3px 0 var(--tinta); }
  .lens-head h1, .lens-head p { margin: 0; }
  .byline, .byline a { color: var(--pergamino); }
  .lens-head .lore { margin-top: 14px; }
  .qs { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
  .qs li { display: grid; gap: 2px; border-top: 1px solid var(--grieta); padding-top: 8px; }
  h3 { margin: 0; }
  .also { margin: -4px 0 0; color: var(--escarcha); }
</style>
