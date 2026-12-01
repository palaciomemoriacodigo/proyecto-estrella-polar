<script lang="ts">
  // Icono propio por nombre (ver icons.ts). Siempre decorativo: el texto lo acompaña.
  import { ICONS } from './icons';
  let { name, size = 20 }: { name: string; size?: number } = $props();
</script>

<svg class="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
  <path d={ICONS[name] ?? ''} />
</svg>

<style>
  .icon { fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; flex: none; }
</style>
