<script lang="ts">
  // Radar genérico para lecturas de escalas (Rueda, SDT y futuras).
  import { tx } from '../i18n/i18n';
  import type { Text } from '../engine/types';

  let {
    values,
    names,
    lowest = [],
    highest = [],
    label,
  }: {
    values: { dim: string; score: number | null }[];
    names: Record<string, Text>;
    lowest?: string[];
    highest?: string[];
    label: string;
  } = $props();

  const CX = 170, CY = 158, R = 100;
  const n = $derived(values.length);
  const angle = (i: number) => (2 * Math.PI * i) / n - Math.PI / 2;
  const at = (i: number, r: number) => [CX + r * Math.cos(angle(i)), CY + r * Math.sin(angle(i))] as const;
  const fmt = (s: number) => (s / 10).toFixed(1).replace(/\.0$/, '');
  const shape = $derived(
    values.map((v, i) => at(i, ((v.score ?? 0) / 100) * R).join(',')).join(' '),
  );
  const answered = $derived(values.filter((v) => v.score !== null).length);
</script>

<svg viewBox="-40 0 420 320" class="radar" role="img" aria-label={label}>
  {#each [0.25, 0.5, 0.75, 1] as k}
    <polygon
      points={values.map((_, i) => at(i, R * k).join(',')).join(' ')}
      class="ring"
    />
  {/each}
  {#each values as _, i}
    {@const [x, y] = at(i, R)}
    <line x1={CX} y1={CY} x2={x} y2={y} class="axis" />
  {/each}
  {#if answered >= 3}
    <polygon points={shape} class="shape" />
  {/if}
  {#each values as v, i}
    {#if v.score !== null}
      {@const [x, y] = at(i, (v.score / 100) * R)}
      <circle cx={x} cy={y} r="4" class="dot" class:low={lowest.includes(v.dim)} class:high={highest.includes(v.dim)} />
    {/if}
    {@const [lx, ly] = at(i, R + 26)}
    <text
      x={lx}
      y={ly}
      text-anchor={Math.abs(lx - CX) < 8 ? 'middle' : lx > CX ? 'start' : 'end'}
      dominant-baseline="middle"
      class="name"
      class:low={lowest.includes(v.dim)}
      class:high={highest.includes(v.dim)}
    >
      {tx(names[v.dim])}
      <tspan class="score">{v.score === null ? '·' : fmt(v.score)}</tspan>
    </text>
  {/each}
</svg>

<style>
  .radar { width: 100%; max-width: 420px; display: block; margin: 0 auto; overflow: visible; }
  .ring { fill: none; stroke: var(--grieta); stroke-width: 1; }
  .axis { stroke: var(--grieta); stroke-width: 1; }
  .shape { fill: rgba(242, 196, 109, 0.22); stroke: var(--estrella); stroke-width: 2; stroke-linejoin: round; transition: all 500ms ease; }
  .dot { fill: var(--estrella); }
  .dot.low { fill: var(--brasa); }
  .dot.high { fill: var(--estrella-viva); }
  .name { font-size: 11.5px; fill: var(--pergamino); }
  .name.low { fill: #f0b3a6; }
  .name.high { fill: var(--estrella-viva); font-weight: 600; }
  .score { fill: var(--ceniza); font-variant-numeric: tabular-nums; }
</style>
