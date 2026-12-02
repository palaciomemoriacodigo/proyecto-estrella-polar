<script lang="ts">
  import { spanishFirst } from '../lib/links';
  import PlaceStrip from '../ui/PlaceStrip.svelte';
  import Shelf, { type Book } from '../ui/Shelf.svelte';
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

  // Estantería: un estante por región, en el orden del viaje.
  const marked = (key: string) => game.state!.sourcesOpened.some((s) => s.startsWith(`${key}:`));
  const shelves = $derived(
    [...content.groups]
      .sort((a, b) => a.order - b.order)
      .map((g) => ({
        group: g,
        books: content.lenses
          .filter((l) => l.group === g.id)
          .map(
            (l): Book => ({
              id: l.id,
              href: href({ name: 'grimoire', id: l.id }),
              title: tx(l.name),
              sub: tx(l.byline),
              color: g.color ?? '#3ee6cf',
              icon: l.icon,
              sealed: l.status === 'sealed',
              done: game.derived?.progress[l.id]?.status === 'complete',
              marked: marked(l.id),
            }),
          ),
      }))
      .filter((s) => s.books.length),
  );
  const pageColor = $derived(
    lens ? (content.groups.find((g) => g.id === lens.group)?.color ?? '#3ee6cf') : mod ? '#8fb8ff' : '#8ee05a',
  );
  const pageIcon = $derived(lens?.icon ?? (kaizen ? 'escalera' : undefined));
  const kaizenBook: Book = $derived({
    id: content.steps.id,
    href: href({ name: 'grimoire', id: content.steps.id }),
    title: tx(content.steps.name),
    sub: tx(content.steps.byline),
    color: '#8ee05a',
    icon: 'escalera',
    marked: marked(content.steps.id),
  });
  const modBooks = $derived(
    content.modifiers.map(
      (m): Book => ({
        id: m.id,
        href: href({ name: 'grimoire', id: m.id }),
        title: tx(m.name),
        sub: tx(m.byline),
        color: '#8fb8ff',
        marked: marked(m.id),
      }),
    ),
  );
</script>

<section class="stack rise">
  <a class="small" href={href(id ? { name: 'grimoire' } : { name: 'tree' })}>← {id ? t('nav.grimoire') : t('nav.tree')}</a>

  {#if page}
    <article class="page panel stack" style:--c={pageColor}>
      <div class="cover" aria-hidden="true">
        <span class="corner tl"></span><span class="corner tr"></span>
        <Emblem icon={pageIcon} color={pageColor} glyph={tx(page.name).charAt(0)} state={lens?.status === 'sealed' ? 'sealed' : 'done'} size={64} />
        {#if marked(page.id)}<span class="ribbon"></span>{/if}
      </div>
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
        {#each spanishFirst(page.credits.links) as { link, i } (i)}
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
    <p class="muted small legend"><span class="mini-ribbon" aria-hidden="true"></span>{t('grimoire.legend')}</p>
    {#each shelves as sh (sh.group.id)}
      <h2 class="shelf-name" style:--c={sh.group.color}>{tx(sh.group.name)}</h2>
      <Shelf label={tx(sh.group.name)} books={sh.books} deco={sh.group.biome} />
    {/each}
    <h2>{t('steps.grimoire')}</h2>
    <Shelf label={t('steps.grimoire')} books={[kaizenBook]} deco="escalera" />
    <h2>{t('cenital.modifiers')}</h2>
    <p class="muted small">{t('cenital.modifiers.help')}</p>
    <Shelf label={t('cenital.modifiers')} books={modBooks} deco="globo" />
  {/if}
</section>

<style>
  .page { font-family: var(--f-lore); font-size: 1.08rem; }
  .page h1 { margin-bottom: 0; }
  .cover {
    position: relative;
    margin: -16px -16px 4px;
    height: 104px;
    display: grid;
    place-items: center;
    border-bottom: 3px solid var(--tinta);
    border-radius: 12px 12px 0 0;
    background:
      radial-gradient(circle at 50% 55%, rgb(255 255 255 / 0.14), transparent 45%),
      repeating-linear-gradient(90deg, transparent 0 14px, rgb(0 0 0 / 0.08) 14px 15px),
      color-mix(in oklab, var(--c) 42%, #1a1220);
  }
  .corner { position: absolute; width: 22px; height: 22px; border: 3px solid color-mix(in oklab, var(--c) 70%, #fff 10%); }
  .corner.tl { top: 10px; left: 10px; border-right: none; border-bottom: none; border-radius: 6px 0 0 0; }
  .corner.tr { top: 10px; right: 10px; border-left: none; border-bottom: none; border-radius: 0 6px 0 0; }
  .ribbon {
    position: absolute; bottom: -26px; right: 28px; width: 12px; height: 30px; background: var(--carmin);
    border: 2px solid var(--tinta); border-top: none; clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 74%, 0 100%);
  }
  .byline { font-family: var(--f-titulo); color: var(--estrella); margin: 0; }
  dl { display: grid; grid-template-columns: auto 1fr; gap: 4px 14px; margin: 0; }
  dt { color: var(--ceniza); }
  dd { margin: 0; }
  .shelf-name { display: flex; align-items: center; gap: 8px; margin-bottom: 0; }
  .shelf-name::before { content: ''; width: 12px; height: 12px; border-radius: 50%; background: var(--c); border: 2px solid var(--tinta); }
  .legend { display: flex; align-items: center; gap: 8px; }
  .mini-ribbon { flex: none; width: 8px; height: 16px; background: var(--carmin); border: 1.5px solid var(--tinta); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%); }
</style>
