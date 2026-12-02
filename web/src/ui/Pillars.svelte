<script lang="ts">
  // Pilares de un templo: cada escala es una columna que crece hacia el frontón.
  import { dimName } from './names';
  import Board from './Board.svelte';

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

<Board>
<svg viewBox="0 0 {W} 304" class="pillars" role="img" aria-label={label}>
  <!-- frontón, friso y escalinata -->
  <polygon points="{step * 0.4},{TOP - 10} {W / 2},{TOP - 46} {W - step * 0.4},{TOP - 10}" class="pediment" />
  <polygon points="{step * 0.4 + 26},{TOP - 16} {W / 2},{TOP - 36} {W - step * 0.4 - 26},{TOP - 16}" class="tympanum" />
  <rect x={step * 0.4} y={TOP - 10} width={W - step * 0.8} height="10" class="stone-b" />
  <rect x={step * 0.4} y={TOP - 6} width={W - step * 0.8} height="3" class="frieze" />
  <rect x={step * 0.35} y={BASE} width={W - step * 0.7} height="9" class="stone-b" />
  <rect x={step * 0.25} y={BASE + 9} width={W - step * 0.5} height="8" class="stone-b" />

  {#each values as v, i}
    {@const x = step * (i + 1)}
    {@const h = ((v.score ?? 0) / 100) * H}
    <!-- columna de piedra (hueca) con capitel y basa -->
    <rect x={x - colW / 2} y={TOP} width={colW} height={H} class="shaft" />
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
    {/if}
    <path d="M {x - 7} {TOP + 4} V {BASE - 4} M {x} {TOP + 4} V {BASE - 4} M {x + 7} {TOP + 4} V {BASE - 4}" class="flute" />
    <rect x={x - colW / 2 - 5} y={TOP} width={colW + 10} height="8" rx="2" class="stone-b" />
    <rect x={x - colW / 2 - 4} y={BASE - 7} width={colW + 8} height="7" rx="2" class="stone-b" />
    {#if v.score !== null}
      <text x={x} y={Math.min(BASE - h - 8, BASE - 14)} text-anchor="middle" class="score" class:inside={h > H - 14}>{Math.round(v.score)}</text>
    {/if}
    <text x={x} y={BASE + (i % 2 ? 46 : 32)} text-anchor="middle" class="name" class:strong={v.dim === strongest} class:weak={v.dim === weakest}>
      {dimName(v.dim).split(' ')[0]}
    </text>
  {/each}
</svg>
</Board>

<style>
  .pillars { width: 100%; max-width: 420px; display: block; margin: 0 auto; overflow: visible; }
  .pediment { fill: #463862; stroke: var(--tinta); stroke-width: 3; stroke-linejoin: round; }
  .tympanum { fill: #34284a; }
  .stone-b { fill: #5d5468; stroke: var(--tinta); stroke-width: 2.5; }
  .frieze { fill: var(--rc, var(--estrella)); }
  .shaft { fill: #241b2e; stroke: var(--tinta); stroke-width: 2.5; }
  .col { fill: color-mix(in srgb, var(--rc, var(--estrella)) 55%, #241b2e); stroke: var(--tinta); stroke-width: 2.5; transition: all 500ms ease; }
  .col.strong { fill: var(--rc, var(--estrella)); }
  .col.weak { fill: var(--brasa); }
  .flute { stroke: rgba(10, 7, 13, 0.35); stroke-width: 2; }
  .score { font-size: 12px; font-weight: 800; fill: var(--pergamino); font-variant-numeric: tabular-nums; paint-order: stroke; stroke: var(--tinta); stroke-width: 4px; stroke-linejoin: round; }
  .name { font-family: var(--f-titulo); font-weight: 700; font-size: 12.5px; fill: var(--pergamino); paint-order: stroke; stroke: var(--tinta); stroke-width: 4px; stroke-linejoin: round; }
  .name.strong { fill: var(--pergamino); text-decoration: underline; text-decoration-color: var(--rc, var(--estrella)); }
  .name.weak { fill: #ffb8a8; }
</style>
