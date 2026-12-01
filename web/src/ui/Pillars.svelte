<script lang="ts">
  // Pilares de un templo: cada escala es una columna que crece hacia el frontón.
  import { dimName } from './names';

  let {
    values,
    strongest = null,
    weakest = null,
    label,
  }: { values: { dim: string; score: number | null }[]; strongest?: string | null; weakest?: string | null; label: string } =
    $props();

  const W = 340, BASE = 250, TOP = 70, H = BASE - TOP;
  const n = $derived(values.length);
  const step = $derived(W / (n + 1));
  const colW = 30;
</script>

<svg viewBox="0 0 {W} 304" class="pillars" role="img" aria-label={label}>
  <!-- frontón y basamento -->
  <polygon points="{step * 0.5},{TOP - 6} {W / 2},{TOP - 40} {W - step * 0.5},{TOP - 6}" class="pediment" />
  <rect x={step * 0.5} y={TOP - 6} width={W - step} height="6" class="beam" />
  <rect x={step * 0.4} y={BASE} width={W - step * 0.8} height="8" class="beam" />
  <rect x={step * 0.3} y={BASE + 8} width={W - step * 0.6} height="6" class="beam" />

  {#each values as v, i}
    {@const x = step * (i + 1)}
    {@const h = ((v.score ?? 0) / 100) * H}
    <rect x={x - colW / 2} y={TOP} width={colW} height={H} class="ghost" />
    {#if v.score !== null}
      <rect
        x={x - colW / 2}
        y={BASE - h}
        width={colW}
        height={h}
        class="col"
        class:strong={v.dim === strongest}
        class:weak={v.dim === weakest}
      />
      <text x={x} y={BASE - h - 8} text-anchor="middle" class="score">{Math.round(v.score)}</text>
    {/if}
    <text x={x} y={BASE + (i % 2 ? 44 : 30)} text-anchor="middle" class="name" class:strong={v.dim === strongest} class:weak={v.dim === weakest}>
      {dimName(v.dim).split(' ')[0]}
    </text>
  {/each}
</svg>

<style>
  .pillars { width: 100%; max-width: 420px; display: block; margin: 0 auto; }
  .pediment { fill: var(--tinta); stroke: var(--pergamino); stroke-width: 2.5; stroke-linejoin: round; }
  .beam { fill: var(--piedra); stroke: var(--tinta); stroke-width: 2; }
  .ghost { fill: none; stroke: rgba(239, 230, 216, 0.25); stroke-dasharray: 4 4; stroke-width: 1.5; }
  .col { fill: rgba(62, 230, 207, 0.35); stroke: var(--tinta); stroke-width: 2; transition: all 500ms ease; }
  .col.strong { fill: var(--estrella); }
  .col.weak { fill: var(--brasa); }
  .score { font-size: 11px; fill: var(--ceniza); font-variant-numeric: tabular-nums; }
  .name { font-size: 11px; fill: var(--pergamino); }
  .name.strong { fill: var(--estrella-viva); font-weight: 600; }
  .name.weak { fill: #f0b3a6; }
</style>
