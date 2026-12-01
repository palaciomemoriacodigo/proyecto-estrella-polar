<script lang="ts">
  // Emblema de una rama: engaste octogonal con su icono (o su inicial). Decorativo.
  import { ICONS, hasIcon } from './icons';
  let {
    icon,
    glyph = '',
    state = 'active',
    size = 44,
  }: { icon?: string; glyph?: string; state?: 'active' | 'done' | 'sealed'; size?: number } = $props();
  const pts = Array.from({ length: 8 }, (_, i) => {
    const a = (Math.PI / 4) * i + Math.PI / 8;
    return `${(24 + 21 * Math.cos(a)).toFixed(2)},${(24 + 21 * Math.sin(a)).toFixed(2)}`;
  }).join(' ');
</script>

<svg class="emblem {state}" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
  <polygon points={pts} class="socket" />
  {#if hasIcon(icon)}
    <g transform="translate(12 12)"><path d={ICONS[icon]} class="ico" /></g>
  {:else}
    <text x="24" y="30" text-anchor="middle" class="gl">{glyph}</text>
  {/if}
</svg>

<style>
  .emblem { flex: none; overflow: visible; }
  .socket { fill: #0d1020; stroke: var(--estrella); stroke-width: 1.4; }
  .ico { fill: none; stroke: var(--estrella-viva); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
  .gl { font-family: var(--f-titulo); font-size: 17px; font-weight: 700; fill: var(--estrella-viva); }
  .done .socket { fill: #e3a54c; stroke: #fff0c8; filter: drop-shadow(0 0 6px rgba(255, 190, 100, 0.7)); }
  .done .ico { stroke: #2a1806; }
  .done .gl { fill: #2a1806; }
  .sealed .socket { stroke: #4a5070; stroke-dasharray: 3 3; }
  .sealed .ico { stroke: var(--ceniza); }
  .sealed .gl { fill: var(--ceniza); }
</style>
