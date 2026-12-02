<script lang="ts">
  // Círculos que se cruzan (3 para el Erizo, 4 para el Ikigai, hasta 5).
  // Dibujo propio: no reproduce las figuras de los libros.
  import { dimName } from './names';
  import type { VennReading } from '../engine/types';
  import Board from './Board.svelte';
  // Cada círculo es una luz de un color; donde se cruzan, las luces se suman.
  const HUES = ['#ff4d6d', '#ffb23f', '#3ee6cf', '#8ee05a', '#a98bff'];

  let { reading, topN, label, lit }: { reading: VennReading; topN: number; label: string; lit: boolean } = $props();

  const CX = 170, CY = 160;
  const n = $derived(reading.circles.length);
  const R = $derived(n === 4 ? 72 : 78);
  const D = $derived(n === 4 ? 52 : 48);
  const pos = (i: number) => {
    const a = (2 * Math.PI * i) / n - Math.PI / 2;
    return { x: CX + D * Math.cos(a), y: CY + D * Math.sin(a), lx: CX + (D + R * 0.55) * Math.cos(a), ly: CY + (D + R * 0.55) * Math.sin(a) };
  };
  const fill = (k: number) => 0.16 + 0.3 * Math.min(1, k / topN);
</script>

<Board>
<svg viewBox="0 0 340 320" class="venn" role="img" aria-label={label}>
  <g class="lights">
    {#each reading.circles as c, i}
      {@const p = pos(i)}
      <circle cx={p.x} cy={p.y} r={R} class="ring" style="--h: {HUES[i % HUES.length]}; fill-opacity: {fill(c.top.length)}" />
    {/each}
  </g>
  {#each reading.circles as c, i}
    {@const p = pos(i)}
    <circle cx={p.x} cy={p.y} r={R} class="edge" style="--h: {HUES[i % HUES.length]}" />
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
  {#if lit}<circle cx={CX} cy={CY} r="20" class="halo" />{/if}
  <circle cx={CX} cy={CY} r={lit ? 10 : 5} class="core" class:lit />
</svg>
</Board>

<style>
  .venn { width: 100%; max-width: 400px; display: block; margin: 0 auto; overflow: visible; }
  .lights { isolation: isolate; }
  .ring { fill: var(--h); mix-blend-mode: screen; transition: fill-opacity 500ms ease; }
  .edge { fill: none; stroke: var(--h); stroke-width: 2.5; stroke-opacity: 0.85; }
  .name { font-family: var(--f-titulo); font-weight: 700; font-size: 13px; fill: var(--pergamino); paint-order: stroke; stroke: var(--tinta); stroke-width: 4.5px; stroke-linejoin: round; }
  .name.dim { fill: var(--ceniza); }
  .halo { fill: var(--pergamino); opacity: 0.22; animation: halo 2.4s ease-in-out infinite; }
  @keyframes halo { 0%, 100% { opacity: 0.12; } 50% { opacity: 0.32; } }
  .core { fill: var(--piedra); stroke: var(--tinta); stroke-width: 2.5; }
  .core.lit { fill: var(--pergamino); }
</style>
