<script lang="ts">
  // Brasero de piedra, el mismo motivo que los nodos del mapa (D61). Decorativo.
  //   ignite → la llama prende al aparecer, con chispas que suben.
  let { color = 'var(--estrella)', size = 64, ignite = false }: { color?: string; size?: number; ignite?: boolean } = $props();
</script>

<svg class="brazier" class:ignite viewBox="0 0 64 72" width={size} height={size * 1.125} aria-hidden="true" focusable="false" style:--c={color}>
  <circle cx="32" cy="34" r="26" class="glow" />
  <ellipse cx="32" cy="66" rx="20" ry="5" class="shadow" />
  <path d="M22 66 L 25 54 H 39 L 42 66 Z" class="foot" />
  <path d="M12 44 Q 14 58 32 58 Q 50 58 52 44 Z" class="bowl" />
  <ellipse cx="32" cy="44" rx="20" ry="6.5" class="mouth" />
  <g class="fire">
    <path d="M32 6 C 45 20, 46 36, 32 42 C 18 36, 19 20, 32 6 Z" class="flame" />
    <path d="M32 22 C 38 29, 38 37, 32 40 C 26 37, 26 29, 32 22 Z" class="core" />
  </g>
  {#if ignite}
    {#each [[-10, 0], [8, 160], [-2, 320], [12, 480]] as [dx, delay]}
      <circle cx={32 + dx} cy="30" r="2" class="ember" style:--d="{delay}ms" />
    {/each}
  {/if}
</svg>

<style>
  .brazier { overflow: visible; display: block; margin: 0 auto; }
  .glow { fill: var(--c); opacity: 0.2; }
  .shadow { fill: rgb(10 7 13 / 0.5); }
  .foot { fill: #4b3d52; stroke: var(--tinta); stroke-width: 3; stroke-linejoin: round; }
  .bowl { fill: color-mix(in oklab, var(--c) 45%, #7a6a80); stroke: var(--tinta); stroke-width: 3.5; stroke-linejoin: round; }
  .mouth { fill: color-mix(in oklab, var(--c) 60%, #1a1320); stroke: var(--tinta); stroke-width: 3; }
  .flame { fill: var(--c); stroke: var(--tinta); stroke-width: 3; stroke-linejoin: round; }
  .core { fill: var(--pergamino); opacity: 0.9; }
  .fire { transform-box: fill-box; transform-origin: 50% 100%; animation: sway 1.4s ease-in-out infinite alternate; }
  .ignite .fire { animation: light 700ms cubic-bezier(0.3, 1.7, 0.5, 1) 250ms both, sway 1.4s ease-in-out 950ms infinite alternate; }
  .ignite .glow { animation: bloom 900ms ease-out 250ms both; }
  .ember { fill: var(--c); stroke: var(--tinta); stroke-width: 1; opacity: 0; animation: rise-up 1.6s ease-out calc(700ms + var(--d)) infinite; }
  @keyframes light { from { transform: scale(0, 0); } to { transform: none; } }
  @keyframes sway { from { transform: scale(1, 1) rotate(-2deg); } to { transform: scale(0.93, 1.07) rotate(2deg); } }
  @keyframes bloom { from { opacity: 0; transform: scale(0.4); } to { opacity: 0.2; transform: none; } }
  .glow { transform-box: fill-box; transform-origin: center; }
  @keyframes rise-up { 0% { opacity: 0; transform: none; } 20% { opacity: 1; } 100% { opacity: 0; transform: translateY(-34px); } }
</style>
