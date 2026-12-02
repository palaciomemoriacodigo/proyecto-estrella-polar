<script lang="ts">
  // Viñeta ilustrada de una región: cielo de su color, horizonte, su paisaje y,
  // si se pide, el búho de pie sobre el suelo. Decoración pura.
  import type { Snippet } from 'svelte';
  import type { Group } from '../engine/types';
  import Piece, { BIG, SMALL } from './scene/Piece.svelte';
  import Guide from './Guide.svelte';
  import { hash } from './worldLayout';

  type Mood = 'idle' | 'happy' | 'think';
  let { group, seed = '', owl = false, mood = 'idle', height = 130, framed = true, children }: {
    group: Group; seed?: string; owl?: boolean; mood?: Mood; height?: number; framed?: boolean; children?: Snippet;
  } = $props();

  const biome = $derived(group.biome);
  // Cada nodo o rama compone su viñeta con las mismas piezas en otro orden.
  const h = (k: string) => hash(`${group.id}:${seed}:${k}`);
  const big = $derived(h('big') < 0.5 ? 0 : 1);
  // En viñetas altas (cartas), el paisaje crece con ellas para no quedarse en el suelo.
  const k = $derived(Math.min(1.5, Math.max(1, height / 130)));
  const uid = $derived(`strip-${group.id}-${Math.floor(h('id') * 1e6)}`);
</script>

<div class="strip" class:bare={!framed} style:--c={group.color ?? '#3ee6cf'} aria-hidden="true">
  <svg viewBox="0 0 360 {height}" preserveAspectRatio="xMidYMax slice">
    <defs>
      <linearGradient id="{uid}-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color: color-mix(in srgb, {group.color ?? '#3ee6cf'} 26%, #120d18)" />
        <stop offset="1" style="stop-color: #120d18" />
      </linearGradient>
    </defs>
    <rect width="360" height={height} fill="url(#{uid}-sky)" />
    <circle cx={60 + h('moon') * 240} cy="26" r="11" class="moon" />
    <path class="far" d="M0 {height - 40} L 40 {height - 68} L 86 {height - 48} L 140 {height - 86} L 196 {height - 52} L 250 {height - 76} L 306 {height - 46} L 360 {height - 70} V {height} H 0 Z" />
    {#if biome}
      <g class="dim"><Piece {biome} kind={BIG[biome][1 - big]} x={168} y={height - 22} scale={0.66 * k} flip={h('f1') < 0.5} /></g>
      <Piece {biome} kind={BIG[biome][big]} x={294} y={height - 12} scale={0.92 * k} flip={h('f2') < 0.5} />
      <Piece {biome} kind={SMALL[biome][0]} x={104} y={height - 12} scale={1.25 * k} />
      <Piece {biome} kind={SMALL[biome][1]} x={214} y={height - 10} scale={1.3 * k} flip />
    {/if}
    <path class="ground" d="M0 {height - 16} Q 90 {height - 26} 180 {height - 17} T 360 {height - 19} V {height} H 0 Z" />
    {#if owl}
      <g transform="translate(26 {height - 66})"><Guide size={48} {mood} /></g>
    {/if}
  </svg>
  {#if children}<div class="over">{@render children()}</div>{/if}
</div>

<style>
  .strip {
    position: relative;
    border: 3px solid var(--tinta);
    border-radius: 16px;
    overflow: hidden;
    box-shadow: 0 6px 0 var(--tinta);
    background: var(--abismo);
  }
  svg { display: block; width: 100%; height: auto; max-height: 190px; }
  .strip.bare svg { max-height: none; }
  /* Sin marco: para meterla dentro de otra pieza (las cartas de nodo). */
  .strip.bare { border: none; border-radius: 0; box-shadow: none; }
  .moon { fill: var(--pergamino); opacity: 0.85; }
  .far { fill: color-mix(in srgb, var(--c) 16%, #120d18); stroke: var(--tinta); stroke-width: 2.5; stroke-linejoin: round; }
  .dim { filter: brightness(0.6) saturate(0.8); }
  .ground { fill: color-mix(in srgb, var(--c) 18%, #0d0912); stroke: var(--tinta); stroke-width: 3; }
  .over { position: absolute; inset: 0; }
</style>
