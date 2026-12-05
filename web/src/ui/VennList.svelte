<script lang="ts">
  // La misma lectura que el dibujo de los círculos, elemento a elemento (D81): en qué
  // círculos está cada uno y qué le falta. Es también la versión en texto del dibujo.
  import { t, tx } from '../i18n/i18n';
  import { dimName, itemName, joinList } from './names';
  import { hueOf, vennAll, vennItems, type VennItem } from './vennMap';
  import type { VennReading, VennReadingCfg } from '../engine/types';

  let { reading, cfg, catalog }: { reading: VennReading; cfg: VennReadingCfg; catalog: string } = $props();

  const n = $derived(reading.circles.length);
  const circleName = (dim: string) => (cfg.circle_names?.[dim] ? tx(cfg.circle_names[dim]) : dimName(dim));
  const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
  const items = $derived(vennItems(reading.circles, vennAll(reading, !!cfg.labels.best)));
  const shared = $derived(items.filter((x) => x.count > 1));
  const single = $derived(items.filter((x) => x.count === 1));

  const dimsIn = (it: VennItem) => reading.circles.filter((_, i) => it.in[i]).map((c) => c.dim);
  const missing = (it: VennItem) => reading.circles.filter((_, i) => !it.in[i]).map((c) => c.dim);
  const has = (dim: string) => (cfg.circle_phrases?.[dim] ? tx(cfg.circle_phrases[dim].has) : '');
  const lacks = (dim: string) => (cfg.circle_phrases?.[dim] ? tx(cfg.circle_phrases[dim].lacks) : lower(dimName(dim)));
  const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  /** Lo que ese lugar del dibujo significa: el centro, casi el centro o un cruce con nombre. */
  function tag(it: VennItem): string {
    if (it.count === n) return cfg.labels.best && reading.best?.item === it.item ? tx(cfg.labels.best) : cfg.labels.center ? tx(cfg.labels.center) : '';
    if (it.count === n - 1 && cfg.labels.near) return tx(cfg.labels.near).replace('{circle}', lacks(missing(it)[0]));
    if (it.count === 2) {
      const d = dimsIn(it);
      const named = cfg.intersections.find((x) => x.dims.length === 2 && d.every((k) => x.dims.includes(k)));
      if (named) return tx(named.name);
    }
    return '';
  }
  /** En una frase, dónde está («Lo amas y se te da bien.») y, si no lo dice ya la etiqueta, lo único que le falta. */
  function where(it: VennItem): string {
    const dims = dimsIn(it);
    const here = dims.every((d) => has(d))
      ? upper(joinList(dims.map(has))) + '.'
      : t('venn.in', { circles: joinList(dims.map((d) => lower(circleName(d)))) });
    const lack = it.count === n - 1 && it.count > 1 && !cfg.labels.near ? ' ' + t('venn.lacks', { circle: lacks(missing(it)[0]) }) : '';
    return here + lack;
  }
</script>

{#snippet row(it: VennItem)}
  <li class="panel small" class:all={it.count === n}>
    <span class="head">
      <strong>{itemName(catalog, it.item)}</strong>
      <span class="pips" aria-hidden="true">
        {#each reading.circles as c, i}<span class="pip" class:on={it.in[i]} style:--h={hueOf(c.dim, i)}></span>{/each}
      </span>
    </span>
    {#if tag(it)}<span class="tag">{tag(it)}</span>{/if}
    {#if where(it)}<span class="muted small">{where(it)}</span>{/if}
  </li>
{/snippet}

{#if items.length}
  <h3>{t('venn.items')}</h3>
  <p class="legend small" aria-hidden="true">
    {#each reading.circles as c, i}<span><span class="pip on" style:--h={hueOf(c.dim, i)}></span>{circleName(c.dim)}</span>{/each}
  </p>
  {#if shared.length}
    <ul class="vlist">{#each shared as it (it.item)}{@render row(it)}{/each}</ul>
  {:else}
    <p class="muted small">{t('venn.none-shared')}</p>
  {/if}
  {#if single.length}
    <details class="singles" open={!shared.length}>
      <summary>{t('venn.singles', { n: single.length })}</summary>
      <ul class="vlist">{#each single as it (it.item)}{@render row(it)}{/each}</ul>
    </details>
  {/if}
{/if}

<style>
  h3 { margin: 16px 0 4px; }
  .legend { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 0 0 8px; color: var(--ceniza); }
  .legend span { display: inline-flex; align-items: center; gap: 6px; }
  .vlist { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
  .vlist li { display: grid; gap: 2px; padding: 10px 12px; }
  .vlist li.all { border-color: var(--rc); box-shadow: inset 0 0 0 2px var(--rc), 0 6px 0 var(--tinta); }
  .head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .head strong { font-family: var(--f-titulo); font-size: 1.12rem; color: var(--pergamino); }
  .pips { display: inline-flex; gap: 5px; flex: none; }
  .pip { width: 13px; height: 13px; border-radius: 50%; box-sizing: border-box; border: 2.5px solid var(--h); opacity: 0.45; flex: none; }
  .pip.on { background: var(--h); opacity: 1; box-shadow: 0 0 0 2px var(--tinta); }
  .tag { color: var(--pergamino); font-weight: 700; }
  .singles { margin-top: 10px; }
  .singles summary { cursor: pointer; color: var(--ceniza); font-weight: 600; min-height: 44px; display: flex; align-items: center; }
  .singles[open] summary { margin-bottom: 4px; }
</style>
