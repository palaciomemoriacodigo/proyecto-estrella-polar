<script lang="ts">
  // Círculos que se cruzan (3 para el Erizo, 4 para el Ikigai, hasta 5).
  // Dibujo propio: no reproduce las figuras de los libros.
  import { dimName } from './names';
  import type { VennReading } from '../engine/types';

  let { reading, topN, label, lit }: { reading: VennReading; topN: number; label: string; lit: boolean } = $props();

  const CX = 170, CY = 160;
  const n = $derived(reading.circles.length);
  const R = $derived(n === 4 ? 72 : 78);
  const D = $derived(n === 4 ? 52 : 48);
  const pos = (i: number) => {
    const a = (2 * Math.PI * i) / n - Math.PI / 2;
    return { x: CX + D * Math.cos(a), y: CY + D * Math.sin(a), lx: CX + (D + R * 0.55) * Math.cos(a), ly: CY + (D + R * 0.55) * Math.sin(a) };
  };
  const fill = (k: number) => 0.06 + 0.16 * Math.min(1, k / topN);
</script>

<svg viewBox="0 0 340 320" class="venn" role="img" aria-label={label}>
  {#each reading.circles as c, i}
    {@const p = pos(i)}
    <circle cx={p.x} cy={p.y} r={R} class="ring" style="fill-opacity: {fill(c.top.length)}" />
  {/each}
  {#each reading.circles as c, i}
    {@const p = pos(i)}
    <text
      x={p.lx}
      y={p.ly}
      text-anchor="middle"
      dominant-baseline="middle"
      class="name"
      class:dim={reading.emptiest === c.dim && c.top.length === 0}
    >{dimName(c.dim)}</text>
  {/each}
  <circle cx={CX} cy={CY} r={lit ? 9 : 5} class="core" class:lit />
</svg>

<style>
  .venn { width: 100%; max-width: 400px; display: block; margin: 0 auto; overflow: visible; }
  .ring { fill: var(--estrella); stroke: var(--estrella); stroke-opacity: 0.7; stroke-width: 1.3; transition: fill-opacity 500ms ease; }
  .name { font-family: var(--f-titulo); font-size: 12px; fill: var(--pergamino); letter-spacing: 0.04em; paint-order: stroke; stroke: var(--abismo); stroke-width: 4px; stroke-linejoin: round; }
  .name.dim { fill: var(--ceniza); }
  .core { fill: var(--piedra); stroke: var(--grieta); }
  .core.lit { fill: var(--estrella-viva); stroke: var(--estrella); filter: drop-shadow(0 0 8px var(--estrella)); }
</style>
