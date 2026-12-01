<script lang="ts">
  import PlaceStrip from '../ui/PlaceStrip.svelte';
  import Emblem from '../ui/Emblem.svelte';
  // El Grimorio: el crédito a cada autor nunca está bloqueado.
  import { game } from '../state/game.svelte';
  import { href } from '../lib/router.svelte';
  import { t, tx } from '../i18n/i18n';

  let { id }: { id?: string } = $props();

  const content = $derived(game.content!);
  const lens = $derived(id ? content.lenses.find((l) => l.id === id) : undefined);
  const mod = $derived(id && !lens ? content.modifiers.find((m) => m.id === id) : undefined);
  const kaizen = $derived(id && id === content.steps.id ? content.steps : undefined);
  const page = $derived(lens ?? mod ?? kaizen);
</script>

<section class="stack rise">
  <a class="small" href={href(id ? { name: 'grimoire' } : { name: 'tree' })}>← {id ? t('nav.grimoire') : t('nav.tree')}</a>

  {#if page}
    <article class="page panel stack">
      <h1>{tx(page.name)}</h1>
      <p class="byline">{tx(page.byline)}</p>
      {#if lens?.status === 'sealed'}<p class="badge">{t('lens.sealed')}</p>{/if}
      {#if mod}<p class="badge frost">{t('cenital.modifiers')}</p>{/if}
      <p class="lore">{tx(page.credits.summary)}</p>
      {#if page.credits.origin}<p>{tx(page.credits.origin)}</p>{/if}
      <dl>
        <dt>{t('grimoire.authors')}</dt><dd>{page.credits.authors.join(', ')}</dd>
        <dt>{t('grimoire.work')}</dt><dd><em>{tx(page.credits.work)}</em>{page.credits.year ? ` (${page.credits.year})` : ''}</dd>
      </dl>
      {#if page.credits.notice}<p class="muted small">{tx(page.credits.notice)}</p>{/if}
      <h2>{t('grimoire.deeper')}</h2>
      <ul>
        {#each page.credits.links as link, i}
          <li>
            <a href={link.url} target="_blank" rel="noopener noreferrer" onclick={() => game.openSource(`${page.id}:${i}`)}>{link.label}</a>
          </li>
        {/each}
      </ul>
      {#if lens?.status === 'active'}
        <a class="btn" href={href({ name: 'lens', id: lens.id })}>{t('grimoire.to-branch')}</a>
      {:else if mod}
        <a class="btn" href={href({ name: 'cenital' })}>{t('grimoire.to-cenital')}</a>
      {:else if kaizen}
        <a class="btn" href={href({ name: 'steps' })}>{t('steps.go')}</a>
      {/if}
    </article>
  {:else}
    <PlaceStrip place="biblioteca" />
    <h1>{t('nav.grimoire')}</h1>
    <p class="lore">{t('grimoire.intro')}</p>
    <ul class="list">
      {#each content.lenses as l}
        <li>
          <a class="panel entry with-emblem" href={href({ name: 'grimoire', id: l.id })}>
            <Emblem icon={l.icon} color={content.groups.find((g) => g.id === l.group)?.color} glyph={tx(l.name).charAt(0)} state={l.status === 'sealed' ? 'sealed' : 'active'} size={38} />
            <span class="entry-text"><strong>{tx(l.name)}</strong><span class="muted small">{tx(l.byline)}</span></span>
          </a>
        </li>
      {/each}
    </ul>
    <h2>{t('steps.grimoire')}</h2>
    <ul class="list">
      <li>
        <a class="panel entry" href={href({ name: 'grimoire', id: content.steps.id })}>
          <strong>{tx(content.steps.name)}</strong>
          <span class="muted small">{tx(content.steps.byline)} · {tx(content.steps.tagline)}</span>
        </a>
      </li>
    </ul>
    <h2>{t('cenital.modifiers')}</h2>
    <p class="muted small">{t('cenital.modifiers.help')}</p>
    <ul class="list">
      {#each content.modifiers as m}
        <li>
          <a class="panel entry" href={href({ name: 'grimoire', id: m.id })}>
            <strong>{tx(m.name)}</strong>
            <span class="muted small">{tx(m.byline)} · {tx(m.tagline)}</span>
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
  .entry.with-emblem { grid-template-columns: auto 1fr; gap: 12px; align-items: center; }
  .entry-text { display: grid; gap: 2px; }
  .entry strong { font-family: var(--f-titulo); }
</style>
