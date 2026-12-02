<script lang="ts">
  // El guía del viaje: un búho de tinta con bufanda carmín, dibujo propio.
  // Es decoración: nunca lleva texto ni se anuncia al lector de pantalla.
  //   idle  → parpadea y se balancea
  //   happy → ojos sonrientes, alas arriba y un saltito (recompensa)
  //   think → mira hacia arriba (estados vacíos, dudas)
  //   Accesorios (D47): los que gana al subir de nivel (farol, gorro, capa).
  //   Por defecto, los que lleva según Ajustes; `gear` permite fijarlos (vista previa).
  import { game } from '../state/game.svelte';
  type Mood = 'idle' | 'happy' | 'think';
  let { mood = 'idle', size = 64, gear }: { mood?: Mood; size?: number; gear?: string[] } = $props();
  const worn = $derived(gear ?? game.gearWorn);
</script>

<svg
  class="guide {mood}"
  viewBox="0 0 100 112"
  width={size}
  height={size * 1.12}
  aria-hidden="true"
  focusable="false"
>
  <g class="bob">
    {#if worn.includes('capa')}
      <!-- capa de viaje, por detrás del cuerpo -->
      <path class="cape" d="M24 58 C 6 76, 6 100, 20 110 L 80 110 C 94 100, 94 76, 76 58 Z" />
      <path class="cape-in" d="M30 66 C 20 82, 20 98, 28 106 L 72 106 C 80 98, 80 82, 70 66 Z" />
    {/if}
    <!-- patas -->
    <path class="feet" d="M38 100 l-4 8 M42 100 v8 M46 100 l3 8 M58 100 l-3 8 M62 100 v8 M66 100 l4 8" />
    <!-- alas -->
    <path class="wing wl" d="M18 58 C 6 70, 8 90, 26 98 C 22 86, 24 70, 18 58 Z" />
    <path class="wing wr" d="M82 58 C 94 70, 92 90, 74 98 C 78 86, 76 70, 82 58 Z" />
    <!-- penachos -->
    <path class="body" d="M24 34 L16 8 L42 24 Z" />
    <path class="body" d="M76 34 L84 8 L58 24 Z" />
    <!-- cuerpo -->
    <path class="body" d="M50 18 C 78 18, 88 46, 86 70 C 84 92, 68 102, 50 102 C 32 102, 16 92, 14 70 C 12 46, 22 18, 50 18 Z" />
    <ellipse class="belly" cx="50" cy="82" rx="22" ry="17" />
    <path class="scallop" d="M38 78 q3 4 6 0 M48 78 q3 4 6 0 M43 86 q3 4 6 0 M53 86 q3 4 6 0 M58 78 q3 4 6 0" />
    <!-- disco facial -->
    <path class="face" d="M50 36 C 40 28, 22 32, 22 48 C 22 60, 36 64, 50 58 C 64 64, 78 60, 78 48 C 78 32, 60 28, 50 36 Z" />
    {#if mood === 'happy'}
      <path class="smile-eye" d="M28 49 Q 37 38 46 49 M54 49 Q 63 38 72 49" />
    {:else}
      <g class="eyes">
        <circle class="eye" cx="37" cy="47" r="11" />
        <circle class="eye" cx="63" cy="47" r="11" />
        <g class="look">
          <circle class="iris" cx="37" cy="47" r="6.5" />
          <circle class="iris" cx="63" cy="47" r="6.5" />
          <circle class="pupil" cx="37" cy="47" r="3.3" />
          <circle class="pupil" cx="63" cy="47" r="3.3" />
          <circle class="glint" cx="39.5" cy="44.5" r="1.6" />
          <circle class="glint" cx="65.5" cy="44.5" r="1.6" />
        </g>
      </g>
    {/if}
    <path class="beak" d="M45 56 L55 56 L50 65 Z" />
    {#if worn.includes('gorro')}
      <!-- gorro de explorador -->
      <ellipse class="hat ink-s" cx="50" cy="26" rx="29" ry="5.5" />
      <path class="hat-top ink-s" d="M35 26 C 35 12, 41 5, 50 5 C 59 5, 65 12, 65 26 Z" />
      <path class="hat-band" d="M35.5 20 H 64.5 V 25 H 35.5 Z" />
    {/if}
    <!-- bufanda: el mismo carmín que la bandera de la cumbre -->
    <path class="scarf" d="M24 64 Q 50 76 76 64 L 77 72 Q 50 84 23 72 Z" />
    <path class="scarf tail" d="M64 74 L 76 94 L 66 92 L 60 77 Z" />
    {#if worn.includes('capa')}<circle class="clasp ink-s" cx="34" cy="70" r="3.5" />{/if}
    {#if worn.includes('farol')}
      <!-- farol colgando del ala -->
      <circle class="lamp-halo" cx="92" cy="84" r="13" />
      <path class="lamp-handle" d="M86 72 Q 92 64 98 72" />
      <rect class="lamp-cap ink-s" x="86" y="72" width="12" height="4" rx="1" />
      <rect class="lamp ink-s" x="87" y="76" width="10" height="13" rx="2" />
      <rect class="lamp-cap ink-s" x="86" y="88" width="12" height="3" rx="1" />
    {/if}
  </g>
</svg>

<style>
  .guide { display: block; overflow: visible; flex: none; }
  .body, .wing, .belly, .face, .eye, .beak, .scarf {
    stroke: var(--tinta);
    stroke-width: 3.5;
    stroke-linejoin: round;
  }
  .body { fill: #5a4380; }
  .wing { fill: #3f2d5c; }
  .face { fill: #7d63a8; stroke-width: 0; }
  .belly { fill: #e6d6bb; stroke-width: 0; }
  .scallop { fill: none; stroke: #a8936f; stroke-width: 2; stroke-linecap: round; }
  .eye { fill: var(--pergamino); stroke-width: 3; }
  .iris { fill: var(--estrella); }
  .pupil { fill: var(--tinta); }
  .glint { fill: #fff; }
  .beak { fill: var(--ambar); stroke-width: 2.5; }
  .feet { fill: none; stroke: var(--ambar); stroke-width: 3.5; stroke-linecap: round; }
  .scarf { fill: var(--carmin); stroke-width: 3; }
  .ink-s { stroke: var(--tinta); stroke-width: 2.5; stroke-linejoin: round; }
  .cape { fill: #23486b; stroke: var(--tinta); stroke-width: 3.5; stroke-linejoin: round; }
  .cape-in { fill: #2f5f87; }
  .clasp { fill: var(--ambar); }
  .hat { fill: #8a6446; }
  .hat-top { fill: #a07a52; }
  .hat-band { fill: var(--carmin); }
  .lamp { fill: var(--ambar); }
  .lamp-cap { fill: #5d5468; }
  .lamp-handle { fill: none; stroke: var(--tinta); stroke-width: 2.5; stroke-linecap: round; }
  .lamp-halo { fill: var(--ambar); opacity: 0.25; animation: lamp 2.4s ease-in-out infinite; }
  @keyframes lamp { 0%, 100% { opacity: 0.15; } 50% { opacity: 0.35; } }
  .smile-eye { fill: none; stroke: var(--tinta); stroke-width: 4.5; stroke-linecap: round; }

  .eyes { transform-box: fill-box; transform-origin: center; animation: blink 5.2s infinite; }
  @keyframes blink { 0%, 93%, 100% { transform: scaleY(1); } 95% { transform: scaleY(0.08); } }
  .think .look { transform: translate(2.5px, -3px); }

  .bob { transform-origin: 50px 104px; }
  .idle .bob { animation: sway 3.6s ease-in-out infinite; }
  @keyframes sway { 0%, 100% { transform: rotate(-2deg); } 50% { transform: rotate(2deg); } }
  .happy .bob { animation: hop 900ms cubic-bezier(0.3, 1.5, 0.5, 1) 2 both; }
  @keyframes hop { 0%, 100% { transform: translateY(0); } 40% { transform: translateY(-10px) rotate(-4deg); } }
  .happy .wl { transform-origin: 18px 58px; transform: rotate(28deg); }
  .happy .wr { transform-origin: 82px 58px; transform: rotate(-28deg); }
</style>
