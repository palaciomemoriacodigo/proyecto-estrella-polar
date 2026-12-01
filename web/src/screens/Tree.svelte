<script lang="ts">
  import Emblem from '../ui/Emblem.svelte';
  import { game } from '../state/game.svelte';
  import { href } from '../lib/router.svelte';
  import { t, tx, pct } from '../i18n/i18n';
  import StarTree from '../ui/StarTree.svelte';

  const content = $derived(game.content!);
  const d = $derived(game.derived!);
  // Al llegar, se despliega la constelación donde está el siguiente nodo.
  const groupOfNext = () => {
    const next = game.derived?.next;
    return next ? game.content!.lenses.find((l) => l.nodes.some((n) => n.id === next))?.group : undefined;
  };
  // Sin siguiente nodo (todo encendido), se abre la constelación del rumbo.
  let openGroup = $state<string | undefined>(groupOfNext() ?? game.state?.settings.focus);

  const statusKey = (s: string) =>
    s === 'complete' ? t('status.complete') : s === 'provisional' ? t('status.provisional') : s === 'sealed' ? t('lens.sealed') : t('status.open');
</script>

<section class="stack">
  <h1 class="sr-only">{t('tree.title')}</h1>
  <StarTree bind:openGroup />

  {#if game.state!.settings.focus}
    {@const g = content.groups.find((x) => x.id === game.state!.settings.focus)}
    {#if g}
      <p class="center muted small">
        {t('tree.focus', { group: tx(g.name) })} · <a href={href({ name: 'settings' })}>{t('tree.focus.change')}</a>
      </p>
    {/if}
  {/if}
  <div class="row center">
    {#if d.next}
      <a class="btn primary" href={href({ name: 'travel' })}>{t('tree.continue')}</a>
    {:else}
      <p class="lore">{t('tree.all-lit')}</p>
    {/if}
    <a class="btn ghost" href={href({ name: 'cenital' })}>{t('tree.cenital')}</a>
    {#if game.activeSteps.length}
      <a class="btn ghost" href={href({ name: 'steps' })}>{t('steps.tree', { n: game.activeSteps.length })}</a>
    {/if}
  </div>

  {#each content.groups as g}
    <h2>{tx(g.name)} <span class="muted small">· {tx(g.description)}</span></h2>
    <ul class="lenses">
      {#each content.lenses.filter((l) => l.group === g.id) as l}
        {@const p = d.progress[l.id]}
        <li>
          <a class="panel lens" class:sealed={l.status === 'sealed'} href={href(l.status === 'sealed' ? { name: 'grimoire', id: l.id } : { name: 'lens', id: l.id })}>
            <Emblem icon={l.icon} color={content.groups.find((g) => g.id === l.group)?.color} glyph={tx(l.name).charAt(0)} state={l.status === 'sealed' ? 'sealed' : p.status === 'complete' ? 'done' : 'active'} size={46} />
            <div class="lens-body">
              <div class="spread">
                <strong>{tx(l.name)}</strong>
                <span class="badge" class:lit={p.status === 'complete' || p.status === 'provisional'}>{statusKey(p.status)}</span>
              </div>
              <span class="muted small">{tx(l.byline)}</span>
              {#if l.status === 'active'}
                <div class="bar" aria-hidden="true"><span style="width: {p.progress * 100}%"></span></div>
                <span class="sr-only">{pct(p.progress)}</span>
              {/if}
            </div>
          </a>
        </li>
      {/each}
    </ul>
  {/each}
</section>

<style>
  .center { justify-content: center; }
  .lenses { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
  .lens { display: grid; grid-template-columns: auto 1fr; gap: 12px; align-items: center; color: inherit; text-decoration: none; }
  .lens-body { display: grid; gap: 6px; min-width: 0; }
  .lens:hover { background: #241b2e; }
  .lens strong { font-family: var(--f-titulo); }
  .lens.sealed { opacity: 0.7; border-style: dashed; }
  h2 .small { font-family: var(--f-ui); letter-spacing: 0; font-weight: 400; }
</style>
