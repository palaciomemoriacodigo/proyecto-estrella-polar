<script lang="ts">
  import PlaceStrip from '../ui/PlaceStrip.svelte';
  import Say from '../ui/Say.svelte';
  // Vista cenital: todas las ramas a la vez, con lo que coincide y lo que choca.
  // Solo reglas fijas (content/rules.yaml); nada se genera con IA.
  import { game } from '../state/game.svelte';
  import { href } from '../lib/router.svelte';
  import { indexOf } from '../engine/engine';
  import { t, tx, pct } from '../i18n/i18n';
  import { dimName, itemName } from '../ui/names';
  import { hasSubstance, promptText, ruleText, summarize } from '../ui/summary';
  import Summit from '../ui/Summit.svelte';
  import Icon from '../ui/Icon.svelte';
  import Emblem from '../ui/Emblem.svelte';
  import IdeaCard from '../ui/IdeaCard.svelte';
  import Themes from '../ui/Themes.svelte';
  import { questionText, reflectText, threadOf } from '../ui/followups';
  import CareNote from '../ui/CareNote.svelte';
  import { findingIdea } from '../ui/ideas';
  import { renderCard, shareOrDownload } from '../ui/card';

  const CARD_ORDER = ['circulo', 'erizo', 'ikigai', 'genio', 'rueda', 'perma', 'sdt', 'flow'];
  let cardBusy = $state(false);
  let cardDone = $state('');

  async function makeCard() {
    cardBusy = true;
    cardDone = '';
    try {
      const lensesLit = CARD_ORDER.map((id) => active.find((l) => l.id === id))
        .filter((l): l is NonNullable<typeof l> => !!l && lit(d.progress[l.id].status))
        .filter((l) => (l.id === 'circulo' && game.state!.notes['frase:circulo']) || hasSubstance(l, d.readings[l.id]));
      const lines = lensesLit.slice(0, 3).map((l) => ({
        label: tx(l.name),
        text: (l.id === 'circulo' && game.state!.notes['frase:circulo']) || summarize(l, d.readings[l.id]),
        color: content.groups.find((g) => g.id === l.group)?.color,
      }));
      const nodes = active.flatMap((l) => l.nodes);
      const litNodes = nodes.filter((n) => d.nodes[n.id]?.lit).length;
      const levelIdx = content.progression.levels.findIndex((x) => x.id === d.progression.level) + 1;
      const level = content.progression.levels.find((x) => x.id === d.progression.level);
      const date = new Intl.DateTimeFormat(game.lang === 'en' ? 'en-GB' : 'es-ES', { dateStyle: 'long' }).format(new Date());
      const canvas = await renderCard({
        title: t('app.title'),
        subtitle: `${tx(level?.name)} · ${date}`,
        overall,
        heading: t('cenital.coincidences'),
        coincidences: d.rules.coincidences.map(ruleText),
        lines,
        stats: [
          { value: String(levelIdx), label: t('card.stat.level') },
          { value: `${d.progression.achievements.length}/${content.progression.achievements.length}`, label: t('card.stat.medals') },
          { value: `${litNodes}/${nodes.length}`, label: t('card.stat.cards') },
          { value: pct(overall), label: t('card.stat.summit') },
        ],
        gear: game.gearWorn,
        footer: t('intro.mirror'),
        url: 'palaciomemoriacodigo.github.io/proyecto-estrella-polar',
      });
      const how = await shareOrDownload(canvas, 'estrella-polar.png', t('app.title'));
      cardDone = how === 'shared' ? t('card.shared') : t('card.downloaded');
    } finally {
      cardBusy = false;
    }
  }

  const content = $derived(game.content!);
  const ix = $derived(indexOf(content));
  const d = $derived(game.derived!);
  const active = $derived(content.lenses.filter((l) => l.status === 'active'));
  const lit = (s: string) => s === 'provisional' || s === 'complete';
  const withReading = $derived(active.filter((l) => lit(d.progress[l.id].status)));
  const overall = $derived(active.length ? active.reduce((s, l) => s + d.progress[l.id].progress, 0) / active.length : 0);

  // Perfil común: escalas por rama.
  const scaleGroups = $derived(
    active
      .map((l) => ({
        lens: l,
        dims: Object.keys(l.dimensions).filter((x) => ix.dims.get(x)?.kind === 'scale' && x in d.profile.scales),
      }))
      .filter((g) => g.dims.length),
  );
  // Evita repetir una escala en dos grupos (los puentes la comparten).
  const shownScales = $derived.by(() => {
    const seen = new Set<string>();
    return scaleGroups.map((g) => ({ ...g, dims: g.dims.filter((x) => !seen.has(x) && seen.add(x)) })).filter((g) => g.dims.length);
  });

  // Dominios: suma de las afinidades normalizadas de todas las dimensiones de dominios.
  const domainDims = $derived(content.dimensions.filter((x) => x.kind === 'affinity' && x.catalog === 'domains').map((x) => x.id));
  const domains = $derived.by(() => {
    const score: Record<string, number> = {};
    const where: Record<string, string[]> = {};
    for (const dim of domainDims) {
      for (const [k, v] of Object.entries(d.profile.affinities[dim] ?? {})) {
        score[k] = (score[k] ?? 0) + v;
        if (v >= 0.999) (where[k] ??= []).push(dim);
      }
    }
    return Object.keys(score)
      .sort((a, b) => score[b] - score[a] || (a < b ? -1 : 1))
      .slice(0, 5)
      .map((k) => ({ id: k, where: where[k] ?? [] }));
  });
  const topSel = (dim: string, n: number) =>
    Object.entries(d.profile.selections[dim] ?? {})
      .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
      .slice(0, n)
      .map(([k]) => k);
  // Importancia frente a satisfacción (D89): lo bajo que, según tú, importa mucho.
  const asking = $derived(d.gaps.filter((g) => g.state === 'priority'));
  const ten = (x: number) => String(Math.round(x / 10));
  // Todo lo que el juego entendió en las preguntas a tu medida (D89, D90), junto.
  const told = $derived(d.followups.filter((f) => f.answered).map(reflectText).filter(Boolean));
  const activeMods = $derived(game.state!.settings.modifiers ?? []);
  const notes = $derived(
    Object.entries(game.state!.notes).filter(([q, x]) => ix.questions.has(q) && x.trim()).slice(-3),
  );
  type Tab = 'finds' | 'lenses' | 'profile' | 'world' | 'notes';
  let tab = $state<Tab>('finds');
  const TABS = $derived<{ id: Tab; key: string; icon: string; count?: number }[]>([
    { id: 'finds', key: 'cenital.tab.finds', icon: 'puente', count: d.rules.coincidences.length + d.rules.tensions.length },
    { id: 'lenses', key: 'cenital.tab.lenses', icon: 'brote', count: withReading.length },
    { id: 'profile', key: 'cenital.tab.profile', icon: 'cenital' },
    { id: 'world', key: 'cenital.tab.world', icon: 'sendas', count: activeMods.length },
    { id: 'notes', key: 'cenital.tab.notes', icon: 'diario', count: notes.length + told.length },
  ]);
  // Teclado de pestañas: flechas, Inicio y Fin (patrón ARIA).
  function keyTab(e: KeyboardEvent, i: number) {
    const n = TABS.length;
    const to = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    tab = TABS[to].id;
    document.getElementById(`tab-${TABS[to].id}`)?.focus();
  }
</script>

<section class="stack rise cenital">
  <a class="small no-print" href={href({ name: 'tree' })}>← {t('nav.tree')}</a>
  <div class="no-print"><PlaceStrip place="mirador" /></div>
  <header class="head">
    <Summit level={overall} size={88} />
    <div>
      <h1>{t('nav.cenital')}</h1>
      <p class="lore">{t('cenital.intro')}</p>
    </div>
  </header>

  <CareNote />

  <div class="panel">
    <div class="spread">
      <span>{t('cenital.readings', { n: withReading.length, total: active.length })}</span>
      <span class="muted">{pct(overall)}</span>
    </div>
    <div class="bar"><span style="width: {overall * 100}%"></span></div>
    {#if withReading.length < 2}
      <p class="muted small">{t('cenital.early')}</p>
      {#if d.next}<a class="btn primary no-print" href={href({ name: 'travel' })}>{t('tree.continue')}</a>{/if}
    {/if}
  </div>

  <!-- Capítulos: la vista cenital se lee por partes (D62). Al imprimir salen todas. -->
  <div class="tabs no-print" role="tablist" aria-label={t('nav.cenital')}>
    {#each TABS as tb, i (tb.id)}
      <button
        role="tab"
        id="tab-{tb.id}"
        aria-controls="panel-{tb.id}"
        aria-selected={tab === tb.id}
        tabindex={tab === tb.id ? 0 : -1}
        class="tab"
        onclick={() => (tab = tb.id)}
        onkeydown={(e) => keyTab(e, i)}
      >
        <Icon name={tb.icon} size={20} />
        <span class="tab-label">{t(tb.key)}</span>
        {#if tb.count}<span class="tab-count">{tb.count}</span>{/if}
      </button>
    {/each}
  </div>

  <div class="tabpanel stack" role="tabpanel" id="panel-finds" aria-labelledby="tab-finds" hidden={tab !== 'finds'}>
      <!-- Coincidencias y tensiones -->
      <h2>{t('cenital.coincidences')}</h2>
      {#if d.rules.coincidences.length}
        <ul class="rules">
          {#each d.rules.coincidences as r}
            {@const pr = findingIdea(r.id)}
            <li class="finding">
              <div class="panel coincidence"><span class="seal" aria-hidden="true"><Icon name="puente" size={22} /></span><span>{ruleText(r)}</span></div>
              {#if pr}
                <details class="try no-print">
                  <summary>{t('cenital.try')}</summary>
                  <IdeaCard shown={pr} showLens={false} />
                </details>
              {/if}
            </li>
          {/each}
        </ul>
      {:else}
        <p class="muted small">{t('cenital.no-coincidences')}</p>
      {/if}

      <h2>{t('cenital.tensions')}</h2>
      {#if d.rules.tensions.length}
        <ul class="rules">
          {#each d.rules.tensions as r}
            {@const pr = findingIdea(r.id)}
            <li class="finding">
              <div class="panel tension"><span class="seal" aria-hidden="true"><Icon name="balanza" size={22} /></span><span>{ruleText(r)}</span></div>
              {#if pr}
                <details class="try no-print">
                  <summary>{t('cenital.try')}</summary>
                  <IdeaCard shown={pr} showLens={false} />
                </details>
              {/if}
            </li>
          {/each}
        </ul>
        <p class="muted small">{t('cenital.tensions.help')}</p>
      {:else}
        <p class="muted small">{t('cenital.no-tensions')}</p>
      {/if}

      <!-- Lo que pide paso (D89): bajo y, según quien juega, importante. -->
      {#if asking.length}
        <h2>{t('gaps.title')}</h2>
        <ul class="rules">
          {#each asking as g (g.dim)}
            {@const thread = threadOf(g.dim)}
            <li class="panel asking">{g.confidence === null ? t('gaps.row', { tema: dimName(g.dim), valor: ten(g.score), imp: ten(g.importance) }) : t('gaps.row.conf', { tema: dimName(g.dim), valor: ten(g.score), imp: ten(g.importance), conf: ten(g.confidence) })}{#if thread}<span class="thread">{thread}</span>{/if}</li>
          {/each}
        </ul>
        <p class="muted small">{t('gaps.help')}</p>
      {/if}

      <!-- Temas que cruzan ramas (D82) -->
      <h2>{t('cenital.themes')}</h2>
      <Themes />

      <!-- Pequeños pasos: de lo que ves a lo que haces -->
      <h2>{t('steps.cenital.title')}</h2>
      {#if game.activeSteps.length}
        <ul class="rules">
          {#each game.activeSteps as s (s.id)}<li class="panel">→ {s.text}</li>{/each}
        </ul>
      {:else if d.prompts.length}
        <p class="panel lore">{promptText(d.prompts[0])}</p>
      {:else}
        <p class="muted small">{t('steps.no-questions')}</p>
      {/if}
      <a class="btn no-print" href={href({ name: 'steps' })}>{game.activeSteps.length ? t('steps.go') : t('steps.start')}</a>
  </div>

  <div class="tabpanel stack" role="tabpanel" id="panel-lenses" aria-labelledby="tab-lenses" hidden={tab !== 'lenses'}>
      <!-- Cada rama -->
      <h2>{t('cenital.lenses')}</h2>
      <div class="cards">
        {#each active as l}
          {@const p = d.progress[l.id]}
          <a class="panel card" href={href({ name: 'lens', id: l.id })}>
            <Emblem icon={l.icon} color={content.groups.find((g) => g.id === l.group)?.color} glyph={tx(l.name).charAt(0)} state={p.status === 'complete' ? 'done' : 'active'} size={44} />
            <div class="card-body">
            <div class="spread">
              <strong>{tx(l.name)}</strong>
              <span class="badge" class:lit={lit(p.status)}>
                {p.status === 'complete' ? t('status.complete') : p.status === 'provisional' ? t('status.provisional') : pct(p.progress)}
              </span>
            </div>
            {#if lit(p.status)}
              <span class="summary">{summarize(l, d.readings[l.id])}</span>
            {:else}
              <span class="muted small">{t('cenital.lens-pending')}</span>
            {/if}
            </div>
          </a>
        {/each}
      </div>
  </div>

  <div class="tabpanel stack" role="tabpanel" id="panel-profile" aria-labelledby="tab-profile" hidden={tab !== 'profile'}>
      <!-- Perfil común -->
      <h2>{t('cenital.profile')}</h2>
      {#if domains.length}
        <h3>{t('cenital.domains')}</h3>
        <ul class="chips">
          {#each domains as dom}
            <li class="badge lit">
              {itemName('domains', dom.id)}
              {#if dom.where.length}<span class="muted"> · {dom.where.map(dimName).join(', ')}</span>{/if}
            </li>
          {/each}
        </ul>
      {/if}
      {#if topSel('valores', 3).length || topSel('estilo', 2).length}
        <div class="grid2">
          {#if topSel('valores', 3).length}
            <div class="panel"><h3>{dimName('valores')}</h3><p>{topSel('valores', 3).map((k) => itemName('values', k)).join(' · ')}</p></div>
          {/if}
          {#if topSel('estilo', 2).length}
            <div class="panel"><h3>{dimName('estilo')}</h3><p>{topSel('estilo', 2).map((k) => itemName('styles', k)).join(' · ')}</p></div>
          {/if}
        </div>
      {/if}
      <!-- Lo que salió de las preguntas a tu medida (D89): apoyos, palancas y motivos. -->
      {#each ['apoyos', 'palancas', 'frenos', 'planes', 'motivos'] as dim}
        {#if topSel(dim, 3).length}
          <div class="panel"><h3 class="deep-h">{dimName(dim)}</h3><p class="deep-p">{topSel(dim, 3).map((k) => itemName(dim, k)).join(' · ')}</p></div>
        {/if}
      {/each}
      {#each shownScales as g}
        <div class="panel scales">
          <h3>{tx(g.lens.name)}</h3>
          {#each g.dims as dim}
            {@const v = d.profile.scales[dim]}
            <div class="scale">
              <span class="small">{dimName(dim)}</span>
              <div class="bar" role="img" aria-label="{dimName(dim)}: {Math.round(v / 10)} / 10"><span style="width: {v}%"></span></div>
              <span class="small num">{(v / 10).toFixed(1).replace(/\.0$/, '')}</span>
            </div>
          {/each}
        </div>
      {/each}
      {#if !domains.length && !shownScales.length}
        <Say mood="think" size={52}><p>{t('cenital.profile.empty')}</p></Say>
      {/if}
  </div>

  <div class="tabpanel stack" role="tabpanel" id="panel-world" aria-labelledby="tab-world" hidden={tab !== 'world'}>
      <!-- Miradas del mundo -->
      <h2>{t('cenital.modifiers')}</h2>
      <p class="muted small">{t('cenital.modifiers.help')}</p>
      <div class="row no-print" role="group" aria-label={t('cenital.modifiers')}>
        {#each content.modifiers as mod}
          <button class="chip" aria-pressed={activeMods.includes(mod.id)} onclick={() => game.toggleModifier(mod.id)}>
            {tx(mod.name)}
          </button>
        {/each}
      </div>
      {#each content.modifiers.filter((m) => activeMods.includes(m.id)) as mod}
        <div class="panel mirada">
          <div class="spread">
            <strong>{tx(mod.name)}</strong>
            <a class="small no-print" href={href({ name: 'grimoire', id: mod.id })}>{tx(mod.byline)}</a>
          </div>
          <p class="lore">{tx(mod.tagline)}</p>
          {#each d.modifiers[mod.id] ?? [] as r}
            <p>{ruleText(r)}</p>
          {:else}
            <p class="muted small">{t('cenital.modifiers.quiet')}</p>
          {/each}
        </div>
      {/each}
  </div>

  <div class="tabpanel stack" role="tabpanel" id="panel-notes" aria-labelledby="tab-notes" hidden={tab !== 'notes'}>
      {#if told.length}
        <h2>{t('follow.told')}</h2>
        <ul class="rules">
          {#each told as line}<li class="panel told">{line}</li>{/each}
        </ul>
      {/if}
      <!-- Diario -->
      <h2>{t('journal.notes')}</h2>
      {#if notes.length}
        {#each notes as [qid, text]}
          <blockquote class="panel note">
            <span class="muted small">{questionText(ix.questions.get(qid)!)}</span>
            <p class="lore">{text}</p>
          </blockquote>
        {/each}
        <a class="small no-print" href={href({ name: 'journal' })}>{t('cenital.all-notes')}</a>
      {:else}
        <p class="muted small">{t('journal.empty')}</p>
      {/if}
  </div>

  <div class="row no-print">
    <a class="btn" href={href({ name: 'evolution' })}>{t('evolution.title')}</a>
    <button class="primary" onclick={makeCard} disabled={cardBusy || withReading.length === 0}>{t('card.make')}</button>
    <button onclick={() => print()}>{t('cenital.print')}</button>
    <a class="btn ghost" href={href({ name: 'settings' })}>{t('settings.export')}</a>
  </div>
  {#if cardDone}<p class="small" role="status">{cardDone}</p>{/if}
  <p class="muted small no-print">{t('card.private')}</p>
  <p class="muted small">{t('lens.mirror')}</p>
</section>

<style>
  .badge.lit .muted { color: #0b3a34; }
  /* Pestañas como las de un menú de juego: la activa se une al contenido. */
  .tabs {
    display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 4px; margin: 10px 0 0;
    border-bottom: 3px solid var(--tinta);
  }
  .tab {
    position: relative; display: grid; justify-items: center; gap: 3px; min-height: 58px; padding: 8px 2px 6px;
    border: 2px solid var(--tinta); border-bottom: none; border-radius: 12px 12px 0 0;
    background: var(--piedra); color: var(--ceniza); box-shadow: none; font-weight: 600; font-size: 0.78rem;
  }
  .tab:hover { color: var(--pergamino); }
  .tab[aria-selected='true'] {
    background: var(--niebla); color: var(--estrella-viva);
    box-shadow: inset 0 3px 0 var(--estrella); transform: translateY(1px);
  }
  .tab-label { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tab-count {
    position: absolute; top: 4px; right: calc(50% - 26px);
    min-width: 19px; height: 19px; padding: 0 5px; display: grid; place-items: center; border-radius: 99px;
    background: var(--tinta); color: var(--pergamino); font-size: 0.7rem; font-variant-numeric: tabular-nums;
  }
  .tab[aria-selected='true'] .tab-count { background: var(--estrella); color: var(--tinta); }
  @media (min-width: 560px) {
    .tab { display: flex; justify-content: center; gap: 6px; min-height: 48px; font-size: 0.9rem; }
    .tab-count { position: static; }
  }
  .tabpanel[hidden] { display: none; }
  .tabpanel > :global(h2:first-child) { margin-top: 0.6em; }
  @media print { .tabpanel[hidden] { display: grid !important; } }
  /* Hallazgos: cada uno con su sello (puente: coinciden; balanza: tiran hacia lados distintos). */
  .seal {
    display: grid; place-items: center; flex: none;
    width: 42px; height: 42px; border-radius: 50%;
    border: 3px solid var(--tinta);
    box-shadow: 0 3px 0 var(--tinta);
    color: var(--tinta);
  }
  .coincidence .seal { background: var(--estrella); }
  .tension .seal { background: var(--brasa); }
  .head { display: flex; gap: 12px; align-items: center; }

  .head h1 { margin: 0; }
  .head .lore { margin: 0.2em 0 0; }
  .rules { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
  .coincidence, .tension { display: grid; grid-template-columns: auto 1fr; gap: 12px; align-items: center; font-size: 1.02rem; color: var(--pergamino); }
  .finding { display: grid; gap: 6px; }
  .try summary {
    cursor: pointer; display: inline-flex; align-items: center; min-height: 44px; padding: 0 4px; list-style: none;
    color: var(--ambar); font-weight: 700; font-size: 0.92rem;
  }
  .try summary::before { content: '▸'; margin-right: 6px; transition: transform 0.2s; }
  .try[open] summary::before { transform: rotate(90deg); }
  .try summary::-webkit-details-marker { display: none; }
  .try[open] summary { margin-bottom: 6px; }
  .coincidence { box-shadow: inset 4px 0 0 var(--estrella), 0 6px 0 var(--tinta); }
  .tension { box-shadow: inset 4px 0 0 var(--brasa), 0 6px 0 var(--tinta); }
  .mirada { display: grid; gap: 4px; border-color: var(--grieta); border-left: 3px solid var(--escarcha); }
  .mirada strong { font-family: var(--f-titulo); }
  .mirada p { margin: 0.2em 0; }
  .cards { display: grid; gap: 10px; }
  .card { display: grid; grid-template-columns: auto 1fr; gap: 12px; align-items: center; color: inherit; text-decoration: none; }
  .card-body { display: grid; gap: 6px; min-width: 0; }
  .card:hover { background: #241b2e; }
  .card strong { font-family: var(--f-titulo); }
  .summary { font-family: var(--f-lore); font-size: 1.05rem; color: var(--pergamino); }
  .chips { list-style: none; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
  .chips .badge { font-size: 0.85rem; padding: 0.35em 0.8em; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .grid2 h3, .scales h3 { margin-top: 0; }
  .scales { display: grid; gap: 6px; }
  .scale { display: grid; grid-template-columns: 9.5em 1fr 2.2em; gap: 8px; align-items: center; }
  .num { text-align: right; font-variant-numeric: tabular-nums; color: var(--ceniza); }
  .note { margin: 0 0 8px; }
  .asking { box-shadow: inset 4px 0 0 var(--ambar), 0 6px 0 var(--tinta); color: var(--pergamino); }
  .deep-h { margin-top: 0; }
  .told { font-family: var(--f-lore); font-size: 1.08rem; line-height: 1.35; color: var(--pergamino); box-shadow: inset 4px 0 0 var(--estrella), 0 6px 0 var(--tinta); }
  .deep-p { margin: 0; }
  .note .lore { margin: 0.3em 0 0; white-space: pre-wrap; }
  .thread { display: block; margin-top: 4px; font-size: 0.9rem; opacity: 0.85; }
</style>
