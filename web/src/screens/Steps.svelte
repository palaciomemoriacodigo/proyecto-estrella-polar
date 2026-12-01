<script lang="ts">
  import PlaceStrip from '../ui/PlaceStrip.svelte';
  import Say from '../ui/Say.svelte';
  // Pequeños pasos (Kaizen): de lo que ves a una acción diminuta.
  // Las preguntas pequeñas nacen de tus lecturas; el paso lo escribes tú.
  import { game } from '../state/game.svelte';
  import { href } from '../lib/router.svelte';
  import { t, tx } from '../i18n/i18n';
  import { promptText } from '../ui/summary';

  const cfg = $derived(game.content!.steps);
  const d = $derived(game.derived!);
  const active = $derived(game.activeSteps);
  const done = $derived([...game.state!.steps].filter((x) => x.done).reverse());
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
    <ul class="list">
      {#each active as s (s.id)}
        <li class="panel step">
          <p class="text">{s.text}</p>
          <p class="muted small">{t('steps.since', { date: date(s.created) })}</p>
          <div class="row">
            <button class="primary" onclick={() => complete(s.id)}>{t('steps.complete')}</button>
            <button class="ghost" onclick={() => game.dropStep(s.id)}>{t('steps.drop')}</button>
          </div>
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
    <ul class="log">
      {#each done as s (s.id)}
        <li><span class="tick" aria-hidden="true">✓</span> {s.text} <span class="muted small">· {date(s.done!)}</span></li>
      {/each}
    </ul>
  {/if}

  <p class="muted small">{t('steps.private')}</p>
</section>

<style>
  .byline { font-family: var(--f-titulo); color: var(--estrella); margin: 0; }
  .list { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
  .list .panel > button, .panel.stack > button { align-self: flex-start; }
  .step .text { font-family: var(--f-lore); font-size: 1.15rem; margin: 0; }
  .step p { margin: 0 0 6px; }
  .question { font-family: var(--f-lore); font-size: 1.1rem; color: var(--pergamino); }
  textarea { min-height: 60px; }
  .log { list-style: none; padding: 0; margin: 0; display: grid; gap: 6px; }
  .tick { color: var(--estrella); font-weight: 700; }
</style>
