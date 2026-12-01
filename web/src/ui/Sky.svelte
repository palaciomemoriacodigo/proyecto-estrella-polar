<script lang="ts">
  // El cielo nocturno detrás de todo el juego: estrellas fijas generadas con una
  // semilla (siempre el mismo cielo), unas pocas que titilan, nebulosa y viñeta.
  // Es decoración pura: no recibe eventos y los lectores de pantalla lo ignoran.

  function rng(seed: number) {
    return () => {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const r = rng(1911);
  const TINTS = ['#ffffff', '#ffffff', '#ffffff', '#ffe9c2', '#cfe6ff'];
  const stars = Array.from({ length: 230 }, (_, i) => {
    const big = r() < 0.06;
    return {
      x: r() * 1000,
      y: r() * 1000,
      s: big ? 1.1 + r() * 0.9 : 0.25 + r() * 0.7,
      o: big ? 0.85 : 0.25 + r() * 0.55,
      c: TINTS[Math.floor(r() * TINTS.length)],
      tw: i % 9 === 0,
      d: (r() * 6).toFixed(2),
      dur: (3 + r() * 4).toFixed(2),
    };
  });
</script>

<div class="sky" aria-hidden="true">
  <div class="nebula"></div>
  <svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice">
    {#each stars as st}
      <circle
        cx={st.x}
        cy={st.y}
        r={st.s}
        fill={st.c}
        opacity={st.o}
        class:tw={st.tw}
        style:animation-delay="{st.d}s"
        style:animation-duration="{st.dur}s"
      />
    {/each}
  </svg>
  <div class="vignette"></div>
</div>

<style>
  .sky { position: fixed; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; background: var(--abismo); }
  .nebula {
    position: absolute;
    inset: -20%;
    background:
      radial-gradient(40% 30% at 22% 18%, rgba(110, 74, 190, 0.22), transparent 70%),
      radial-gradient(35% 28% at 82% 32%, rgba(32, 120, 140, 0.18), transparent 70%),
      radial-gradient(50% 35% at 50% 110%, rgba(255, 138, 76, 0.1), transparent 70%),
      radial-gradient(30% 22% at 50% 4%, rgba(242, 196, 109, 0.14), transparent 70%);
    animation: drift 90s ease-in-out infinite alternate;
  }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .tw { animation: twinkle 4s ease-in-out infinite; }
  .vignette {
    position: absolute;
    inset: 0;
    background: radial-gradient(120% 90% at 50% 40%, transparent 55%, rgba(2, 3, 8, 0.85) 100%);
  }
  @keyframes twinkle { 0%, 100% { opacity: 0.2; } 50% { opacity: 1; } }
  @keyframes drift { from { transform: translate3d(-2%, -1%, 0) scale(1); } to { transform: translate3d(2%, 1.5%, 0) scale(1.06); } }
  @media print { .sky { display: none; } }
</style>
