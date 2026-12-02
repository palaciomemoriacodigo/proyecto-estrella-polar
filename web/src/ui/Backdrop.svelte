<script lang="ts">
  import { calm } from '../lib/motion';
  // Fondo del juego. Sin región: tinta con manchas de color y montañas al pie.
  // Con región (al jugar o abrir una rama): su color y su horizonte, que se hunde
  // un poco al bajar por la página. El paisaje detallado va en la viñeta (SceneStrip).
  import { fade } from 'svelte/transition';
  import { game } from '../state/game.svelte';
  import { scene } from '../lib/scene.svelte';

  const group = $derived(scene.group ? game.content?.groups.find((g) => g.id === scene.group) : undefined);
  const biome = $derived(group?.biome);

  let sy = $state(0);
  $effect(() => {
    if (calm()) return;
    const on = () => (sy = window.scrollY);
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  });
</script>

<div class="backdrop" aria-hidden="true">
  <div class="glow"></div>
  {#if biome && group}
    {#key group.id}
      <div class="scene" style:--c={group.color ?? '#3ee6cf'} transition:fade={{ duration: 400 }}>
        <div class="tint"></div>
        <svg class="layer l-far" viewBox="0 0 1200 360" preserveAspectRatio="xMidYMax slice" style:transform="translateY({Math.min(sy * 0.05, 40)}px)">
          <path class="far-hills" d="M0 250 L90 190 L170 226 L280 150 L380 214 L470 170 L560 210 L680 120 L790 200 L880 156 L980 214 L1080 140 L1200 200 V360 H0Z" />
          <path class="mid-ground" d="M0 300 Q 150 262 300 290 T 600 284 Q 760 254 900 290 T 1200 280 V360 H0Z" />
        </svg>
      </div>
    {/key}
  {:else}
    <svg class="hills" viewBox="0 0 1200 320" preserveAspectRatio="xMidYMax slice">
      <path class="far" d="M0 210 L80 170 L150 196 L240 120 L330 182 L420 140 L500 176 L600 96 L690 168 L780 132 L870 180 L960 112 L1050 170 L1130 140 L1200 168 V320 H0Z" />
      <path class="mid" d="M0 250 Q60 214 120 236 T240 228 Q300 196 360 230 T480 226 Q560 190 640 236 T800 228 Q860 200 920 238 T1040 226 Q1120 204 1200 232 V320 H0Z" />
      <!-- Bosque de pinos en silueta -->
      <path class="near" d="M0 320 V268 l18-30 l18 30 l14-24 l14 24 l20-40 l20 40 l12-20 l12 20 l22-36 l22 36 l16-26 l16 26 l18-32 l18 32 l14-22 l14 22 l24-44 l24 44 l12-18 l12 18 l20-34 l20 34 l16-28 l16 28 l18-30 l18 30 l14-22 l14 22 l22-38 l22 38 l16-26 l16 26 l20-36 l20 36 l12-20 l12 20 l24-42 l24 42 l16-24 l16 24 l18-32 l18 32 l14-22 l14 22 l20-36 l20 36 l16-26 l16 26 l22-40 l22 40 l14-22 l14 22 l18-30 l18 30 l16-26 l16 26 l20-38 l20 38 l14-22 l14 22 l18-32 l18 32 l22-40 l22 40 l12-20 l12 20 l16-28 l16 28 l14-22 l14 22 V320Z" />
    </svg>
  {/if}
  <div class="grain"></div>
</div>

<style>
  .backdrop { position: fixed; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; background: var(--cielo); transition: background 2s ease; }
  .glow {
    position: absolute;
    inset: -10%;
    background:
      radial-gradient(38% 30% at 18% 20%, var(--luz1), transparent 70%),
      radial-gradient(34% 26% at 85% 30%, var(--luz2), transparent 70%),
      radial-gradient(45% 30% at 55% 85%, var(--luz3), transparent 70%);
  }
  .hills { position: absolute; left: 0; right: 0; bottom: 0; width: 100%; height: 34vh; min-height: 180px; }
  .far { fill: #1d1528; }
  .mid { fill: #150f1e; }
  .near { fill: #0b0810; }

  /* Escena de región: más tenue que el mapa, para que el texto mande. */
  .scene { position: absolute; inset: 0; }
  .tint { position: absolute; inset: 0; background: radial-gradient(80% 50% at 50% 100%, color-mix(in srgb, var(--c) 22%, transparent), transparent 75%); }
  .layer { position: absolute; left: 0; right: 0; bottom: 0; width: 100%; height: 46vh; min-height: 240px; will-change: transform; }
  .far-hills { fill: color-mix(in srgb, var(--c) 16%, #120d18); stroke: var(--tinta); stroke-width: 3; }
  .mid-ground { fill: color-mix(in srgb, var(--c) 12%, #0d0912); }
  .grain {
    position: absolute;
    inset: 0;
    opacity: 0.09;
    mix-blend-mode: overlay;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E");
  }
  @media print { .backdrop { display: none; } }
</style>
