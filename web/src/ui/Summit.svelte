<script lang="ts">
  // La cumbre: el destino del mapa. Su anillo se colorea con el progreso total (0–1).
  import { ICONS } from './icons';
  let { level = 0, size = 72 }: { level?: number; size?: number } = $props();
  const R = 26;
  const arc = $derived.by(() => {
    const f = Math.min(Math.max(level, 0), 0.9999);
    if (f <= 0) return '';
    const a = 2 * Math.PI * f - Math.PI / 2;
    return `M 32 ${32 - R} A ${R} ${R} 0 ${f > 0.5 ? 1 : 0} 1 ${32 + R * Math.cos(a)} ${32 + R * Math.sin(a)}`;
  });
</script>

<svg class="summit" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <circle cx="32" cy="32" r={R} class="body" />
  {#if arc}<path d={arc} class="arc" />{/if}
  <g transform="translate(17 16) scale(1.25)"><path d={ICONS.cumbre} class="ico" /></g>
</svg>

<style>
  .summit { flex: none; overflow: visible; }
  .body { fill: var(--tinta); stroke: var(--pergamino); stroke-width: 3; }
  .arc { fill: none; stroke: var(--estrella); stroke-width: 6; stroke-linecap: round; }
  .ico { fill: none; stroke: var(--pergamino); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
</style>
