<script lang="ts">
  import { game } from '../state/game.svelte';
  import { href } from '../lib/router.svelte';
  import { t, tx, pct } from '../i18n/i18n';
  import { decorations, grounds, layoutTree } from './treeLayout';
  import { ICONS, hasIcon } from './icons';

  let { openGroup = $bindable<string | undefined>(undefined) }: { openGroup?: string } = $props();

  const content = $derived(game.content!);
  const d = $derived(game.derived!);
  const lay = $derived(layoutTree(content, game.lang, openGroup));
  const lensById = $derived(new Map(content.lenses.map((l) => [l.id, l])));
  const nodeById = $derived(new Map(content.lenses.flatMap((l) => l.nodes.map((n) => [n.id, n] as const))));
  const active = $derived(content.lenses.filter((l) => l.status === 'active'));
  const overall = $derived(active.length ? active.reduce((s, l) => s + d.progress[l.id].progress, 0) / active.length : 0);
  const cx = $derived(lay.star.x);
  const lands = $derived(grounds(lay));
  const decos = $derived(decorations(lay, (gid) => content.groups.find((g) => g.id === gid)?.biome));
  const decoColor = (x: number) => groupColor(lay.groups.find((g) => g.open && x >= g.x0 && x <= g.x1)?.id ?? '');
  const groupColor = (gid: string) => content.groups.find((g) => g.id === gid)?.color ?? 'var(--estrella)';
  const lensColor = (lid: string) => groupColor(lensById.get(lid)?.group ?? '');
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
  const R = 11; // radio de cada nodo del mapa
</script>

<svg viewBox="0 0 {lay.width} {lay.height}" class="tree" role="group" aria-label={t('tree.aria')}>
  <defs>
    <!-- Trazo a mano: desplaza un poco cada línea para que parezca dibujada con tinta. -->
    <filter id="ink" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G" />
    </filter>
    <!-- Borde irregular para el suelo de las regiones, como una mancha de acuarela. -->
    <filter id="rough" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="2" seed="3" result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G" />
    </filter>
    {#each lay.groups as g}
      {#each g.lenses as l}
        {#each l.nodes as n}
          <clipPath id="clip-{n.id.replace(/\./g, '-')}"><circle cx={n.x} cy={n.y} r={R - 1.5} /></clipPath>
        {/each}
      {/each}
    {/each}
  </defs>

  <!-- Paisaje (decoración pura): sierra tras la cumbre, suelo de la región abierta y su bioma. -->
  <g aria-hidden="true" class="scenery">
    <path
      class="range"
      d="M {cx - 150} 112 L {cx - 92} 70 L {cx - 66} 90 L {cx - 34} 52 L {cx} 24 L {cx + 34} 54 L {cx + 62} 88 L {cx + 96} 64 L {cx + 152} 112 Z"
      filter="url(#ink)"
    />
    <path class="snow" d="M {cx - 101} 77 L {cx - 92} 70 L {cx - 83} 77 L {cx - 88} 75 L {cx - 92} 80 L {cx - 96} 75 Z" />
    <path class="snow" d="M {cx + 87} 71 L {cx + 96} 64 L {cx + 105} 71 L {cx + 100} 69 L {cx + 96} 74 L {cx + 92} 69 Z" />
    {#each lands as g (g.id)}
      <rect x={g.x} y={g.y} width={g.w} height={g.h} rx="30" class="land" style:--c={groupColor(g.id)} filter="url(#rough)" />
    {/each}
    {#each decos as dc}
      <g transform="translate({dc.x} {dc.y}) scale({dc.flip ? -dc.scale : dc.scale} {dc.scale})" class="deco {dc.kind}" style:--c={decoColor(dc.x)}>
        {#if dc.kind === 'bosque' && dc.variant === 0}
          <path class="fillc" d="M0 -20 L-7 -9 L-4 -9 L-10 1 L10 1 L4 -9 L7 -9 Z" /><path class="stem" d="M0 1 V6" />
        {:else if dc.kind === 'bosque'}
          <path class="fillc" d="M-10 2 C -13 -4, -8 -10, -3 -8 C -2 -14, 6 -14, 7 -8 C 12 -9, 14 -2, 10 2 Z" />
        {:else if dc.kind === 'lagos' && dc.variant === 0}
          <ellipse class="water" cx="0" cy="0" rx="13" ry="5" /><path class="shine" d="M-7 -0.5 h7 M3 1 h3" />
        {:else if dc.kind === 'lagos'}
          <path class="reed" d="M-4 2 Q -6 -6 -9 -12 M0 2 V-15 M4 2 Q 6 -5 10 -10" /><ellipse class="cattail" cx="0" cy="-13" rx="1.8" ry="3.6" />
        {:else if dc.kind === 'cristales' && dc.variant === 0}
          <path class="fillc" d="M-7 2 L-9 -7 L-5 -14 L-2 -5 Z" /><path class="fillc" d="M-2 2 L0 -19 L6 -8 L4 2 Z" /><path class="fillc" d="M4 2 L8 -6 L10 2 Z" />
        {:else if dc.kind === 'cristales'}
          <path class="rock" d="M-10 2 L-8 -6 L-2 -9 L6 -7 L10 2 Z" /><path class="crack" d="M-2 -9 L0 -3 L4 -2" />
        {:else if dc.kind === 'senales' && dc.variant === 0}
          <path class="pole" d="M0 5 V-17" /><path class="fillc" d="M-1 -16 H8 L11 -13 L8 -10 H-1 Z" /><path class="fillc" d="M1 -8 H-8 L-11 -5 L-8 -2 H1 Z" />
        {:else if dc.kind === 'senales'}
          <ellipse class="rock" cx="0" cy="0" rx="9" ry="3.5" /><ellipse class="rock" cx="0.5" cy="-6" rx="6.5" ry="3" /><ellipse class="rock" cx="0" cy="-11" rx="4" ry="2.5" />
        {:else if dc.variant === 0}
          <path class="stem" d="M0 4 V-7 M0 -1 q-5 -1 -6 -5" />
          {#each [0, 1, 2, 3, 4] as k}
            <circle class="fillc" cx={Math.cos((k * 2 * Math.PI) / 5) * 3.4} cy={-10 + Math.sin((k * 2 * Math.PI) / 5) * 3.4} r="2.6" />
          {/each}
          <circle class="pistil" cx="0" cy="-10" r="1.8" />
        {:else}
          <path class="reed" d="M-6 2 Q -5 -4 -9 -8 M-1 2 Q 0 -6 -2 -11 M4 2 Q 4 -4 8 -7" />
        {/if}
      </g>
    {/each}
  </g>

  <!-- Caminos del mapa: destino -> regiones -> ramas -> nodos -->
  <g filter="url(#ink)">
    {#each lay.groups as g}
      <path
        d="M {lay.star.x} {lay.star.y + 26} C {lay.star.x} {(lay.star.y + g.y) / 2 + 20}, {g.x} {(lay.star.y + g.y) / 2}, {g.x} {g.y - 16}"
        class="trail"
        class:lit={groupLit(g.id)}
        style:--c={groupColor(g.id)}
      />
      {#each g.lenses as l}
        {@const lp = d.progress[l.id]}
        <path d="M {g.x} {g.y + 16} L {l.x} {l.y - 26}" class="trail" class:lit={lp.progress > 0} style:--c={lensColor(l.id)} />
        {#each l.nodes as n, j}
          {@const prevY = j === 0 ? l.y + 44 : l.nodes[j - 1].y + R + 3}
          <line
            x1={n.x}
            y1={prevY}
            x2={n.x}
            y2={n.y - R - 3}
            class="trail"
            class:lit={d.nodes[n.id]?.lit}
            class:path-next={d.next === n.id}
            style:--c={lensColor(l.id)}
          />
        {/each}
      {/each}
    {/each}
  </g>

  <!-- Destino: la cumbre, que se va coloreando con el progreso total. -->
  <g class="summit" aria-hidden="true">
    <circle cx={lay.star.x} cy={lay.star.y} r="27" class="summit-body" filter="url(#ink)" />
    {#if overall > 0}<path d={arc(overall, lay.star.x, lay.star.y, 27)} class="summit-arc" />{/if}
    <g transform="translate({lay.star.x - 14} {lay.star.y - 15}) scale(1.17)"><path d={ICONS.cumbre} class="summit-icon" /></g>
  </g>

  {#each lay.groups as g}
    {@const group = content.groups.find((x) => x.id === g.id)!}
    {@const ly = g.y - 22 - g.labelRow * 15}
    <g class="hub" class:folded={lay.folded} style:--c={groupColor(g.id)}>
      {#if !lay.folded}
        <circle cx={g.x} cy={g.y} r="9" class="hub-dot" class:lit={groupLit(g.id)} />
        <text x={g.labelX} y={g.y - 18} text-anchor="middle" class="group-name">{tx(group.name)}</text>
      {:else}
        <a
          href="#/"
          onclick={(e) => { e.preventDefault(); openGroup = g.id; }}
          aria-label={tx(group.name)}
          aria-current={g.open ? 'true' : undefined}
        >
          <circle cx={g.x} cy={g.y} r="15" class="hub-dot" class:closed={!g.open} class:open={g.open} />
          <text x={g.labelX} y={ly} text-anchor="middle" class="group-name" class:current={g.open} aria-hidden="true">{tx(group.name)}</text>
        </a>
        <!-- La inicial va fuera del enlace: su nombre accesible es el de la constelación. -->
        <text x={g.x} y={g.y + 6} text-anchor="middle" class="hub-glyph" class:open={g.open} aria-hidden="true">{g.glyph}</text>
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
        <g class="lens" class:sealed={l.sealed} class:done style:--c={lensColor(l.id)}>
          <circle cx={l.x} cy={l.y} r="24" class="lens-body" />
          {#if !l.sealed && lp.progress > 0 && !done}
            <path d={arc(lp.progress, l.x, l.y, 24)} class="lens-arc" />
          {/if}
        </g>
      </a>
      <g class="lens-label" class:sealed={l.sealed} class:done aria-hidden="true">
        {#if hasIcon(l.icon)}
          <g transform="translate({l.x - 12} {l.y - 12})"><path d={ICONS[l.icon]} class="lens-icon" /></g>
        {:else}
          <text x={l.x} y={l.y + 6} text-anchor="middle" class="glyph">{l.glyph}</text>
        {/if}
        <text x={l.x} y={l.y + 41} text-anchor="middle" class="pct">{l.sealed ? '·' : pct(lp.progress)}</text>
      </g>
      {#each l.nodes as n}
        {@const ns = d.nodes[n.id]}
        {@const node = nodeById.get(n.id)!}
        {@const frac = ns.lit ? 1 : ns.answered / ns.total}
        <a href={href({ name: 'lens', id: l.id })} aria-label="{tx(node.name)} · {ns.lit ? t('node.lit') : `${ns.answered}/${ns.total}`}">
          <g class="node" class:lit={ns.lit} class:next={d.next === n.id} style:--c={lensColor(l.id)}>
            {#if n.bridge}<circle cx={n.x} cy={n.y} r={R + 5} class="bridge-ring" />{/if}
            <circle cx={n.x} cy={n.y} r={R} class="node-body" />
            {#if !ns.lit && frac > 0}
              <rect x={n.x - R} y={n.y + R - 2 * R * frac} width={2 * R} height={2 * R * frac} class="node-level" clip-path="url(#clip-{n.id.replace(/\./g, '-')})" />
            {/if}
            {#if ns.lit}
              <path d="M {n.x - 5} {n.y + 0.5} l 3.4 3.4 l 6.6 -7" class="tick" />
            {/if}
          </g>
        </a>
      {/each}
    {/each}
  {/each}
</svg>

<style>
  .tree { width: 100%; height: auto; display: block; max-width: 560px; margin: 0 auto; overflow: visible; }
  /* Paisaje: apagado para que caminos y nodos manden. */
  .range { fill: #221a2e; stroke: var(--tinta); stroke-width: 3; stroke-linejoin: round; }
  .snow { fill: #cfc3d6; }
  .land { fill: color-mix(in srgb, var(--c) 9%, transparent); stroke: color-mix(in srgb, var(--c) 38%, transparent); stroke-width: 2.5; }
  .deco { pointer-events: none; }
  .deco .fillc { fill: color-mix(in srgb, var(--c) 42%, var(--niebla)); stroke: var(--tinta); stroke-width: 2; stroke-linejoin: round; }
  .deco .stem, .deco .pole { fill: none; stroke: var(--tinta); stroke-width: 2.5; stroke-linecap: round; }
  .deco .water { fill: color-mix(in srgb, var(--c) 30%, var(--tinta)); stroke: var(--tinta); stroke-width: 2; }
  .deco .shine { stroke: rgba(239, 230, 216, 0.5); stroke-width: 1.6; stroke-linecap: round; }
  .deco .pistil { fill: var(--ambar); }
  .deco .reed { fill: none; stroke: color-mix(in srgb, var(--c) 55%, var(--niebla)); stroke-width: 2.4; stroke-linecap: round; }
  .deco .cattail { fill: #6b4a3a; stroke: var(--tinta); stroke-width: 1.5; }
  .deco .rock { fill: #3a2e48; stroke: var(--tinta); stroke-width: 2; stroke-linejoin: round; }
  .deco .crack { fill: none; stroke: var(--tinta); stroke-width: 1.4; stroke-linecap: round; }
  .flores .stem { stroke: color-mix(in srgb, var(--c) 50%, var(--tinta)); }
  /* Caminos: discontinuos mientras están por recorrer; del color de la región cuando se encienden. */
  .trail { fill: none; stroke: rgba(239, 230, 216, 0.35); stroke-width: 2.5; stroke-dasharray: 6 7; stroke-linecap: round; }
  .trail.lit { stroke: var(--c); stroke-dasharray: none; stroke-width: 3.5; }
  .trail.path-next { stroke: var(--pergamino); stroke-dasharray: 6 7; animation: march 0.9s linear infinite; }
  @keyframes march { to { stroke-dashoffset: -26; } }
  .summit-body { fill: var(--tinta); stroke: var(--pergamino); stroke-width: 3; }
  .summit-arc { fill: none; stroke: var(--estrella); stroke-width: 5; stroke-linecap: round; }
  .summit-icon { fill: none; stroke: var(--pergamino); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .hub-dot { fill: var(--tinta); stroke: var(--c); stroke-width: 3; }
  .hub-dot.lit, .hub-dot.open { fill: var(--c); stroke: var(--tinta); }
  .hub-dot.closed { stroke-dasharray: 4 3; }
  .hub-glyph { font-family: var(--f-titulo); font-size: 16px; font-weight: 800; fill: var(--c); pointer-events: none; }
  .hub-glyph.open { fill: var(--tinta); }
  .group-name { font-family: var(--f-titulo); font-weight: 700; font-size: 13px; fill: var(--ceniza); paint-order: stroke; stroke: var(--abismo); stroke-width: 5px; stroke-linejoin: round; }
  .folded .group-name { font-size: 12px; }
  .group-name.current { fill: var(--c); }
  .lens-body { fill: var(--tinta); stroke: var(--c); stroke-width: 3.5; }
  .lens-arc { fill: none; stroke: var(--c); stroke-width: 7; stroke-linecap: round; opacity: 0.55; }
  .lens.done .lens-body { fill: var(--c); stroke: var(--tinta); }
  .lens.sealed .lens-body { stroke: var(--grieta); stroke-dasharray: 4 4; }
  .lens-label { pointer-events: none; }
  .lens-icon { fill: none; stroke: var(--pergamino); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .lens-label.done .lens-icon { stroke: var(--tinta); stroke-width: 2.3; }
  .lens-label.sealed .lens-icon { stroke: var(--grieta); }
  .lens-label .glyph { font-family: var(--f-titulo); font-size: 18px; font-weight: 800; fill: var(--pergamino); }
  .lens-label.done .glyph { fill: var(--tinta); }
  .lens-label .pct { font-size: 11px; font-weight: 700; fill: var(--pergamino); font-variant-numeric: tabular-nums; paint-order: stroke; stroke: var(--abismo); stroke-width: 4px; }
  .node-body { fill: var(--tinta); stroke: var(--pergamino); stroke-width: 2.5; }
  .node-level { fill: var(--c); opacity: 0.65; }
  .node.lit .node-body { fill: var(--c); stroke: var(--tinta); }
  .bridge-ring { fill: none; stroke: var(--escarcha); stroke-width: 2; stroke-dasharray: 3 3; }
  .tick { fill: none; stroke: var(--tinta); stroke-width: 2.8; stroke-linecap: round; stroke-linejoin: round; }
  .node.next { animation: bob 1.1s ease-in-out infinite; }
  .node.next .node-body { stroke: var(--pergamino); stroke-width: 3.5; }
  @keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
  a { cursor: pointer; }
  a:focus-visible { outline: none; }
  a:focus-visible .node-body, a:focus-visible .lens-body, a:focus-visible .hub-dot { stroke: #fff; stroke-width: 4; }
</style>
