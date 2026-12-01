<script lang="ts">
  import PlaceStrip from '../ui/PlaceStrip.svelte';
  // Tu evolución: guarda instantáneas de tus respuestas y compáralas con el presente.
  // La comparación se calcula con el mismo motor, así que respeta las reglas del juego.
  import { game } from '../state/game.svelte';
  import { href } from '../lib/router.svelte';
  import { derive } from '../engine/engine';
  import { t, tx } from '../i18n/i18n';
  import { dimName } from '../ui/names';
  import { ruleText, summarize } from '../ui/summary';
  import type { Derived, PlayerState } from '../engine/types';

  const content = $derived(game.content!);
  const player = $derived(game.state!);
  const now = $derived(game.derived!);
  const snaps = $derived([...player.snapshots].reverse());
  let selected = $state<string | null>(null);
  let label = $state('');
  let confirmDelete = $state<string | null>(null);

  const chosen = $derived(snaps.find((s) => s.id === selected) ?? snaps[0]);
  const then: Derived | null = $derived(
    chosen ? derive(content, { ...($state.snapshot(player) as PlayerState), answers: chosen.answers }) : null,
  );
  const lit = (s: string) => s === 'provisional' || s === 'complete';
  const active = $derived(content.lenses.filter((l) => l.status === 'active'));

  const moves = $derived.by(() => {
    if (!then) return [];
    return Object.keys(now.profile.scales)
      .filter((d) => d in then.profile.scales)
      .map((d) => ({ dim: d, from: then.profile.scales[d], to: now.profile.scales[d] }))
      .filter((m) => Math.abs(m.to - m.from) >= 5)
      .sort((a, b) => Math.abs(b.to - b.from) - Math.abs(a.to - a.from) || (a.dim < b.dim ? -1 : 1))
      .slice(0, 8);
  });
  const readings = $derived.by(() => {
    if (!then) return [];
    return active
      .filter((l) => lit(then.progress[l.id].status) && lit(now.progress[l.id].status))
      .map((l) => ({ lens: l, from: summarize(l, then.readings[l.id]), to: summarize(l, now.readings[l.id]) }));
  });
  // Pequeños pasos cumplidos desde la instantánea: lo que hiciste, no solo lo que cambió.
  const stepsSince = $derived(chosen ? player.steps.filter((s) => s.done && s.done > chosen.at) : []);
  const ruleIds = (d: Derived) => [...d.rules.coincidences, ...d.rules.tensions];
  const appeared = $derived(then ? ruleIds(now).filter((r) => !ruleIds(then).some((x) => x.id === r.id)) : []);
  const faded = $derived(then ? ruleIds(then).filter((r) => !ruleIds(now).some((x) => x.id === r.id)) : []);

  const fmt = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(game.lang === 'en' ? 'en-GB' : 'es-ES', { dateStyle: 'long' }).format(new Date(iso));
    } catch {
      return iso.slice(0, 10);
    }
  };
  const ten = (v: number) => (v / 10).toFixed(1).replace(/\.0$/, '');

  function save() {
    game.takeSnapshot(label);
    label = '';
    selected = null;
  }
</script>

<section class="stack rise">
  <a class="small" href={href({ name: 'cenital' })}>← {t('nav.cenital')}</a>
  <PlaceStrip place="reloj" />
  <h1>{t('evolution.title')}</h1>
  <p class="lore">{t('evolution.intro')}</p>

  <div class="panel stack">
    <label class="stack small">
      <span>{t('evolution.label')}</span>
      <input class="field" bind:value={label} maxlength="60" placeholder={t('evolution.label.placeholder')} />
    </label>
    <button class="primary" disabled={!Object.keys(player.answers).length} onclick={save}>{t('evolution.save')}</button>
    <p class="muted small">{t('evolution.private')}</p>
  </div>

  {#if !snaps.length}
    <p class="muted">{t('evolution.none')}</p>
  {:else}
    <h2>{t('evolution.compare')}</h2>
    <ul class="snaps">
      {#each snaps as s}
        <li class="panel snap" class:on={chosen?.id === s.id}>
          <button class="pick" aria-pressed={chosen?.id === s.id} onclick={() => (selected = s.id)}>
            <strong>{fmt(s.at)}</strong>
            {#if s.label}<span class="muted small">{s.label}</span>{/if}
          </button>
          {#if confirmDelete === s.id}
            <button class="danger small-btn" onclick={() => { game.deleteSnapshot(s.id); confirmDelete = null; }}>{t('evolution.delete.yes')}</button>
            <button class="ghost small-btn" onclick={() => (confirmDelete = null)}>{t('play.cancel')}</button>
          {:else}
            <button class="ghost small-btn" aria-label="{t('evolution.delete')} · {fmt(s.at)}" onclick={() => (confirmDelete = s.id)}>✕</button>
          {/if}
        </li>
      {/each}
    </ul>

    {#if then && chosen}
      <h2>{t('evolution.moved')}</h2>
      {#if moves.length}
        <div class="panel stack">
          {#each moves as m}
            {@const up = m.to > m.from}
            <div class="move">
              <span class="small">{dimName(m.dim)}</span>
              <div class="track" aria-hidden="true">
                <span class="from" style="left: {m.from}%"></span>
                <span class="to" class:up class:down={!up} style="left: {m.to}%"></span>
              </div>
              <span class="small num" class:up class:down={!up}>
                {ten(m.from)} → {ten(m.to)} {up ? '▲' : '▼'}
              </span>
            </div>
          {/each}
          <p class="muted small">{t('evolution.moved.help')}</p>
        </div>
      {:else}
        <p class="muted small">{t('evolution.still')}</p>
      {/if}

      <h2>{t('evolution.steps')}</h2>
      {#if stepsSince.length}
        <ul class="panel done-steps">
          {#each stepsSince as s (s.id)}<li><span class="tick" aria-hidden="true">✓</span> {s.text}</li>{/each}
        </ul>
      {:else}
        <p class="muted small">{t('evolution.steps.none')} <a href={href({ name: 'steps' })}>{t('steps.start')}</a></p>
      {/if}

      {#if appeared.length || faded.length}
        <h2>{t('evolution.rules')}</h2>
        {#each appeared as r}<p class="panel new">＋ {ruleText(r)}</p>{/each}
        {#each faded as r}<p class="panel gone">－ {ruleText(r)}</p>{/each}
      {/if}

      {#if readings.length}
        {@const changed = readings.filter((r) => r.from !== r.to)}
        {@const same = readings.filter((r) => r.from === r.to)}
        <h2>{t('evolution.readings')}</h2>
        {#each changed as r}
          <div class="panel stack">
            <strong class="lens">{tx(r.lens.name)}</strong>
            <span class="muted small">{t('evolution.then')}: {r.from}</span>
            <span>{t('evolution.now')}: {r.to}</span>
          </div>
        {/each}
        {#if same.length}
          <p class="muted small">{t('evolution.same')}: {same.map((r) => tx(r.lens.name)).join(' · ')}</p>
        {/if}
      {/if}
      <p class="muted small">{t('lens.mirror')}</p>
    {/if}
  {/if}
</section>

<style>
  .done-steps { list-style: none; margin: 0; display: grid; gap: 6px; }
  .done-steps .tick { color: var(--estrella); font-weight: 700; }
  .field {
    font: inherit; color: var(--pergamino); background: var(--piedra); border: 1px solid var(--grieta);
    border-radius: var(--radio); padding: 10px; min-height: 44px;
  }
  .snaps { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
  .snap { display: flex; gap: 8px; align-items: center; padding: 8px; }
  .snap.on { border-color: var(--estrella); }
  .pick { flex: 1; display: grid; justify-items: start; text-align: left; background: none; border: none; font-weight: 400; }
  .pick[aria-pressed='true'] strong { color: var(--estrella-viva); }
  .small-btn { min-height: 44px; padding: 0.3em 0.8em; }
  .move { display: grid; grid-template-columns: 8.5em 1fr 6.5em; gap: 8px; align-items: center; }
  .track { position: relative; height: 8px; border-radius: 99px; background: var(--piedra); border: 1px solid var(--grieta); }
  .track span { position: absolute; top: 50%; width: 12px; height: 12px; border-radius: 50%; transform: translate(-50%, -50%); }
  .from { background: var(--grieta); border: 2px solid var(--ceniza); }
  .to.up { background: var(--estrella); }
  .to.down { background: var(--brasa); }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  .num.up { color: var(--estrella); }
  .num.down { color: #f0b3a6; }
  .new { border-color: var(--escarcha); margin: 0 0 8px; }
  .gone { opacity: 0.75; margin: 0 0 8px; }
  .lens { font-family: var(--f-titulo); }
</style>
