<script lang="ts">
  // Círculos que se cruzan (3 para El Foco, 4 para el Ikigai), como un mapa de lo que has
  // contestado (D81): cada elemento que está arriba en algún círculo aparece en su zona.
  // Solo en un círculo, en su lóbulo; en dos vecinos, en su cruce (Misión, Vocación…);
  // en tres de cuatro, pegado al centro; en todos, en el centro.
  // Dibujo propio: no reproduce las figuras de los libros.
  import { dimName } from './names';
  import { tx } from '../i18n/i18n';
  import type { VennReading, VennReadingCfg } from '../engine/types';
  import Board from './Board.svelte';
  import { hueOf, vennAll, vennItems, vennZone } from './vennMap';

  let {
    reading,
    cfg,
    itemShort,
    label,
    lit,
  }: {
    reading: VennReading;
    cfg: VennReadingCfg;
    /** Nombre de una palabra de cada elemento: es lo que cabe en el dibujo. */
    itemShort: (item: string) => string;
    label: string;
    lit: boolean;
  } = $props();

  const S = 360, C = S / 2;
  const n = $derived(reading.circles.length);
  // Separación y radio: con 4, cada círculo toca de lleno a sus dos vecinos y apenas al opuesto.
  const R = $derived(n === 4 ? 86 : n === 3 ? 92 : 80);
  const D = $derived(n === 4 ? 60 : n === 3 ? 56 : 62);
  const angle = (i: number) => (2 * Math.PI * i) / n - Math.PI / 2;
  const at = (a: number, r: number) => ({ x: C + r * Math.cos(a), y: C + r * Math.sin(a) });
  const fill = (k: number) => 0.14 + 0.26 * Math.min(1, k / cfg.top);

  /** Parte un texto en líneas de como mucho `max` caracteres, sin cortar palabras. */
  function wrap(text: string, max: number, lines = 3): string[] {
    const out: string[] = [];
    for (const w of text.split(/\s+/)) {
      const last = out[out.length - 1];
      if (last !== undefined && (last + ' ' + w).length <= max) out[out.length - 1] = last + ' ' + w;
      else out.push(w);
    }
    if (out.length > lines) return [...out.slice(0, lines - 1), out.slice(lines - 1).join(' ').slice(0, max - 1) + '…'];
    return out;
  }
  /** Como mucho `max` rótulos; si hay más, el último dice cuántos faltan. */
  const cap = (items: string[], max: number) =>
    items.length <= max ? items.map(itemShort) : [...items.slice(0, max - 1).map(itemShort), `+${items.length - max + 1}`];

  const circleName = (dim: string) => (cfg.circle_names?.[dim] ? tx(cfg.circle_names[dim]) : dimName(dim));

  // Qué va en cada zona.
  const placed = $derived.by(() => {
    const lobe: string[][] = reading.circles.map(() => []);
    const pair: string[][] = reading.circles.map(() => []);
    const triple: string[][] = reading.circles.map(() => []);
    const center: string[] = [];
    for (const it of vennItems(reading.circles, vennAll(reading, !!cfg.labels.best))) {
      const z = vennZone(it.in);
      if (z.kind === 'center') center.push(it.item);
      else if (z.kind === 'pair') pair[z.a].push(it.item);
      else if (z.kind === 'triple') triple[z.mid].push(it.item);
      else for (const i of z.circles) lobe[i].push(it.item);
    }
    return { lobe, pair, triple, center };
  });

  // Cada círculo: su nombre y lo que solo está en él, en la parte que no toca a nadie.
  const lobes = $derived(
    reading.circles.map((c, i) => {
      const a = angle(i);
      const side = Math.abs(Math.cos(a)) > 0.7; // izquierda y derecha: lóbulo estrecho
      const p = at(a, D + R * (side ? 0.66 : 0.56));
      return { hue: hueOf(c.dim, i), x: p.x, y: p.y, name: wrap(circleName(c.dim), side ? 14 : 18, 2), items: cap(placed.lobe[i], 3) };
    }),
  );

  // Cruce de cada círculo con el siguiente: su nombre, si lo tiene, y lo que comparten.
  const crossings = $derived(
    reading.circles
      .map((c, i) => {
        const next = reading.circles[(i + 1) % n];
        const named = cfg.intersections.find((it) => it.dims.includes(c.dim) && it.dims.includes(next.dim) && it.dims.length === 2);
        const items = cap(placed.pair[i], 2);
        const p = at(angle(i) + Math.PI / n, D * 1.28);
        return { x: p.x, y: p.y, name: named ? tx(named.name) : '', items };
      })
      .filter((x) => x.name || x.items.length),
  );

  // Con cuatro círculos, lo que está en tres: en la cuña pegada al centro.
  const triples = $derived(
    reading.circles
      .map((_, i) => ({ ...at(angle(i), 44), items: cap(placed.triple[i], 2) }))
      .filter((x) => x.items.length),
  );

  const center = $derived(cap(placed.center, 3));
  const halo = $derived(n === 4 ? 30 : 34);
  const LH = 13, XH = 11.5;
</script>

<Board>
<svg viewBox="{C - D - R - 8} {C - D - R - 8} {2 * (D + R + 8)} {2 * (D + R + 8)}" class="venn" role="img" aria-label={label}>
  <g class="lights">
    {#each reading.circles as c, i}
      {@const p = at(angle(i), D)}
      <circle cx={p.x} cy={p.y} r={R} class="ring" style="--h: {hueOf(c.dim, i)}; fill-opacity: {fill(c.top.length)}" />
    {/each}
  </g>
  {#each reading.circles as c, i}
    {@const p = at(angle(i), D)}
    <circle cx={p.x} cy={p.y} r={R} class="edge" style="--h: {hueOf(c.dim, i)}" />
  {/each}

  {#each lobes as l}
    {@const h = (l.name.length + l.items.length) * LH + (l.items.length ? 3 : 0)}
    <text x={l.x} y={l.y - h / 2 + LH * 0.75} text-anchor="middle" aria-hidden="true">
      {#each l.name as line, k}<tspan x={l.x} dy={k ? LH : 0} class="cname">{line}</tspan>{/each}
      {#each l.items as line, k}<tspan x={l.x} dy={k ? LH : LH + 3} class="item">{line}</tspan>{/each}
    </text>
  {/each}

  {#each crossings as x}
    {@const lines = (x.name ? 1 : 0) + x.items.length}
    <text x={x.x} y={x.y - (lines * XH) / 2 + XH * 0.8} text-anchor="middle" aria-hidden="true">
      {#if x.name}<tspan x={x.x} class="xname" class:shared={x.items.length > 0}>{x.name}</tspan>{/if}
      {#each x.items as line, k}<tspan x={x.x} dy={k || x.name ? XH : 0} class="xitem">{line}</tspan>{/each}
    </text>
  {/each}

  {#each triples as z}
    <text x={z.x} y={z.y - (z.items.length * XH) / 2 + XH * 0.8} text-anchor="middle" aria-hidden="true">
      {#each z.items as line, k}<tspan x={z.x} dy={k ? XH : 0} class="xitem near">{line}</tspan>{/each}
    </text>
  {/each}

  {#if center.length}
    <circle cx={C} cy={C} r={halo} class="halo" />
    <text x={C} y={C - (center.length * 12) / 2 + 9.5} text-anchor="middle" class="center" aria-hidden="true">
      {#each center as line, k}<tspan x={C} dy={k ? 12 : 0}>{line}</tspan>{/each}
    </text>
  {:else}
    <circle cx={C} cy={C} r={lit ? 10 : 5} class="core" class:lit />
  {/if}
</svg>
</Board>

<style>
  .venn { width: 100%; max-width: 460px; display: block; margin: 0 auto; overflow: visible; }
  .lights { isolation: isolate; }
  .ring { fill: var(--h); mix-blend-mode: screen; transition: fill-opacity 500ms ease; }
  .edge { fill: none; stroke: var(--h); stroke-width: 2.5; stroke-opacity: 0.85; }
  text { paint-order: stroke; stroke: var(--tinta); stroke-linejoin: round; }
  /* El nombre del círculo, en rótulo; lo tuyo, en blanco y más visible. */
  .cname { font-family: var(--f-titulo); font-weight: 700; font-size: 11.5px; fill: var(--ceniza); stroke-width: 3.5px; }
  .item { font-size: 12px; font-weight: 700; fill: #fff; stroke-width: 4px; }
  .xname { font-family: var(--f-titulo); font-weight: 700; font-size: 10.5px; fill: var(--ceniza); stroke-width: 3.5px; letter-spacing: 0.02em; }
  .xname.shared { fill: var(--pergamino); }
  .xitem { font-size: 11px; font-weight: 700; fill: #fff; stroke-width: 3.5px; }
  .xitem.near { font-size: 10.5px; }
  .center { font-family: var(--f-titulo); font-weight: 800; font-size: 11.5px; fill: var(--tinta); stroke: none; }
  .halo { fill: var(--pergamino); opacity: 0.94; }
  .core { fill: var(--piedra); stroke: var(--tinta); stroke-width: 2.5; }
  .core.lit { fill: var(--pergamino); }
</style>
