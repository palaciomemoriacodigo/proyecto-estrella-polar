<script lang="ts">
  // Emblema de una rama: círculo de tinta con el color de su región y su icono (o inicial). Decorativo.
  import { ICONS, hasIcon } from './icons';
  let {
    icon,
    glyph = '',
    state = 'active',
    size = 44,
    color = 'var(--estrella)',
  }: { icon?: string; glyph?: string; state?: 'active' | 'done' | 'sealed'; size?: number; color?: string } = $props();
</script>

<svg class="emblem {state}" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false" style:--c={color}>
  <circle cx="24" cy="24" r="20.5" class="body" />
  {#if hasIcon(icon)}
    <g transform="translate(12 12)"><path d={ICONS[icon]} class="ico" /></g>
  {:else}
    <text x="24" y="30.5" text-anchor="middle" class="gl">{glyph}</text>
  {/if}
</svg>

<style>
  .emblem { flex: none; overflow: visible; }
  .body { fill: var(--tinta); stroke: var(--c); stroke-width: 3.5; }
  .ico { fill: none; stroke: var(--pergamino); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .gl { font-family: var(--f-titulo); font-size: 20px; font-weight: 800; fill: var(--pergamino); }
  .done .body { fill: var(--c); stroke: var(--tinta); }
  .done .ico { stroke: var(--tinta); stroke-width: 2.3; }
  .done .gl { fill: var(--tinta); }
  .sealed .body { stroke: var(--grieta); stroke-dasharray: 4 4; }
  .sealed .ico { stroke: var(--grieta); }
  .sealed .gl { fill: var(--ceniza); }
</style>
