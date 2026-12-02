<script lang="ts">
  import { calm } from '../lib/motion';
  // Presentación del viaje: el búho recorre el mapa contigo como se lee y se juega,
  // de arriba abajo: del campamento, región por región, hasta la cumbre; y vuelve a tu
  // primer nodo. Se avanza a mano (nada pasa solo) y se puede saltar.
  import { onMount, tick } from 'svelte';
  import { game } from '../state/game.svelte';
  import { router } from '../lib/router.svelte';
  import { t, tx } from '../i18n/i18n';
  import { layoutWorld, TOP } from '../ui/worldLayout';
  import WorldMap from '../ui/WorldMap.svelte';
  import Say from '../ui/Say.svelte';

  const content = game.content!;
  const groupOf = (gid: string) => content.groups.find((g) => g.id === gid);
  const w = layoutWorld(content, (gid) => groupOf(gid)?.biome);

  type Step = { y: number; title?: string; text: string; color?: string };
  const steps: Step[] = (() => {
    const out: Step[] = [{ y: TOP + 60, text: t('guide.tour.road', { n: w.bands.length }) }];
    // Las regiones en el orden del camino (la primera, la del campamento).
    for (const b of w.bands) {
      const g = groupOf(b.id)!;
      out.push({ y: (b.y0 + b.y1) / 2, title: tx(g.name), text: tx(g.guide ?? g.description ?? g.name), color: g.color });
    }
    out.push({ y: w.summit.y + 60, text: t('guide.tour.summit') });
    const next = w.stops.find((s) => s.kind === 'node' && s.id === game.derived?.next);
    const focus = game.state?.settings.focus;
    // El viaje siempre empieza en el campamento (D76); si el rumbo queda más abajo, se dice dónde está el atajo.
    const start = next && focus && groupOf(focus)
      ? next.group === focus
        ? t('guide.tour.focus', { region: tx(groupOf(focus)!.name) })
        : t('guide.tour.focus.later', { region: tx(groupOf(focus)!.name) })
      : t('guide.tour.start');
    out.push({ y: next?.y ?? TOP + 60, text: start });
    return out;
  })();

  let i = $state(0);
  const step = $derived(steps[i]);
  const last = $derived(i === steps.length - 1);
  let caption = $state<HTMLElement>();

  /** Lleva la cámara al punto del paso, centrado en lo que deja libre el bocadillo. */
  function aim(instant = false) {
    const svg = document.querySelector<SVGSVGElement>('svg.world');
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const scale = r.width / w.width;
    const free = innerHeight - (caption?.offsetHeight ?? 0);
    const top = window.scrollY + r.top + step.y * scale - free / 2;
    const still = calm();
    window.scrollTo({ top: Math.max(0, top), behavior: still || instant ? 'auto' : 'smooth' });
  }

  async function go(k: number) {
    i = k;
    await tick();
    aim();
  }

  function begin() {
    router.go({ name: 'travel' });
  }

  onMount(() => {
    // Tras montar el mapa, se abre ya en el campamento: el viaje se ve desde su inicio.
    requestAnimationFrame(() => aim(true));
  });
</script>

<section class="prologue">
  <h1 class="sr-only">{t('guide.tour.title')}</h1>
  <WorldMap tour />
</section>

<div class="caption" bind:this={caption}>
  <div class="caption-inner">
    <Say mood={last ? 'happy' : 'idle'} size={52}>
      <div aria-live="polite">
        {#if step.title}<p class="where" style:--c={step.color}>{step.title}</p>{/if}
        <p class="line">{step.text}</p>
      </div>
    </Say>
    <div class="controls">
      <span class="dots" role="img" aria-label={t('guide.tour.step', { n: i + 1, total: steps.length })}>
        {#each steps as _, k}<span class:on={k === i} class:done={k < i}></span>{/each}
      </span>
      {#if last}
        <button class="primary" onclick={begin}>{t('guide.tour.go')}</button>
      {:else}
        <button class="ghost" onclick={begin}>{t('guide.tour.skip')}</button>
        <button class="primary" onclick={() => go(i + 1)}>{t('guide.tour.next')}</button>
      {/if}
    </div>
  </div>
</div>

<style>
  /* Hueco al pie para que la montaña de la cumbre pueda quedar sobre el bocadillo. */
  .prologue { padding-bottom: 300px; }
  .caption {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 30;
    padding: 12px 14px calc(14px + env(safe-area-inset-bottom));
    background: linear-gradient(to top, var(--abismo) 70%, transparent);
  }
  .caption-inner { max-width: 560px; margin: 0 auto; display: grid; gap: 8px; }
  .where {
    display: inline-block;
    font-family: var(--f-titulo);
    font-weight: 800;
    font-size: 1.15rem;
    padding: 0 8px;
    border-radius: 6px;
    background: var(--c);
    color: var(--tinta);
  }
  .line { font-family: var(--f-lore); font-weight: 700; font-size: 1.12rem; line-height: 1.3; }
  .controls { display: flex; align-items: center; justify-content: flex-end; gap: 10px; flex-wrap: wrap; }
  .dots { display: flex; gap: 6px; margin-right: auto; }
  .dots span { width: 10px; height: 10px; border-radius: 50%; border: 2px solid var(--pergamino); background: var(--tinta); }
  .dots span.done { background: var(--ceniza); border-color: var(--ceniza); }
  .dots span.on { background: var(--estrella); border-color: var(--tinta); }
</style>
