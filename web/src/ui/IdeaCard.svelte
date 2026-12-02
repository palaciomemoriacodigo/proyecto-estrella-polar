<script lang="ts">
  // Una idea para probar (D67): título, invitación, esfuerzo y «Me lo propongo»,
  // que la convierte en un pequeño paso en marcha.
  import { game } from '../state/game.svelte';
  import { href } from '../lib/router.svelte';
  import { t, tx } from '../i18n/i18n';
  import Icon from './Icon.svelte';
  import { regionColor, stepFor, type Shown } from './ideas';

  let { shown, showLens = true }: { shown: Shown; showLens?: boolean } = $props();

  const lens = $derived(game.content!.lenses.find((l) => l.id === shown.idea.lens));
  const step = $derived(stepFor(shown.idea.id));
  const full = $derived(game.activeSteps.length >= (game.content?.steps.max_active ?? 3));
  let status = $state('');

  function take() {
    if (game.addStep(shown.text, shown.idea.id)) {
      status = t('steps.added');
      game.sfx('step');
    } else status = t('steps.full', { n: game.content!.steps.max_active });
  }
</script>

<article class="idea" style:--c={regionColor(shown.idea.lens)}>
  <div class="meta small">
    {#if showLens && lens}<span class="lens">{tx(lens.name)}</span>{/if}
    <span class="effort"><Icon name="reloj" size={14} />{t(`effort.${shown.idea.effort}`)}</span>
  </div>
  <h3>{shown.title}</h3>
  <p>{shown.text}</p>
  <div class="act">
    {#if step?.done}
      <span class="badge lit">✓ {t('idea.done')}</span>
    {:else if step}
      <a class="badge" href={href({ name: 'steps' })}>{t('idea.taken')}</a>
    {:else}
      <button class="take" onclick={take} disabled={full} aria-describedby={full ? `full-${shown.idea.id}` : undefined}>{t('idea.take')}</button>
      {#if full}<span class="muted small" id="full-{shown.idea.id}">{t('steps.full', { n: game.content!.steps.max_active })}</span>{/if}
    {/if}
    {#if status}<span class="small" role="status">{status}</span>{/if}
  </div>
</article>

<style>
  .idea {
    position: relative;
    display: grid;
    gap: 6px;
    padding: 14px 16px 14px 20px;
    border-radius: 14px;
    border: 2px solid var(--tinta);
    background: var(--niebla);
    box-shadow: inset 5px 0 0 var(--c), inset 0 0 0 1.5px rgba(239, 230, 216, 0.08), 0 5px 0 var(--tinta);
  }
  .meta { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; color: var(--ceniza); }
  .lens { color: var(--c); font-weight: 700; }
  .effort { display: inline-flex; align-items: center; gap: 4px; }
  h3 { margin: 0; font-size: 1.15rem; }
  p { margin: 0; font-family: var(--f-lore); font-size: 1.06rem; line-height: 1.45; color: var(--pergamino); }
  .act { display: flex; flex-wrap: wrap; gap: 8px 12px; align-items: center; margin-top: 4px; }
  .take { min-height: 44px; }
  a.badge { text-decoration: none; }
</style>
