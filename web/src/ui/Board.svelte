<script lang="ts">
  // Tablero donde se dibuja una lectura: madera oscura con remaches y la luz del
  // color de la región (`--rc`, lo pone ReadingView). Solo marco.
  import type { Snippet } from 'svelte';
  let { children }: { children: Snippet } = $props();
</script>

<div class="board">{@render children()}</div>

<style>
  .board {
    position: relative;
    padding: 18px 10px 14px;
    border: 3px solid var(--tinta);
    border-radius: 16px;
    box-shadow: inset 0 0 0 2px rgba(239, 230, 216, 0.08), 0 6px 0 var(--tinta);
    background:
      radial-gradient(circle at 14px 14px, #8a6446 3.5px, var(--tinta) 4.5px, transparent 5.5px),
      radial-gradient(circle at calc(100% - 14px) 14px, #8a6446 3.5px, var(--tinta) 4.5px, transparent 5.5px),
      radial-gradient(circle at 14px calc(100% - 14px), #8a6446 3.5px, var(--tinta) 4.5px, transparent 5.5px),
      radial-gradient(circle at calc(100% - 14px) calc(100% - 14px), #8a6446 3.5px, var(--tinta) 4.5px, transparent 5.5px),
      radial-gradient(70% 60% at 50% 45%, color-mix(in srgb, var(--rc, var(--estrella)) 16%, #1c1524), #130e1a 80%);
  }
</style>
