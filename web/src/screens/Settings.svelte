<script lang="ts">
  import { systemReduces } from '../lib/motion';
  import Guide from '../ui/Guide.svelte';
  import PlaceStrip from '../ui/PlaceStrip.svelte';
  import { game } from '../state/game.svelte';
  import { href, router } from '../lib/router.svelte';
  import { t, tx } from '../i18n/i18n';
  import { exportState, importState } from '../state/storage';
  import type { PlayerState, Style } from '../engine/types';
  import { learned } from '../ui/adaptive';
  import { bestLens, plansWorked } from '../lib/adapt';
  import { itemName, joinList } from '../ui/names';

  let pending = $state<PlayerState | null>(null);
  let importError = $state('');
  let confirmDelete = $state(false);

  const s = $derived(game.state!);
  // Lo que el juego ha notado de tu forma de jugar y qué cambia con ello (D88).
  const lensName = (id: string) => tx(game.content!.lenses.find((l) => l.id === id)?.name);
  const seen = $derived.by(() => {
    const u = learned();
    if (!u) return [];
    const out: string[] = [];
    if (u.recent >= 8 && u.recentNotes / u.recent >= 0.4) out.push(t('adapt.seen.notes.often'));
    else if (s.settings.style === 'cronista' && u.recent >= 12 && u.recentNotes === 0) out.push(t('adapt.seen.notes.never'));
    if (u.sources >= 2) out.push(t('adapt.seen.sources'));
    if (u.favouriteEffort === 'minutos') out.push(t('adapt.seen.effort.minutos'));
    if (u.favouriteEffort === 'rato') out.push(t('adapt.seen.effort.rato'));
    if (u.favouriteEffort === 'semana') out.push(t('adapt.seen.effort.semana'));
    const best = bestLens(u);
    if (best) out.push(t('adapt.seen.worked', { lens: lensName(best) }));
    for (const [id, score] of Object.entries(u.lens)) if (score <= -2) out.push(t('adapt.seen.not', { lens: lensName(id) }));
    const known = game.content!.catalogs.planes?.items ?? [];
    const plans = plansWorked(s).filter((id) => known.some((i) => i.id === id)).map((id) => itemName('planes', id)).map((n) => n.charAt(0).toLowerCase() + n.slice(1));
    if (plans.length) out.push(t('adapt.seen.plan', { plan: joinList(plans) }));
    if (u.sessionNodes >= 5) out.push(t('adapt.seen.pace', { n: u.sessionNodes }));
    return out;
  });
  // Accesorios del búho: uno por nivel que lo trae (D47).
  const gearLevels = $derived(
    game.content!.progression.levels.map((l, i) => ({ ...l, n: i + 1 })).filter((l) => l.gear),
  );
  const GEAR_NAMES: Record<string, () => string> = {
    farol: () => t('gear.farol'), gorro: () => t('gear.gorro'), capa: () => t('gear.capa'),
  };
  const gearName = (id: string) => (GEAR_NAMES[id] ? GEAR_NAMES[id]() : id);
  const styles: Style[] = ['explorador', 'equilibrado', 'cronista'];
  const styleName = (x: Style) =>
    x === 'explorador' ? t('style.explorador') : x === 'equilibrado' ? t('style.equilibrado') : t('style.cronista');

  function download() {
    const blob = new Blob([exportState($state.snapshot(s) as PlayerState)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `estrella-polar-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function pick(e: Event) {
    importError = '';
    pending = null;
    const file = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      pending = importState(await file.text());
    } catch {
      importError = t('settings.import.error');
    }
  }
</script>

<section class="stack rise">
  <a class="small" href={href({ name: 'tree' })}>← {t('nav.tree')}</a>
  <PlaceStrip place="campamento" />
  <h1>{t('nav.settings')}</h1>

  <h2>{t('setup.focus')}</h2>
  <p class="muted small">{t('settings.focus.help')}</p>
  <div class="row">
    {#each [...game.content!.groups].sort((a, b) => a.order - b.order).filter((g) => g.invite) as g (g.id)}
      <button class="chip" aria-pressed={s.settings.focus === g.id} onclick={() => game.setFocus(g.id)}>{tx(g.invite!)}</button>
    {/each}
    <button class="chip" aria-pressed={!s.settings.focus} onclick={() => game.setFocus(null)}>{t('setup.focus.none')}</button>
  </div>

  <h2>{t('setup.style')}</h2>
  <div class="row">
    {#each styles as st}
      <button class="chip" aria-pressed={s.settings.style === st} onclick={() => (s.settings.style = st)}>{styleName(st)}</button>
    {/each}
  </div>

  <p><a href={href({ name: 'prologue' })}>{t('guide.tour.again')}</a></p>

  <h2>{t('settings.gear')}</h2>
  <div class="owl-dress">
    <Guide size={92} mood="happy" />
    <div class="stack">
      <p class="muted small">{t('settings.gear.help')}</p>
      <div class="row">
        {#each gearLevels as lv}
          {#if game.gearUnlocked.includes(lv.gear!)}
            <button class="chip" aria-pressed={game.gearWorn.includes(lv.gear!)} onclick={() => game.toggleGear(lv.gear!)}>{gearName(lv.gear!)}</button>
          {:else}
            <span class="badge locked">{t('settings.gear.locked', { gear: gearName(lv.gear!), n: lv.n })}</span>
          {/if}
        {/each}
      </div>
    </div>
  </div>

  <h2>{t('settings.motion')}</h2>
  <p class="muted small">{t('settings.motion.help')}</p>
  {#if systemReduces() && !s.settings.motion}<p class="small motion-note">{t('settings.motion.system')}</p>{/if}
  <div class="row">
    <button class="chip" aria-pressed={!s.settings.motion} onclick={() => game.setMotion()}>{t('settings.motion.auto')}</button>
    <button class="chip" aria-pressed={s.settings.motion === 'on'} onclick={() => game.setMotion('on')}>{t('settings.motion.on')}</button>
    <button class="chip" aria-pressed={s.settings.motion === 'off'} onclick={() => game.setMotion('off')}>{t('settings.motion.off')}</button>
  </div>

  <h2>{t('adapt.title')}</h2>
  <p class="muted small">{t('adapt.help')}</p>
  <div class="row">
    <button class="chip" aria-pressed={s.settings.adapt !== false} onclick={() => game.setAdapt(true)}>{t('adapt.on')}</button>
    <button class="chip" aria-pressed={s.settings.adapt === false} onclick={() => game.setAdapt(false)}>{t('adapt.off')}</button>
  </div>
  {#if s.settings.adapt !== false}
    <div class="panel stack seen">
      <strong>{t('adapt.seen')}</strong>
      {#if seen.length}
        <ul>{#each seen as line}<li>{line}</li>{/each}</ul>
      {:else}
        <p class="muted small">{t('adapt.seen.none')}</p>
      {/if}
    </div>
  {/if}

  <h2>{t('adapt.deep.title')}</h2>
  <p class="muted small">{t('adapt.deep.help')}</p>
  <div class="row">
    <button class="chip" aria-pressed={s.settings.deep !== 'later'} onclick={() => game.setDeep(false)}>{t('adapt.deep.now')}</button>
    <button class="chip" aria-pressed={s.settings.deep === 'later'} onclick={() => game.setDeep(true)}>{t('adapt.deep.later')}</button>
  </div>

  <h2>{t('settings.sound')}</h2>
  <p class="muted small">{t('settings.sound.help')}</p>
  <div class="row">
    <button class="chip" aria-pressed={!s.settings.sound} onclick={() => game.setSound(false)}>{t('settings.sound.off')}</button>
    <button class="chip" aria-pressed={!!s.settings.sound} onclick={() => { game.setSound(true); game.sfx('light'); }}>{t('settings.sound.on')}</button>
  </div>

  <h2>{t('settings.data')}</h2>
  <p class="muted small">{t('intro.private')}</p>
  <div class="row">
    <button onclick={download}>{t('settings.export')}</button>
    <label class="btn">
      {t('settings.import')}
      <input type="file" accept="application/json,.json" class="sr-only" onchange={pick} />
    </label>
  </div>
  {#if importError}<p class="warn" role="alert">{importError}</p>{/if}
  {#if pending}
    <div class="panel stack" role="alert">
      <p>{t('settings.import.confirm', { n: Object.keys(pending.answers).length })}</p>
      <div class="row">
        <button class="primary" onclick={() => { game.replace(pending!); pending = null; router.go({ name: 'tree' }); }}>{t('settings.import.yes')}</button>
        <button class="ghost" onclick={() => (pending = null)}>{t('play.cancel')}</button>
      </div>
    </div>
  {/if}

  <h2>{t('setup.lang')}</h2>
  <div class="row">
    <button class="chip" aria-pressed={s.settings.lang === 'es'} onclick={() => (s.settings.lang = 'es')}>Español</button>
    <button class="chip" aria-pressed={s.settings.lang === 'en'} lang="en" onclick={() => (s.settings.lang = 'en')}>English</button>
  </div>
  <p class="muted small">{t('settings.lang.note')}</p>

  <h2>{t('settings.danger')}</h2>
  {#if !confirmDelete}
    <button class="danger" onclick={() => (confirmDelete = true)}>{t('settings.delete')}</button>
  {:else}
    <div class="panel stack" role="alert">
      <p>{t('settings.delete.confirm')}</p>
      <div class="row">
        <button class="danger" onclick={() => { game.reset(); location.hash = '#/'; }}>{t('settings.delete.yes')}</button>
        <button class="ghost" onclick={() => (confirmDelete = false)}>{t('play.cancel')}</button>
      </div>
    </div>
  {/if}

  <p class="muted small">{t('settings.version', { v: game.content!.version })}</p>
</section>

<style>
  .seen ul { margin: 0; padding-left: 1.1em; display: grid; gap: 6px; }
  .seen p { margin: 0; }
  .motion-note { color: var(--ambar); font-weight: 600; }
  .owl-dress { display: grid; grid-template-columns: auto 1fr; gap: 14px; align-items: center; }
  .locked { border-style: dashed; padding: 0.45em 0.8em; font-size: 0.8rem; }
  .warn { color: #f0b3a6; }
</style>
