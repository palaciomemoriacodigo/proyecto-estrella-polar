<script lang="ts">
  // Fondo del juego: tinta con manchas de color y siluetas de montañas al pie,
  // como el decorado de un juego indie. Decoración pura: sin eventos ni lectura.
</script>

<div class="backdrop" aria-hidden="true">
  <div class="glow"></div>
  <svg class="hills" viewBox="0 0 1200 320" preserveAspectRatio="xMidYMax slice">
    <path class="far" d="M0 210 L80 170 L150 196 L240 120 L330 182 L420 140 L500 176 L600 96 L690 168 L780 132 L870 180 L960 112 L1050 170 L1130 140 L1200 168 V320 H0Z" />
    <path class="mid" d="M0 250 Q60 214 120 236 T240 228 Q300 196 360 230 T480 226 Q560 190 640 236 T800 228 Q860 200 920 238 T1040 226 Q1120 204 1200 232 V320 H0Z" />
    <!-- Bosque de pinos en silueta -->
    <path class="near" d="M0 320 V268 l18-30 l18 30 l14-24 l14 24 l20-40 l20 40 l12-20 l12 20 l22-36 l22 36 l16-26 l16 26 l18-32 l18 32 l14-22 l14 22 l24-44 l24 44 l12-18 l12 18 l20-34 l20 34 l16-28 l16 28 l18-30 l18 30 l14-22 l14 22 l22-38 l22 38 l16-26 l16 26 l20-36 l20 36 l12-20 l12 20 l24-42 l24 42 l16-24 l16 24 l18-32 l18 32 l14-22 l14 22 l20-36 l20 36 l16-26 l16 26 l22-40 l22 40 l14-22 l14 22 l18-30 l18 30 V320Z" />
  </svg>
  <div class="grain"></div>
</div>

<style>
  .backdrop { position: fixed; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; background: var(--abismo); }
  .glow {
    position: absolute;
    inset: -10%;
    background:
      radial-gradient(38% 30% at 18% 20%, rgba(169, 139, 255, 0.2), transparent 70%),
      radial-gradient(34% 26% at 85% 30%, rgba(62, 230, 207, 0.13), transparent 70%),
      radial-gradient(45% 30% at 55% 85%, rgba(255, 77, 109, 0.12), transparent 70%);
  }
  .hills { position: absolute; left: 0; right: 0; bottom: 0; width: 100%; height: 34vh; min-height: 180px; }
  .far { fill: #1d1528; }
  .mid { fill: #150f1e; }
  .near { fill: #0b0810; }
  .grain {
    position: absolute;
    inset: 0;
    opacity: 0.09;
    mix-blend-mode: overlay;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E");
  }
  @media print { .backdrop { display: none; } }
</style>
