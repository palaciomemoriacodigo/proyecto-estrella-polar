<script lang="ts">
  import { game } from '../state/game.svelte';
  import { href } from '../lib/router.svelte';
  import { t, tx, pct } from '../i18n/i18n';
  import { layoutTree } from './treeLayout';
  import Star from './Star.svelte';

  let { openGroup = $bindable<string | undefined>(undefined) }: { openGroup?: string } = $props();

  const content = $derived(game.content!);
  const d = $derived(game.derived!);
  const lay = $derived(layoutTree(content, game.lang, openGroup));
  const lensById = $derived(new Map(content.lenses.map((l) => [l.id, l])));
  const nodeById = $derived(new Map(content.lenses.flatMap((l) => l.nodes.map((n) => [n.id, n] as const))));
  const active = $derived(content.lenses.filter((l) => l.status === 'active'));
  const overall = $derived(active.length ? active.reduce((s, l) => s + d.progress[l.id].progress, 0) / active.length : 0);
  const groupLit = (gid: string) =>
    content.lenses.some((l) => l.group === gid && l.status === 'active' && d.progress[l.id].progress > 0);

  function arc(fraction: number, cx: number, cy: number, r: number): string {
    if (fraction <= 0) return '';
    if (fraction >= 1) fraction = 0.9999;
    const a = 2 * Math.PI * fraction - Math.PI / 2;
    const x = cx + r * Math.cos(a);
    const y = cy + r * Math.sin(a);
    return `M ${cx} ${cy - r} A ${r} ${r} 0 ${fraction > 0.5 ? 1 : 0} 1 ${x} ${y}`;
  }
</script>

<svg viewBox="0 0 {lay.width} {lay.height}" class="tree" role="group" aria-label={t('tree.aria')}>
  <defs>
    <radialGradient id="halo">
      <stop offset="0%" stop-color="#f2c46d" stop-opacity="0.45" />
      <stop offset="100%" stop-color="#f2c46d" stop-opacity="0" />
    </radialGradient>
    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="3" result="b" />
      <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
  </defs>

  <!-- Grietas: estrella -> constelaciones -> ramas -> nodos -->
  {#each lay.groups as g}
    <path
      d="M {lay.star.x} {lay.star.y + 20} C {lay.star.x} {(lay.star.y + g.y) / 2 + 20}, {g.x} {(lay.star.y + g.y) / 2}, {g.x} {g.y - 14}"
      class="crack"
      class:lit={groupLit(g.id)}
    />
    {#each g.lenses as l}
      {@const lp = d.progress[l.id]}
      <path d="M {g.x} {g.y + (lay.folded ? 15 : 14)} L {l.x} {l.y - 18}" class="crack" class:lit={lp.progress > 0} />
      {#each l.nodes as n, j}
        {@const prevY = j === 0 ? l.y + 34 : l.nodes[j - 1].y + 14}
        <line x1={n.x} y1={prevY} x2={n.x} y2={n.y - 14} class="crack" class:lit={d.nodes[n.id]?.lit} />
      {/each}
    {/each}
  {/each}

  <Star x={lay.star.x} y={lay.star.y} level={overall} />

  {#each lay.groups as g}
    {@const group = content.groups.find((x) => x.id === g.id)!}
    {@const ly = g.y - 18 - g.labelRow * 14}
    <g class="hub" class:folded={lay.folded}>
      {#if !lay.folded}
        <circle cx={g.x} cy={g.y} r="7" class="hub-dot" class:lit={groupLit(g.id)} />
        <text x={g.labelX} y={g.y - 16} text-anchor="middle" class="group-name">{tx(group.name)}</text>
      {:else}
        <a
          href="#/"
          onclick={(e) => { e.preventDefault(); openGroup = g.id; }}
          aria-label={tx(group.name)}
          aria-current={g.open ? 'true' : undefined}
        >
          <circle cx={g.x} cy={g.y} r="13" class="hub-dot" class:closed={!g.open} class:lit={g.open && groupLit(g.id)} class:open={g.open} />
          <text x={g.labelX} y={ly} text-anchor="middle" class="group-name" class:current={g.open} aria-hidden="true">{tx(group.name)}</text>
        </a>
        <!-- La inicial va fuera del enlace: su nombre accesible es el de la constelación. -->
        <text x={g.x} y={g.y + 4.5} text-anchor="middle" class="hub-glyph" class:open={g.open} class:dim={g.open && !groupLit(g.id)} aria-hidden="true">{g.glyph}</text>
      {/if}
    </g>

    {#each g.lenses as l}
      {@const lens = lensById.get(l.id)!}
      {@const lp = d.progress[l.id]}
      <a
        href={href(l.sealed ? { name: 'grimoire', id: l.id } : { name: 'lens', id: l.id })}
        aria-label="{tx(lens.name)} · {l.sealed ? t('lens.sealed') : pct(lp.progress)}"
      >
        <g class="lens" class:sealed={l.sealed} class:done={lp.status === 'complete'}>
          <rect x={l.x - 16} y={l.y - 16} width="32" height="32" rx="4" transform="rotate(45 {l.x} {l.y})" />
        </g>
      </a>
      <g class="lens-label" class:sealed={l.sealed} aria-hidden="true">
        <text x={l.x} y={l.y + 5} text-anchor="middle" class="glyph">{l.glyph}</text>
        <text x={l.x} y={l.y + 32} text-anchor="middle" class="pct">{l.sealed ? '✦' : pct(lp.progress)}</text>
      </g>
      {#each l.nodes as n}
        {@const ns = d.nodes[n.id]}
        {@const node = nodeById.get(n.id)!}
        <a href={href({ name: 'lens', id: l.id })} aria-label="{tx(node.name)} · {ns.lit ? t('node.lit') : `${ns.answered}/${ns.total}`}">
          <g class="node" class:lit={ns.lit} class:next={d.next === n.id}>
            {#if n.bridge}<circle cx={n.x} cy={n.y} r="17" class="bridge-ring" />{/if}
            <circle cx={n.x} cy={n.y} r="12" class="node-body" filter={ns.lit ? 'url(#glow)' : undefined} />
            {#if !ns.lit && ns.answered > 0}
              <path d={arc(ns.answered / ns.total, n.x, n.y, 12)} class="node-arc" />
            {/if}
            {#if ns.lit}
              <path d="M {n.x - 5} {n.y} l 3.5 3.5 l 6.5 -7" class="tick" />
            {/if}
          </g>
        </a>
      {/each}
    {/each}
  {/each}
</svg>

<style>
  .tree { width: 100%; height: auto; display: block; max-width: 560px; margin: 0 auto; }
  .crack { fill: none; stroke: var(--grieta); stroke-width: 1.4; transition: stroke 600ms ease; }
  .crack.lit { stroke: var(--estrella); stroke-opacity: 0.75; }
  .hub-dot { fill: var(--piedra); stroke: var(--grieta); stroke-width: 1.5; }
  .hub-dot.lit { fill: var(--estrella); stroke: var(--estrella-viva); }
  .hub-dot.closed { fill: var(--niebla); stroke: var(--escarcha); stroke-dasharray: 3 3; }
  .hub-dot.open { stroke: var(--estrella-viva); stroke-width: 2; }
  .hub-dot.open:not(.lit) { fill: var(--piedra); }
  .hub-glyph { font-family: var(--f-titulo); font-size: 13px; font-weight: 700; fill: var(--escarcha); pointer-events: none; }
  .hub-glyph.open { fill: var(--abismo); }
  .hub-glyph.open.dim { fill: var(--estrella-viva); }
  .folded .group-name { font-size: 10px; }
  .group-name.current { fill: var(--estrella-viva); }
  .group-name { font-family: var(--f-titulo); font-size: 11px; fill: var(--ceniza); letter-spacing: 0.08em; paint-order: stroke; stroke: var(--abismo); stroke-width: 5px; stroke-linejoin: round; }
  .lens rect { fill: var(--niebla); stroke: var(--estrella); stroke-width: 1.4; }
  .lens.done rect { fill: rgba(242, 196, 109, 0.22); }
  .lens.sealed rect { stroke: var(--grieta); stroke-dasharray: 4 3; }
  .lens-label { pointer-events: none; }
  .lens-label .glyph { font-family: var(--f-titulo); font-size: 15px; font-weight: 700; fill: var(--estrella-viva); }
  .lens-label.sealed .glyph { fill: var(--ceniza); }
  .lens-label .pct { font-size: 10px; fill: var(--ceniza); font-variant-numeric: tabular-nums; }
  .node-body { fill: var(--piedra); stroke: var(--grieta); stroke-width: 1.5; transition: fill 500ms ease; }
  .node.lit .node-body { fill: var(--estrella); stroke: var(--estrella-viva); }
  .node-arc { fill: none; stroke: var(--estrella); stroke-width: 3; stroke-linecap: round; }
  .bridge-ring { fill: none; stroke: var(--escarcha); stroke-width: 1.2; stroke-dasharray: 3 3; }
  .tick { fill: none; stroke: #23180a; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
  .node.next .node-body { stroke: var(--estrella-viva); stroke-width: 2; animation: pulse 1.8s ease-in-out infinite; }
  a { cursor: pointer; }
  a:focus-visible { outline: none; }
  a:focus-visible .node-body, a:focus-visible rect, a:focus-visible .hub-dot { stroke: var(--estrella-viva); stroke-width: 3; }
</style>
