<script lang="ts">
  // La estrella polar: crece y gana rayos con el progreso total (0–1).
  let { x, y, level = 0 }: { x: number; y: number; level?: number } = $props();

  const r = $derived(14 + 12 * level);
  const rays = $derived(4 + Math.round(level * 8));
  const points = $derived.by(() => {
    const pts: string[] = [];
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.32;
      pts.push(`${x + rr * Math.cos(a)},${y + rr * Math.sin(a)}`);
    }
    return pts.join(' ');
  });
</script>

<g class="star" aria-hidden="true">
  <circle cx={x} cy={y} r={r * 2.2} fill="url(#halo)" />
  {#each Array(rays) as _, i}
    {@const a = ((2 * Math.PI) / rays) * i}
    <line
      x1={x + Math.cos(a) * r * 0.9}
      y1={y + Math.sin(a) * r * 0.9}
      x2={x + Math.cos(a) * r * (i % 2 ? 1.5 : 2)}
      y2={y + Math.sin(a) * r * (i % 2 ? 1.5 : 2)}
      stroke="var(--estrella)"
      stroke-opacity="0.55"
      stroke-width="1.2"
      stroke-linecap="round"
    />
  {/each}
  <polygon {points} fill="var(--estrella-viva)" stroke="var(--estrella)" stroke-width="1" class="core" />
</g>

<style>
  .core { animation: pulse 4s ease-in-out infinite; transform-origin: center; }
  @keyframes pulse { 0%, 100% { opacity: 0.85; } 50% { opacity: 1; } }
</style>
