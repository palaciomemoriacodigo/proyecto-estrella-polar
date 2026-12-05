<script lang="ts">
  import Emblem from '../ui/Emblem.svelte';
  import Brazier from '../ui/Brazier.svelte';
  import IdeaCard from '../ui/IdeaCard.svelte';
  import { exerciseDone, shownIdeas } from '../ui/ideas';
  import SceneStrip from '../ui/SceneStrip.svelte';
  import { claimScene } from '../lib/scene.svelte';
  import { game } from '../state/game.svelte';
  import { href } from '../lib/router.svelte';
  import { indexOf } from '../engine/engine';
  import { t, tx, pct } from '../i18n/i18n';
  import ReadingView from '../ui/ReadingView.svelte';
  import { dimName, joinList } from '../ui/names';
  import type { Question } from '../engine/types';
  import { questionText, reflectText, threadOf } from '../ui/followups';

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
  const ideas = $derived(lens ? shownIdeas().filter((x) => x.lens === lens.id) : []);
  const exercise = $derived(lens ? (content.exercises ?? []).find((e) => e.lens === lens.id) : undefined);
  const nextHere = $derived(lens ? game.nextFor(lens.id) : null);
  const canClimb = $derived(nextHere !== null);
  // Puente (D77): los nodos de la rama están hechos, pero le falta algo que se pregunta en otra.
  const bridge = $derived.by(() => {
    if (!lens || !p || !nextHere) return null;
    const node = ix.nodes.get(nextHere);
    if (!node || node.lens === lens.id) return null;
    const missing = Object.entries(p.dims).filter(([, r]) => r < 1 - 1e-9).map(([dim]) => dimName(dim).toLowerCase());
    return { node: tx(node.name), lens: tx(ix.lenses.get(node.lens)!.name), missing: joinList(missing) };
  });

  $effect(() => claimScene(lens?.group));

  // Profundizaciones de esta rama (D89): las que te tocan, por nodo, y lo que devolvieron.
  const deepOf = (nodeId: string) => d.followups.filter((f) => f.node === nodeId);
  // Importancia frente a satisfacción en las escalas de esta rama.
  const gaps = $derived(lens ? d.gaps.filter((g) => g.dim in lens.dimensions) : []);
  const asking = $derived(gaps.filter((g) => g.state === 'priority'));
  const parked = $derived(gaps.filter((g) => g.state === 'parked'));
  // Lo que ya se dice en «Lo que pide paso» no se repite en «Lo que has contado a fondo».
  const inPanel = $derived(new Set([...asking, ...parked].map((g) => content.followups?.importance?.pairs[g.dim])));
  const said = (qid: string) => (ix.questions.get(qid)?.dims ?? []).some((x) => inPanel.has(x));
  const told = $derived(
    lens
      ? lens.nodes.flatMap((n) => deepOf(n.id)).filter((f) => f.answered && !said(f.id)).map(reflectText).filter(Boolean)
      : [],
  );
  const ten = (x: number) => String(Math.round(x / 10));

  function summary(q: Question): string {
    const a = game.state!.answers[q.id];
    if (!a) return game.state!.skipped.includes(q.id) ? t('answer.skipped') : t('answer.none');
    if (q.format === 'slider') return `${a.value} / ${q.max}`;
    return (a.options ?? []).map((o) => tx(q.options.find((x) => x.id === o)?.text)).join(' · ');
  }
</script>

{#snippet answers(ids: string[])}
  <ul class="qs">
    {#each ids as qid}
      {@const q = ix.questions.get(qid)!}
      <li>
        <span>{questionText(q)}</span>
        <span class="spread small"><span class="muted">{summary(q)}</span><a href={href({ name: 'question', id: q.id })}>{t('answer.change')}</a></span>
      </li>
    {/each}
  </ul>
{/snippet}


{#if !lens || !p}
  <p>{t('lens.missing')} <a href={href({ name: 'tree' })}>{t('nav.tree')}</a></p>
{:else}
  <section class="stack rise" style:--rc={region}>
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
        {#if bridge}
          <p class="small">{t('lens.bridge', { missing: bridge.missing, lens: bridge.lens, node: bridge.node })}</p>
          <a class="btn primary" href={href({ name: 'climb', id: lens.id })}>{t('lens.bridge.go', { node: bridge.node })}</a>
        {:else if canClimb}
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

      <!-- Lo que pide paso (D89): bajo y, según tú, importante. La importancia solo ordena. -->
      {#if asking.length || parked.length}
        <div class="panel stack asking" style:--rc={region}>
          {#if asking.length}
            <h2 class="asking-title">{t('gaps.title')}</h2>
            <ul>
              {#each asking as g (g.dim)}
                {@const thread = threadOf(g.dim)}
                <li>{g.confidence === null ? t('gaps.row', { tema: dimName(g.dim), valor: ten(g.score), imp: ten(g.importance) }) : t('gaps.row.conf', { tema: dimName(g.dim), valor: ten(g.score), imp: ten(g.importance), conf: ten(g.confidence) })}{#if thread}<span class="thread">{thread}</span>{/if}</li>
              {/each}
            </ul>
            <p class="muted small">{t('gaps.help')}</p>
          {/if}
          {#if parked.length}
            <p class="muted small">{t('gaps.parked', { list: joinList(parked.map((g) => dimName(g.dim).toLowerCase())) })}</p>
          {/if}
        </div>
      {/if}

      <!-- Lo que el juego entendió de tus respuestas a fondo (D89). -->
      {#if told.length}
        <h2>{t('follow.told')}</h2>
        <ul class="told">
          {#each told as line}<li class="panel">{line}</li>{/each}
        </ul>
      {/if}

      <!-- Ideas para probar y ejercicio guiado de esta rama (D67). -->
      {#if ideas.length || exercise}
        <h2>{t('lens.ideas')}</h2>
        {#if ideas.length}
          <div class="ideas">
            {#each ideas.slice(0, 3) as shown (shown.id)}<IdeaCard {shown} showLens={false} />{/each}
          </div>
        {:else}
          <p class="muted small">{t('lens.ideas.pending')}</p>
        {/if}
        {#if exercise}
          {@const n = exerciseDone(exercise)}
          <a class="exercise" href={href({ name: 'exercise', id: exercise.id })}>
            <span class="small ex-kicker">{t('lens.exercise')} · {t(`effort.${exercise.effort}`)}</span>
            <strong>{tx(exercise.title)}</strong>
            <span class="muted small">{tx(exercise.intro)}</span>
            <span class="small ex-go">{n ? t('exercise.progress', { n, total: exercise.steps.length }) : t('exercise.start')} →</span>
          </a>
        {/if}
        <a class="small" href={href({ name: 'plan' })}>{t('lens.ideas.all')}</a>
      {/if}

      <h2>{t('lens.nodes')}</h2>
      {#each lens.nodes as n}
        {@const ns = d.nodes[n.id]}
        {@const deep = deepOf(n.id)}
        {@const waiting = deep.filter((f) => !f.answered)}
        {@const mine = [...n.questions, ...deep.filter((f) => f.answered).map((f) => f.id)]}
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
          <!-- Un nodo encendido guarda sus respuestas plegadas: la página se lee de un vistazo (D83). -->
          {#if ns.lit}
            <details class="answers">
              <summary>{t('lens.answers', { n: mine.filter((q) => q in game.state!.answers).length })}</summary>
              {@render answers(mine)}
            </details>
          {:else}
            {@render answers(mine)}
          {/if}
          <!-- Preguntas a tu medida que quedaron sin hacer o que saltaste (D89). -->
          {#if ns.lit && waiting.length}
            <div class="waiting">
              <p class="small">{waiting.length === 1 ? t('follow.pending.one') : t('follow.pending', { n: waiting.length })}</p>
              <a class="btn" href={href({ name: 'question', id: waiting[0].id })}>{t('follow.go')}</a>
            </div>
          {/if}
        </div>
      {/each}
    {/if}
  </section>
{/if}

<style>
  .title-row { display: grid; grid-template-columns: auto minmax(0, 1fr); grid-template-rows: auto auto; column-gap: 14px; align-items: center; }
  .title-row > :global(svg) { grid-row: span 2; }
  .title-row h1, .title-row p { margin: 0; grid-column: 2; }
  /* Nombres largos («Autodeterminación») se parten con guion en móviles estrechos; solo palabras muy largas. */
  .title-row h1 { hyphens: auto; -webkit-hyphenate-limit-before: 5; hyphenate-limit-chars: 12 5 5; }
  /* Con viñeta, el emblema se monta sobre su borde, como un avatar sobre una portada. */
  .title-row.over { grid-template-rows: 50px auto auto; margin-top: -42px; padding-left: 12px; align-items: end; }
  .title-row.over > :global(svg) { grid-row: 1 / span 3; align-self: start; filter: drop-shadow(0 4px 0 var(--tinta)); }
  .title-row.over h1 { grid-row: 2; }
  .title-row.over p { grid-row: 3; }
  .lens-head .lore { margin-top: 12px; }
  .qs { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
  .qs li { display: grid; gap: 2px; border-top: 1px solid var(--grieta); padding-top: 8px; }
  h3 { margin: 0; }
  .ideas { display: grid; gap: 12px; }
  .exercise {
    display: grid; gap: 4px; padding: 14px 16px; border-radius: 14px; text-decoration: none; color: inherit;
    background: var(--piedra); border: 2px dashed color-mix(in srgb, var(--rc, var(--estrella)) 60%, var(--grieta));
  }
  .exercise:hover { background: #2f2340; }
  .exercise strong { font-family: var(--f-titulo); font-size: 1.15rem; }
  .ex-kicker { color: var(--rc, var(--estrella)); font-weight: 700; }
  .ex-go { color: var(--estrella-viva); }
  .node-head { display: grid; grid-template-columns: auto 1fr auto; gap: 10px; align-items: center; }
  .node-head :global(.brazier) { margin: -6px 0 0; }
  .node.lit { box-shadow: inset 0 0 0 2px var(--rc), 0 6px 0 var(--tinta); }
  .also { margin: -4px 0 0; color: var(--escarcha); }
  .asking { box-shadow: inset 4px 0 0 var(--rc, var(--ambar)), 0 6px 0 var(--tinta); }
  .asking-title { margin: 0; font-size: 1.25rem; }
  .asking-title::after { display: none; }
  .asking ul { margin: 0; padding-left: 1.1em; display: grid; gap: 4px; }
  .asking p { margin: 0; }
  .told { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
  .told li { font-family: var(--f-lore); font-size: 1.08rem; line-height: 1.35; box-shadow: inset 4px 0 0 var(--estrella), 0 6px 0 var(--tinta); }
  .waiting { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; padding-top: 8px; border-top: 1px dashed var(--grieta); }
  .waiting p { margin: 0; flex: 1 1 14em; color: var(--escarcha); }
  .answers summary { cursor: pointer; color: var(--ceniza); font-size: 0.9rem; list-style: none; padding: 2px 0; }
  .answers summary::before { content: '▸'; display: inline-block; margin-right: 6px; transition: transform 0.2s; }
  .answers[open] summary::before { transform: rotate(90deg); }
  .answers summary::-webkit-details-marker { display: none; }
  .answers[open] summary { margin-bottom: 10px; }
  @media (prefers-reduced-motion: reduce) { .answers summary::before { transition: none; } }
  .thread { display: block; margin-top: 2px; font-size: 0.9rem; opacity: 0.85; }
</style>
