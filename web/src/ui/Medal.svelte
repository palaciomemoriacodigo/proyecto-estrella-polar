<script lang="ts" module>
  // Cada medalla toma uno de los colores de región, por su orden en la lista de logros.
  const COLORS = ['#3ee6cf', '#a98bff', '#ff8a3d', '#ff4d8d', '#8ee05a'];
  export const medalColor = (index: number) => COLORS[((index % COLORS.length) + COLORS.length) % COLORS.length];
</script>

<script lang="ts">
  // Medalla de un logro: cinta, disco dentado y su icono. Conseguida, en color;
  // por conseguir, una silueta apagada que deja ver qué falta. Decoración: el
  // nombre y el estado los da el texto que la acompaña.
  import { ICONS, hasIcon } from './icons';

  let { icon, color = '#3ee6cf', got = false, size = 72 }: { icon?: string; color?: string; got?: boolean; size?: number } = $props();

  const rim = Array.from({ length: 24 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 24 - Math.PI / 2;
    const r = i % 2 ? 27.5 : 31;
    return `${(40 + r * Math.cos(a)).toFixed(1)},${(60 + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
</script>

<svg class="medal" class:got viewBox="0 0 80 96" width={size} height={size * 1.2} style:--c={color} aria-hidden="true" focusable="false">
  <!-- cinta -->
  <path class="tail left" d="M20 2 H38 L46 38 H28 Z" />
  <path class="tail right" d="M42 2 H60 L52 38 H34 Z" />
  <path class="stripe" d="M27 2 L 35 36 M53 2 L 45 36" />
  <!-- disco -->
  <polygon class="rim" points={rim} />
  <circle class="face" cx="40" cy="60" r="21" />
  {#if hasIcon(icon)}
    <g transform="translate(27 47) scale(1.08)"><path class="icon" d={ICONS[icon]} /></g>
  {/if}
  {#if got}<path class="shine" d="M24 50 A 18 18 0 0 1 36 41" />{/if}
</svg>

<style>
  .medal { display: block; overflow: visible; flex: none; }
  .tail { stroke: var(--tinta); stroke-width: 2.5; stroke-linejoin: round; fill: #2a2133; }
  .stripe { fill: none; stroke: rgba(239, 230, 216, 0.12); stroke-width: 3; }
  .rim { fill: #2a2133; stroke: var(--tinta); stroke-width: 3; stroke-linejoin: round; stroke-dasharray: 3 3; }
  .face { fill: #120d18; stroke: var(--tinta); stroke-width: 2.5; }
  .icon { fill: none; stroke: #3f3150; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

  .got .tail.left { fill: color-mix(in srgb, var(--c) 70%, var(--tinta)); }
  .got .tail.right { fill: var(--c); }
  .got .stripe { stroke: rgba(255, 255, 255, 0.35); }
  .got .rim { fill: var(--c); stroke-dasharray: none; }
  .got .face { fill: var(--tinta); }
  .got .icon { stroke: var(--pergamino); stroke-width: 2.1; }
  .shine { fill: none; stroke: rgba(255, 255, 255, 0.55); stroke-width: 3; stroke-linecap: round; }
</style>
