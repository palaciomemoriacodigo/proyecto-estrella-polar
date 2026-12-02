<script lang="ts">
  // Círculos que se cruzan (3 para El Foco, 4 para el Ikigai, hasta 5), con lo que has
  // contestado dentro (D77): en cada círculo, su nombre y lo que más pesa; en cada cruce
  // que tenga nombre (Misión, Vocación…), ese nombre y lo que comparte; en el centro, lo que
  // está en todos. Dibujo propio: no reproduce las figuras de los libros.
  import { dimName } from './names';
  import { tx } from '../i18n/i18n';
  import type { VennReading, VennReadingCfg } from '../engine/types';
  import Board from './Board.svelte';
  // Cada círculo es una luz de un color; donde se cruzan, las luces se suman.
  // El color va con la dimensión, para que «Lo que amas» sea el mismo rojo en el Ikigai y en El Foco.
  const DIM_HUE: Record<string, string> = { pasion: '#ff4d6d', talento: '#ffb23f', necesidad: '#3ee6cf', sustento: '#8ee05a' };
  const HUES = ['#ff4d6d', '#ffb23f', '#3ee6cf', '#8ee05a', '#a98bff'];
  const hueOf = (dim: string, i: number) => DIM_HUE[dim] ?? HUES[i % HUES.length];

  let {
    reading,
    cfg,
    itemLabel,
    label,
    lit,
    shown,
  }: {
    reading: VennReading;
    cfg: VennReadingCfg;
    itemLabel: (item: string) => string;
    label: string;
    lit: boolean;
    shown: boolean;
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

  const circleName = (dim: string) => (cfg.circle_names?.[dim] ? tx(cfg.circle_names[dim]) : dimName(dim));

  // Texto de cada círculo, en su parte que no toca a nadie.
  const lobes = $derived(
    reading.circles.map((c, i) => {
      const a = angle(i);
      const side = Math.abs(Math.cos(a)) > 0.7; // izquierda y derecha: lóbulo estrecho
      const max = side ? 14 : 18;
      const p = at(a, D + R * (side ? 0.66 : 0.56));
      return {
        dim: c.dim,
        hue: hueOf(c.dim, i),
        x: p.x,
        y: p.y,
        name: wrap(circleName(c.dim), max, 2),
        item: c.top.length ? wrap(itemLabel(c.top[0].item), max, 2) : [],
        empty: c.top.length === 0,
      };
    }),
  );

  // Cruces con nombre entre dos círculos vecinos (en el corro), en su zona de luz compartida.
  const crossings = $derived(
    cfg.intersections
      .map((it) => {
        const [a, b] = it.dims.map((d) => reading.circles.findIndex((c) => c.dim === d));
        if (a < 0 || b < 0) return null;
        const gap = (b - a + n) % n;
        if (gap !== 1 && gap !== n - 1) return null; // opuestos: solo se tocan en el centro
        const mid = gap === 1 ? angle(a) + Math.PI / n : angle(b) + Math.PI / n;
        const p = at(mid, D * 1.28);
        const hit = reading.intersections.find((x) => x.id === it.id);
        // En el dibujo solo cabe el nombre del cruce; lo que comparte va debajo, en su panel.
        const shared = shown && !!hit && hit.items.length > 0;
        return { id: it.id, x: p.x, y: p.y, name: tx(it.name), shared };
      })
      .filter((x) => x !== null),
  );

  const centerItem = $derived(shown && reading.center.length ? wrap(itemLabel(reading.center[0]), 11, 3) : []);
  const LH = 13;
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
    {@const h = (l.name.length + l.item.length) * LH + (l.item.length ? 4 : 0)}
    <text x={l.x} y={l.y - h / 2 + LH * 0.75} text-anchor="middle" class="lobe" aria-hidden="true">
      {#each l.name as line, k}<tspan x={l.x} dy={k ? LH : 0} class="cname" style="--h: {l.hue}">{line}</tspan>{/each}
      {#each l.item as line, k}<tspan x={l.x} dy={k ? LH : LH + 4} class="item">{line}</tspan>{/each}
    </text>
  {/each}

  {#each crossings as x}
    <text x={x.x} y={x.y + 4} text-anchor="middle" class="xname" class:shared={x.shared} aria-hidden="true">{x.shared ? '✦ ' : ''}{x.name}</text>
  {/each}

  {#if lit}<circle cx={C} cy={C} r={n === 4 ? 30 : 26} class="halo" />{/if}
  {#if centerItem.length}
    <text x={C} y={C - (centerItem.length * 12) / 2 + 9} text-anchor="middle" class="center" aria-hidden="true">
      {#each centerItem as line, k}<tspan x={C} dy={k ? 12 : 0}>{line}</tspan>{/each}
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
  .cname { font-family: var(--f-titulo); font-weight: 700; font-size: 12.5px; fill: var(--pergamino); stroke-width: 4px; }
  .item { font-size: 12px; font-weight: 600; fill: #fff; stroke-width: 4px; }
  .xname { font-family: var(--f-titulo); font-weight: 700; font-size: 11.5px; fill: var(--ceniza); stroke-width: 3.5px; letter-spacing: 0.02em; }
  .xname.shared { fill: var(--pergamino); }
  .center { font-family: var(--f-titulo); font-weight: 700; font-size: 11.5px; fill: var(--tinta); stroke: none; }
  .halo { fill: var(--pergamino); opacity: 0.9; }
  .core { fill: var(--piedra); stroke: var(--tinta); stroke-width: 2.5; }
  .core.lit { fill: var(--pergamino); }
</style>
