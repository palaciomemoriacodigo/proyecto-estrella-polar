<script lang="ts">
  import Medal, { medalColor } from '../ui/Medal.svelte';
  import NodeCard from '../ui/NodeCard.svelte';
  import PlaceStrip from '../ui/PlaceStrip.svelte';
  import Say from '../ui/Say.svelte';
  import Guide from '../ui/Guide.svelte';
  import { game } from '../state/game.svelte';
  import { href } from '../lib/router.svelte';
  import { indexOf } from '../engine/engine';
  import { t, tx } from '../i18n/i18n';
  import { questionText } from '../ui/followups';

  const content = $derived(game.content!);
  const ix = $derived(indexOf(content));
  const d = $derived(game.derived!);
  const prog = $derived(d.progression);
  const level = $derived(content.progression.levels.find((l) => l.id === prog.level)!);
  const next = $derived(content.progression.levels.find((l) => l.id === prog.next_level));
  const phrases = $derived(
    Object.entries(game.state!.notes)
      .filter(([k, text]) => k.startsWith('frase:') && text.trim())
      .map(([k, text]) => ({ lens: content.lenses.find((l) => l.id === k.slice(6)), text })),
  );
  // Álbum de cartas: los nodos de cada región en el orden del camino (D48).
  const album = $derived(
    [...content.groups]
      .sort((a, b) => a.order - b.order)
      .map((g) => ({
        group: g,
        cards: content.lenses
          .filter((l) => l.group === g.id && l.status === 'active')
          .sort((a, b) => a.order - b.order)
          .flatMap((l) => l.nodes.map((n) => ({ node: n, lens: l, lit: !!d.nodes[n.id]?.lit }))),
      }))
      .filter((x) => x.cards.length),
  );
  const cardsLit = $derived(album.reduce((k, x) => k + x.cards.filter((c) => c.lit).length, 0));
  const cardsTotal = $derived(album.reduce((k, x) => k + x.cards.length, 0));
  // Los matices, del más reciente al más antiguo; de entrada, los tres últimos.
  const notes = $derived(
    Object.entries(game.state!.notes).filter(([q, text]) => ix.questions.has(q) && text.trim()).reverse(),
  );
  let allNotes = $state(false);
  const hasWritten = $derived(phrases.length > 0 || notes.length > 0);

  // Una tira que se desliza tiene que poder recibir el foco para moverla con el teclado;
  // si todo cabe, no hace falta una parada más.
  function scrollable(el: HTMLElement) {
    const check = () => {
      if (el.scrollWidth > el.clientWidth + 1) el.tabIndex = 0;
      else el.removeAttribute('tabindex');
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return { destroy: () => ro.disconnect() };
  }
  const levelIdx = $derived(content.progression.levels.findIndex((l) => l.id === prog.level) + 1);
  const activeLenses = $derived(content.lenses.filter((l) => l.status === 'active'));
  const branchesDone = $derived(activeLenses.filter((l) => d.progress[l.id].status === 'complete').length);
  const stepsDone = $derived(game.state!.steps.filter((x) => x.done).length);
</script>

{#snippet written()}
  {#if phrases.length}
    <h2>{t('journal.phrases')}</h2>
    {#each phrases as ph}
      <blockquote class="panel">
        <span class="muted small">{tx(ph.lens?.name)}</span>
        <p class="lore">{ph.text}</p>
      </blockquote>
    {/each}
  {/if}

  <h2>{t('journal.notes')}</h2>
  {#if notes.length}
    {#each allNotes ? notes : notes.slice(0, 3) as [qid, text] (qid)}
      <article class="panel">
        <p class="muted small">{questionText(ix.questions.get(qid)!)}</p>
        <p class="lore">{text}</p>
        <a class="small" href={href({ name: 'question', id: qid })}>{t('journal.edit')}</a>
      </article>
    {/each}
    {#if notes.length > 3 && !allNotes}
      <button class="ghost more" onclick={() => (allNotes = true)}>{t('journal.notes.all', { n: notes.length })}</button>
    {/if}
  {:else}
    <Say mood="think" size={52}><p>{t('journal.empty')}</p></Say>
  {/if}
{/snippet}

<section class="stack rise">
  <a class="small" href={href({ name: 'tree' })}>← {t('nav.tree')}</a>
  <PlaceStrip place="bitacora" />
  <h1>{t('nav.journal')}</h1>

  <!-- Ficha del viajero: el búho con lo que ha ganado, el nivel y lo que viene (D66). -->
  <div class="panel sheet">
    <div class="portrait" aria-hidden="true">
      <span class="frame"><Guide size={78} /></span>
      <span class="lvl-num">{levelIdx}</span>
    </div>
    <div class="who">
      <strong class="lvl">{tx(level.name)}</strong>
      <span class="small muted">{t('hud.level', { n: levelIdx })} · {prog.xp} XP</span>
      {#if next}
        <span class="xp" aria-hidden="true"><span style:width="{((prog.xp - level.xp) / (next.xp - level.xp)) * 100}%"></span></span>
        <span class="muted small">{t('journal.next-level', { level: tx(next.name), xp: next.xp - prog.xp })}</span>
      {/if}
    </div>
    {#if next?.gear}
      <div class="next-gear">
        <span class="ghost-owl" aria-hidden="true"><Guide size={40} gear={[...game.gearWorn, next.gear]} /></span>
        <span class="small">{t('journal.reward.next', { level: tx(next.name), gear: t(`gear.${next.gear}`) })}</span>
      </div>
    {/if}
    <dl class="stats">
      <div><dt>{t('card.stat.medals')}</dt><dd>{prog.achievements.length}/{content.progression.achievements.length}</dd></div>
      <div><dt>{t('card.stat.cards')}</dt><dd>{cardsLit}/{cardsTotal}</dd></div>
      <div><dt>{t('journal.stat.branches')}</dt><dd>{branchesDone}/{activeLenses.length}</dd></div>
      <div><dt>{t('journal.stat.steps')}</dt><dd>{stepsDone}</dd></div>
    </dl>
  </div>

  <div class="row">
    <a class="btn ghost" href={href({ name: 'evolution' })}>{t('evolution.title')}</a>
    <a class="btn ghost" href={href({ name: 'steps' })}>{tx(content.steps.name)}</a>
  </div>

  <!-- Lo que has escrito es el diario: va antes que las vitrinas (D87). -->
  {#if hasWritten}{@render written()}{/if}

  <h2>{t('journal.achievements')}</h2>
  <p class="muted small">{t('journal.medals', { n: prog.achievements.length, total: content.progression.achievements.length })}</p>
  <!-- Vitrina de medallas: las conseguidas en color, las demás en silueta. -->
  <ul class="vitrina">
    {#each content.progression.achievements as a, i}
      {@const got = prog.achievements.includes(a.id)}
      <li class:got>
        <Medal icon={a.icon} color={medalColor(i)} {got} size={64} />
        <strong>{tx(a.name)}</strong>
        <span class="sr-only">{got ? t('journal.unlocked') : t('journal.locked')}</span>
        <span class="small desc">{tx(a.description)}</span>
      </li>
    {/each}
  </ul>

  <h2>{t('journal.album')}</h2>
  <p class="muted small">{t('journal.album.count', { n: cardsLit, total: cardsTotal })}</p>
  {#each album as reg}
    <h3 class="album-region" style:--c={reg.group.color ?? 'var(--estrella)'}>
      {tx(reg.group.name)}
      <span class="album-n">{reg.cards.filter((c) => c.lit).length}/{reg.cards.length}</span>
    </h3>
    <!-- En el móvil, cada región es una tira que se desliza de lado (D87). -->
    <div class="album-scroll" data-scroll-x role="group" aria-label={t('journal.album.region', { region: tx(reg.group.name) })} use:scrollable>
    <ul class="album">
      {#each reg.cards as c (c.node.id)}
        <li>
          <NodeCard node={c.node} lens={c.lens} group={reg.group} revealed={c.lit} compact />
          {#if !c.lit}<span class="sr-only">{t('card.locked')}</span>{/if}
        </li>
      {/each}
    </ul>
    </div>
  {/each}

  <!-- Sin nada escrito aún, la invitación a matizar va al final. -->
  {#if !hasWritten}{@render written()}{/if}
</section>

<style>
  .sheet { display: grid; grid-template-columns: auto 1fr; gap: 10px 16px; align-items: center; }
  .portrait { position: relative; width: 92px; height: 92px; }
  .frame {
    position: absolute; inset: 0; border-radius: 50%; overflow: hidden;
    border: 3px solid var(--tinta); background: radial-gradient(circle at 50% 38%, #3a2c48, #1d1526 72%);
    box-shadow: inset 0 0 0 3px var(--carmin), 0 5px 0 var(--tinta);
  }
  .frame :global(svg) { position: absolute; left: 50%; top: 6px; transform: translateX(-50%); }
  .frame :global(.bob) { animation: none; }
  .lvl-num {
    position: absolute; right: -4px; bottom: -2px; min-width: 28px; height: 28px; display: grid; place-items: center;
    border-radius: 99px; background: var(--carmin); border: 2.5px solid var(--tinta); color: #1a060c;
    font-family: var(--f-titulo); font-weight: 800;
  }
  .who { display: grid; gap: 4px; min-width: 0; }
  .who .lvl { font-size: 1.35rem; line-height: 1.1; }
  .xp { position: relative; display: block; height: 12px; border-radius: 99px; background: var(--tinta); border: 2px solid var(--tinta); overflow: hidden; }
  .xp > span { display: block; height: 100%; border-radius: 99px; background: var(--ambar); box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.4); }
  .xp::after { content: ''; position: absolute; inset: 0; background: repeating-linear-gradient(90deg, transparent 0 calc(25% - 2px), rgba(10, 7, 13, 0.55) calc(25% - 2px) 25%); }
  .next-gear {
    grid-column: 1 / -1; display: flex; align-items: center; gap: 10px; padding: 6px 10px;
    border: 2px dashed var(--grieta); border-radius: 12px;
  }
  .ghost-owl { flex: none; opacity: 0.75; filter: saturate(0.6); }
  .ghost-owl :global(.bob) { animation: none; }
  .stats { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin: 4px 0 0; }
  .stats div { display: grid; justify-items: center; gap: 2px; padding: 8px 4px; border-radius: 10px; background: var(--piedra); border: 2px solid var(--tinta); }
  .stats dt { order: 2; font-size: 0.72rem; color: var(--ceniza); text-align: center; }
  .stats dd { order: 1; margin: 0; font-family: var(--f-titulo); font-weight: 800; font-size: 1.2rem; font-variant-numeric: tabular-nums; }
  .album-region { display: flex; align-items: center; gap: 8px; margin: 1em 0 0.5em; }
  .album-region::before { content: ''; width: 12px; height: 12px; border-radius: 3px; transform: rotate(45deg); background: var(--c); border: 2px solid var(--tinta); }
  .album-n { font-family: var(--f-ui); font-size: 0.8rem; font-weight: 500; color: var(--ceniza); font-variant-numeric: tabular-nums; }
  .more { justify-self: start; }
  @media (max-width: 640px) {
    .album-scroll {
      overflow-x: auto; margin: 0 -16px; padding: 2px 16px 10px; scroll-snap-type: x proximity; scroll-padding-left: 16px;
      scrollbar-width: none; overscroll-behavior-x: contain;
    }
    .album-scroll::-webkit-scrollbar { display: none; }
    .album-scroll:focus-visible { outline: 3px solid var(--estrella); outline-offset: -3px; border-radius: 12px; }
    .album-scroll .album { grid-template-columns: none; grid-auto-flow: column; grid-auto-columns: 30%; gap: 10px; }
    .album-scroll .album li { scroll-snap-align: start; }
  }
  .album { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 14px 10px; }
  .lvl { font-family: var(--f-titulo); color: var(--estrella); font-size: 1.2rem; }
  .vitrina { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 16px 10px; }
  .vitrina li { display: grid; justify-items: center; align-content: start; gap: 4px; text-align: center; }
  .vitrina strong { font-family: var(--f-titulo); font-size: 1.05rem; line-height: 1.1; color: var(--pergamino); }
  .vitrina li:not(.got) strong { color: var(--ceniza); }
  .desc { color: var(--ceniza); line-height: 1.3; }
  .lore { white-space: pre-wrap; margin: 0.3em 0; }
</style>
