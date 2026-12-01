<script lang="ts">
  // El Grimorio: el crédito a cada autor nunca está bloqueado.
  import { game } from '../state/game.svelte';
  import { href } from '../lib/router.svelte';
  import { t, tx } from '../i18n/i18n';

  let { id }: { id?: string } = $props();

  const content = $derived(game.content!);
  const lens = $derived(id ? content.lenses.find((l) => l.id === id) : undefined);
</script>

<section class="stack rise">
  <a class="small" href={href(id ? { name: 'grimoire' } : { name: 'tree' })}>← {id ? t('nav.grimoire') : t('nav.tree')}</a>

  {#if lens}
    <article class="page panel stack">
      <h1>{tx(lens.name)}</h1>
      <p class="byline">{tx(lens.byline)}</p>
      {#if lens.status === 'sealed'}<p class="badge">{t('lens.sealed')}</p>{/if}
      <p class="lore">{tx(lens.credits.summary)}</p>
      {#if lens.credits.origin}<p>{tx(lens.credits.origin)}</p>{/if}
      <dl>
        <dt>{t('grimoire.authors')}</dt><dd>{lens.credits.authors.join(', ')}</dd>
        <dt>{t('grimoire.work')}</dt><dd><em>{tx(lens.credits.work)}</em> ({lens.credits.year})</dd>
      </dl>
      {#if lens.credits.notice}<p class="muted small">{tx(lens.credits.notice)}</p>{/if}
      <h2>{t('grimoire.deeper')}</h2>
      <ul>
        {#each lens.credits.links as link, i}
          <li>
            <a href={link.url} target="_blank" rel="noopener noreferrer" onclick={() => game.openSource(`${lens.id}:${i}`)}>{link.label}</a>
          </li>
        {/each}
      </ul>
      {#if lens.status === 'active'}
        <a class="btn" href={href({ name: 'lens', id: lens.id })}>{t('grimoire.to-branch')}</a>
      {/if}
    </article>
  {:else}
    <h1>{t('nav.grimoire')}</h1>
    <p class="lore">{t('grimoire.intro')}</p>
    <ul class="list">
      {#each content.lenses as l}
        <li>
          <a class="panel entry" href={href({ name: 'grimoire', id: l.id })}>
            <strong>{tx(l.name)}</strong>
            <span class="muted small">{tx(l.byline)}</span>
          </a>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .page { font-family: var(--f-lore); font-size: 1.08rem; }
  .page h1 { margin-bottom: 0; }
  .byline { font-family: var(--f-titulo); color: var(--estrella); margin: 0; }
  dl { display: grid; grid-template-columns: auto 1fr; gap: 4px 14px; margin: 0; }
  dt { color: var(--ceniza); }
  dd { margin: 0; }
  .list { list-style: none; padding: 0; display: grid; gap: 10px; }
  .entry { display: grid; gap: 2px; color: inherit; text-decoration: none; }
  .entry strong { font-family: var(--f-titulo); }
</style>
