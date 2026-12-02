<script lang="ts">
  // El guía hablando: búho a la izquierda y bocadillo de pergamino, como la caja
  // de diálogo de un juego. El contenido (pregunta, aviso…) va dentro tal cual.
  import type { Snippet } from 'svelte';
  import Guide from './Guide.svelte';

  type Mood = 'idle' | 'happy' | 'think';
  let { mood = 'idle', size = 64, children }: { mood?: Mood; size?: number; children: Snippet } = $props();
</script>

<div class="say">
  <Guide {mood} {size} />
  <div class="bubble">{@render children()}</div>
</div>

<style>
  /* Enlaces dentro del bocadillo: tinta sobre pergamino, para que se lean. */
  .bubble :global(a) { color: #3a2a7a; font-weight: 600; }
  .say { display: grid; grid-template-columns: auto 1fr; align-items: end; gap: 14px; }
  .bubble {
    position: relative;
    background: var(--pergamino);
    color: var(--tinta);
    border: 3px solid var(--tinta);
    border-radius: 16px 16px 16px 6px;
    padding: 14px 16px;
    box-shadow: 0 6px 0 var(--tinta);
    margin-bottom: 18px;
  }
  /* Cola del bocadillo hacia el búho. */
  .bubble::before,
  .bubble::after {
    content: '';
    position: absolute;
    left: -15px;
    bottom: 10px;
    border-style: solid;
    border-width: 9px 15px 9px 0;
    border-color: transparent var(--tinta) transparent transparent;
  }
  .bubble::after { left: -10px; border-color: transparent var(--pergamino) transparent transparent; }
  /* Dentro del pergamino el texto es tinta, sin la sombra de cartel. */
  .bubble :global(h1),
  .bubble :global(h2),
  .bubble :global(p) { color: var(--tinta); text-shadow: none; margin: 0; }
  .bubble :global(h2::after) { display: none; }
  .bubble :global(.muted) { color: #4a3d55; }
  .bubble :global(* + *) { margin-top: 6px; }
  @media (max-width: 420px) {
    .say { gap: 10px; }
    .bubble { padding: 12px 13px; }
  }
</style>
