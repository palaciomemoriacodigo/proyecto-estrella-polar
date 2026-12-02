<svelte:options namespace="svg" />

<script lang="ts">
  // El astro del momento (D50): luna de noche, sol de día y un sol grande y bajo,
  // de color cálido, al amanecer y al atardecer. `low` es cuánto baja ese sol.
  import { daytime } from '../lib/daytime.svelte';
  let { cx, cy, r, low = 0 }: { cx: number; cy: number; r: number; low?: number } = $props();
  const p = $derived(daytime.phase);
</script>

{#if p === 'noche'}
  <g class="moon">
    <circle {cx} {cy} r={r * 1.9} class="halo" />
    <circle {cx} {cy} {r} class="disc" />
    <circle cx={cx - r * 0.3} cy={cy - r * 0.2} r={r * 0.22} class="crater" />
    <circle cx={cx + r * 0.32} cy={cy + r * 0.28} r={r * 0.16} class="crater" />
  </g>
{:else if p === 'dia'}
  <g class="sun">
    <circle {cx} {cy} r={r * 2.3} class="halo" />
    <circle {cx} {cy} r={r * 1.05} class="disc" />
  </g>
{:else}
  <g class="sun low" class:dusk={p === 'atardecer'}>
    <circle {cx} cy={cy + low} r={r * 3} class="halo" />
    <circle {cx} cy={cy + low} r={r * 1.5} class="disc" />
  </g>
{/if}

<style>
  .moon .halo { fill: var(--pergamino); opacity: 0.08; }
  .moon .disc { fill: var(--pergamino); opacity: 0.92; }
  .crater { fill: #cdbfae; }
  .sun .halo { fill: #ffd49a; opacity: 0.16; }
  .sun .disc { fill: #ffd49a; stroke: var(--tinta); stroke-width: 2; }
  .sun.low .halo { fill: #ff9ec0; opacity: 0.22; }
  .sun.low .disc { fill: #ffb08a; }
  .sun.low.dusk .halo { fill: #ff6a3d; }
  .sun.low.dusk .disc { fill: #ff8a3d; }
</style>
