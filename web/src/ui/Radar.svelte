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
    onset,
  }: {
    values: { dim: string; score: number | null }[];
    names: Record<string, Text>;
    lowest?: string[];
    highest?: string[];
    label: string;
    /** Si se pasa, los radios se pueden arrastrar: devuelve (dimensión, valor 0–10). */
    onset?: (dim: string, value: number) => void;
  } = $props();

  let svg: SVGSVGElement | undefined = $state();
  let dragging: number | null = null;

  function pick(e: PointerEvent, axis?: number) {
    if (!svg || !onset) return null;
    const m = svg.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const dx = p.x - CX, dy = p.y - CY;
    let i = axis;
    if (i === undefined) {
      const a = Math.atan2(dy, dx) + Math.PI / 2;
      i = Math.round(((a < 0 ? a + 2 * Math.PI : a) / (2 * Math.PI)) * n) % n;
    }
    const ang = angle(i);
    const along = dx * Math.cos(ang) + dy * Math.sin(ang);
    const v = Math.max(0, Math.min(10, Math.round((along / R) * 10)));
    return { i, v };
  }
  function down(e: PointerEvent) {
    const r = pick(e);
    if (!r) return;
    dragging = r.i;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    onset!(values[r.i].dim, r.v);
  }
  function move(e: PointerEvent) {
    if (dragging === null) return;
    const r = pick(e, dragging);
    if (r) onset!(values[r.i].dim, r.v);
  }
  const up = () => (dragging = null);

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

<svg
  bind:this={svg}
  viewBox="-40 0 420 320"
  class="radar"
  class:editable={!!onset}
  role="img"
  aria-label={label}
  onpointerdown={onset ? down : undefined}
  onpointermove={onset ? move : undefined}
  onpointerup={onset ? up : undefined}
  onpointercancel={onset ? up : undefined}
>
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
  .radar.editable { cursor: pointer; touch-action: none; user-select: none; -webkit-user-select: none; }
  .radar.editable .dot { r: 6; }
  .ring { fill: rgba(10, 12, 24, 0.35); stroke: rgba(240, 192, 104, 0.18); stroke-width: 1; }
  .axis { stroke: rgba(240, 192, 104, 0.18); stroke-width: 1; stroke-dasharray: 2 3; }
  .shape {
    fill: rgba(240, 192, 104, 0.2);
    stroke: var(--estrella);
    stroke-width: 2;
    stroke-linejoin: round;
    filter: drop-shadow(0 0 8px rgba(255, 190, 100, 0.55));
    transition: all 500ms ease;
  }
  .dot { fill: var(--estrella); stroke: #fff0c8; stroke-width: 1; }
  .dot.low { fill: var(--brasa); }
  .dot.high { fill: var(--estrella-viva); }
  .name { font-size: 11.5px; fill: var(--pergamino); paint-order: stroke; stroke: var(--abismo); stroke-width: 3px; }
  .name.low { fill: #f0b3a6; }
  .name.high { fill: var(--estrella-viva); font-weight: 600; }
  .score { fill: var(--ceniza); font-variant-numeric: tabular-nums; }
</style>
