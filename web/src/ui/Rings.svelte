<script lang="ts">
  // Anillos concéntricos para lecturas de frase: el primer elemento va en el centro.
  let { names, filled, label }: { names: string[]; filled: boolean[]; label: string } = $props();
  const CX = 150, CY = 150;
  const radii = $derived(names.map((_, i) => 38 + i * 42));
</script>

<svg viewBox="0 0 300 300" class="rings" role="img" aria-label={label}>
  {#each [...names].reverse() as name, j}
    {@const i = names.length - 1 - j}
    <circle cx={CX} cy={CY} r={radii[i]} class="ring" class:lit={filled[i]} style="--k: {i}" />
    <text x={CX} y={CY - radii[i] + (i === 0 ? 42 : 24)} text-anchor="middle" class="name" class:lit={filled[i]}>{name}</text>
  {/each}
</svg>

<style>
  .rings { width: 100%; max-width: 300px; display: block; margin: 0 auto; }
  .ring { fill: var(--niebla); stroke: var(--grieta); stroke-width: 1.5; transition: all 500ms ease; }
  .ring.lit { fill: rgba(62, 230, 207, calc(0.3 - var(--k) * 0.08)); stroke: var(--estrella); stroke-width: 2.5; }
  .name { font-family: var(--f-titulo); font-size: 13px; fill: var(--ceniza); letter-spacing: 0.06em; }
  .name.lit { fill: var(--estrella-viva); }
</style>
