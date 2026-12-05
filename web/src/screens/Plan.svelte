<script lang="ts">
  import { spanishFirst } from '../lib/links';
  // Tu plan (D67, D68): lo que el juego te propone probar en tu vida. Primero, por dónde
  // empezar; luego lo que tienes en marcha y lo que ya probaste (con «¿cómo te fue?»), lo
  // que proponen tus hallazgos, las ideas región a región con sus ejercicios y las
  // lecturas para profundizar. Nada se decide por ti: eliges qué te propones.
  import { game } from '../state/game.svelte';
  import { href } from '../lib/router.svelte';
  import { t, tx } from '../i18n/i18n';
  import PlaceStrip from '../ui/PlaceStrip.svelte';
  import Say from '../ui/Say.svelte';
  import Icon from '../ui/Icon.svelte';
  import IdeaCard from '../ui/IdeaCard.svelte';
  import StepOutcome from '../ui/StepOutcome.svelte';
  import { exerciseDone, findingIdeas, fromIdea, outcomeOf, shownIdeas, startHere, fromPlan } from '../ui/ideas';
  import { learned } from '../ui/adaptive';
  import CareNote from '../ui/CareNote.svelte';

  const content = $derived(game.content!);
  const d = $derived(game.derived!);
  const ideas = $derived(shownIdeas());
  const findings = $derived(findingIdeas());
  const start = $derived(startHere());
  const startIds = $derived(new Set(start.map((x) => x.shown.id)));
  const fs = $derived(findings.filter((x) => !startIds.has(x.id)));
  const started = (lensId: string) => (d.progress[lensId]?.progress ?? 0) > 0;
  const regions = $derived(
    [...content.groups]
      .sort((a, b) => a.order - b.order)
      .map((g) => {
        const lensIds = content.lenses.filter((l) => l.group === g.id && l.status === 'active').map((l) => l.id);
        return {
          group: g,
          ideas: ideas.filter((x) => x.lens && lensIds.includes(x.lens)),
          exercises: (content.exercises ?? []).filter((e) => lensIds.includes(e.lens) && started(e.lens)),
        };
      })
      .filter((r) => r.ideas.length || r.exercises.length),
  );
  // Qué región se abre al entrar (D88): tu rumbo; si no, la región por la que vas en el viaje;
  // si no, la primera. Y «Para profundizar» espera abierto a quien suele abrir las fuentes.
  const openRegion = $derived.by(() => {
    const has = (id: string | undefined) => !!id && regions.some((r) => r.group.id === id);
    const u = learned();
    const here = u ? content.lenses.find((l) => l.nodes.some((n) => n.id === d.next))?.group : undefined;
    return has(focus) ? focus : has(here) ? here : regions[0]?.group.id;
  });
  const reader = $derived((learned()?.sources ?? 0) >= 2);
  // Lecturas: el crédito de cada rama que ya te propone algo (siempre desbloqueado).
  const reading = $derived(
    content.lenses.filter((l) => ideas.some((x) => x.lens === l.id) && l.credits.links.length),
  );
  // Prácticas y lecturas verificadas en las que se apoyan tus ideas y ejercicios (sin repetir).
  const practices = $derived.by(() => {
    const seen = new Set<string>();
    const all = [
      ...ideas.filter((x) => x.source).map((x) => ({ id: x.id, ...x.source! })),
      ...(content.exercises ?? []).filter((e) => e.source && started(e.lens)).map((e) => ({ id: e.id, ...e.source! })),
    ];
    // Lo que está en español, primero: es lo que lee casi todo el mundo (D70).
    const english = (label: string) => (/en inglés/.test(label) ? 1 : 0);
    return all.filter((p) => !seen.has(p.url) && !!seen.add(p.url)).sort((a, b) => english(a.label) - english(b.label));
  });
  const steps = $derived(game.state!.steps);
  const active = $derived(game.activeSteps.filter(fromIdea));
  // Lo probado: pasos cumplidos que nacieron de una idea, del más reciente al más antiguo.
  const tried = $derived(
    steps.filter((s) => s.done && (fromIdea(s) || fromPlan(s))).sort((a, b) => (a.done! < b.done! ? 1 : a.done! > b.done! ? -1 : 0)),
  );
  const helped = $derived(tried.filter((s) => outcomeOf(s.id) === 'bien').length);
  let open = $state<Record<string, boolean>>({});
  let showTried = $state(false);
  const SHOW = 3;
  const focus = $derived(game.state!.settings.focus);
</script>

<section class="stack rise">
  <a class="small" href={href({ name: 'tree' })}>← {t('nav.tree')}</a>
  <PlaceStrip place="campamento" />
  <h1>{t('plan.title')}</h1>
  <p class="lore">{t('plan.intro')}</p>
  <CareNote />

  {#if !ideas.length && !findings.length}
    <Say mood="think" size={52}><p>{t('plan.empty')}</p></Say>
    {#if d.next}<a class="btn primary" href={href({ name: 'travel' })}>{t('tree.continue')}</a>{/if}
  {:else}
    {#if start.length}
      <section aria-labelledby="plan-start">
        <h2 id="plan-start">{t('plan.start')}</h2>
        <p class="muted small">{t('plan.start.help')}</p>
        <div class="ideas">
          {#each start as s (s.shown.id)}<IdeaCard shown={s.shown} why={s.why} />{/each}
        </div>
      </section>
    {/if}

    <section class="panel now" aria-labelledby="plan-active">
      <div class="spread">
        <h2 id="plan-active" class="h-small">{t('plan.active')}</h2>
        <span class="muted small">{game.activeSteps.length}/{content.steps.max_active}</span>
      </div>
      {#if active.length}
        <ul class="active">{#each active as s (s.id)}<li>{s.text}</li>{/each}</ul>
      {:else}
        <p class="muted small">{t('plan.active.none')}</p>
      {/if}
      <div class="row">
        <a class="small" href={href({ name: 'steps' })}>{t('steps.go')}</a>
        <button class="ghost small-btn no-print" onclick={() => print()}>{t('plan.print')}</button>
      </div>
    </section>

    {#if tried.length}
      <section class="panel tried" aria-labelledby="plan-tried">
        <div class="spread">
          <h2 id="plan-tried" class="h-small">{t('plan.tried')}</h2>
          <span class="muted small">{t('plan.tried.count', { n: tried.length, k: helped })}</span>
        </div>
        <ul class="tried-list">
          {#each tried.slice(0, showTried ? tried.length : 2) as s (s.id)}
            <li>
              <p class="tried-text"><span class="tick" aria-hidden="true">✓</span> {s.text}</p>
              <StepOutcome step={s} />
            </li>
          {/each}
        </ul>
        {#if tried.length > 2}
          <button class="ghost" aria-expanded={showTried} onclick={() => (showTried = !showTried)}>
            {showTried ? t('plan.less') : t('plan.tried.more', { n: tried.length - 2 })}
          </button>
        {/if}
      </section>
    {/if}

    {#if fs.length}
      <section aria-labelledby="plan-findings">
        <h2 id="plan-findings">{t('plan.findings')}</h2>
        <p class="muted small">{t('plan.findings.help')} <a href={href({ name: 'cenital' })}>{t('nav.cenital')}</a></p>
        <div class="ideas">
          {#each fs.slice(0, open._findings ? fs.length : 2) as shown (shown.id)}<IdeaCard {shown} />{/each}
        </div>
        {#if fs.length > 2}
          <button class="ghost more" aria-expanded={!!open._findings} onclick={() => (open._findings = !open._findings)}>
            {open._findings ? t('plan.less') : t('plan.more', { n: fs.length - 2 })}
          </button>
        {/if}
      </section>
    {/if}

    <h2>{t('plan.regions')}</h2>
    <p class="muted small">{t('plan.regions.help')}</p>
    {#each regions as r, k (r.group.id)}
      {@const rest = r.ideas.filter((x) => !startIds.has(x.id))}
      {@const more = rest.length - SHOW}
      <!-- Cada región se pliega: abierta la de tu rumbo, la del viaje o la primera (D88). -->
      <details class="region" style:--c={r.group.color} open={r.group.id === openRegion}>
        <summary>
          <span class="r-name">{tx(r.group.name)}</span>
          <span class="r-count small">{r.exercises.length === 1 ? t('plan.region.count.one', { n: rest.length }) : t('plan.region.count', { n: rest.length, m: r.exercises.length })}</span>
        </summary>
        {#if r.group.propose}<p class="propose">{tx(r.group.propose)}</p>{/if}
        <div class="ideas">
          {#each rest.slice(0, open[r.group.id] ? rest.length : SHOW) as shown (shown.id)}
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
      </details>
    {/each}

    {#if reading.length || practices.length}
      <details class="deeper-box" open={reader}>
        <summary><Icon name="grimorio" size={20} /> <span>{t('plan.deeper')}</span> <span class="r-count small">{t('plan.deeper.count', { n: reading.length + practices.length })}</span></summary>
        {#if practices.length}
          <h3 class="ex-title">{t('plan.practices')}</h3>
          <p class="muted small">{t('plan.practices.help')}</p>
          <ul class="practices">
            {#each practices as p (p.url)}
              <li><a href={p.url} target="_blank" rel="noopener noreferrer" onclick={() => game.openSource(`${p.id}:src`)}>{p.label}</a></li>
            {/each}
          </ul>
          <h3 class="ex-title">{t('plan.works')}</h3>
        {/if}
        <p class="muted small">{t('plan.deeper.help')}</p>
        <ul class="deeper">
          {#each reading as l (l.id)}
            <li class="panel">
              <a class="lens-link" href={href({ name: 'grimoire', id: l.id })}>{tx(l.name)}</a>
              <ul>
                {#each spanishFirst(l.credits.links) as { link, i } (i)}
                  <li><a href={link.url} target="_blank" rel="noopener noreferrer" onclick={() => game.openSource(`${l.id}:${i}`)}>{link.label}</a></li>
                {/each}
              </ul>
            </li>
          {/each}
        </ul>
      </details>
    {/if}
  {/if}
  <p class="muted small">{t('plan.mirror')}</p>
</section>

<style>
  .now, .tried { display: grid; gap: 8px; }
  .small-btn { min-height: 44px; padding: 0.3em 0.9em; }
  .h-small { margin: 0; font-size: 1.15rem; }
  .h-small::after { display: none; }
  .active { margin: 0; padding-left: 1.2em; display: grid; gap: 4px; }
  .tried-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 14px; }
  .tried-list > li + li { border-top: 1px solid var(--grieta); padding-top: 12px; }
  .tried-text { margin: 0 0 6px; font-family: var(--f-lore); font-size: 1.05rem; }
  .tick { color: var(--estrella); font-weight: 800; }
  .region { border-radius: 14px; border: 2px solid var(--tinta); background: color-mix(in srgb, var(--c) 6%, var(--abismo)); padding: 0 14px; }
  .region[open] { padding-bottom: 16px; }
  .region + .region { margin-top: 10px; }
  .region summary {
    display: flex; align-items: center; gap: 10px; min-height: 56px; cursor: pointer; list-style: none;
  }
  .region summary::-webkit-details-marker { display: none; }
  .region summary::before { content: ''; flex: none; width: 14px; height: 14px; border-radius: 50%; background: var(--c); border: 2.5px solid var(--tinta); }
  .region summary::after { content: '▸'; margin-left: auto; color: var(--ceniza); transition: transform 0.2s; }
  .region[open] summary::after { transform: rotate(90deg); }
  .r-name { font-family: var(--f-titulo); font-weight: 800; font-size: 1.3rem; color: var(--pergamino); }
  .r-count { color: var(--ceniza); }
  .propose { margin: 0 0 12px; font-family: var(--f-lore); font-size: 1.08rem; color: var(--pergamino); }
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
  .deeper-box { margin-top: 18px; border-radius: 14px; border: 2px solid var(--tinta); background: var(--niebla); padding: 0 14px; }
  .deeper-box[open] { padding-bottom: 14px; }
  .deeper-box summary { display: flex; align-items: center; gap: 8px; min-height: 56px; cursor: pointer; font-family: var(--f-titulo); font-weight: 800; font-size: 1.2rem; }
  .deeper { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
  .practices { margin: 0 0 6px; padding-left: 1.2em; display: grid; gap: 4px; }
  .deeper ul { margin: 6px 0 0; padding-left: 1.2em; }
  .lens-link { display: inline-flex; align-items: center; gap: 6px; font-family: var(--f-titulo); font-weight: 700; }
  /* Al imprimir, el plan es una hoja: sin botones ni desplegables. */
  @media print {
    .more { display: none !important; }
    :global(.idea .take), :global(.outcome .opts) { display: none !important; }
  }
</style>
