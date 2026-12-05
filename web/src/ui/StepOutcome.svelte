<script lang="ts">
  // «¿Cómo te fue?» (D68): tras cumplir un paso nacido de una idea, el jugador dice si le
  // sirvió y el juego propone el siguiente: repetirlo un poco más grande, más pequeño o
  // probar otra idea. Se guarda en las notas (`paso:<id>`), sin cambiar el formato.
  import { game } from '../state/game.svelte';
  import { t } from '../i18n/i18n';
  import IdeaCard from './IdeaCard.svelte';
  import { anotherIdea, outcomeKey, outcomeOf, planOf, type Outcome } from './ideas';
  import { href } from '../lib/router.svelte';
  import type { Step } from '../engine/types';

  let { step }: { step: Step } = $props();

  const outcome = $derived(outcomeOf(step.id));
  // Un paso que salió de un plan «si aparece…, entonces…» (D92): si no encajó, se elige otro plan.
  const plan = $derived(planOf(step));
  const other = $derived(outcome === 'no' ? anotherIdea(step.prompt) : undefined);
  const full = $derived(game.activeSteps.length >= (game.content?.steps.max_active ?? 3));
  const again = $derived(game.activeSteps.some((s) => s.prompt === step.prompt));
  let status = $state('');
  const OPTIONS: Outcome[] = ['bien', 'medias', 'no'];

  function pick(o: Outcome) {
    game.note(outcomeKey(step.id), o);
  }
  function repeat() {
    if (game.addStep(step.text, step.prompt)) status = t('steps.added');
  }
</script>

<div class="outcome">
  <p class="q small" id="q-{step.id}">{t('outcome.ask')}</p>
  <div class="opts" role="group" aria-labelledby="q-{step.id}">
    {#each OPTIONS as o}
      <button class="chip" aria-pressed={outcome === o} onclick={() => pick(o)}>{t(`outcome.${o}`)}</button>
    {/each}
  </div>
  {#if outcome && plan}
    <p class="next small">{outcome === 'bien' ? t('outcome.plan.bien.next') : outcome === 'medias' ? t('outcome.plan.medias.next') : t('outcome.plan.no.next')}</p>
    {#if outcome === 'bien'}
      {#if !again}<button class="ghost repeat" onclick={repeat} disabled={full}>{t('outcome.plan.again')}</button>{/if}
    {:else}
      <a class="btn change" href={href({ name: 'question', id: plan })}>{t('outcome.plan.change')}</a>
    {/if}
    {#if status}<p class="small" role="status">{status}</p>{/if}
  {:else if outcome}
    <p class="next small">{t(`outcome.${outcome}.next`)}</p>
    {#if outcome !== 'no' && !again}
      <button class="ghost repeat" onclick={repeat} disabled={full}>{t(outcome === 'bien' ? 'outcome.bigger' : 'outcome.smaller')}</button>
    {/if}
    {#if other}<IdeaCard shown={other} />{/if}
    {#if status}<p class="small" role="status">{status}</p>{/if}
  {/if}
</div>

<style>
  .outcome { display: grid; gap: 8px; }
  .q { margin: 0; color: var(--ceniza); }
  .opts { display: flex; flex-wrap: wrap; gap: 6px; }
  .next { margin: 0; color: var(--pergamino); }
  .repeat { justify-self: start; min-height: 44px; }
  .change { justify-self: start; }
</style>
