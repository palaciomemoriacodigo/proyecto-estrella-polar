<script lang="ts">
  import { calm } from '../lib/motion';
  // Mapa del mundo ilustrado: se sube desde el valle hasta la cumbre por un camino
  // que atraviesa las regiones. Cada nodo y cada rama son enlaces; el resto es paisaje.
  import { onMount } from 'svelte';
  import { game } from '../state/game.svelte';
  import { href } from '../lib/router.svelte';
  import { t, tx, pct } from '../i18n/i18n';
  import { hash, layoutWorld, roadX, TOP } from './worldLayout';
  import { trail } from '../lib/trail';
  import { daytime } from '../lib/daytime.svelte';
  import { cloud } from './scene/shapes';
  import Piece, { BIG, SMALL } from './scene/Piece.svelte';
  import Guide from './Guide.svelte';
  import Landmark from './scene/Landmark.svelte';

  // En la presentación (tour) el mapa no se mueve solo: lo guía la pantalla.
  let { tour = false }: { tour?: boolean } = $props();

  const content = $derived(game.content!);
  const d = $derived(game.derived!);
  const groupOf = (gid: string) => content.groups.find((g) => g.id === gid);
  const w = $derived(layoutWorld(content, (gid) => groupOf(gid)?.biome));
  const lensById = $derived(new Map(content.lenses.map((l) => [l.id, l])));
  const nodeById = $derived(new Map(content.lenses.flatMap((l) => l.nodes.map((n) => [n.id, n] as const))));
  const active = $derived(content.lenses.filter((l) => l.status === 'active'));
  const overall = $derived(active.length ? active.reduce((s, l) => s + d.progress[l.id].progress, 0) / active.length : 0);
  const color = (gid: string) => groupOf(gid)?.color ?? '#3ee6cf';
  const next = $derived(w.stops.find((s) => s.kind === 'node' && s.id === d.next));
  const R = 11;
  // El búho se pone del lado del margen (las etiquetas de las ramas van hacia dentro).
  const owlAt = $derived(
    next
      ? { x: next.x > w.width / 2 ? next.x + 14 : next.x - 54, y: next.y - 42 }
      : { x: w.summit.side > 0 ? w.summit.x + 16 : w.summit.x - 56, y: w.summit.y - 46 },
  );

  /** Borde superior ondulado de una región: el cambio de terreno. */
  function bandPath(y0: number, y1: number, seed: number): string {
    const pts: string[] = [];
    for (let x = 0; x <= w.width; x += 20) pts.push(`${x} ${(y0 + Math.sin(x / 38 + seed) * 7 + Math.sin(x / 13 + seed * 2) * 3).toFixed(1)}`);
    return `M 0 ${y1} L ${pts.join(' L ')} L ${w.width} ${y1} Z`;
  }
  function edgePath(y0: number, seed: number): string {
    return bandPath(y0, y0, seed).replace(/^M 0 [\d.]+ L /, 'M ').replace(/ L [\d.]+ [\d.]+ Z$/, '');
  }
  /** Colinas lejanas justo bajo el borde: dan horizonte a cada región. */
  function hillsPath(y0: number, seed: number): string {
    const pts: string[] = [];
    for (let x = 0; x <= w.width; x += 12) pts.push(`${x} ${(y0 + 26 - Math.abs(Math.sin(x / 46 + seed)) * 24).toFixed(1)}`);
    return `M 0 ${y0 + 60} L ${pts.join(' L ')} L ${w.width} ${y0 + 60} Z`;
  }

  // Avance de cada región (media de sus ramas activas, 0–1): da color a la región
  // y disipa su niebla. Donde espera el búho, la niebla nunca es espesa (D49).
  const regionProgress = (gid: string) => {
    const ls = active.filter((l) => l.group === gid);
    return ls.length ? ls.reduce((k, l) => k + d.progress[l.id].progress, 0) / ls.length : 0;
  };
  const fogOf = (gid: string) => {
    const f = Math.max(0, Math.min(1, 1 - regionProgress(gid) * 2.2)) * 0.9;
    return next && next.group === gid ? Math.min(f, 0.32) : f;
  };

  const regionComplete = (gid: string) => {
    const ls = active.filter((l) => l.group === gid);
    return ls.length > 0 && ls.every((l) => d.progress[l.id].status === 'complete');
  };

  // ---- El viaje del búho al volver de jugar un nodo.
  let owl = $state<SVGGElement>();
  let walk = $state<{ x: number; y: number } | null>(null);
  let landed = $state(false);
  let fresh = $state<string | null>(null);
  let arrival = $state<string | null>(null);
  const owlPos = $derived(walk ?? owlAt);

  /** Mantiene al búho en el centro de la pantalla sin dar tirones. */
  function follow() {
    const r = owl?.getBoundingClientRect();
    if (!r) return;
    const mid = r.top + r.height / 2;
    if (mid < innerHeight * 0.35 || mid > innerHeight * 0.65) window.scrollBy(0, mid - innerHeight / 2);
  }

  // ¿Está el búho en pantalla? Si no, aparece un botón para volver a él.
  let owlSeen = $state(true);
  let owlAbove = $state(false);
  $effect(() => {
    if (tour || !owl || typeof IntersectionObserver !== 'function') return;
    const io = new IntersectionObserver(([e]) => {
      owlSeen = e.isIntersecting;
      owlAbove = e.boundingClientRect.top < 0;
    });
    io.observe(owl);
    return () => io.disconnect();
  });
  function toOwl() {
    const still = calm();
    owl?.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
  }

  onMount(() => {
    if (tour) return;
    const from = trail.from;
    trail.from = undefined;
    const a = from ? w.stops.find((s) => s.kind === 'node' && s.id === from) : undefined;
    const b = next;
    const still = calm();
    if (a && d.nodes[a.id]?.lit) fresh = a.id; // el nodo recién encendido estalla
    const announce = () => {
      if (a && b && a.group !== b.group) {
        arrival = b.group;
        game.sfx('region');
        setTimeout(() => (arrival = null), 4600);
      }
    };
    if (!a || !b || a.id === b.id || still || Math.abs(b.d - a.d) > 760) {
      owl?.scrollIntoView({ block: 'center' });
      landed = !!(a && b && a.id !== b.id);
      announce();
      return;
    }
    // Recorre el camino de `a` a `b`: la misma curva que se ve dibujada.
    const span = b.d - a.d;
    const ms = Math.min(1900, Math.max(700, Math.abs(span) * 2.4));
    const at = (dd: number) => ({ x: roadX(dd) - 20, y: dd + TOP - 52 });
    walk = at(a.d);
    let t0 = 0;
    let lastStep = 0;
    let raf = 0;
    const tick = (now: number) => {
      t0 ||= now;
      const k = Math.min(1, (now - t0) / ms);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; // entra y frena suave
      walk = at(a.d + span * e);
      follow();
      if (now - lastStep > 190) { game.sfx('walk'); lastStep = now; }
      if (k < 1) raf = requestAnimationFrame(tick);
      else { walk = null; landed = true; announce(); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  });
</script>

<svg viewBox="0 0 {w.width} {w.height}" class="world" role="group" aria-label={t('tree.aria')}>
  <defs>
    <filter id="ink" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G" />
    </filter>
    {#each w.bands as b}
      <linearGradient id="band-{b.id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color: color-mix(in srgb, {color(b.id)} {Math.round(12 + 16 * regionProgress(b.id))}%, #120d18)" />
        <stop offset="1" style="stop-color: color-mix(in srgb, {color(b.id)} {Math.round(4 + 7 * regionProgress(b.id))}%, #120d18)" />
      </linearGradient>
    {/each}
    <linearGradient id="fog-v" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3a3150" stop-opacity="0" />
      <stop offset="0.12" stop-color="#3a3150" stop-opacity="0.72" />
      <stop offset="0.88" stop-color="#3a3150" stop-opacity="0.72" />
      <stop offset="1" stop-color="#3a3150" stop-opacity="0" />
    </linearGradient>
    <linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2a1f3d" />
      <stop offset="1" stop-color="#16101f" />
    </linearGradient>
    <!-- Los lados del mapa se funden con el fondo en vez de cortarse en seco. -->
    <linearGradient id="fade-x" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0" />
      <stop offset="0.06" stop-color="#fff" stop-opacity="1" />
      <stop offset="0.94" stop-color="#fff" stop-opacity="1" />
      <stop offset="1" stop-color="#fff" stop-opacity="0" />
    </linearGradient>
    <mask id="fade" maskUnits="userSpaceOnUse" x="0" y="0" width={w.width} height={w.height}>
      <rect x="0" y="0" width={w.width} height={w.height} fill="url(#fade-x)" />
    </mask>
  </defs>

  <g aria-hidden="true">
    <!-- Regiones: suelo de su color, horizonte de colinas y su paisaje. -->
    <g mask="url(#fade)">
    {#each w.bands as b, i}
      <path d={bandPath(b.y0, b.y1, i * 1.7)} fill="url(#band-{b.id})" />
      <path d={hillsPath(b.y0, i * 2.3)} class="hills" style:--c={color(b.id)} />
      <path d={edgePath(b.y0, i * 1.7)} class="edge" style:--c={color(b.id)} />
    {/each}
    </g>
    {#each w.pieces as p}
      <Piece biome={p.biome} kind={(p.kind === 'big' ? BIG : SMALL)[p.biome][p.variant]} x={p.x} y={p.y} scale={p.scale} flip={p.flip} />
    {/each}

    <!-- Al pie del mapa, la montaña: el camino llega a su falda y sube por la ladera hasta la cima. -->
    <g mask="url(#fade)">
      <path d={bandPath(w.summitTop, w.height, 9.1)} fill="url(#dusk)" />
      <path d={edgePath(w.summitTop, 9.1)} class="edge" style:--c="#a98bff" />
    </g>
    <path class="range-far" d="M -10 {w.height - 8} L 30 {w.summit.y + 70} L 76 {w.summit.y + 112} L 118 {w.summit.y + 40} L 150 {w.summit.y + 92} L 214 {w.summit.y + 84} L 250 {w.summit.y + 30} L 292 {w.summit.y + 104} L 334 {w.summit.y + 58} L 370 {w.height - 8} Z" />
    <path class="peak" filter="url(#ink)" d="M 40 {w.summit.y + 190} L 150 {w.summit.y + 18} Q 180 {w.summit.y - 22} 210 {w.summit.y + 18} L 320 {w.summit.y + 190} Z" />
    <path class="peak-light" d="M 180 {w.summit.y - 4} Q 196 {w.summit.y + 4} 210 {w.summit.y + 18} L 320 {w.summit.y + 190} L 230 {w.summit.y + 190} Z" />
    <path class="snow" filter="url(#ink)" d="M 150 {w.summit.y + 18} Q 180 {w.summit.y - 22} 210 {w.summit.y + 18} L 222 {w.summit.y + 38} L 206 {w.summit.y + 32} L 194 {w.summit.y + 46} L 180 {w.summit.y + 34} L 166 {w.summit.y + 48} L 154 {w.summit.y + 34} L 138 {w.summit.y + 38} Z" />
    <path class="pole" d="M 180 {w.summit.y - 4} V {w.summit.y - 52}" />
    <path class="banner wave" d="M 180 {w.summit.y - 52} L 214 {w.summit.y - 42} L 180 {w.summit.y - 30} Z" />
    <path class="cloud drift" d={cloud(w.summit.side > 0 ? 70 : 290, w.summit.y - 6, 84)} />
    <path class="cloud drift slow" d={cloud(w.summit.side > 0 ? 300 : 60, w.summit.y + 150, 70)} style="animation-delay: -6s" />

    <!-- El camino: tierra con bordes de tinta y línea discontinua. -->
    <path d={w.road} class="road-edge" filter="url(#ink)" />
    <path d={w.road} class="road" />
    <path d={w.road} class="road-dash" />

    <!-- Campamento en lo alto del mapa: aquí empieza el viaje. -->
    <g transform="translate({w.width / 2 - 62} {TOP + 30})">
      <path class="tent" d="M -26 0 L 0 -38 L 26 0 Z" /><path class="tent-door" d="M -6 0 L 0 -16 L 6 0 Z" />
      <path class="log" d="M 30 0 l 22 -6 M 32 -6 l 20 6" />
      <circle class="fire-glow glow" cx="41" cy="-8" r="16" />
      <path class="flame" d="M 41 -4 C 33 -10, 38 -18, 41 -26 C 44 -18, 50 -12, 41 -4 Z" />
    </g>
    <text x={w.width / 2 - 62} y={TOP - 16} text-anchor="middle" class="place">{t('map.start')}</text>

    <!-- Clima de cada región: luciérnagas, lluvia fina, brasas, viento con hojas y pétalos. -->
    <g class="weather">
      {#each w.weather as p}
        <g transform="translate({p.x} {p.y}) scale({p.size})">
          <g class="wx {p.biome}" style="--dl: {p.delay}s; --du: {p.dur}s">
            {#if p.biome === 'bosque'}
              <circle r="6.5" class="ff-glow" /><circle r="2.4" class="ff-core" />
            {:else if p.biome === 'lagos'}
              <path d="M0 0 l -4 14" class="drop" />
            {:else if p.biome === 'cristales'}
              <circle r="4.5" class="spark-glow" /><circle r="2.2" class="spark" />
            {:else if p.biome === 'senales'}
              <path d="M0 0 q 12 -4 24 0" class="gust" /><ellipse cx="26" cy="2" rx="3.2" ry="1.6" class="leaf" />
            {:else}
              <ellipse rx="3.6" ry="2" class="petal" />
            {/if}
          </g>
        </g>
      {/each}
    </g>

    <!-- Niebla de lo inexplorado: cubre el paisaje de cada región y se disipa al avanzar.
         Los nodos y los edificios quedan siempre por encima. -->
    {#each w.bands as b, i}
      {@const f = fogOf(b.id)}
      {#if f > 0.02}
        <g class="fog" style:opacity={f}>
          <rect x="0" y={b.y0 + 10} width={w.width} height={b.y1 - b.y0 - 10} fill="url(#fog-v)" />
          {#each Array(Math.max(3, Math.round((b.y1 - b.y0) / 120))) as _, k}
            {@const fx = 20 + hash(`${b.id}:fog:${k}`) * (w.width - 40)}
            {@const fy = b.y0 + 40 + hash(`${b.id}:fogy:${k}`) * (b.y1 - b.y0 - 60)}
            <path class="puff" d={cloud(fx, fy, 120 + hash(`${b.id}:fogw:${k}`) * 90)} style="animation-delay: {-k * 3.1 - i}s" />
          {/each}
        </g>
      {/if}
    {/each}

    <!-- Luz del momento del día sobre todo el paisaje (los nodos y edificios, encima). -->
    <rect x="0" y="0" width={w.width} height={w.height} class="light {daytime.phase}" />

    <!-- Puertas de región: dos postes y un estandarte con su nombre. -->
    {#each w.bands as b}
      {@const g = groupOf(b.id)!}
      {@const gx = b.gate.x}
      {@const gy = b.gate.y}
      <g class="gate" id="map-{b.id}" style:--c={color(b.id)}>
        <path class="gate-post" d="M {gx - 70} {gy + 14} V {gy - 34} M {gx + 70} {gy + 14} V {gy - 34}" />
        <path class="gate-cloth" d="M {gx - 76} {gy - 40} H {gx + 76} L {gx + 68} {gy - 26} L {gx + 76} {gy - 12} H {gx - 76} L {gx - 68} {gy - 26} Z" />
        <text x={gx} y={gy - 20.5} text-anchor="middle" class="gate-name">{tx(g.name)}</text>
        {#if regionComplete(b.id)}
          <circle cx={gx + 76} cy={gy - 26} r="11" class="gate-done" />
          <path d="M {gx + 71} {gy - 26} l 3.6 3.6 l 6.4 -7" class="gate-tick" />
        {/if}
      </g>
    {/each}
  </g>

  <!-- Paradas: nodos y ramas (los únicos enlaces del mapa). -->
  {#each w.stops as s}
    {@const c = color(s.group)}
    {#if s.kind === 'node'}
      {@const ns = d.nodes[s.id]}
      {@const node = nodeById.get(s.id)!}
      {@const frac = ns.lit ? 1 : ns.answered / ns.total}
      <a href={href({ name: 'lens', id: s.lens })} aria-label="{tx(node.name)} · {ns.lit ? t('node.lit') : `${ns.answered}/${ns.total}`}">
        <g class="node" class:lit={ns.lit} class:next={d.next === s.id} class:fresh={fresh === s.id} style:--c={c}>
          {#if d.next === s.id}<circle cx={s.x} cy={s.y} r={R + 7} class="beacon" />{/if}
          {#if fresh === s.id}
            <circle cx={s.x} cy={s.y} r={R + 4} class="burst-ring" />
            {#each Array(8) as _, i}
              {@const ang = (i * Math.PI) / 4}
              <circle cx={s.x} cy={s.y} r="3" class="burst-dot" style="--dx: {Math.cos(ang) * 30}px; --dy: {Math.sin(ang) * 30}px" />
            {/each}
          {/if}
          {#if node.bridge}<circle cx={s.x} cy={s.y} r={R + 5} class="bridge-ring" />{/if}
          <!-- Cada nodo es un brasero de piedra: apagado, con brasas según lo respondido, o encendido con la llama de su región. -->
          <circle cx={s.x} cy={s.y} r={R + 5} class="hit" />
          {#if ns.lit}<circle cx={s.x} cy={s.y - 8} r="17" class="node-glow" />{/if}
          <ellipse cx={s.x} cy={s.y + 10} rx="12" ry="3.6" class="node-shadow" />
          <path d="M {s.x - 6.5} {s.y + 10} L {s.x - 4.5} {s.y + 3} H {s.x + 4.5} L {s.x + 6.5} {s.y + 10} Z" class="node-foot" />
          <path d="M {s.x - 11.5} {s.y - 3} Q {s.x - 10} {s.y + 5.5} {s.x} {s.y + 5.5} Q {s.x + 10} {s.y + 5.5} {s.x + 11.5} {s.y - 3} Z" class="node-body" />
          <ellipse cx={s.x} cy={s.y - 3} rx="11.5" ry="3.8" class="node-mouth" />
          {#if !ns.lit && frac > 0}
            <ellipse cx={s.x} cy={s.y - 3} rx={4 + 6.5 * frac} ry={1.4 + 1.9 * frac} class="node-ember" />
          {/if}
          {#if ns.lit}
            <path d="M {s.x} {s.y - 24} C {s.x + 8} {s.y - 15}, {s.x + 8} {s.y - 6}, {s.x} {s.y - 4} C {s.x - 8} {s.y - 6}, {s.x - 8} {s.y - 15}, {s.x} {s.y - 24} Z" class="flame-out" />
            <path d="M {s.x} {s.y - 15} C {s.x + 3.5} {s.y - 10}, {s.x + 3.5} {s.y - 6}, {s.x} {s.y - 5} C {s.x - 3.5} {s.y - 6}, {s.x - 3.5} {s.y - 10}, {s.x} {s.y - 15} Z" class="flame-in" />
          {/if}
        </g>
      </a>
    {:else}
      {@const lens = lensById.get(s.id)!}
      {@const lp = d.progress[s.id]}
      {@const sealed = lens.status === 'sealed'}
      {@const done = lp.status === 'complete'}
      {@const right = s.x < w.width / 2}
      <a href={href(sealed ? { name: 'grimoire', id: s.id } : { name: 'lens', id: s.id })} aria-label="{tx(lens.name)} · {sealed ? t('lens.sealed') : pct(lp.progress)}">
        <g class="lens">
          <circle cx={s.x} cy={s.y - 4} r="32" class="hit" />
          <Landmark kind={lens.icon} x={s.x} y={s.y} color={c} state={sealed ? 'sealed' : done ? 'done' : lp.progress > 0 ? 'progress' : 'idle'} />
        </g>
      </a>
      <g class="lens-label" class:sealed class:done aria-hidden="true">
        <text x={right ? s.x + 34 : s.x - 34} y={s.y - 2} text-anchor={right ? 'start' : 'end'} class="lens-name">{tx(lens.name)}</text>
        <text x={right ? s.x + 34 : s.x - 34} y={s.y + 14} text-anchor={right ? 'start' : 'end'} class="lens-pct" style:--c={c}>{sealed ? t('lens.sealed') : pct(lp.progress)}</text>
      </g>
    {/if}
  {/each}

  <!-- Cumbre: progreso total -->
  <g aria-hidden="true">
    <!-- El rótulo, del lado contrario a la ladera por la que sube el camino. -->
    <text x={w.summit.x - w.summit.side * 100} y={w.summit.y - 18} text-anchor="middle" class="place">{t('map.summit')}</text>
    <text x={w.summit.x - w.summit.side * 100} y={w.summit.y + 8} text-anchor="middle" class="summit-pct">{pct(overall)}</text>
  </g>

  <!-- El búho espera en el siguiente nodo (o en la cumbre si ya está todo). -->
  <g bind:this={owl} class="owl" aria-hidden="true" transform="translate({owlPos.x} {owlPos.y})">
    <g class:walking={walk} class:landed={landed && !walk}><Guide size={40} mood={landed && !walk ? 'happy' : 'idle'} /></g>
  </g>
</svg>

{#if !tour && !owlSeen}
  <button class="to-owl" onclick={toOwl} aria-label={t('map.owl')}>
    <Guide size={34} />
    <span class="to-owl-arrow" aria-hidden="true">{owlAbove ? '↑' : '↓'}</span>
  </button>
{/if}

<!-- Cartel de llegada a una región nueva, como el título de un nivel. -->
<div class="arrival-slot" role="status" aria-live="polite">
  {#if arrival}
    {@const g = groupOf(arrival)}
    {#if g}
      <div class="arrival" style:--c={color(g.id)}>
        <span class="arrival-word">{t('map.enter', { region: tx(g.name) })}</span>
        {#if g.guide}
          <span class="arrival-say"><Guide size={40} mood="happy" /><span>{tx(g.guide)}</span></span>
        {:else if g.description}
          <span class="arrival-desc">{tx(g.description)}</span>
        {/if}
      </div>
    {/if}
  {/if}
</div>

<style>
  .world { width: 100%; max-width: 460px; height: auto; display: block; margin: 0 auto; overflow: visible; }
  .range-far { fill: #1f172b; stroke: var(--tinta); stroke-width: 3; stroke-linejoin: round; }
  .peak { fill: #34284a; stroke: var(--tinta); stroke-width: 3.5; stroke-linejoin: round; }
  .peak-light { fill: #463862; }
  .snow { fill: var(--pergamino); stroke: var(--tinta); stroke-width: 3; stroke-linejoin: round; }
  .pole { stroke: var(--pergamino); stroke-width: 3.5; stroke-linecap: round; }
  .banner { fill: var(--carmin); stroke: var(--tinta); stroke-width: 2.5; stroke-linejoin: round; }
  .wave { transform-box: fill-box; transform-origin: left; animation: wave 1.8s ease-in-out infinite; }
  @keyframes wave { 0%, 100% { transform: scaleX(1); } 50% { transform: scaleX(0.84) skewY(-5deg); } }
  .cloud { fill: #2f2442; stroke: var(--tinta); stroke-width: 2.5; stroke-linejoin: round; }
  .drift { animation: drift 14s ease-in-out infinite alternate; }
  .drift.slow { animation-duration: 20s; }
  @keyframes drift { from { transform: translateX(-10px); } to { transform: translateX(12px); } }
  .place { font-family: var(--f-titulo); font-weight: 800; font-size: 15px; fill: var(--pergamino); paint-order: stroke; stroke: var(--tinta); stroke-width: 5px; stroke-linejoin: round; letter-spacing: 0.02em; }
  .to-owl {
    position: fixed;
    right: max(16px, calc(50vw - 300px));
    bottom: calc(var(--tabbar) + 88px);
    z-index: 15;
    width: 62px;
    height: 62px;
    min-height: 0;
    padding: 0;
    border-radius: 50%;
    background: var(--pergamino);
    animation: rise 300ms ease both;
  }
  .to-owl:hover:not(:disabled) { background: #fff7ea; }
  /* Con el cuaderno de ruta al lado (D60), el botón se queda sobre el mapa. */
  @media (min-width: 980px) {
    :global(main.wide) .to-owl { right: calc(50vw + 28px); bottom: 28px; }
  }
  .to-owl-arrow {
    position: absolute;
    top: -6px;
    right: -6px;
    width: 24px;
    height: 24px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--carmin);
    color: var(--tinta);
    border: 2px solid var(--tinta);
    font-weight: 800;
    font-size: 14px;
  }
  .summit-pct { font-family: var(--f-titulo); font-weight: 800; font-size: 22px; fill: var(--pergamino); paint-order: stroke; stroke: var(--tinta); stroke-width: 6px; stroke-linejoin: round; }

  .tent { fill: #c45a4a; stroke: var(--tinta); stroke-width: 3; stroke-linejoin: round; }
  .tent-door { fill: var(--tinta); }
  .log { stroke: #6b4a35; stroke-width: 5; stroke-linecap: round; }
  .flame { fill: var(--ambar); stroke: var(--tinta); stroke-width: 2.5; stroke-linejoin: round; transform-box: fill-box; transform-origin: bottom; animation: flicker 0.9s ease-in-out infinite alternate; }
  @keyframes flicker { from { transform: scale(1, 1); } to { transform: scale(0.9, 1.12) skewX(-4deg); } }
  .fire-glow { fill: var(--ambar); opacity: 0.25; }
  .glow { animation: glow 2.4s ease-in-out infinite; }
  @keyframes glow { 0%, 100% { opacity: 0.16; } 50% { opacity: 0.34; } }
  .hills { fill: color-mix(in srgb, var(--c) 14%, #0d0912); opacity: 0.85; }
  .edge { fill: none; stroke: color-mix(in srgb, var(--c) 55%, var(--tinta)); stroke-width: 3; }

  .road-edge { fill: none; stroke: var(--tinta); stroke-width: 17; stroke-linecap: round; stroke-linejoin: round; }
  .road { fill: none; stroke: #4a3b4c; stroke-width: 11; stroke-linecap: round; stroke-linejoin: round; }
  .road-dash { fill: none; stroke: rgba(239, 230, 216, 0.4); stroke-width: 2; stroke-dasharray: 5 9; stroke-linecap: round; }

  /* Luz del momento: noche azulada, amanecer rosado, atardecer anaranjado, día algo más claro. */
  .light { pointer-events: none; transition: opacity 2s ease; }
  .light.noche { fill: #10104a; opacity: 0.42; mix-blend-mode: multiply; }
  .light.amanecer { fill: #ff9ec0; opacity: 0.3; mix-blend-mode: soft-light; }
  .light.atardecer { fill: #ff6a3d; opacity: 0.34; mix-blend-mode: soft-light; }
  .light.dia { fill: #fff3d6; opacity: 0.2; mix-blend-mode: soft-light; }
  /* Niebla: bancos que derivan despacio; la opacidad la da el avance de la región. */
  .fog { pointer-events: none; transition: opacity 1.2s ease; }
  .puff { fill: #4a4064; opacity: 0.55; animation: fogdrift 18s ease-in-out infinite alternate; }
  @keyframes fogdrift { from { transform: translateX(-18px); } to { transform: translateX(18px); } }
  /* Clima: cada partícula repite su movimiento con su propio retraso y duración. */
  .weather { pointer-events: none; }
  .wx { animation-duration: var(--du); animation-delay: var(--dl); animation-iteration-count: infinite; }
  .wx.bosque { animation-name: wx-float; animation-timing-function: ease-in-out; }
  .wx.lagos { animation-name: wx-rain; animation-timing-function: linear; }
  .wx.cristales { animation-name: wx-rise; animation-timing-function: ease-out; }
  .wx.senales { animation-name: wx-wind; animation-timing-function: ease-in-out; }
  .wx.flores { animation-name: wx-fall; animation-timing-function: linear; }
  .ff-glow { fill: #3ee6cf; opacity: 0.3; }
  .ff-core { fill: #b8fff4; }
  .drop { stroke: #d6c9ff; stroke-width: 1.7; stroke-linecap: round; opacity: 0.65; }
  .spark { fill: #ffd49a; }
  .spark-glow { fill: #ff8a3d; opacity: 0.35; }
  .gust { fill: none; stroke: rgba(239, 230, 216, 0.45); stroke-width: 2; stroke-linecap: round; }
  .leaf { fill: #ff8fb3; stroke: var(--tinta); stroke-width: 0.8; }
  .petal { fill: #ff9ec0; stroke: var(--tinta); stroke-width: 0.7; }
  @keyframes wx-float { 0%, 100% { transform: translate(0, 0); opacity: 0.15; } 50% { transform: translate(6px, -10px); opacity: 1; } }
  @keyframes wx-rain { 0% { transform: translate(0, -30px); opacity: 0; } 15% { opacity: 1; } 100% { transform: translate(-14px, 40px); opacity: 0; } }
  @keyframes wx-rise { 0% { transform: translate(0, 20px); opacity: 0; } 20% { opacity: 1; } 100% { transform: translate(5px, -40px); opacity: 0; } }
  @keyframes wx-wind { 0% { transform: translate(-40px, 0); opacity: 0; } 25% { opacity: 1; } 75% { opacity: 1; } 100% { transform: translate(60px, -6px); opacity: 0; } }
  @keyframes wx-fall { 0% { transform: translate(-10px, -30px) rotate(0deg); opacity: 0; } 15% { opacity: 1; } 100% { transform: translate(18px, 40px) rotate(320deg); opacity: 0; } }
  .gate-post { stroke: #6b4a35; stroke-width: 5; stroke-linecap: round; }
  .gate-cloth { fill: var(--c); stroke: var(--tinta); stroke-width: 3; stroke-linejoin: round; }
  .gate-name { font-family: var(--f-titulo); font-weight: 800; font-size: 15px; fill: var(--tinta); }

  .node .hit { fill: transparent; }
  .node-shadow { fill: rgb(10 7 13 / 0.45); }
  .node-foot { fill: #4b3d52; stroke: var(--tinta); stroke-width: 2; stroke-linejoin: round; }
  .node-body { fill: #7a6a80; stroke: var(--tinta); stroke-width: 2.5; stroke-linejoin: round; }
  .node-mouth { fill: #1a1320; stroke: var(--tinta); stroke-width: 2.2; }
  .node-ember { fill: var(--c); opacity: 0.85; animation: ember 2.4s ease-in-out infinite; }
  @keyframes ember { 50% { opacity: 0.5; } }
  .node.lit .node-body { fill: color-mix(in oklab, var(--c) 45%, #7a6a80); }
  .node.lit .node-mouth { fill: color-mix(in oklab, var(--c) 60%, #1a1320); }
  .node-glow { fill: var(--c); opacity: 0.22; }
  .flame-out { fill: var(--c); stroke: var(--tinta); stroke-width: 2; stroke-linejoin: round; transform-box: fill-box; transform-origin: 50% 100%; animation: nodeflame 1.3s ease-in-out infinite alternate; }
  .flame-in { fill: var(--pergamino); opacity: 0.9; pointer-events: none; transform-box: fill-box; transform-origin: 50% 100%; animation: nodeflame 1.3s ease-in-out infinite alternate-reverse; }
  @keyframes nodeflame { from { transform: scale(1, 1); } to { transform: scale(0.9, 1.1); } }
  .bridge-ring { fill: none; stroke: var(--escarcha); stroke-width: 2; stroke-dasharray: 3 3; }
  .beacon { fill: none; stroke: var(--pergamino); stroke-width: 2.5; transform-box: fill-box; transform-origin: center; animation: beacon 1.6s ease-out infinite; }
  @keyframes beacon { from { transform: scale(0.7); opacity: 1; } to { transform: scale(1.5); opacity: 0; } }
  .node.next .node-mouth { stroke: var(--pergamino); stroke-width: 2.6; }

  .lens-label { pointer-events: none; }
  .lens-name { font-family: var(--f-titulo); font-weight: 700; font-size: 14px; fill: var(--pergamino); paint-order: stroke; stroke: var(--tinta); stroke-width: 5px; stroke-linejoin: round; }
  .lens-pct { font-size: 11.5px; font-weight: 700; fill: var(--c); font-variant-numeric: tabular-nums; paint-order: stroke; stroke: var(--tinta); stroke-width: 4px; stroke-linejoin: round; }

  .owl { pointer-events: none; }
  .walking { animation: waddle 0.38s ease-in-out infinite; }
  @keyframes waddle { 0%, 100% { transform: translateY(0) rotate(-5deg); } 50% { transform: translateY(-5px) rotate(5deg); } }
  .landed { animation: land 520ms cubic-bezier(0.3, 1.6, 0.5, 1) both; }
  @keyframes land { 0% { transform: translateY(-14px); } 100% { transform: none; } }
  .node.fresh { transform-box: fill-box; transform-origin: center; animation: nodepop 600ms cubic-bezier(0.2, 1.8, 0.4, 1) 250ms both; }
  @keyframes nodepop { from { transform: scale(0.3); } to { transform: none; } }
  .burst-ring { fill: none; stroke: var(--c); stroke-width: 3; transform-box: fill-box; transform-origin: center; animation: ring 900ms ease-out 300ms both; }
  @keyframes ring { from { transform: scale(0.6); opacity: 1; } to { transform: scale(2.6); opacity: 0; } }
  .burst-dot { fill: var(--c); stroke: var(--tinta); stroke-width: 1.5; animation: dot 800ms ease-out 300ms both; }
  @keyframes dot { from { transform: translate(0, 0); opacity: 1; } to { transform: translate(var(--dx), var(--dy)); opacity: 0; } }
  .gate-done { fill: var(--pergamino); stroke: var(--tinta); stroke-width: 3; }
  .gate-tick { fill: none; stroke: var(--tinta); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
  .arrival-slot { position: fixed; left: 0; right: 0; top: 96px; display: flex; justify-content: center; pointer-events: none; z-index: 20; }
  .arrival {
    display: grid; justify-items: center; gap: 2px;
    padding: 12px 26px 14px;
    background: var(--c);
    color: var(--tinta);
    border: 3px solid var(--tinta);
    border-radius: 14px;
    box-shadow: 0 6px 0 var(--tinta);
    animation: arrive 4600ms cubic-bezier(0.2, 1.3, 0.4, 1) both;
    max-width: min(92vw, 420px);
  }
  .arrival-word { font-family: var(--f-titulo); font-weight: 800; font-size: 1.7rem; line-height: 1.05; }
  .arrival-desc { font-size: 0.85rem; font-weight: 600; }
  .arrival-say { display: grid; grid-template-columns: auto 1fr; gap: 10px; align-items: center; margin-top: 6px; padding: 8px 10px; background: var(--pergamino); border: 2.5px solid var(--tinta); border-radius: 12px; text-align: left; font-family: var(--f-lore); font-weight: 700; font-size: 1rem; line-height: 1.25; }
  @keyframes arrive {
    0% { transform: translateY(-30px) scale(0.8); opacity: 0; }
    8% { transform: none; opacity: 1; }
    90% { transform: none; opacity: 1; }
    100% { transform: translateY(-14px); opacity: 0; }
  }
  a { cursor: pointer; }
  a:focus-visible { outline: none; }
  a:focus-visible .node-body, a:focus-visible .node-mouth { stroke: #fff; stroke-width: 3.5; }
  /* Área de toque del edificio: invisible salvo con el foco del teclado. */
  .hit { fill: transparent; stroke: none; }
  a:focus-visible .hit { stroke: #fff; stroke-width: 3; stroke-dasharray: 5 4; }
</style>
