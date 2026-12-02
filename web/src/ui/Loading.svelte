<script lang="ts">
  // Mientras llega el contenido (D51): el búho camina con su farol por un camino que
  // avanza. Sin texto visible: los textos aún no se han cargado. Si falla la carga,
  // el búho se para pensativo junto al mensaje.
  import type { Snippet } from 'svelte';
  import Guide from './Guide.svelte';
  let { failed = false, children }: { failed?: boolean; children?: Snippet } = $props();
</script>

<div class="loading" role={failed ? undefined : 'status'} aria-label={failed ? undefined : 'Cargando el viaje… / Loading the journey…'} aria-busy={!failed}>
  <div class="walker" class:still={failed}>
    <Guide size={96} mood={failed ? 'think' : 'idle'} gear={['farol']} />
  </div>
  <svg class="path" viewBox="0 0 240 30" aria-hidden="true">
    <path class="edge" d="M0 15 Q 60 5 120 15 T 240 15" />
    <path class="road" d="M0 15 Q 60 5 120 15 T 240 15" />
    <path class="dash" class:still={failed} d="M0 15 Q 60 5 120 15 T 240 15" />
  </svg>
  {#if children}<div class="msg">{@render children()}</div>{/if}
</div>

<style>
  .loading { display: grid; justify-items: center; gap: 4px; margin-top: 24vh; }
  .walker { animation: waddle 0.42s ease-in-out infinite; }
  .walker.still { animation: none; }
  @keyframes waddle { 0%, 100% { transform: translateY(0) rotate(-5deg); } 50% { transform: translateY(-6px) rotate(5deg); } }
  .path { width: min(240px, 70vw); }
  .edge { fill: none; stroke: var(--tinta); stroke-width: 15; stroke-linecap: round; }
  .road { fill: none; stroke: #4a3b4c; stroke-width: 10; stroke-linecap: round; }
  .dash { fill: none; stroke: rgba(239, 230, 216, 0.45); stroke-width: 2; stroke-dasharray: 5 9; stroke-linecap: round; animation: march 0.6s linear infinite; }
  .dash.still { animation: none; }
  @keyframes march { to { stroke-dashoffset: 14; } }
  .msg { margin-top: 14px; max-width: 34em; }
</style>
