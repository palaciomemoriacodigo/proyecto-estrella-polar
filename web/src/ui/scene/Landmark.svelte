<svelte:options namespace="svg" />

<script lang="ts">
  // Edificio de una rama en el mapa (dibujo propio). Se elige por el `icon` de la rama:
  // rueda → molino, ikigai → fuente, foco → faro, circulo → pozo, pilares → templo,
  // triada → castillo de tres torres, ola → cascada, cuadrante → fragua,
  // sendas → puerta de tres arcos, llama → brasero, balanza → pórtico con balanza,
  // brote → cabaña con huerto. Cualquier otro, una torre.
  // Centro en (0, 0); el suelo en y = 22 (a escala 1,3 en el mapa). Estados: sin empezar, en marcha, completa, sellada.
  type State = 'idle' | 'progress' | 'done' | 'sealed';
  let { kind, x, y, color, state }: { kind?: string; x: number; y: number; color: string; state: State } = $props();
  const on = $derived(state === 'progress' || state === 'done');
</script>

<g class="lm {state}" transform="translate({x} {y}) scale(1.3)" style:--c={color}>
  {#if state === 'done'}<circle cx="0" cy="-4" r="36" class="aura" />{/if}
  <!-- Explanada del color de la región: el edificio es un destino del camino. -->
  <ellipse cx="0" cy="22" rx="33" ry="8.5" class="plaza" />

  {#if kind === 'rueda'}
    <path class="wall ink" d="M-13 22 L-9 -12 L9 -12 L13 22 Z" />
    <path class="roof ink" d="M-12 -12 L0 -24 L12 -12 Z" />
    <path class="door" d="M-4 22 v-9 a4 4 0 0 1 8 0 v9 Z" />
    <circle class="win ink thin" cx="0" cy="-2" r="3.5" />
    <g class="sails" class:spin={on}>
      <path class="wood ink thin" d="M-1.6 -36 h3.2 v40 h-3.2 Z M-20 -17.6 v3.2 h40 v-3.2 Z" />
      <path class="cloth ink thin" d="M1.6 -36 h7 v15 h-7 Z M-1.6 4 h-7 v-15 h7 Z M-20 -14.4 v-7 h15 v7 Z M20 -17.6 v7 h-15 v-7 Z" />
    </g>
    <circle class="wood ink thin" cx="0" cy="-16" r="3" />
  {:else if kind === 'ikigai'}
    <ellipse class="stone ink" cx="0" cy="15" rx="25" ry="8" />
    <ellipse class="water" cx="0" cy="14" rx="19" ry="5" />
    <path class="stone ink" d="M-4 13 V-10 H4 V13 Z" />
    <ellipse class="stone ink" cx="0" cy="-11" rx="13" ry="4.5" />
    <path class="jet" class:flow={on} d="M-11 -11 Q -18 -2 -17 12 M11 -11 Q 18 -2 17 12 M-5 -13 Q -8 -2 -9 13 M5 -13 Q 8 -2 9 13" />
    <circle class="win ink thin" cx="0" cy="-15" r="3" />
  {:else if kind === 'foco'}
    {#if on}<path class="beam" d="M0 -27 L -46 -40 L -46 -14 Z M0 -27 L 46 -40 L 46 -14 Z" />{/if}
    <path class="wall ink" d="M-9 22 L-6 -20 L6 -20 L9 22 Z" />
    <path class="band" d="M-8.2 10 L8.2 10 L7.6 2 L-7.6 2 Z M-7.1 -6 L7.1 -6 L6.6 -13 L-6.6 -13 Z" />
    <rect class="stone ink thin" x="-10" y="-23" width="20" height="4" rx="1" />
    <rect class="win ink thin" x="-5" y="-33" width="10" height="10" rx="1.5" />
    <path class="roof ink" d="M-7 -33 L0 -41 L7 -33 Z" />
    <path class="door" d="M-3 22 v-7 a3 3 0 0 1 6 0 v7 Z" />
  {:else if kind === 'circulo'}
    <path class="wood" d="M-15 2 V-22 M15 2 V-22" />
    <path class="roof ink" d="M-21 -20 L0 -34 L21 -20 Z" />
    <path class="rope" d="M0 -20 V-6" /><rect class="wood ink thin" x="-3.5" y="-7" width="7" height="6" rx="1" />
    <path class="stone ink" d="M-17 2 V18 a17 5 0 0 0 34 0 V2 Z" />
    <ellipse class="stone ink" cx="0" cy="2" rx="17" ry="5" />
    <ellipse class="win" cx="0" cy="2.5" rx="12" ry="3" />
  {:else if kind === 'pilares'}
    <rect class="stone ink" x="-25" y="14" width="50" height="8" rx="1" />
    {#each [-18, -8, 2, 12] as cx}<rect class="stone ink thin" x={cx} y="-10" width="6" height="24" />{/each}
    <rect class="stone ink" x="-25" y="-16" width="50" height="6" rx="1" />
    <path class="roof ink" d="M-27 -16 L0 -32 L27 -16 Z" />
    <path class="win" d="M-8 -19 L0 -25 L8 -19 Z" />
    <rect class="win" x="-12" y="-6" width="20" height="18" opacity="0.55" />
  {:else if kind === 'triada'}
    <path class="wall ink" d="M-23 22 V-8 h3 v-4 h3 v4 h3 v-4 h3 v4 h0 V22 Z" />
    <path class="wall ink" d="M11 22 V-8 h3 v-4 h3 v4 h3 v-4 h3 v4 V22 Z" />
    <path class="wall ink" d="M-7 22 V-22 H7 V22 Z" />
    <path class="roof ink" d="M-9 -22 L0 -36 L9 -22 Z" />
    <rect class="win ink thin" x="-3" y="-14" width="6" height="8" rx="3" />
    <rect class="win ink thin" x="-18" y="0" width="5" height="6" rx="2.5" />
    <rect class="win ink thin" x="16" y="0" width="5" height="6" rx="2.5" />
    <path class="door" d="M-4 22 v-8 a4 4 0 0 1 8 0 v8 Z" />
  {:else if kind === 'ola'}
    <path class="stone ink" d="M-27 22 L-23 -18 L-8 -28 L7 -24 L23 -10 L27 22 Z" />
    <path class="stone-l" d="M7 -24 L23 -10 L27 22 L12 22 Z" />
    <path class="fall ink thin" d="M-7 -25 C -6 -10, -8 4, -7 16 L 5 16 C 4 4, 6 -10, 5 -24 Z" />
    <path class="foam" class:flow={on} d="M-4 -22 V 14 M0 -23 V 14 M3 -22 V 14" />
    <ellipse class="water ink thin" cx="-1" cy="18" rx="16" ry="4" />
  {:else if kind === 'cuadrante'}
    <path class="chim ink thin" d="M8 -28 h7 v14 h-7 Z" />
    {#if on}<circle class="smoke" cx="11.5" cy="-33" r="3.5" /><circle class="smoke late" cx="14" cy="-40" r="4.5" />{/if}
    <path class="wall ink" d="M-20 22 V-6 H20 V22 Z" />
    <path class="roof ink" d="M-24 -6 L0 -26 L24 -6 Z" />
    <path class="win ink thin" d="M-6 22 V6 a6 6 0 0 1 12 0 V22 Z" />
    <path class="anvil ink thin" d="M-22 22 v-4 h-4 v-3 h12 v3 h-3 v4 Z" />
  {:else if kind === 'sendas'}
    <path class="stone ink" d="M-28 22 V-14 L-20 -22 H20 L28 -14 V22 Z" />
    <path class="door" d="M-23 22 V2 a5 6 0 0 1 10 0 V22 Z M-5 22 V-4 a5 6 0 0 1 10 0 V22 Z M13 22 V2 a5 6 0 0 1 10 0 V22 Z" />
    <path class="win" d="M-5 22 V-4 a5 6 0 0 1 10 0 V22 Z" opacity="0.7" />
    <path class="pennant ink thin" d="M0 -22 V-36 M0 -36 L12 -32 L0 -28 Z" />
  {:else if kind === 'llama'}
    <path class="stone ink" d="M-14 22 L-10 4 L10 4 L14 22 Z" />
    <path class="stone ink" d="M-19 4 Q 0 14 19 4 Z" />
    {#if on}
      <path class="flame-o" d="M0 4 C -14 -6, -8 -22, 0 -34 C 8 -22, 14 -6, 0 4 Z" />
      <path class="flame-i" d="M0 4 C -6 -2, -4 -12, 0 -20 C 4 -12, 6 -2, 0 4 Z" />
    {:else}
      <path class="ember" d="M-6 4 q 6 -6 12 0 Z" />
    {/if}
  {:else if kind === 'balanza'}
    <path class="stone ink" d="M-24 22 V-14 h7 V22 Z M17 22 V-14 h7 V22 Z" />
    <path class="stone ink" d="M-27 -14 h54 v-7 h-54 Z" />
    <path class="rope" d="M0 -14 V-6 M-12 -6 H12 M-12 -6 L-16 6 M-12 -6 L-8 6 M12 -6 L8 4 M12 -6 L16 4" />
    <path class="win ink thin" d="M-18 6 h12 a6 3 0 0 1 -12 0 Z M6 4 h12 a6 3 0 0 1 -12 0 Z" />
  {:else if kind === 'brote'}
    <path class="wall ink" d="M-22 22 V-2 H6 V22 Z" />
    <path class="roof ink" d="M-26 -2 L-8 -20 L10 -2 Z" />
    <rect class="win ink thin" x="-17" y="4" width="7" height="7" rx="1" />
    <path class="door" d="M-6 22 v-9 a3.5 3.5 0 0 1 7 0 v9 Z" />
    <rect class="wood ink thin" x="8" y="14" width="20" height="8" rx="1" />
    <path class="sprout" d="M12 14 v-5 M12 10 q -4 -2 -5 -5 M18 14 v-7 M18 9 q 4 -2 5 -6 M24 14 v-4" />
    <path class="leaf ink thin" d="M18 6 c -6 -6 -2 -14 0 -18 c 2 4 6 12 0 18 Z" />
  {:else}
    <path class="wall ink" d="M-10 22 V-18 H10 V22 Z" />
    <path class="roof ink" d="M-13 -18 L0 -32 L13 -18 Z" />
    <rect class="win ink thin" x="-3" y="-10" width="6" height="8" rx="3" />
  {/if}

  {#if state === 'done'}
    <path class="flagpole" d="M20 -14 V-38" /><path class="flag ink thin" d="M20 -38 L33 -34 L20 -30 Z" />
  {/if}
</g>

<style>
  .lm { --wood: #6b4a35; --stone: #5d5468; --stone-l: #7a7086; }
  .ink { stroke: var(--tinta); stroke-width: 2.5; stroke-linejoin: round; }
  .ink.thin { stroke-width: 1.8; }
  .plaza { fill: color-mix(in srgb, var(--c) 28%, #1a1424); stroke: var(--tinta); stroke-width: 2.5; }
  .aura { fill: var(--c); opacity: 0.18; }
  .wall { fill: #3d3248; }
  .stone { fill: var(--stone); }
  .stone-l { fill: var(--stone-l); opacity: 0.6; }
  .roof { fill: color-mix(in srgb, var(--c) 45%, #2a1f2a); }
  .wood { fill: var(--wood); stroke: var(--wood); stroke-width: 3; stroke-linecap: round; }
  .wood.ink { stroke: var(--tinta); stroke-width: 1.8; }
  .cloth { fill: #d9c9ae; }
  .door { fill: #120d18; }
  .band { fill: color-mix(in srgb, var(--c) 60%, #3d3248); }
  .rope { fill: none; stroke: #a8936f; stroke-width: 1.6; stroke-linecap: round; }
  .chim { fill: var(--stone); }
  .anvil { fill: #2e2836; }
  .pennant { fill: var(--c); }
  .sprout { fill: none; stroke: #8ee05a; stroke-width: 2.2; stroke-linecap: round; }
  .leaf { fill: #4b7f36; }
  .ember { fill: #ff6b57; }
  .water { fill: #2c2662; }
  .fall { fill: color-mix(in srgb, var(--c) 30%, #c9d8ff); }
  .foam { fill: none; stroke: #ffffff; stroke-width: 1.4; stroke-dasharray: 3 6; opacity: 0.7; }
  .jet { fill: none; stroke: color-mix(in srgb, var(--c) 40%, #c9d8ff); stroke-width: 2; stroke-linecap: round; stroke-dasharray: 3 5; }
  .flagpole { stroke: var(--pergamino); stroke-width: 2; stroke-linecap: round; }
  .flag { fill: var(--c); }

  /* Luces: apagadas sin empezar, del color de la región en marcha, plenas al completar. */
  .win { fill: #1a1424; }
  .progress .win { fill: color-mix(in srgb, var(--c) 70%, #1a1424); }
  .done .win { fill: var(--c); }
  .idle { filter: saturate(0.6) brightness(0.85); }
  .sealed { filter: grayscale(1) brightness(0.7); opacity: 0.75; }

  .beam { fill: var(--c); opacity: 0.16; transform-box: view-box; animation: beam 3.2s ease-in-out infinite; }
  @keyframes beam { 0%, 100% { opacity: 0.08; } 50% { opacity: 0.26; } }
  .sails { transform-box: fill-box; transform-origin: center; }
  .sails.spin { animation: spin 9s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .flow { animation: flow 0.9s linear infinite; }
  @keyframes flow { to { stroke-dashoffset: -9; } }
  .smoke { fill: #5d5468; opacity: 0.6; animation: smoke 2.6s ease-out infinite; }
  .smoke.late { animation-delay: -1.3s; }
  @keyframes smoke { from { transform: translateY(4px); opacity: 0.6; } to { transform: translateY(-10px); opacity: 0; } }
  .flame-o { fill: var(--ambar); stroke: var(--tinta); stroke-width: 2.2; stroke-linejoin: round; transform-box: fill-box; transform-origin: bottom; animation: flicker 0.9s ease-in-out infinite alternate; }
  .flame-i { fill: var(--c); transform-box: fill-box; transform-origin: bottom; animation: flicker 0.7s ease-in-out infinite alternate-reverse; }
  @keyframes flicker { from { transform: scale(1, 1); } to { transform: scale(0.9, 1.1) skewX(-4deg); } }
</style>
