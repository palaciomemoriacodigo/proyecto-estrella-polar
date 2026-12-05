<script lang="ts">
  // El mapa y su cuaderno de ruta. En el móvil, el cuaderno va debajo del mapa;
  // en pantallas anchas, al lado y fijo, para no dejar media pantalla vacía (D60).
  import Emblem from '../ui/Emblem.svelte';
  import Say from '../ui/Say.svelte';
  import { game } from '../state/game.svelte';
  import { href } from '../lib/router.svelte';
  import { t, tx, pct } from '../i18n/i18n';
  import { calm } from '../lib/motion';
  import WorldMap from '../ui/WorldMap.svelte';
  import { findingIdeas, shownIdeas } from '../ui/ideas';
  import { learned } from '../ui/adaptive';
  import { welcomeBack } from '../lib/adapt';
  import { indexOf, nextNode } from '../engine/engine';

  const content = $derived(game.content!);
  const d = $derived(game.derived!);
  const statusKey = (s: string) =>
    s === 'complete' ? t('status.complete') : s === 'provisional' ? t('status.provisional') : s === 'sealed' ? t('lens.sealed') : t('status.open');

  const groups = $derived([...content.groups].sort((a, b) => a.order - b.order));
  const active = $derived(content.lenses.filter((l) => l.status === 'active'));
  const overall = $derived(active.length ? active.reduce((s, l) => s + d.progress[l.id].progress, 0) / active.length : 0);
  const nodesOf = (gid: string) => active.filter((l) => l.group === gid).flatMap((l) => l.nodes.map((n) => n.id));
  const litOf = (ids: string[]) => ids.filter((id) => d.nodes[id]?.lit).length;
  const allNodes = $derived(active.flatMap((l) => l.nodes.map((n) => n.id)));
  // Región y rama del siguiente nodo: «estás aquí».
  const nextLens = $derived(d.next ? active.find((l) => l.nodes.some((n) => n.id === d.next)) : undefined);
  const hereGroup = $derived(nextLens ? content.groups.find((g) => g.id === nextLens.group) : undefined);
  // Adónde lleva «Continuar el viaje»: la rama y, si se llama distinto, el nodo (D86).
  const nextStop = $derived.by(() => {
    const node = nextLens?.nodes.find((n) => n.id === d.next);
    if (!nextLens || !node) return '';
    return tx(node.name) === tx(nextLens.name) ? tx(nextLens.name) : `${tx(nextLens.name)} · ${tx(node.name)}`;
  });
  // El cuaderno de ruta pliega las regiones (D86): en pantallas estrechas solo se abre la tuya.
  const wide = typeof matchMedia === 'function' && matchMedia('(min-width: 980px)').matches;
  let folded = $state<Record<string, boolean>>({});
  const isOpen = (gid: string) => !(folded[gid] ?? (!wide && gid !== hereGroup?.id));

  // Rumbo (D76): el viaje sigue el camino, pero hay un atajo a la constelación elegida
  // mientras le quede algo y el búho no esté ya en ella. Lleva a su primera rama pendiente.
  const focusGroup = $derived(content.groups.find((g) => g.id === game.state!.settings.focus));
  const shortcut = $derived.by(() => {
    if (!focusGroup || nextLens?.group === focusGroup.id) return undefined;
    const ix = indexOf(content);
    return ix.path.find((l) => l.group === focusGroup.id && nextNode(ix, game.state!, l.id) !== null);
  });

  // De vuelta tras unos días (D88): cuántos, y lo último que encendiste.
  const back = $derived.by(() => {
    const u = learned();
    const w = u ? welcomeBack(u, d) : null;
    if (!w) return null;
    const lens = w.node ? active.find((l) => l.nodes.some((n) => n.id === w.node)) : undefined;
    const node = lens?.nodes.find((n) => n.id === w.node);
    return { days: w.days, node: node ? tx(node.name) : '', lens: lens ? tx(lens.name) : '' };
  });
  const ideaCount = $derived(shownIdeas().length + findingIdeas().length);
  // Un paso en marcha desde hace una semana o más: el búho pregunta cómo va (D69).
  const stale = $derived.by(() => {
    const now = Date.now();
    const old = game.activeSteps
      .map((s) => ({ s, days: Math.floor((now - Date.parse(s.created)) / 86400000) }))
      .filter((x) => Number.isFinite(x.days) && x.days >= 7)
      .sort((a, b) => b.days - a.days);
    return old[0];
  });
  const short = (txt: string) => (txt.length > 70 ? `${txt.slice(0, 68).trimEnd()}…` : txt);

  function goTo(gid: string) {
    document.getElementById(`map-${gid}`)?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
  }
</script>

<section class="layout">
  <h1 class="sr-only">{t('tree.title')}</h1>
  <div class="map-col">
    <WorldMap />
  </div>

  <aside class="side stack" aria-label={t('tree.journey')}>
    <div class="panel journey" style:--p={overall}>
      <svg class="peak" viewBox="0 0 64 48" aria-hidden="true" focusable="false">
        <defs>
          <clipPath id="tree-peak"><path d="M2 46 L 24 10 L 32 20 L 40 6 L 62 46 Z" /></clipPath>
        </defs>
        <path class="rock" d="M2 46 L 24 10 L 32 20 L 40 6 L 62 46 Z" />
        <!-- La montaña se llena desde abajo según el avance hacia la cumbre. -->
        <rect class="fill" clip-path="url(#tree-peak)" x="0" y={46 - 40 * overall} width="64" height={40 * overall + 2} />
        <path class="edge" d="M2 46 L 24 10 L 32 20 L 40 6 L 62 46 Z" />
        <path class="flag" d="M40 6 V -6 L 50 -2 L 40 2" />
      </svg>
      <div>
        <p class="kicker">{t('tree.journey')}</p>
        <p class="big">{pct(overall)} <span class="small muted">{t('map.summit')}</span></p>
        <p class="small muted">{t('tree.lit', { n: litOf(allNodes), total: allNodes.length })}</p>
      </div>
    </div>

    {#if back}
      <Say mood="happy" size={44}>
        <p>{back.node ? t('tree.back', { n: back.days, node: back.node, lens: back.lens }) : t('tree.back.plain', { n: back.days })}</p>
      </Say>
    {/if}
    {#if d.next && hereGroup}
      <Say size={48}>
        <p class="here" style:--c={hereGroup.color}>{t('tree.here', { region: tx(hereGroup.name), branch: tx(nextLens!.name) })}</p>
        {#if hereGroup.guide}<p class="guide-line">{tx(hereGroup.guide)}</p>{/if}
      </Say>
      <a class="btn primary go side-cta" href={href({ name: 'travel' })}><span>{t('tree.continue')}</span>{#if nextStop}<span class="to">{nextStop}</span>{/if}</a>
    {:else if !d.next}
      <!-- Fin del viaje (D75): el mapa está entero; lo siguiente es caminarlo. -->
      <Say mood="happy" size={48}>
        <p>{t('tree.all-lit')}</p>
        <p class="guide-line">{t('tree.done.next')}</p>
      </Say>
      {#if ideaCount}<a class="btn primary side-cta" href={href({ name: 'plan' })}>{t('tree.done.plan')}</a>{/if}
      {#if !game.state!.snapshots.length}
        <p class="small muted">{t('tree.done.snapshot')} <a href={href({ name: 'evolution' })}>{t('evolution.title')}</a></p>
      {/if}
    {/if}

    {#if stale}
      <Say mood="think" size={44}>
        <p>{t('plan.checkin', { step: short(stale.s.text), n: stale.days })}</p>
        <a class="small" href={href({ name: 'steps' })}>{t('steps.go')}</a>
      </Say>
    {/if}

    {#if focusGroup}
      <p class="muted small">
        {t('tree.focus', { group: tx(focusGroup.name) })} · <a href={href({ name: 'settings' })}>{t('tree.focus.change')}</a>
      </p>
      {#if shortcut}
        <a class="btn shortcut" style:--c={focusGroup.color} href={href({ name: 'climb', id: shortcut.id })}>{t('tree.focus.go', { group: tx(focusGroup.name) })}</a>
      {/if}
    {/if}
    <div class="row">
      {#if ideaCount && d.next}<a class="btn plan-btn" href={href({ name: 'plan' })}>{t('tree.plan', { n: ideaCount })}</a>{/if}
      <a class="btn ghost" href={href({ name: 'cenital' })}>{t('tree.cenital')}</a>
      {#if game.activeSteps.length}
        <a class="btn ghost" href={href({ name: 'steps' })}>{t('steps.tree', { n: game.activeSteps.length })}</a>
      {/if}
    </div>

    {#each groups as g (g.id)}
      {@const ids = nodesOf(g.id)}
      <div class="region" style:--c={g.color}>
        <div class="region-head">
          <h2>
            <button class="fold" aria-expanded={isOpen(g.id)} aria-controls="region-{g.id}" onclick={() => (folded[g.id] = isOpen(g.id))}>
              <svg class="chev" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false"><path d="M4 2 l4 4 l-4 4" /></svg>
              {tx(g.name)}
            </button>
          </h2>
          {#if ids.length}<span class="count small">{litOf(ids)}/{ids.length}</span>{/if}
          <button class="ghost locate" onclick={() => goTo(g.id)} aria-label={t('tree.locate', { region: tx(g.name) })}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10Z" /><circle cx="12" cy="11" r="2.2" /></svg>
          </button>
        </div>
        <div class="fold-body" id="region-{g.id}" hidden={!isOpen(g.id)}>
        {#if g.description}<p class="muted small desc">{tx(g.description)}</p>{/if}
        <ul class="lenses">
          {#each content.lenses.filter((l) => l.group === g.id) as l (l.id)}
            {@const p = d.progress[l.id]}
            <li>
              <a class="lens" class:sealed={l.status === 'sealed'} class:now={nextLens?.id === l.id} href={href(l.status === 'sealed' ? { name: 'grimoire', id: l.id } : { name: 'lens', id: l.id })}>
                <Emblem icon={l.icon} color={g.color} glyph={tx(l.name).charAt(0)} state={l.status === 'sealed' ? 'sealed' : p.status === 'complete' ? 'done' : 'active'} size={40} />
                <span class="lens-body">
                  <span class="spread">
                    <strong>{tx(l.name)}</strong>
                    <span class="badge" class:lit={p.status === 'complete' || p.status === 'provisional'}>{statusKey(p.status)}</span>
                  </span>
                  <span class="muted small byline">{tx(l.byline)}</span>
                  {#if l.status === 'active'}
                    <span class="bar" aria-hidden="true"><span style="width: {p.progress * 100}%"></span></span>
                    <span class="sr-only">{pct(p.progress)}</span>
                  {/if}
                </span>
              </a>
            </li>
          {/each}
        </ul>
        </div>
      </div>
    {/each}
  </aside>
  {#if d.next}
    <div class="cta">
      {#if back}<p class="back-pill">{back.node ? t('tree.back.short', { n: back.days, node: back.node }) : t('tree.back.plain', { n: back.days })}</p>{/if}
      <a class="btn primary go" href={href({ name: 'travel' })}><span>{t('tree.continue')}</span>{#if nextStop}<span class="to">{nextStop}</span>{/if}</a>
    </div>
  {:else if ideaCount}
    <div class="cta"><a class="btn primary" href={href({ name: 'plan' })}>{t('tree.done.plan')}</a></div>
  {/if}
</section>

<style>
  .layout { display: grid; gap: 22px; }
  .map-col { min-width: 0; }
  /* El botón de seguir viaja con el mapa mientras se recorre (móvil). */
  .cta { position: sticky; bottom: calc(var(--tabbar) + 14px); z-index: 5; display: flex; flex-direction: column; align-items: center; gap: 6px; pointer-events: none; }
  .back-pill {
    margin: 0; max-width: 100%; padding: 4px 12px; border-radius: 99px; font-size: 0.8rem; text-align: center;
    background: var(--abismo); color: var(--pergamino); border: 2px solid var(--tinta); box-shadow: inset 0 0 0 1px rgba(239, 230, 216, 0.14);
  }
  .cta a { pointer-events: auto; min-width: 220px; }
  .side-cta { display: none; }
  /* El botón dice adónde lleva: «Continuar el viaje» y, debajo, la rama y el nodo. */
  .go { flex-direction: column; gap: 1px; line-height: 1.15; padding-top: 0.5em; padding-bottom: 0.5em; }
  .go .to { font-family: var(--f-ui); font-size: 0.78rem; font-weight: 600; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .plan-btn { border-color: var(--ambar); color: var(--ambar); }
  .shortcut { align-self: flex-start; border-color: var(--c); color: var(--c); }

  .journey { display: grid; grid-template-columns: auto 1fr; gap: 14px; align-items: center; }
  .journey p { margin: 0; }
  .peak { width: 72px; height: 60px; overflow: visible; }
  .rock { fill: var(--piedra); }
  .fill { fill: var(--estrella); opacity: 0.85; }
  .edge { fill: none; stroke: var(--tinta); stroke-width: 3; stroke-linejoin: round; }
  .flag { fill: var(--carmin); stroke: var(--tinta); stroke-width: 2; stroke-linejoin: round; }
  .kicker { font-family: var(--f-titulo); font-weight: 700; color: var(--ceniza); }
  .big { font-family: var(--f-titulo); font-weight: 800; font-size: 2rem; line-height: 1.1; color: var(--pergamino); }
  .big .small { font-family: var(--f-ui); font-weight: 400; font-size: 0.85rem; }
  .here { margin: 0 0 6px; font-weight: 700; }
  .here::before { content: ''; display: inline-block; width: 10px; height: 10px; margin-right: 6px; border-radius: 50%; background: var(--c); border: 2px solid var(--tinta); }
  .guide-line { margin: 0; font-family: var(--f-lore); font-size: 1.05rem; }

  .region { display: grid; gap: 8px; }
  .region-head { display: flex; align-items: center; gap: 10px; border-bottom: 3px solid var(--c); padding-bottom: 4px; }
  .region-head h2 { margin: 0; flex: 1; }
  .region-head h2::after { display: none; }
  .fold { all: unset; box-sizing: border-box; display: flex; align-items: center; gap: 8px; width: 100%; min-height: 44px; cursor: pointer; }
  .fold:focus-visible { outline: 3px solid var(--estrella); outline-offset: 2px; border-radius: 6px; }
  .chev { flex: none; transition: transform 0.2s; }
  .chev path { fill: none; stroke: var(--c); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
  .fold[aria-expanded='true'] .chev { transform: rotate(90deg); }
  .fold-body { display: grid; gap: 8px; }
  .fold-body[hidden] { display: none; }
  @media (prefers-reduced-motion: reduce) { .chev { transition: none; } }
  .count { font-variant-numeric: tabular-nums; color: var(--ceniza); }
  .locate { min-width: 44px; min-height: 44px; padding: 0; display: grid; place-items: center; }
  .locate path, .locate circle { fill: none; stroke: var(--c); stroke-width: 2; }
  .desc { margin: 0; }
  .lenses { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
  .lens {
    display: grid; grid-template-columns: auto 1fr; gap: 12px; align-items: center; color: inherit; text-decoration: none;
    padding: 10px 12px; border-radius: 12px; background: var(--niebla); border: 2px solid var(--tinta);
    box-shadow: inset 0 0 0 1.5px rgba(239, 230, 216, 0.08), 0 4px 0 var(--tinta);
  }
  .lens:hover { background: #241b2e; }
  .lens.now { box-shadow: inset 0 0 0 2px var(--c), 0 4px 0 var(--tinta); }
  .lens-body { display: grid; gap: 5px; min-width: 0; }
  .lens strong { font-family: var(--f-titulo); }
  .byline { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .lens.sealed { opacity: 0.7; border-style: dashed; }

  /* Pantallas anchas: mapa a la izquierda y cuaderno de ruta fijo a la derecha. */
  @media (min-width: 980px) {
    .layout { grid-template-columns: minmax(0, 540px) minmax(320px, 1fr); gap: 36px; align-items: start; }
    .map-col :global(.world) { max-width: 540px; }
    .cta { display: none; }
    .side-cta { display: inline-flex; justify-content: center; }
    .side {
      position: sticky; top: 92px; max-height: calc(100vh - 110px); overflow-y: auto;
      padding: 4px 6px 24px 2px; scrollbar-width: thin; scrollbar-color: var(--grieta) transparent;
    }
  }
</style>
