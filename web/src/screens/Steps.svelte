<script lang="ts">
  import PlaceStrip from '../ui/PlaceStrip.svelte';
  import Say from '../ui/Say.svelte';
  import Guide from '../ui/Guide.svelte';
  import StepOutcome from '../ui/StepOutcome.svelte';
  import { fromIdea, fromPlan } from '../ui/ideas';
  // Pequeños pasos (Kaizen): de lo que ves a una acción diminuta.
  // Las preguntas pequeñas nacen de tus lecturas; el paso lo escribes tú.
  import { game } from '../state/game.svelte';
  import { href } from '../lib/router.svelte';
  import { t, tx } from '../i18n/i18n';
  import { promptText } from '../ui/summary';
  import { fly } from 'svelte/transition';
  import { calm } from '../lib/motion';
  import { hash } from '../ui/worldLayout';
  import { buildIcs, downloadIcs, inDays } from '../lib/ics';

  // Cada nota se clava un poco torcida, siempre igual para el mismo paso.
  const tilt = (id: string) => ((hash(id) - 0.5) * 3.2).toFixed(2);
  const away = (node: Element) => fly(node, { y: -40, duration: calm() ? 0 : 320 });

  const cfg = $derived(game.content!.steps);
  const d = $derived(game.derived!);
  const active = $derived(game.activeSteps);
  const done = $derived(
    game.state!.steps.filter((x) => x.done).sort((a, b) => (a.done! < b.done! ? 1 : a.done! > b.done! ? -1 : 0)),
  );
  const full = $derived(active.length >= cfg.max_active);
  // Las preguntas que ya tienen un paso en marcha no se repiten.
  const prompts = $derived(d.prompts.filter((p) => !active.some((s) => s.prompt === p.id)).slice(0, 3));

  let drafts = $state<Record<string, string>>({});
  let free = $state('');
  let status = $state('');

  const date = (iso: string) => new Date(iso).toLocaleDateString(game.lang === 'en' ? 'en-GB' : 'es-ES', { day: 'numeric', month: 'short' });

  function add(text: string, prompt?: string) {
    if (game.addStep(text, prompt)) {
      status = t('steps.added');
      if (prompt) drafts[prompt] = '';
      else free = '';
    }
  }
  // Recordatorio en el calendario (D74): un .ics que se descarga; no sale nada de aquí.
  const WHEN = [
    { days: 1, key: 'steps.remind.tomorrow' },
    { days: 3, key: 'steps.remind.3' },
    { days: 7, key: 'steps.remind.7' },
  ];
  function remind(s: { id: string; text: string }, days: number) {
    const start = inDays(days);
    const ymd = `${start.getFullYear()}${String(start.getMonth() + 1).padStart(2, '0')}${String(start.getDate()).padStart(2, '0')}`;
    const ics = buildIcs({
      uid: `${s.id}-${ymd}@estrella-polar`,
      summary: t('steps.remind.summary', { step: s.text }),
      description: t('steps.remind.description'),
      url: `${location.origin}${location.pathname}#/pasos`,
      start,
    });
    downloadIcs(ics, `estrella-polar-paso-${ymd}.ics`);
    status = t('steps.remind.done');
  }
  function complete(id: string) {
    game.completeStep(id);
    status = t('steps.done.status');
  }
</script>

<section class="stack rise">
  <a class="small" href={href({ name: 'cenital' })}>← {t('nav.cenital')}</a>
  <PlaceStrip place="pasos" />
  <h1>{tx(cfg.name)}</h1>
  <p class="byline">{tx(cfg.byline)} · <a href={href({ name: 'grimoire', id: cfg.id })}>{t('lens.grimoire')}</a></p>
  <p class="lore">{tx(cfg.tagline)} {t('steps.intro')}</p>

  <h2>{t('steps.active')} <span class="muted small">({active.length}/{cfg.max_active})</span></h2>
  {#if active.length}
    <ul class="list notes">
      {#each active as s (s.id)}
        <li class="note" style:--tilt="{tilt(s.id)}deg" out:away>
          <span class="pin" aria-hidden="true"></span>
          <p class="text">{s.text}</p>
          <p class="since small">{t('steps.since', { date: date(s.created) })}</p>
          <div class="row">
            <button class="primary" onclick={() => complete(s.id)}>{t('steps.complete')}</button>
            <button class="ghost" onclick={() => game.dropStep(s.id)}>{t('steps.drop')}</button>
          </div>
          <details class="remind">
            <summary>{t('steps.remind')}</summary>
            <div class="row">
              {#each WHEN as w}
                <button class="small-btn" onclick={() => remind(s, w.days)}>{t(w.key)}</button>
              {/each}
            </div>
            <p class="small muted-ink">{t('steps.remind.help')}</p>
          </details>
        </li>
      {/each}
    </ul>
    <p class="muted small">{t('steps.drop.help')}</p>
  {:else}
    <Say mood="think" size={52}><p>{t('steps.none')}</p></Say>
  {/if}

  <h2>{t('steps.questions')}</h2>
  {#if full}
    <p class="panel">{t('steps.full', { n: cfg.max_active })}</p>
  {:else}
    {#if prompts.length}
      <ul class="list">
        {#each prompts as p (p.id)}
          {@const q = promptText(p)}
          <li class="panel stack">
            <label class="stack">
              <span class="question">{q}</span>
              <textarea bind:value={drafts[p.id]} maxlength="280" rows="2" placeholder={t('steps.placeholder')}></textarea>
            </label>
            <button class="primary" disabled={!drafts[p.id]?.trim()} onclick={() => add(drafts[p.id] ?? '', p.id)}>{t('steps.add')}</button>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="muted small">{t('steps.no-questions')}</p>
    {/if}
    <div class="panel stack">
      <label class="stack">
        <span class="question">{t('steps.free')}</span>
        <textarea bind:value={free} maxlength="280" rows="2" placeholder={t('steps.placeholder')}></textarea>
      </label>
      <button disabled={!free.trim()} onclick={() => add(free)}>{t('steps.add')}</button>
    </div>
  {/if}
  {#if status}<p class="small" role="status">{status}</p>{/if}

  {#if done.length}
    <h2>{t('steps.log')} <span class="muted small">({done.length})</span></h2>
    <!-- La bitácora es una escalera: el paso más reciente arriba, junto al búho. -->
    <ol class="log">
      <li class="top" aria-hidden="true"><Guide size={40} mood="happy" /></li>
      {#each done as s, i (s.id)}
        <li style:--i={Math.min(i, 6)}>
          <span class="stair" aria-hidden="true"></span>
          <span class="entry"><span class="sr">✓</span>{s.text} <span class="muted small">· {date(s.done!)}</span></span>
        </li>
        {#if i === 0 && (fromIdea(s) || fromPlan(s))}
          <!-- El paso recién cumplido que nació de una idea: ¿cómo te fue? (D68) -->
          <li class="ask"><StepOutcome step={s} /></li>
        {/if}
      {/each}
    </ol>
  {/if}

  <p class="muted small">{t('steps.private')}</p>
</section>

<style>
  .byline { font-family: var(--f-titulo); color: var(--estrella); margin: 0; }
  .list { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
  .list .panel > button, .panel.stack > button { align-self: flex-start; }
  /* Pasos en marcha: notas de papel clavadas. */
  .notes { gap: 18px; padding-top: 6px; }
  .note {
    position: relative;
    padding: 18px 16px 14px;
    background:
      repeating-linear-gradient(to bottom, transparent 0 27px, rgb(10 7 13 / 0.08) 27px 28px),
      var(--pergamino);
    color: var(--tinta);
    border: 3px solid var(--tinta);
    border-radius: 4px 4px 14px 4px;
    box-shadow: 0 6px 0 var(--tinta);
    transform: rotate(var(--tilt));
  }
  .note .text { font-family: var(--f-lore); font-size: 1.2rem; line-height: 1.35; margin: 0 0 4px; }
  .note .since { margin: 0 0 10px; color: #4a3d52; }
  .pin {
    position: absolute; top: -9px; left: 50%; width: 18px; height: 18px; margin-left: -9px; border-radius: 50%;
    background: radial-gradient(circle at 35% 35%, #ff8fa3, var(--carmin) 60%); border: 2.5px solid var(--tinta);
  }
  .note .ghost { color: var(--tinta); box-shadow: inset 0 0 0 2px rgb(10 7 13 / 0.45); }
  .note .ghost:hover { background: rgb(10 7 13 / 0.06); }
  /* Recordatorio: plegado bajo los botones, en tinta sobre el papel. */
  .remind { margin-top: 10px; }
  .remind summary { cursor: pointer; font-weight: 600; color: var(--tinta); text-decoration: underline; text-underline-offset: 3px; min-height: 32px; display: inline-flex; align-items: center; }
  .remind .row { margin-top: 6px; flex-wrap: wrap; }
  .remind .small-btn { min-height: 44px; padding: 0.3em 0.9em; color: var(--tinta); background: transparent; border: 2px solid rgb(10 7 13 / 0.6); box-shadow: none; }
  .remind .small-btn:hover { background: rgb(10 7 13 / 0.06); }
  .muted-ink { color: #4a3d52; margin: 8px 0 0; }
  .question { font-family: var(--f-lore); font-size: 1.1rem; color: var(--pergamino); }
  textarea { min-height: 60px; }
  .log { list-style: none; padding: 0; margin: 0; display: grid; gap: 4px; }
  .log li { display: flex; align-items: center; gap: 10px; }
  .log .top { width: 64px; justify-content: flex-end; margin-bottom: -6px; }
  /* Una escalera vista de lado: el peldaño más reciente, arriba y más corto, bajo el búho. */
  .stair {
    flex: none; width: calc(28px + var(--i) * 6px); height: 22px; margin-left: calc(36px - var(--i) * 6px);
    background: linear-gradient(to bottom, #8ee05a 0 6px, #4d8a3a 6px);
    border: 2.5px solid var(--tinta); border-radius: 4px; box-shadow: 0 3px 0 var(--tinta);
  }
  .entry { min-width: 0; }
  .log .ask { display: block; margin: 4px 0 10px 66px; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
