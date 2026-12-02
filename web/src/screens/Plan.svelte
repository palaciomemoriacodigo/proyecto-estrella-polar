<script lang="ts">
  // Tu plan (D67): lo que el juego te propone probar en tu vida, región a región,
  // con los ejercicios guiados y las lecturas para profundizar. Nada se decide por ti:
  // eliges qué ideas te propones y se convierten en pequeños pasos.
  import { game } from '../state/game.svelte';
  import { href } from '../lib/router.svelte';
  import { t, tx } from '../i18n/i18n';
  import PlaceStrip from '../ui/PlaceStrip.svelte';
  import Say from '../ui/Say.svelte';
  import Icon from '../ui/Icon.svelte';
  import IdeaCard from '../ui/IdeaCard.svelte';
  import { exerciseDone, shownIdeas } from '../ui/ideas';

  const content = $derived(game.content!);
  const d = $derived(game.derived!);
  const ideas = $derived(shownIdeas());
  const started = (lensId: string) => (d.progress[lensId]?.progress ?? 0) > 0;
  const regions = $derived(
    [...content.groups]
      .sort((a, b) => a.order - b.order)
      .map((g) => {
        const lensIds = content.lenses.filter((l) => l.group === g.id && l.status === 'active').map((l) => l.id);
        return {
          group: g,
          ideas: ideas.filter((x) => lensIds.includes(x.idea.lens)),
          exercises: (content.exercises ?? []).filter((e) => lensIds.includes(e.lens) && started(e.lens)),
        };
      })
      .filter((r) => r.ideas.length || r.exercises.length),
  );
  // Lecturas: el crédito de cada rama que ya te propone algo (siempre desbloqueado).
  const reading = $derived(
    content.lenses.filter((l) => ideas.some((x) => x.idea.lens === l.id) && l.credits.links.length),
  );
  const fromIdeas = $derived(game.activeSteps.filter((s) => s.prompt?.startsWith('i.')));
  let open = $state<Record<string, boolean>>({});
  const SHOW = 3;
</script>

<section class="stack rise">
  <a class="small" href={href({ name: 'tree' })}>← {t('nav.tree')}</a>
  <PlaceStrip place="campamento" />
  <h1>{t('plan.title')}</h1>
  <p class="lore">{t('plan.intro')}</p>

  {#if !ideas.length}
    <Say mood="think" size={52}><p>{t('plan.empty')}</p></Say>
    {#if d.next}<a class="btn primary" href={href({ name: 'travel' })}>{t('tree.continue')}</a>{/if}
  {:else}
    <div class="panel now">
      <div class="spread">
        <strong>{t('plan.active')}</strong>
        <span class="muted small">{game.activeSteps.length}/{content.steps.max_active}</span>
      </div>
      {#if fromIdeas.length}
        <ul class="active">{#each fromIdeas as s (s.id)}<li>{s.text}</li>{/each}</ul>
      {:else}
        <p class="muted small">{t('plan.active.none')}</p>
      {/if}
      <a class="small" href={href({ name: 'steps' })}>{t('steps.go')}</a>
    </div>

    {#each regions as r (r.group.id)}
      {@const more = r.ideas.length - SHOW}
      <section class="region" style:--c={r.group.color} aria-labelledby="plan-{r.group.id}">
        <h2 id="plan-{r.group.id}">{tx(r.group.name)}</h2>
        {#if r.group.propose}<p class="propose">{tx(r.group.propose)}</p>{/if}
        <div class="ideas">
          {#each r.ideas.slice(0, open[r.group.id] ? r.ideas.length : SHOW) as shown (shown.idea.id)}
            <IdeaCard {shown} />
          {/each}
        </div>
        {#if more > 0}
          <button class="ghost more" aria-expanded={!!open[r.group.id]} onclick={() => (open[r.group.id] = !open[r.group.id])}>
            {open[r.group.id] ? t('plan.less') : t('plan.more', { n: more })}
          </button>
        {/if}
        {#if r.exercises.length}
          <h3 class="ex-title">{t('plan.exercises')}</h3>
          <ul class="exercises">
            {#each r.exercises as ex (ex.id)}
              {@const n = exerciseDone(ex)}
              <li>
                <a class="exercise" href={href({ name: 'exercise', id: ex.id })}>
                  <span class="ex-name">{tx(ex.title)}</span>
                  <span class="muted small">
                    {tx(content.lenses.find((l) => l.id === ex.lens)?.name)} · {t(`effort.${ex.effort}`)} ·
                    {n ? t('exercise.progress', { n, total: ex.steps.length }) : t('exercise.start')}
                  </span>
                  <span class="ex-bar" aria-hidden="true"><span style:width="{(n / ex.steps.length) * 100}%"></span></span>
                </a>
              </li>
            {/each}
          </ul>
        {/if}
      </section>
    {/each}

    {#if reading.length}
      <section aria-labelledby="plan-deeper">
        <h2 id="plan-deeper">{t('plan.deeper')}</h2>
        <p class="muted small">{t('plan.deeper.help')}</p>
        <ul class="deeper">
          {#each reading as l (l.id)}
            <li class="panel">
              <a class="lens-link" href={href({ name: 'grimoire', id: l.id })}><Icon name="grimorio" size={18} /> {tx(l.name)}</a>
              <ul>
                {#each l.credits.links as link, i}
                  <li><a href={link.url} target="_blank" rel="noopener noreferrer" onclick={() => game.openSource(`${l.id}:${i}`)}>{link.label}</a></li>
                {/each}
              </ul>
            </li>
          {/each}
        </ul>
      </section>
    {/if}
  {/if}
  <p class="muted small">{t('plan.mirror')}</p>
</section>

<style>
  .now { display: grid; gap: 8px; }
  .active { margin: 0; padding-left: 1.2em; display: grid; gap: 4px; }
  .region h2 { display: flex; align-items: center; gap: 10px; }
  .region h2::before { content: ''; flex: none; width: 14px; height: 14px; border-radius: 50%; background: var(--c); border: 2.5px solid var(--tinta); }
  .propose { margin: -4px 0 12px; font-family: var(--f-lore); font-size: 1.08rem; color: var(--pergamino); }
  .ideas { display: grid; gap: 12px; }
  .more { margin-top: 10px; }
  .ex-title { margin: 18px 0 8px; font-size: 1.1rem; }
  .exercises { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
  .exercise {
    display: grid; gap: 4px; padding: 12px 14px; border-radius: 12px; text-decoration: none; color: inherit;
    background: var(--piedra); border: 2px dashed color-mix(in srgb, var(--c) 60%, var(--grieta));
  }
  .exercise:hover { background: #2f2340; }
  .ex-name { font-family: var(--f-titulo); font-weight: 700; color: var(--pergamino); }
  .ex-bar { display: block; height: 6px; border-radius: 99px; background: var(--tinta); overflow: hidden; }
  .ex-bar > span { display: block; height: 100%; background: var(--c); }
  .deeper { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
  .deeper ul { margin: 6px 0 0; padding-left: 1.2em; }
  .lens-link { display: inline-flex; align-items: center; gap: 6px; font-family: var(--f-titulo); font-weight: 700; }
  @media (min-width: 720px) { .ideas { grid-template-columns: 1fr 1fr; } }
</style>
