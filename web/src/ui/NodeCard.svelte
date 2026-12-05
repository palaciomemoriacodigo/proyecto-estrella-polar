<script lang="ts">
  // Carta de un nodo: viñeta de su región, nombre y frase, con el borde del color
  // de la región. Por detrás, un dorso con sello. `revealed` elige la cara;
  // `flip` la hace girar del dorso al anverso (recompensa). `compact` quita la frase.
  import type { Group, Lens, Node } from '../engine/types';
  import { tx } from '../i18n/i18n';
  import SceneStrip from './SceneStrip.svelte';
  import Icon from './Icon.svelte';
  import { hasIcon } from './icons';

  let { node, lens, group, revealed = true, flip = false, compact = false }: {
    node: Node; lens: Lens; group: Group; revealed?: boolean; flip?: boolean; compact?: boolean;
  } = $props();
</script>

<div class="card" class:compact class:flip style:--c={group.color ?? '#3ee6cf'}>
  <div class="inner">
    {#if revealed}
      <div class="face front">
        <div class="art"><SceneStrip {group} seed={node.id} height={compact ? 230 : 260} framed={false} /></div>
        <div class="body">
          <span class="lens">
            {#if hasIcon(lens.icon)}<Icon name={lens.icon} size={compact ? 12 : 15} />{/if}
            {tx(lens.name)}
          </span>
          <strong class="name">{tx(node.name)}</strong>
          {#if !compact && node.lore}<span class="lore">{tx(node.lore)}</span>{/if}
        </div>
      </div>
    {/if}
    {#if !revealed || flip}
      <div class="face back" class:under={flip} aria-hidden="true">
        <svg viewBox="0 0 60 60" class="seal"><circle cx="30" cy="30" r="22" /><text x="30" y="40" text-anchor="middle">?</text></svg>
      </div>
    {/if}
  </div>
</div>

<style>
  .card { perspective: 900px; width: 100%; aspect-ratio: 5 / 7; }
  .card.compact { aspect-ratio: 5 / 6.4; }
  .inner { position: relative; width: 100%; height: 100%; transform-style: preserve-3d; }
  .flip .inner { animation: flip 950ms cubic-bezier(0.3, 1.25, 0.5, 1) 500ms both; }
  @keyframes flip { from { transform: rotateY(180deg) scale(0.85); } to { transform: none; } }
  .face {
    position: absolute; inset: 0;
    border: 3px solid var(--tinta);
    border-radius: 14px;
    overflow: hidden;
    box-shadow: inset 0 0 0 4px var(--c), 0 6px 0 var(--tinta);
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
  }
  .front { display: grid; grid-template-rows: auto 1fr; background: #1a1424; }
  .art { margin: 4px 4px 0; border-radius: 10px 10px 0 0; overflow: hidden; border-bottom: 3px solid var(--tinta); }
  .body { display: grid; align-content: start; gap: 4px; padding: 8px 12px 12px; text-align: left; }
  .lens { display: flex; align-items: center; gap: 5px; font-size: 0.72rem; font-weight: 700; color: var(--c); }
  .name { font-family: var(--f-titulo); font-weight: 800; font-size: 1.35rem; line-height: 1.05; color: var(--pergamino); }
  .lore { font-family: var(--f-lore); font-size: 1rem; line-height: 1.25; color: var(--ceniza); }
  .compact .body { padding: 6px 8px 8px; gap: 2px; }
  .compact .name { font-size: 0.98rem; }
  .compact .lens { font-size: 0.62rem; min-width: 0; }
  /* Nombres de una sola palabra larga («Autodeterminación») se parten en vez de cortarse. */
  .compact .lens { hyphens: auto; overflow-wrap: anywhere; }
  .back {
    display: grid; place-items: center;
    background:
      repeating-linear-gradient(45deg, color-mix(in srgb, var(--c) 16%, #1a1424) 0 8px, #1a1424 8px 16px);
  }
  .back.under { transform: rotateY(180deg); }
  .seal { width: 46%; }
  .seal circle { fill: var(--tinta); stroke: var(--c); stroke-width: 3; }
  .seal text { font-family: var(--f-titulo); font-weight: 800; font-size: 28px; fill: var(--c); }
</style>
