<svelte:options namespace="svg" />

<script lang="ts" module>
  import type { Biome } from '../../engine/types';
  // Piezas de cada paisaje: dos grandes (para los recodos del camino) y dos pequeñas (relleno).
  export const BIG: Record<Biome, [string, string]> = {
    bosque: ['grove', 'pines'],
    lagos: ['lake', 'willow'],
    cristales: ['geode', 'mine'],
    senales: ['crossroads', 'dolmen'],
    flores: ['blossom', 'garden'],
  };
  export const SMALL: Record<Biome, [string, string]> = {
    bosque: ['pine', 'shroom'],
    lagos: ['reeds', 'lily'],
    cristales: ['shard', 'stone'],
    senales: ['cairn', 'pennant'],
    flores: ['flower', 'tuft'],
  };
</script>

<script lang="ts">
  // Una pieza ilustrada: dibujo propio en tres tonos con contorno de tinta.
  // La base está en (0, 0); `x`, `y`, `scale` y `flip` la colocan.
  import { bush, crystal, pine, rock, signBoard } from './shapes';

  let { biome, kind, x = 0, y = 0, scale = 1, flip = false }: {
    biome: Biome; kind: string; x?: number; y?: number; scale?: number; flip?: boolean;
  } = $props();

  const pines3 = [pine(6, -14, 124), pine(-34, -8, 96), pine(42, -6, 84)];
  const pines2 = [pine(-24, -4, 112), pine(22, -2, 94)];
  const geode = [crystal(-46, -8, 40, 12, -35), crystal(-24, -22, 66, 18, -22), crystal(26, -20, 58, 18, 20), crystal(0, -26, 92, 24, 0), crystal(44, -8, 34, 12, 38)];
  const mineCr = [crystal(-50, -34, 40, 12, -25), crystal(-60, -24, 26, 9, -42), crystal(52, -28, 34, 11, 22)];
  const petals = (cx: number, cy: number, r: number) =>
    [0, 1, 2, 3, 4].map((k) => ({ x: cx + Math.cos((k * 2 * Math.PI) / 5 - Math.PI / 2) * r, y: cy + Math.sin((k * 2 * Math.PI) / 5 - Math.PI / 2) * r }));
  const canopy = [
    { x: -30, y: -78, r: 30 }, { x: 8, y: -98, r: 34 }, { x: 38, y: -74, r: 26 }, { x: -2, y: -66, r: 26 }, { x: -48, y: -56, r: 18 },
  ];
  const blooms = [[-40, -90], [-18, -70], [2, -112], [20, -92], [44, -80], [-30, -58], [30, -60], [-52, -66], [10, -78], [-8, -100]];
</script>

<g class="pc {biome}" transform="translate({x} {y}) scale({flip ? -scale : scale} {scale})">
  {#if kind === 'grove'}
    <ellipse class="aura" cx="0" cy="-50" rx="72" ry="62" />
    <path class="m ink" d="M-72 6 C -52 -20, 52 -22, 72 6 Z" />
    {#each pines3 as p}
      <path class="wood ink" d={p.trunk} /><path class="d ink" d={p.body} /><path class="m" d={p.light} /><path class="line" d={p.body} />
    {/each}
    <path class="m ink" d={bush(-56, 5, 32)} /><path class="l ink" d={bush(60, 6, 26)} />
    <path class="pale ink" d="M21 6 v-7 h3 v7 z M30 7 v-5 h3 v5 z" />
    <path class="w ink" d="M15 -1 a7.5 6 0 0 1 15 0 z M26 2 a6 5 0 0 1 12 0 z" />
    <circle class="ff" cx="-50" cy="-74" r="2.2" /><circle class="ff" cx="34" cy="-104" r="2" style="animation-delay: -1.2s" /><circle class="ff" cx="60" cy="-46" r="1.8" style="animation-delay: -2.1s" />
  {:else if kind === 'pines'}
    <ellipse class="aura" cx="0" cy="-44" rx="64" ry="56" />
    <ellipse class="m ink" cx="0" cy="4" rx="66" ry="10" />
    {#each pines2 as p}
      <path class="wood ink" d={p.trunk} /><path class="d ink" d={p.body} /><path class="m" d={p.light} /><path class="line" d={p.body} />
    {/each}
    <path class="wood ink" d="M-66 4 h38 a6 6 0 0 0 0 -12 h-38 z" /><ellipse class="pale ink" cx="-28" cy="-2" rx="4" ry="6" />
    <path class="l ink" d={rock(50, 6, 32, 18, 2)} /><path class="m ink" d={rock(36, 6, 16, 9, 5)} />
    <circle class="ff" cx="-40" cy="-60" r="2" /><circle class="ff" cx="44" cy="-84" r="2" style="animation-delay: -1.6s" />
  {:else if kind === 'lake'}
    <ellipse class="l ink" cx="0" cy="-10" rx="72" ry="25" />
    <ellipse class="m" cx="0" cy="-10" rx="62" ry="18" />
    <ellipse class="d" cx="6" cy="-9" rx="42" ry="10" />
    <ellipse class="glint shimmer" cx="-12" cy="-13" rx="11" ry="3" />
    <path class="streak shimmer" d="M14 -16 h18 M-38 -6 h14 M22 -4 h10" style="animation-delay: -0.8s" />
    <ellipse class="w ink thin" cx="-30" cy="-15" rx="7" ry="3.2" /><ellipse class="w ink thin" cx="34" cy="-7" rx="6" ry="2.8" /><circle class="bloom" cx="-28" cy="-17" r="2" />
    <path class="wood ink" d="M38 -22 L66 -34 L70 -29 L42 -17 Z" /><path class="post" d="M44 -19 v8 M60 -26 v9" />
    <path class="reed" d="M-60 -18 q-3 -14 -8 -22 M-56 -16 v-28 M-52 -17 q3 -12 8 -18" /><ellipse class="cattail ink thin" cx="-56" cy="-43" rx="2.2" ry="5" />
  {:else if kind === 'willow'}
    <ellipse class="m ink" cx="22" cy="-6" rx="50" ry="12" /><ellipse class="d" cx="26" cy="-6" rx="32" ry="6.5" />
    <ellipse class="glint shimmer" cx="32" cy="-8" rx="9" ry="2.4" />
    <path class="wood ink" d="M-30 2 C -26 -26, -34 -50, -24 -74 L -12 -74 C -22 -50, -16 -26, -14 2 Z M-22 -50 C -10 -62, 6 -66, 18 -80 L 22 -76 C 12 -62, -4 -54, -18 -44 Z" />
    <g class="sway">
    <path class="leaf-ink" d="M-62 -88 C -66 -60, -64 -40, -60 -24 M-46 -96 C -50 -64, -48 -36, -44 -14 M-30 -100 C -32 -70, -30 -44, -28 -22 M-12 -104 C -14 -74, -12 -50, -10 -30 M6 -104 C 4 -78, 6 -56, 8 -36 M24 -100 C 22 -78, 24 -60, 26 -42 M40 -94 C 38 -76, 40 -62, 42 -50" />
    <path class="leaf" d="M-62 -88 C -66 -60, -64 -40, -60 -24 M-46 -96 C -50 -64, -48 -36, -44 -14 M-30 -100 C -32 -70, -30 -44, -28 -22 M-12 -104 C -14 -74, -12 -50, -10 -30 M6 -104 C 4 -78, 6 -56, 8 -36 M24 -100 C 22 -78, 24 -60, 26 -42 M40 -94 C 38 -76, 40 -62, 42 -50" />
    </g>
    <path class="crown ink" d="M-70 -84 C -70 -112, -36 -124, -14 -116 C 4 -128, 44 -122, 52 -96 C 60 -84, 46 -76, 30 -82 C 14 -74, -6 -80, -18 -76 C -36 -72, -66 -70, -70 -84 Z" />
    <path class="crown-light" d="M-14 -116 C 4 -128, 44 -122, 52 -96 C 40 -104, 14 -110, -14 -108 Z" />
    <circle class="ff" cx="-54" cy="-40" r="2" /><circle class="ff" cx="44" cy="-36" r="2" style="animation-delay: -1.4s" />
  {:else if kind === 'geode'}
    <ellipse class="aura strong" cx="0" cy="-40" rx="66" ry="58" />
    <path class="d ink" d={rock(0, 6, 140, 46, 1)} /><path class="m ink" d={rock(-42, 6, 60, 30, 3)} />
    {#each geode as c}<path class="a ink" d={c.left} /><path class="w ink" d={c.right} />{/each}
    <circle class="ember" cx="-20" cy="-60" r="1.8" /><circle class="ember" cx="18" cy="-86" r="1.6" style="animation-delay: -1s" /><circle class="ember" cx="40" cy="-50" r="1.5" style="animation-delay: -2s" />
  {:else if kind === 'mine'}
    <ellipse class="aura" cx="0" cy="-40" rx="70" ry="56" />
    <path class="m ink" d={rock(0, 6, 152, 96, 4)} /><path class="l" d="M10 -84 L 60 -46 L 72 4 L 40 4 Z" opacity="0.45" />
    <path class="hole ink" d="M-22 6 V -30 Q 0 -56 22 -30 V 6 Z" />
    <path class="beam" d="M-27 6 V -35 M27 6 V -35 M-32 -35 H32" />
    <path class="post" d="M30 -35 v7" /><circle class="lamp-glow glow" cx="30" cy="-22" r="11" /><rect class="w ink thin" x="26" y="-28" width="8" height="10" rx="2" />
    {#each mineCr as c}<path class="a ink" d={c.left} /><path class="w ink" d={c.right} />{/each}
  {:else if kind === 'crossroads'}
    <ellipse class="m ink" cx="0" cy="4" rx="56" ry="9" />
    <path class="l ink" d="M-46 4 a12 5 0 0 1 24 0 z" /><path class="m ink" d="M-43 -1 a9 4.5 0 0 1 18 0 z" /><path class="l ink" d="M-40 -5 a6 3.5 0 0 1 12 0 z" />
    <path class="wood ink" d="M-3 6 V -118 H3 V 6 Z" />
    <path class="a ink" d={signBoard(3, -112, 42, 14, 1)} /><path class="w ink" d={signBoard(-3, -92, 40, 14, -1)} /><path class="l ink" d={signBoard(3, -72, 34, 13, 1)} />
    <path class="flag a ink thin" d="M3 -118 L 26 -126 L 3 -134 Z" /><path class="post" d="M3 -118 V -136" />
    <path class="grass" d="M30 4 l-3 -10 M34 4 v-12 M38 4 l3 -9 M-58 4 l-2 -8 M-54 4 v-10" />
  {:else if kind === 'dolmen'}
    <ellipse class="m ink" cx="0" cy="4" rx="62" ry="9" />
    <path class="m ink" d={rock(-32, 6, 28, 86, 1)} /><path class="l ink" d={rock(32, 6, 30, 80, 4)} />
    <path class="l ink" d="M-52 -78 L 48 -86 L 50 -71 L -50 -64 Z" />
    <path class="flag a ink thin" d="M-10 -69 V -36 L -2 -43 L 6 -36 V -70 Z" />
    <path class="rune" d="M-36 -40 l4 -8 l4 8 M30 -34 v-10 l6 4" />
    <path class="grass" d="M-60 4 l-3 -9 M-56 4 v-11 M52 4 l3 -9 M56 4 v-10" />
  {:else if kind === 'blossom'}
    <path class="m ink" d="M-70 6 C -50 -14, 50 -16, 70 6 Z" />
    <path class="wood ink" d="M-6 4 C -4 -20, -18 -38, -12 -62 L -2 -62 C -6 -40, 10 -22, 10 4 Z M -6 -40 C 10 -48, 18 -56, 24 -66 L 28 -62 C 22 -50, 12 -42, -2 -36 Z" />
    {#each canopy as c}<circle class="outline" cx={c.x} cy={c.y} r={c.r} />{/each}
    {#each canopy as c}<circle class="l" cx={c.x} cy={c.y} r={c.r} />{/each}
    <path class="m" d="M-58 -50 C -30 -40, 30 -46, 58 -66 C 62 -52, 30 -40, -4 -40 C -30 -38, -50 -42, -58 -50 Z" opacity="0.8" />
    {#each blooms as [bx, by]}<circle class="bloom" cx={bx} cy={by} r="3.4" /><circle class="pale" cx={bx} cy={by} r="1.2" />{/each}
    <circle class="petal fall" cx="-30" cy="-40" r="2" /><circle class="petal fall" cx="34" cy="-50" r="2" style="animation-delay: -2.4s" />
  {:else if kind === 'garden'}
    <path class="m ink" d="M-66 6 C -46 -12, 46 -14, 66 6 Z" />
    <circle class="lamp-glow glow" cx="0" cy="-46" r="26" />
    <path class="stone ink" d="M-15 4 h30 v-8 h-30 z M-6 -4 v-28 h12 v28 z" />
    <path class="stone-d ink" d="M-14 -32 h28 v-22 h-28 z" /><path class="w" d="M-7 -48 h14 v-11 h-14 z" transform="translate(0 7)" />
    <path class="stone ink" d="M-24 -54 L 0 -70 L 24 -54 Z" /><circle class="stone ink" cx="0" cy="-73" r="4" />
    <path class="l ink" d={bush(-44, 5, 30)} /><path class="m ink" d={bush(46, 5, 26)} />
    {#each [[-26, -4], [26, -2], [-56, -14], [56, -12]] as [fx, fy]}
      {#each petals(fx, fy, 3.2) as p}<circle class="bloom" cx={p.x} cy={p.y} r="2.4" />{/each}<circle class="pistil" cx={fx} cy={fy} r="1.6" />
    {/each}
    <circle class="ff warm" cx="-30" cy="-60" r="1.8" /><circle class="ff warm" cx="34" cy="-74" r="1.8" style="animation-delay: -1.8s" />
  {:else if kind === 'pine'}
    {@const p = pine(0, 2, 40)}
    <path class="wood ink" d={p.trunk} /><path class="d ink" d={p.body} /><path class="m" d={p.light} /><path class="line" d={p.body} />
  {:else if kind === 'shroom'}
    <path class="pale ink" d="M-6 3 v-7 h3 v7 z M4 3 v-5 h3 v5 z" /><path class="w ink" d="M-12 -3 a7.5 6 0 0 1 15 0 z M0 -1 a6 5 0 0 1 12 0 z" />
    <circle class="pale" cx="-6" cy="-6" r="1.2" /><circle class="pale" cx="6" cy="-4" r="1" />
  {:else if kind === 'reeds'}
    <path class="reed" d="M-6 3 q-3 -14 -8 -20 M-1 3 v-26 M4 3 q3 -12 8 -17" /><ellipse class="cattail ink thin" cx="-1" cy="-24" rx="2.2" ry="5" />
  {:else if kind === 'lily'}
    <ellipse class="m ink" cx="0" cy="0" rx="16" ry="5" /><ellipse class="w ink thin" cx="-3" cy="-0.5" rx="6" ry="2.4" /><circle class="bloom" cx="-2" cy="-2" r="1.8" />
  {:else if kind === 'shard'}
    {@const c = crystal(0, 2, 26, 9, 10)}
    <path class="d ink" d={rock(-4, 3, 20, 8, 2)} /><path class="a ink" d={c.left} /><path class="w ink" d={c.right} />
  {:else if kind === 'stone'}
    <path class="m ink" d={rock(0, 3, 26, 15, 3)} /><path class="d ink" d={rock(10, 3, 12, 7, 6)} />
  {:else if kind === 'cairn'}
    <path class="l ink" d="M-12 3 a12 5 0 0 1 24 0 z" /><path class="m ink" d="M-9 -2 a9 4.5 0 0 1 18 0 z" /><path class="l ink" d="M-6 -6 a6 3.5 0 0 1 12 0 z" />
  {:else if kind === 'pennant'}
    <path class="post" d="M0 3 V -30" /><path class="flag a ink thin" d="M0 -30 L 16 -25 L 0 -19 Z" />
  {:else if kind === 'flower'}
    <path class="reed" d="M0 3 V -8 M0 -2 q-5 -1 -6 -5" />
    {#each petals(0, -11, 3.2) as p}<circle class="bloom" cx={p.x} cy={p.y} r="2.4" />{/each}<circle class="pistil" cx="0" cy="-11" r="1.6" />
  {:else if kind === 'tuft'}
    <path class="reed" d="M-6 3 q-1 -6 -6 -10 M-1 3 q0 -8 -2 -13 M4 3 q0 -6 5 -9" /><circle class="bloom" cx="-12" cy="-8" r="2" /><circle class="bloom" cx="9" cy="-7" r="2" />
  {/if}
</g>

<style>
  /* Paletas por paisaje: oscuro, medio, claro, acento (luz) y segundo color. */
  .pc { --ink: var(--tinta); --wood: #6b4a35; --pale: #efe6d8; --bloom: #ff9ec0; }
  .bosque { --d: #0e2b27; --m: #18493f; --l: #2b7a64; --a: #3ee6cf; --w: #ff4d6d; }
  .lagos { --d: #17133a; --m: #2c2662; --l: #4e4496; --a: #c9b8ff; --w: #5f8f5a; }
  .cristales { --d: #24161c; --m: #3d2630; --l: #5c3a40; --a: #ff8a3d; --w: #ffd49a; }
  .senales { --d: #241425; --m: #3e2338; --l: #6a3a58; --a: #ff4d8d; --w: #d9b27e; }
  .flores { --d: #15281a; --m: #284a24; --l: #4b7f36; --a: #8ee05a; --w: #ffb23f; }

  .d { fill: var(--d); } .m { fill: var(--m); } .l { fill: var(--l); } .a { fill: var(--a); } .w { fill: var(--w); }
  .wood { fill: var(--wood); } .pale { fill: var(--pale); } .bloom { fill: var(--bloom); } .pistil { fill: var(--w); }
  .stone { fill: #5d5468; } .stone-d { fill: #2e2836; } .hole { fill: #07050a; } .cattail { fill: #7a5538; }
  .ink { stroke: var(--ink); stroke-width: 2.5; stroke-linejoin: round; }
  .ink.thin { stroke-width: 1.6; }
  .line { fill: none; stroke: var(--ink); stroke-width: 2.5; stroke-linejoin: round; }
  .outline { fill: var(--ink); stroke: var(--ink); stroke-width: 5; }
  .aura { fill: var(--a); opacity: 0.07; }
  .aura.strong { opacity: 0.16; }
  .glint { fill: var(--a); opacity: 0.6; }
  .streak { fill: none; stroke: var(--a); stroke-width: 2; stroke-linecap: round; opacity: 0.5; }
  .reed, .grass { fill: none; stroke: var(--w); stroke-width: 2.4; stroke-linecap: round; }
  .lagos .reed { stroke: #6e9a63; }
  .flores .reed { stroke: var(--l); }
  .senales .grass { stroke: var(--l); }
  .leaf-ink { fill: none; stroke: var(--ink); stroke-width: 8; stroke-linecap: round; }
  .leaf { fill: none; stroke: #6d8f7a; stroke-width: 4.5; stroke-linecap: round; }
  .crown { fill: #6d8f7a; }
  .crown-light { fill: #9cbf9f; }
  .post, .beam { fill: none; stroke: var(--wood); stroke-width: 3; stroke-linecap: round; }
  .beam { stroke-width: 5; }
  .rune { fill: none; stroke: var(--a); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; opacity: 0.8; }
  .lamp-glow { fill: var(--w); opacity: 0.22; }
  .petal { fill: var(--bloom); }

  /* Vida: luciérnagas, agua que brilla, sauce y banderas al viento, brasas que suben. */
  .ff { fill: var(--a); animation: ff 3.4s ease-in-out infinite; }
  .ff.warm { fill: var(--w); }
  @keyframes ff { 0%, 100% { transform: translate(0, 0); opacity: 0.2; } 50% { transform: translate(4px, -7px); opacity: 1; } }
  .shimmer { animation: shimmer 2.8s ease-in-out infinite; }
  @keyframes shimmer { 0%, 100% { opacity: 0.25; } 50% { opacity: 0.75; } }
  .sway { transform-box: fill-box; transform-origin: top; animation: sway 4s ease-in-out infinite; }
  @keyframes sway { 0%, 100% { transform: skewX(-3deg); } 50% { transform: skewX(3deg); } }
  .flag { transform-box: fill-box; transform-origin: left; animation: wave 1.6s ease-in-out infinite; }
  @keyframes wave { 0%, 100% { transform: scaleX(1); } 50% { transform: scaleX(0.82) skewY(-4deg); } }
  .ember { fill: var(--a); animation: ember 3s ease-out infinite; }
  @keyframes ember { 0% { transform: translateY(0); opacity: 0; } 20% { opacity: 1; } 100% { transform: translateY(-26px); opacity: 0; } }
  .glow { animation: glow 2.4s ease-in-out infinite; }
  @keyframes glow { 0%, 100% { opacity: 0.16; } 50% { opacity: 0.32; } }
  .fall { animation: fall 5s linear infinite; }
  @keyframes fall { 0% { transform: translate(0, 0); opacity: 0; } 15% { opacity: 1; } 100% { transform: translate(14px, 44px); opacity: 0; } }
</style>
