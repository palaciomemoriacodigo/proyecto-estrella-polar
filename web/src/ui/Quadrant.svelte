<script lang="ts">
  // Plano de dos afinidades dividido en cuatro zonas (Zona de Genio y futuras matrices 2×2).
  // Los elementos que caen en el mismo punto se agrupan en una marca con su número;
  // cada marca lleva al lado un nombre corto si cabe sin pisar nada (D81); los nombres
  // completos se leen en las tarjetas de cada zona (ReadingView).
  import { tx } from '../i18n/i18n';
  import { itemName, itemShort } from './names';
  import { placeLabels } from './quadLabels';
  import type { QuadrantReading, QuadrantReadingCfg } from '../engine/types';
  import Board from './Board.svelte';

  let { reading, cfg, label }: { reading: QuadrantReading; cfg: QuadrantReadingCfg; label: string } = $props();

  const L = 40, T = 30, S = 250, PAD = 0.07;
  const pos = (v: number) => PAD + (1 - 2 * PAD) * v;
  const px = (x: number) => L + pos(x) * S;
  const py = (y: number) => T + (1 - pos(y)) * S;
  // La frontera se dibuja un poco por debajo del umbral: quien está justo en él cae dentro de la zona alta.
  const cutX = $derived(px(cfg.threshold - 0.04));
  const cutY = $derived(py(cfg.threshold - 0.04));
  const zone = (x: 'high' | 'low', y: 'high' | 'low') => cfg.quadrants.find((q) => q.x === x && q.y === y)!;
  const bestId = $derived(zone('high', 'high').id);

  const groups = $derived.by(() => {
    const m = new Map<string, { x: number; y: number; items: string[]; quadrant: string }>();
    for (const p of reading.points) {
      const key = `${p.x.toFixed(3)}|${p.y.toFixed(3)}`;
      const g = m.get(key) ?? { x: p.x, y: p.y, items: [], quadrant: p.quadrant };
      g.items.push(p.item);
      m.set(key, g);
    }
    return [...m.values()];
  });
  const name = (k: string) => itemName(reading.catalog, k);
  const radius = (k: number) => (k > 1 ? 9 : 5.5);
  const labels = $derived(
    placeLabels(
      groups.map((g) => ({
        cx: px(g.x),
        cy: py(g.y),
        r: radius(g.items.length),
        text: itemShort(reading.catalog, g.items[0]) + (g.items.length > 1 ? ` +${g.items.length - 1}` : ''),
        first: g.quadrant === bestId,
      })),
      { x0: L + 2, y0: T + 2, x1: L + S - 2, y1: T + S - 2 },
    ),
  );
</script>

<Board>
<svg viewBox="0 0 310 330" class="quad" role="img" aria-label={label}>
  <!-- zonas -->
  <rect x={px(0) - S * PAD} y={T} width={cutX - (px(0) - S * PAD)} height={cutY - T} class="zone" />
  <rect x={cutX} y={T} width={L + S - cutX} height={cutY - T} class="zone best" />
  <rect x={px(0) - S * PAD} y={cutY} width={cutX - (px(0) - S * PAD)} height={T + S - cutY} class="zone" />
  <rect x={cutX} y={cutY} width={L + S - cutX} height={T + S - cutY} class="zone" />

  <!-- nombres de zona, fuera del plano -->
  <text x={(L + cutX) / 2} y={T - 8} text-anchor="middle" class="zname">{tx(zone('low', 'high').name)}</text>
  <text x={(cutX + L + S) / 2} y={T - 8} text-anchor="middle" class="zname best">{tx(zone('high', 'high').name)}</text>
  <text x={(L + cutX) / 2} y={T + S + 16} text-anchor="middle" class="zname">{tx(zone('low', 'low').name)}</text>
  <text x={(cutX + L + S) / 2} y={T + S + 16} text-anchor="middle" class="zname">{tx(zone('high', 'low').name)}</text>

  {#if cfg.axis_labels.x}<text x={L + S / 2} y={T + S + 36} text-anchor="middle" class="alabel">{tx(cfg.axis_labels.x)} →</text>{/if}
  {#if cfg.axis_labels.y}
    <text x={L - 16} y={T + S / 2} text-anchor="middle" class="alabel" transform="rotate(-90 {L - 16} {T + S / 2})">{tx(cfg.axis_labels.y)} →</text>
  {/if}

  <!-- puntos -->
  {#each groups as g}
    <circle cx={px(g.x)} cy={py(g.y)} r={radius(g.items.length)} class="pt" class:best={g.quadrant === bestId}>
      <title>{g.items.map(name).join(', ')}</title>
    </circle>
  {/each}
  {#each groups as g}
    {#if g.items.length > 1}
      <text x={px(g.x)} y={py(g.y) + 3.5} text-anchor="middle" class="count" aria-hidden="true">{g.items.length}</text>
    {/if}
  {/each}
  {#each labels as l, i}
    {#if l}<text x={l.x} y={l.y} text-anchor={l.anchor} class="plabel" class:best={groups[i].quadrant === bestId} aria-hidden="true">{l.text}</text>{/if}
  {/each}
</svg>
</Board>

<style>
  .quad { width: 100%; max-width: 420px; display: block; margin: 0 auto; overflow: visible; }
  .zone { fill: #1c1524; stroke: var(--tinta); stroke-width: 2.5; }
  .zone.best { fill: color-mix(in srgb, var(--rc, var(--estrella)) 24%, #1c1524); stroke: var(--rc, var(--estrella)); stroke-width: 3; }
  .zname { font-family: var(--f-titulo); font-weight: 700; font-size: 11px; fill: var(--ceniza); paint-order: stroke; stroke: var(--tinta); stroke-width: 3.5px; stroke-linejoin: round; }
  .zname.best { fill: var(--pergamino); }
  .alabel { font-size: 11px; font-weight: 600; fill: var(--ceniza); }
  .pt { fill: #5d5468; stroke: var(--tinta); stroke-width: 2.5; }
  .pt.best { fill: var(--rc, var(--estrella)); }
  .plabel { font-size: 10px; font-weight: 600; fill: var(--ceniza); paint-order: stroke; stroke: var(--tinta); stroke-width: 3px; stroke-linejoin: round; }
  .plabel.best { fill: #fff; font-weight: 700; }
  .count { font-size: 10px; font-weight: 800; fill: var(--tinta); pointer-events: none; }
</style>
