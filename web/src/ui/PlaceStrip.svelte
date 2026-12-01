<script lang="ts">
  // Viñeta de un lugar del campamento para las pantallas que no son de una región:
  // cada una tiene su sitio en el mundo. Decoración pura (dibujo propio).
  import Guide from './Guide.svelte';
  import { rock, cloud } from './scene/shapes';

  type Place = 'mirador' | 'biblioteca' | 'bitacora' | 'pasos' | 'campamento' | 'reloj';
  let { place }: { place: Place } = $props();

  const ACCENT: Record<Place, string> = {
    mirador: '#3ee6cf', biblioteca: '#a98bff', bitacora: '#ffb23f', pasos: '#8ee05a', campamento: '#ff4d6d', reloj: '#8fb8ff',
  };
  const books = [
    ['#3ee6cf', 14, 30], ['#ff4d6d', 10, 26], ['#a98bff', 12, 32], ['#8ee05a', 9, 24], ['#ff8a3d', 13, 30], ['#efe6d8', 8, 22], ['#ff4d8d', 11, 28],
  ] as const;
  const shelf = (y: number, offset: number) => {
    let x = 34;
    return books.map((_, i) => {
      const b = books[(i + offset) % books.length];
      const r = { x, y: y - b[2], w: b[1], h: b[2], c: b[0] };
      x += b[1] + 2;
      return r;
    });
  };
</script>

<div class="strip" style:--c={ACCENT[place]} aria-hidden="true">
  <svg viewBox="0 0 360 120" preserveAspectRatio="xMidYMax slice">
    <defs>
      <linearGradient id="place-sky-{place}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color: color-mix(in srgb, {ACCENT[place]} 24%, #120d18)" />
        <stop offset="1" stop-color="#120d18" />
      </linearGradient>
    </defs>
    <rect width="360" height="120" fill="url(#place-sky-{place})" />

    {#if place === 'mirador'}
      <!-- Mirador: el búho mira el viaje desde una roca con catalejo. -->
      <path class="far" d="M0 92 L50 64 L92 82 L140 48 L170 70 L210 56 L250 84 L300 60 L360 86 V120 H0 Z" />
      <path class="pole" d="M140 48 V 28" /><path class="flagc" d="M140 28 L 156 33 L 140 38 Z" />
      <path class="cloud" d={cloud(70, 40, 48)} />
      <path class="rockc ink" d={rock(270, 112, 140, 46, 3)} />
      <path class="wood" d="M262 74 L 250 100 M262 74 L 274 100 M262 74 L 262 100" />
      <g transform="rotate(-24 262 70)"><rect class="tube ink" x="236" y="64" width="54" height="12" rx="3" /><rect class="ring ink" x="282" y="62" width="10" height="16" rx="2" /></g>
      <path class="ground" d="M0 108 Q 120 98 240 106 T 360 104 V120 H0 Z" />
      <g transform="translate(150 60)"><Guide size={46} mood="think" /></g>
    {:else if place === 'biblioteca'}
      <!-- Biblioteca: estantería con libros del color de cada región y un grimorio abierto. -->
      <rect class="shelf ink" x="28" y="10" width="134" height="104" rx="4" />
      {#each [44, 78, 112] as sy, k}
        {#each shelf(sy - 2, k * 2) as b}<rect x={b.x} y={b.y} width={b.w} height={b.h} rx="1.5" fill={b.c} class="ink thin" />{/each}
        <rect class="plank" x="28" y={sy - 2} width="134" height="5" />
      {/each}
      <circle class="glow" cx="262" cy="62" r="40" />
      <path class="wood ink" d="M248 112 L 256 80 H 268 L 276 112 Z" />
      <path class="page ink" d="M262 80 C 246 70, 226 72, 214 78 L 218 62 C 232 56, 250 58, 262 66 Z" />
      <path class="page ink" d="M262 80 C 278 70, 298 72, 310 78 L 306 62 C 292 56, 274 58, 262 66 Z" />
      <path class="lines" d="M226 70 h 26 M228 66 h 24 M272 70 h 26 M272 66 h 24" />
      <circle class="spark" cx="244" cy="44" r="2" /><circle class="spark" cx="284" cy="36" r="1.8" style="animation-delay: -1.2s" />
      <path class="ground" d="M0 112 H 360 V120 H0 Z" />
    {:else if place === 'bitacora'}
      <!-- Bitácora: cuaderno abierto, tintero con pluma y una vela. -->
      <circle class="glow warm" cx="290" cy="52" r="42" />
      <rect class="wood ink" x="-6" y="92" width="372" height="12" rx="3" />
      <path class="page ink" d="M180 92 C 150 84, 112 84, 88 90 L 96 58 C 120 52, 156 52, 180 62 Z" />
      <path class="page ink" d="M180 92 C 210 84, 248 84, 272 90 L 264 58 C 240 52, 204 52, 180 62 Z" />
      <path class="lines" d="M108 68 h 54 M106 76 h 56 M104 84 h 40 M198 68 h 54 M198 76 h 56 M198 84 h 30" />
      <rect class="ink-pot ink" x="56" y="74" width="20" height="18" rx="4" />
      <path class="quill ink" d="M66 76 C 54 50, 40 34, 26 24 C 40 40, 52 56, 62 76 Z" />
      <rect class="candle ink" x="284" y="56" width="12" height="36" rx="2" />
      <path class="flame" d="M290 54 C 284 48, 288 40, 290 32 C 292 40, 296 48, 290 54 Z" />
    {:else if place === 'pasos'}
      <!-- Pequeños pasos: piedras para cruzar el arroyo, una detrás de otra. -->
      <path class="far" d="M0 70 L60 52 L120 66 L200 46 L280 64 L360 50 V120 H0 Z" />
      <path class="bank" d="M0 76 Q 90 70 180 76 T 360 74 V 88 H 0 Z" />
      <path class="water" d="M0 86 Q 90 80 180 86 T 360 84 V 106 H 0 Z" />
      <path class="shine" d="M40 96 h 20 M150 92 h 26 M270 98 h 18" />
      {#each [[70, 96, 15], [124, 92, 14], [178, 96, 15], [232, 92, 14], [286, 96, 15]] as [sx, sy, rx], k}
        <ellipse class="stone ink" cx={sx} cy={sy} rx={rx} ry="5.5" class:lit={k < 2} />
      {/each}
      <path class="ground" d="M0 106 Q 120 100 240 106 T 360 104 V120 H0 Z" />
      <path class="pole" d="M336 84 V 54" /><path class="flagc" d="M336 54 L 352 59 L 336 64 Z" />
      <g transform="translate(46 40)"><Guide size={44} /></g>
    {:else if place === 'campamento'}
      <!-- Campamento: tienda, hoguera y la mochila lista. -->
      <path class="far" d="M0 80 L70 50 L120 70 L180 40 L240 66 L300 46 L360 72 V120 H0 Z" />
      <path class="ground" d="M0 100 Q 120 92 240 100 T 360 98 V120 H0 Z" />
      <path class="tent ink" d="M84 104 L 130 40 L 176 104 Z" /><path class="tent-door" d="M120 104 L 130 74 L 140 104 Z" />
      <circle class="glow warm" cx="232" cy="94" r="26" />
      <path class="log" d="M216 104 l 32 -9 M218 95 l 30 9" />
      <path class="flame" d="M232 98 C 222 90, 228 78, 232 66 C 236 78, 244 88, 232 98 Z" />
      <path class="pack ink" d="M282 104 V 78 Q 282 66 296 66 Q 310 66 310 78 V 104 Z" /><path class="strap" d="M288 78 H 304 M290 88 H 302" />
    {:else}
      <!-- Tu evolución: un reloj de arena entre el antes y el ahora. -->
      <path class="far" d="M0 76 L60 56 L120 70 L180 50 L240 68 L300 54 L360 74 V120 H0 Z" />
      <path class="ground" d="M0 104 Q 120 98 240 104 T 360 102 V120 H0 Z" />
      <path class="l ink" d="M70 104 a14 6 0 0 1 28 0 z M74 97 a10 5 0 0 1 20 0 z" />
      <path class="l ink" d="M262 104 a14 6 0 0 1 28 0 z M266 97 a10 5 0 0 1 20 0 z M270 91 a6 4 0 0 1 12 0 z" />
      <rect class="wood ink" x="150" y="14" width="60" height="8" rx="2" /><rect class="wood ink" x="150" y="98" width="60" height="8" rx="2" />
      <path class="glass ink" d="M158 22 H 202 C 202 44, 186 52, 182 60 C 186 68, 202 76, 202 98 H 158 C 158 76, 174 68, 178 60 C 174 52, 158 44, 158 22 Z" />
      <path class="sand" d="M166 30 H 194 C 192 42, 184 50, 180 56 C 176 50, 168 42, 166 30 Z" />
      <path class="sand" d="M164 96 C 168 84, 176 80, 180 80 C 184 80, 192 84, 196 96 Z" />
      <path class="grain" d="M180 58 V 80" />
    {/if}
  </svg>
</div>

<style>
  .strip {
    border: 3px solid var(--tinta);
    border-radius: 16px;
    overflow: hidden;
    box-shadow: 0 6px 0 var(--tinta);
    background: var(--abismo);
  }
  svg { display: block; width: 100%; height: auto; max-height: 170px; }
  .ink { stroke: var(--tinta); stroke-width: 2.5; stroke-linejoin: round; }
  .ink.thin { stroke-width: 1.5; }
  .far { fill: color-mix(in srgb, var(--c) 14%, #120d18); stroke: var(--tinta); stroke-width: 2.5; stroke-linejoin: round; }
  .ground { fill: color-mix(in srgb, var(--c) 16%, #0d0912); stroke: var(--tinta); stroke-width: 3; }
  .cloud { fill: #2f2442; stroke: var(--tinta); stroke-width: 2.5; }
  .pole { stroke: var(--pergamino); stroke-width: 2.5; stroke-linecap: round; }
  .flagc { fill: var(--carmin); stroke: var(--tinta); stroke-width: 2; }
  .rockc { fill: #3a2e48; }
  .wood { fill: #6b4a35; stroke: #6b4a35; stroke-width: 3.5; stroke-linecap: round; }
  .wood.ink { stroke: var(--tinta); stroke-width: 2.5; }
  .tube { fill: #5d5468; }
  .ring { fill: var(--c); }
  .shelf { fill: #2a1f2a; }
  .plank { fill: #6b4a35; }
  .page { fill: var(--pergamino); }
  .lines { fill: none; stroke: #a8936f; stroke-width: 1.6; stroke-linecap: round; }
  .glow { fill: var(--c); opacity: 0.18; animation: glow 2.6s ease-in-out infinite; }
  .glow.warm { fill: var(--ambar); }
  @keyframes glow { 0%, 100% { opacity: 0.14; } 50% { opacity: 0.3; } }
  .spark { fill: var(--c); animation: spark 3s ease-in-out infinite; }
  @keyframes spark { 0%, 100% { opacity: 0.2; transform: translateY(0); } 50% { opacity: 1; transform: translateY(-6px); } }
  .ink-pot { fill: #1a1424; }
  .quill { fill: var(--pergamino); }
  .candle { fill: #e6d6bb; }
  .flame { fill: var(--ambar); stroke: var(--tinta); stroke-width: 2; stroke-linejoin: round; transform-box: fill-box; transform-origin: bottom; animation: flicker 0.9s ease-in-out infinite alternate; }
  @keyframes flicker { from { transform: scale(1, 1); } to { transform: scale(0.9, 1.12) skewX(-4deg); } }
  .bank { fill: color-mix(in srgb, var(--c) 22%, #120d18); }
  .water { fill: #2c2662; stroke: var(--tinta); stroke-width: 2.5; }
  .shine { stroke: #c9b8ff; stroke-width: 2; stroke-linecap: round; opacity: 0.5; }
  .stone { fill: #5d5468; }
  .stone.lit { fill: var(--c); }
  .tent { fill: #c45a4a; }
  .tent-door { fill: var(--tinta); }
  .log { stroke: #6b4a35; stroke-width: 6; stroke-linecap: round; }
  .pack { fill: #4b7f36; }
  .strap { stroke: var(--tinta); stroke-width: 2.5; stroke-linecap: round; }
  .l { fill: #5d5468; }
  .glass { fill: color-mix(in srgb, var(--c) 18%, #120d18); }
  .sand { fill: var(--ambar); }
  .grain { stroke: var(--ambar); stroke-width: 2.5; stroke-dasharray: 3 4; animation: fallsand 0.8s linear infinite; }
  @keyframes fallsand { to { stroke-dashoffset: -14; } }
</style>
