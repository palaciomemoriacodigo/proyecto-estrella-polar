<script lang="ts">
  import Medal, { medalColor } from '../ui/Medal.svelte';
  import PlaceStrip from '../ui/PlaceStrip.svelte';
  import Say from '../ui/Say.svelte';
  import { game } from '../state/game.svelte';
  import { href } from '../lib/router.svelte';
  import { indexOf } from '../engine/engine';
  import { t, tx } from '../i18n/i18n';

  const content = $derived(game.content!);
  const ix = $derived(indexOf(content));
  const d = $derived(game.derived!);
  const prog = $derived(d.progression);
  const level = $derived(content.progression.levels.find((l) => l.id === prog.level)!);
  const next = $derived(content.progression.levels.find((l) => l.id === prog.next_level));
  const phrases = $derived(
    Object.entries(game.state!.notes)
      .filter(([k, text]) => k.startsWith('frase:') && text.trim())
      .map(([k, text]) => ({ lens: content.lenses.find((l) => l.id === k.slice(6)), text })),
  );
  const notes = $derived(
    Object.entries(game.state!.notes).filter(([q, text]) => ix.questions.has(q) && text.trim()),
  );
</script>

<section class="stack rise">
  <a class="small" href={href({ name: 'tree' })}>← {t('nav.tree')}</a>
  <PlaceStrip place="bitacora" />
  <h1>{t('nav.journal')}</h1>

  <div class="panel stack">
    <div class="spread">
      <strong class="lvl">{tx(level.name)}</strong>
      <span>{prog.xp} XP</span>
    </div>
    {#if next}
      <div class="bar"><span style="width: {((prog.xp - level.xp) / (next.xp - level.xp)) * 100}%"></span></div>
      <span class="muted small">{t('journal.next-level', { level: tx(next.name), xp: next.xp - prog.xp })}</span>
    {/if}
  </div>

  <div class="row">
    <a class="btn ghost" href={href({ name: 'evolution' })}>{t('evolution.title')}</a>
    <a class="btn ghost" href={href({ name: 'steps' })}>{tx(content.steps.name)}</a>
  </div>

  <h2>{t('journal.achievements')}</h2>
  <p class="muted small">{t('journal.medals', { n: prog.achievements.length, total: content.progression.achievements.length })}</p>
  <!-- Vitrina de medallas: las conseguidas en color, las demás en silueta. -->
  <ul class="vitrina">
    {#each content.progression.achievements as a, i}
      {@const got = prog.achievements.includes(a.id)}
      <li class:got>
        <Medal icon={a.icon} color={medalColor(i)} {got} size={64} />
        <strong>{tx(a.name)}</strong>
        <span class="sr-only">{got ? t('journal.unlocked') : t('journal.locked')}</span>
        <span class="small desc">{tx(a.description)}</span>
      </li>
    {/each}
  </ul>

  {#if phrases.length}
    <h2>{t('journal.phrases')}</h2>
    {#each phrases as ph}
      <blockquote class="panel">
        <span class="muted small">{tx(ph.lens?.name)}</span>
        <p class="lore">{ph.text}</p>
      </blockquote>
    {/each}
  {/if}

  <h2>{t('journal.notes')}</h2>
  {#if notes.length}
    {#each notes as [qid, text]}
      <article class="panel">
        <p class="muted small">{tx(ix.questions.get(qid)!.text)}</p>
        <p class="lore">{text}</p>
        <a class="small" href={href({ name: 'question', id: qid })}>{t('journal.edit')}</a>
      </article>
    {/each}
  {:else}
    <Say mood="think" size={52}><p>{t('journal.empty')}</p></Say>
  {/if}
</section>

<style>
  .lvl { font-family: var(--f-titulo); color: var(--estrella); font-size: 1.2rem; }
  .vitrina { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 16px 10px; }
  .vitrina li { display: grid; justify-items: center; align-content: start; gap: 4px; text-align: center; }
  .vitrina strong { font-family: var(--f-titulo); font-size: 1.05rem; line-height: 1.1; color: var(--pergamino); }
  .vitrina li:not(.got) strong { color: var(--ceniza); }
  .desc { color: var(--ceniza); line-height: 1.3; }
  .lore { white-space: pre-wrap; margin: 0.3em 0; }
</style>
