<script lang="ts">
  // Anillos concéntricos para lecturas de frase: el primer elemento va en el centro.
  import Board from './Board.svelte';
  let { names, filled, label }: { names: string[]; filled: boolean[]; label: string } = $props();
  const CX = 150, CY = 150;
  const radii = $derived(names.map((_, i) => 38 + i * 42));
</script>

<Board>
<svg viewBox="0 0 300 300" class="rings" role="img" aria-label={label}>
  {#each [...names].reverse() as name, j}
    {@const i = names.length - 1 - j}
    <circle cx={CX} cy={CY} r={radii[i]} class="ring" class:lit={filled[i]} style="--k: {i}" />
    <text x={CX} y={CY - radii[i] + (i === 0 ? 42 : 24)} text-anchor="middle" class="name" class:lit={filled[i]}>{name}</text>
  {/each}
</svg>
</Board>

<style>
  .rings { width: 100%; max-width: 300px; display: block; margin: 0 auto; }
  .ring { fill: #1c1524; stroke: var(--tinta); stroke-width: 3; transition: all 500ms ease; }
  .ring.lit { fill: color-mix(in srgb, var(--rc, var(--estrella)) calc(60% - var(--k) * 16%), #1c1524); }
  .name { font-family: var(--f-titulo); font-weight: 700; font-size: 14px; fill: var(--ceniza); paint-order: stroke; stroke: var(--tinta); stroke-width: 4px; stroke-linejoin: round; }
  .name.lit { fill: var(--pergamino); }
</style>
