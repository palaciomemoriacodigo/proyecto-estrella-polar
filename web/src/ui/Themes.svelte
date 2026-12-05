<script lang="ts">
  // Temas que cruzan ramas (D82): la misma cosa vista desde varios marcos.
  // Cada rama pone un punto en una regla de 0 a 10; la banda une el más bajo con el más alto.
  import { game } from '../state/game.svelte';
  import { href } from '../lib/router.svelte';
  import { t, tx } from '../i18n/i18n';
  import { dimName, joinList } from './names';
  import { crossedThemes, outOfTen, pendingThemes } from './themes';
  import type { ThemeResult } from '../engine/types';

  const content = $derived(game.content!);
  const themes = $derived(game.derived!.themes ?? []);
  const crossed = $derived(crossedThemes(themes));
  const pending = $derived(pendingThemes(themes));
  // Lo que destaca se cuenta en grande; donde todo coincide a media altura basta una línea.
  const loud = $derived(crossed.filter((x) => x.state !== 'agree-mid'));
  const quiet = $derived(crossed.filter((x) => x.state === 'agree-mid'));
  const ranked = (th: ThemeResult) => [...th.views].sort((a, b) => b.score - a.score);
  const cfg = (id: string) => content.themes?.themes.find((x) => x.id === id);
  const lens = (id: string) => content.lenses.find((l) => l.id === id);
  const lensName = (id: string) => tx(lens(id)?.name);
  const color = (id: string) => content.groups.find((g) => g.id === lens(id)?.group)?.color ?? 'var(--estrella)';
  const ten = (x: number) => outOfTen(x, game.lang);

  function sentence(th: ThemeResult): string {
    const vars = { top: lensName(th.top ?? ''), bottom: lensName(th.bottom ?? '') };
    switch (th.state) {
      case 'agree-high': return t('theme.agree-high');
      case 'agree-mid': return t('theme.agree-mid');
      case 'agree-low': return t('theme.agree-low');
      case 'split': return t('theme.split', vars);
      default: return t('theme.mixed', vars);
    }
  }
  const aria = (th: ThemeResult) =>
    t('cenital.themes.aria', { name: tx(cfg(th.id)?.name), views: th.views.map((v) => `${lensName(v.lens)} ${ten(v.score)}`).join('; ') });
</script>

{#snippet rule(th: ThemeResult)}
  {@const lo = Math.min(...th.views.map((v) => v.score))}
  {@const hi = Math.max(...th.views.map((v) => v.score))}
  <div class="rule" role="img" aria-label={aria(th)}>
    <span class="band" style="left: {lo}%; width: {Math.max(hi - lo, 0)}%"></span>
    {#each th.views as v (v.lens)}
      <span class="dot" style="left: {v.score}%; background: {color(v.lens)}"></span>
    {/each}
  </div>
{/snippet}

{#snippet byLens(th: ThemeResult)}
  <ul class="views">
    {#each ranked(th) as v (v.lens)}
      <li>
        <span class="pip" style="background: {color(v.lens)}" aria-hidden="true"></span>
        <span class="who">
          <a href={href({ name: 'lens', id: v.lens })}>{lensName(v.lens)}</a>
          <span class="muted small">{joinList(v.dims.map((x) => dimName(x.dim)))}</span>
        </span>
        <span class="num">{ten(v.score)}</span>
      </li>
    {/each}
  </ul>
{/snippet}

{#if crossed.length}
  <p class="muted small">{t('cenital.themes.help')}</p>
  {#if loud.length}
    <ul class="themes">
      {#each loud as th (th.id)}
        <li class="panel theme {th.state}">
          <div class="theme-head">
            <h3>{tx(cfg(th.id)?.name)}</h3>
            <span class="mean" aria-hidden="true">{ten(th.mean ?? 0)}</span>
          </div>
          {#if cfg(th.id)?.description}<p class="muted small desc">{tx(cfg(th.id)?.description ?? undefined)}</p>{/if}
          <div class="ruled">
            {@render rule(th)}
            <span class="end start" aria-hidden="true">0</span>
            <span class="end stop" aria-hidden="true">10</span>
          </div>
          <p class="lore say">{sentence(th)}</p>
          <details class="by-lens">
            <summary>{t('cenital.themes.detail')}</summary>
            {@render byLens(th)}
          </details>
        </li>
      {/each}
    </ul>
  {/if}
  <!-- Lo que no destaca va junto y en pequeño: una línea por tema. -->
  {#if quiet.length}
    <div class="panel theme agree-mid">
      <p class="lore say">{t('theme.agree-mid')}</p>
      <ul class="quiet">
        {#each quiet as th (th.id)}
          <li>
            <details class="by-lens">
              <summary class="line">
                <span class="name">{tx(cfg(th.id)?.name)}</span>
                {@render rule(th)}
                <span class="num" aria-hidden="true">{ten(th.mean ?? 0)}</span>
              </summary>
              {@render byLens(th)}
            </details>
          </li>
        {/each}
      </ul>
    </div>
  {/if}
{:else}
  <p class="muted small">{t('cenital.themes.empty')}</p>
{/if}
{#if crossed.length && pending.length}
  <p class="muted small">{t('cenital.themes.pending', { list: joinList(pending.map((x) => tx(cfg(x.id)?.name))) })}</p>
{/if}

<style>
  .themes { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
  .theme { display: grid; gap: 6px; --tono: var(--ceniza); box-shadow: inset 4px 0 0 var(--tono), 0 6px 0 var(--tinta); }
  .theme.split { --tono: var(--brasa); }
  .theme.agree-high { --tono: var(--estrella); }
  .theme.agree-low { --tono: var(--ambar); }
  .theme.agree-mid { --tono: var(--escarcha); }
  .theme-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
  .theme-head h3 { margin: 0; }
  .mean { font-family: var(--f-titulo); font-size: 1.35rem; color: var(--tono); font-variant-numeric: tabular-nums; }
  .desc { margin: 0; }
  /* La regla: margen lateral para que los puntos de 0 y de 10 no se salgan. */
  .ruled { position: relative; padding-bottom: 14px; margin-top: 4px; }
  .rule { position: relative; height: 26px; margin: 0 9px; min-width: 0; }
  .rule::before {
    content: ''; position: absolute; left: -9px; right: -9px; top: 50%; height: 10px; transform: translateY(-50%);
    border-radius: 99px; background: var(--tinta); box-shadow: inset 0 0 0 1px rgba(239, 230, 216, 0.12);
  }
  .band {
    position: absolute; top: 50%; height: 10px; transform: translateY(-50%); min-width: 2px;
    border-radius: 99px; background: var(--tono); opacity: 0.45;
  }
  .dot {
    position: absolute; top: 50%; width: 18px; height: 18px; transform: translate(-50%, -50%);
    border-radius: 50%; border: 3px solid var(--tinta); box-shadow: 0 0 0 1.5px var(--pergamino);
  }
  .end { position: absolute; bottom: 0; font-size: 0.7rem; color: var(--ceniza); font-variant-numeric: tabular-nums; }
  .end.start { left: 0; }
  .end.stop { right: 0; }
  .say { margin: 0; color: var(--pergamino); font-size: 1.05rem; }
  .by-lens summary { cursor: pointer; color: var(--ceniza); font-size: 0.85rem; list-style: none; padding: 4px 0; }
  .by-lens summary:not(.line)::before { content: '▸'; display: inline-block; margin-right: 6px; transition: transform 0.2s; }
  .by-lens[open] summary:not(.line)::before { transform: rotate(90deg); }
  .by-lens summary::-webkit-details-marker { display: none; }
  .quiet { list-style: none; padding: 0; margin: 0; display: grid; gap: 2px; }
  .line { display: grid; grid-template-columns: minmax(0, 9.5em) minmax(0, 1fr) 2.2em; gap: 10px; align-items: center; }
  .line .name { color: var(--pergamino); font-size: 0.9rem; }
  .line .num { text-align: right; }
  .quiet .dot { width: 14px; height: 14px; border-width: 2px; }
  .quiet .views { margin: 2px 0 10px; padding-left: 8px; border-left: 2px solid var(--grieta); }
  .views { list-style: none; padding: 0; margin: 4px 0 0; display: grid; gap: 6px; }
  .views li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 8px; align-items: center; }
  .who { display: grid; }
  .pip { width: 12px; height: 12px; border-radius: 50%; border: 2px solid var(--tinta); box-shadow: 0 0 0 1px var(--pergamino); }
  .num { font-variant-numeric: tabular-nums; color: var(--ceniza); }
  @media (max-width: 420px) { .line { grid-template-columns: minmax(0, 7.5em) minmax(0, 1fr) 2.2em; } }
  @media (prefers-reduced-motion: reduce) { .by-lens summary::before { transition: none; } }
</style>
