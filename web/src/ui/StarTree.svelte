<script lang="ts">
  import { game } from '../state/game.svelte';
  import { href } from '../lib/router.svelte';
  import { t, tx, pct } from '../i18n/i18n';
  import { layoutTree } from './treeLayout';
  import Star from './Star.svelte';
  import { ICONS, hasIcon } from './icons';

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
  // Engaste octogonal de cada rama.
  function octagon(cx: number, cy: number, r: number): string {
    return Array.from({ length: 8 }, (_, i) => {
      const a = (Math.PI / 4) * i + Math.PI / 8;
      return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
    }).join(' ');
  }
  const G = 11; // medio lado de la gema de cada nodo
  const gem = (x: number, y: number) => `${x},${y - G} ${x + G},${y} ${x},${y + G} ${x - G},${y}`;
</script>

<svg viewBox="0 0 {lay.width} {lay.height}" class="tree" role="group" aria-label={t('tree.aria')}>
  <defs>
    <radialGradient id="halo">
      <stop offset="0%" stop-color="#f2c46d" stop-opacity="0.5" />
      <stop offset="100%" stop-color="#f2c46d" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="socket" cx="50%" cy="35%" r="70%">
      <stop offset="0%" stop-color="#2a3150" />
      <stop offset="100%" stop-color="#090b15" />
    </radialGradient>
    <radialGradient id="socket-done" cx="50%" cy="35%" r="70%">
      <stop offset="0%" stop-color="#ffeab8" />
      <stop offset="55%" stop-color="#e3a54c" />
      <stop offset="100%" stop-color="#7a4612" />
    </radialGradient>
    <linearGradient id="gem-lit" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fff2cc" />
      <stop offset="50%" stop-color="#f6b75a" />
      <stop offset="100%" stop-color="#c4561f" />
    </linearGradient>
    <linearGradient id="gem-fill" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stop-color="#ff8a4c" stop-opacity="0.85" />
      <stop offset="100%" stop-color="#f0c068" stop-opacity="0.85" />
    </linearGradient>
    <filter id="glow" x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur stdDeviation="3" result="b" />
      <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <filter id="soft" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="1.6" result="b" />
      <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    {#each lay.groups as g}
      {#each g.lenses as l}
        {#each l.nodes as n}
          <clipPath id="clip-{n.id.replace(/\./g, '-')}"><polygon points={gem(n.x, n.y)} /></clipPath>
        {/each}
      {/each}
    {/each}
  </defs>

  <!-- Hilos de luz: estrella -> constelaciones -> ramas -> nodos -->
  {#each lay.groups as g}
    <path
      d="M {lay.star.x} {lay.star.y + 20} C {lay.star.x} {(lay.star.y + g.y) / 2 + 20}, {g.x} {(lay.star.y + g.y) / 2}, {g.x} {g.y - 14}"
      class="crack"
      class:lit={groupLit(g.id)}
      filter={groupLit(g.id) ? 'url(#soft)' : undefined}
    />
    {#each g.lenses as l}
      {@const lp = d.progress[l.id]}
      <path d="M {g.x} {g.y + (lay.folded ? 15 : 14)} L {l.x} {l.y - 24}" class="crack" class:lit={lp.progress > 0} filter={lp.progress > 0 ? 'url(#soft)' : undefined} />
      {#each l.nodes as n, j}
        {@const prevY = j === 0 ? l.y + 42 : l.nodes[j - 1].y + G + 2}
        <line
          x1={n.x}
          y1={prevY}
          x2={n.x}
          y2={n.y - G - 2}
          class="crack"
          class:lit={d.nodes[n.id]?.lit}
          class:path-next={d.next === n.id}
          filter={d.nodes[n.id]?.lit ? 'url(#soft)' : undefined}
        />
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
      {@const done = lp.status === 'complete'}
      <a
        href={href(l.sealed ? { name: 'grimoire', id: l.id } : { name: 'lens', id: l.id })}
        aria-label="{tx(lens.name)} · {l.sealed ? t('lens.sealed') : pct(lp.progress)}"
      >
        <g class="lens" class:sealed={l.sealed} class:done>
          <circle cx={l.x} cy={l.y} r="23" class="ring-track" />
          {#if !l.sealed && lp.progress > 0}
            <path d={arc(lp.progress, l.x, l.y, 23)} class="ring-fill" filter="url(#soft)" />
          {/if}
          <polygon points={octagon(l.x, l.y, 18)} class="socket" />
        </g>
      </a>
      <g class="lens-label" class:sealed={l.sealed} class:done aria-hidden="true">
        {#if hasIcon(l.icon)}
          <path d={ICONS[l.icon]} class="lens-icon" transform="translate({l.x - 10.5} {l.y - 10.5}) scale(0.875)" />
        {:else}
          <text x={l.x} y={l.y + 5} text-anchor="middle" class="glyph">{l.glyph}</text>
        {/if}
        <text x={l.x} y={l.y + 38} text-anchor="middle" class="pct">{l.sealed ? '✦' : pct(lp.progress)}</text>
      </g>
      {#each l.nodes as n}
        {@const ns = d.nodes[n.id]}
        {@const node = nodeById.get(n.id)!}
        {@const frac = ns.lit ? 1 : ns.answered / ns.total}
        <a href={href({ name: 'lens', id: l.id })} aria-label="{tx(node.name)} · {ns.lit ? t('node.lit') : `${ns.answered}/${ns.total}`}">
          <g class="node" class:lit={ns.lit} class:next={d.next === n.id}>
            {#if n.bridge}<polygon points={gem(n.x, n.y).split(' ').map((p) => { const [px, py] = p.split(',').map(Number); return `${n.x + (px - n.x) * 1.45},${n.y + (py - n.y) * 1.45}`; }).join(' ')} class="bridge-ring" />{/if}
            <polygon points={gem(n.x, n.y)} class="gem-body" />
            {#if !ns.lit && frac > 0}
              <rect x={n.x - G} y={n.y + G - 2 * G * frac} width={2 * G} height={2 * G * frac} class="gem-level" clip-path="url(#clip-{n.id.replace(/\./g, '-')})" />
            {/if}
            {#if ns.lit}
              <polygon points={gem(n.x, n.y)} class="gem-lit" filter="url(#glow)" />
              <path d="M {n.x - 4.5} {n.y} l 3 3 l 6 -6.5" class="tick" />
            {/if}
          </g>
        </a>
      {/each}
    {/each}
  {/each}
</svg>

<style>
  .tree { width: 100%; height: auto; display: block; max-width: 560px; margin: 0 auto; }
  .crack { fill: none; stroke: #3a4060; stroke-width: 1.3; stroke-dasharray: 2 4; transition: stroke 600ms ease; }
  .crack.lit { stroke: var(--estrella); stroke-opacity: 0.9; stroke-dasharray: none; stroke-width: 1.6; }
  .crack.path-next { stroke: var(--estrella-viva); stroke-dasharray: 3 5; animation: flow 1.2s linear infinite; }
  @keyframes flow { to { stroke-dashoffset: -16; } }
  .hub-dot { fill: #0d1020; stroke: #3a4060; stroke-width: 1.5; }
  .hub-dot.lit { fill: var(--estrella); stroke: var(--estrella-viva); filter: drop-shadow(0 0 6px rgba(240, 192, 104, 0.8)); }
  .hub-dot.closed { fill: #0d1020; stroke: var(--escarcha); stroke-dasharray: 3 3; }
  .hub-dot.open { stroke: var(--estrella-viva); stroke-width: 2; }
  .hub-dot.open:not(.lit) { fill: #1a1f33; }
  .hub-glyph { font-family: var(--f-titulo); font-size: 13px; font-weight: 700; fill: var(--escarcha); pointer-events: none; }
  .hub-glyph.open { fill: #1e1305; }
  .hub-glyph.open.dim { fill: var(--estrella-viva); }
  .folded .group-name { font-size: 10px; }
  .group-name.current { fill: var(--estrella-viva); }
  .group-name { font-family: var(--f-titulo); font-size: 11px; fill: var(--ceniza); letter-spacing: 0.08em; paint-order: stroke; stroke: var(--abismo); stroke-width: 5px; stroke-linejoin: round; }
  .ring-track { fill: none; stroke: rgba(240, 192, 104, 0.14); stroke-width: 3; }
  .ring-fill { fill: none; stroke: var(--estrella); stroke-width: 3; stroke-linecap: round; }
  .socket { fill: url(#socket); stroke: var(--estrella); stroke-width: 1.3; stroke-opacity: 0.85; }
  .lens.done .socket { fill: url(#socket-done); stroke: #fff0c8; filter: drop-shadow(0 0 10px rgba(255, 190, 100, 0.7)); }
  .lens.sealed .socket { stroke: #3a4060; stroke-dasharray: 3 3; fill: #0a0c16; }
  .lens.sealed .ring-track { stroke-dasharray: 2 4; }
  .lens-label { pointer-events: none; }
  .lens-icon { fill: none; stroke: var(--estrella-viva); stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
  .lens-label.done .lens-icon { stroke: #2a1806; }
  .lens-label.sealed .lens-icon { stroke: var(--ceniza); }
  .lens-label .glyph { font-family: var(--f-titulo); font-size: 15px; font-weight: 700; fill: var(--estrella-viva); }
  .lens-label.done .glyph { fill: #2a1806; }
  .lens-label.sealed .glyph { fill: var(--ceniza); }
  .lens-label .pct { font-size: 10px; fill: var(--ceniza); font-variant-numeric: tabular-nums; paint-order: stroke; stroke: var(--abismo); stroke-width: 4px; }
  .gem-body { fill: #0b0e1b; stroke: #4a5070; stroke-width: 1.3; transition: fill 500ms ease; }
  .gem-level { fill: url(#gem-fill); }
  .gem-lit { fill: url(#gem-lit); stroke: #fff0c8; stroke-width: 1.2; }
  .bridge-ring { fill: none; stroke: var(--escarcha); stroke-width: 1.1; stroke-dasharray: 2 3; }
  .tick { fill: none; stroke: #2a1406; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
  .node.next .gem-body { stroke: var(--estrella-viva); stroke-width: 2; animation: pulse 1.8s ease-in-out infinite; }
  a { cursor: pointer; }
  a:focus-visible { outline: none; }
  a:focus-visible .gem-body, a:focus-visible .socket, a:focus-visible .hub-dot { stroke: #fff; stroke-width: 3; }
</style>
