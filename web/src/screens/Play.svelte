<script lang="ts">
  // Recorre un nodo pregunta a pregunta y termina con la recompensa.
  // mode: viaje (el juego elige), rama (Especialización) o una sola pregunta (cambiar respuesta).
  import { onMount } from 'svelte';
  import { game } from '../state/game.svelte';
  import { router, href } from '../lib/router.svelte';
  import { indexOf } from '../engine/engine';
  import { t, tx, pct } from '../i18n/i18n';
  import QuestionInput from '../ui/QuestionInput.svelte';
  import type { Derived, Draft, Node, Question } from '../engine/types';

  type Mode = { kind: 'travel' } | { kind: 'lens'; id: string } | { kind: 'single'; qid: string };
  let { mode }: { mode: Mode } = $props();

  const content = game.content!;
  const ix = indexOf(content);

  let node = $state<Node | null>(null);
  let queue = $state<string[]>([]);
  let step = $state(0);
  let draft = $state<Draft>({});
  let note = $state('');
  let noteOpen = $state(false);
  let finished = $state(false);
  let before = $state.raw<Derived | null>(null);

  const style = $derived(game.state!.settings.style);
  const question = $derived<Question | null>(queue[step] ? ix.questions.get(queue[step])! : null);
  const lens = $derived(node ? ix.lenses.get(node.lens)! : question ? ix.lenses.get(ix.nodes.get(question.node)!.lens)! : null);
  const valid = $derived.by(() => {
    if (!question) return false;
    if (question.format === 'slider') return draft.value !== undefined;
    const n = draft.options?.length ?? 0;
    if (question.exact && question.pick) return n === question.pick;
    return n >= 1;
  });

  function load(qid: string | undefined) {
    const prev = qid ? game.state!.answers[qid] : undefined;
    draft = prev ? { value: prev.value, options: prev.options ? [...prev.options] : undefined } : {};
    note = qid ? (game.state!.notes[qid] ?? '') : '';
    noteOpen = style === 'cronista' || note !== '';
  }

  function begin() {
    finished = false;
    step = 0;
    before = game.derived;
    if (mode.kind === 'single') {
      node = null;
      queue = ix.questions.has(mode.qid) ? [mode.qid] : [];
    } else {
      const nid = game.nextFor(mode.kind === 'lens' ? mode.id : undefined);
      node = nid ? ix.nodes.get(nid)! : null;
      const s = game.state!;
      const open = node ? node.questions.filter((q) => !(q in s.answers)) : [];
      const fresh = open.filter((q) => !s.skipped.includes(q));
      queue = fresh.length ? fresh : open;
    }
    load(queue[0]);
  }

  onMount(begin);

  function advance() {
    if (step + 1 < queue.length) {
      step += 1;
      load(queue[step]);
    } else if (mode.kind === 'single') {
      history.length > 1 ? history.back() : router.go({ name: 'tree' });
    } else {
      finished = true;
    }
  }

  function confirm() {
    if (!question || !valid) return;
    game.answer(question.id, $state.snapshot(draft));
    game.note(question.id, note);
    advance();
  }

  function skip() {
    if (!question) return;
    game.skip(question.id);
    game.note(question.id, note);
    advance();
  }

  function onKey(e: KeyboardEvent) {
    if (finished || !question) return;
    const typing = (e.target as HTMLElement)?.tagName === 'TEXTAREA';
    if (e.key === 'Escape') router.go({ name: 'tree' });
    if (typing) return;
    if (e.key === 'Enter' && valid) {
      e.preventDefault();
      confirm();
      return;
    }
    if (/^[0-9]$/.test(e.key)) {
      const k = Number(e.key);
      if (question.format === 'slider' && k >= question.min && k <= question.max) draft = { value: k };
      else if (question.format !== 'slider' && k >= 1 && k <= question.options.length) {
        const id = question.options[k - 1].id;
        const cur = draft.options ?? [];
        if (question.format === 'dilemma') draft = { options: [id] };
        else if (cur.includes(id)) draft = { options: cur.filter((o) => o !== id) };
        else if (cur.length < (question.pick ?? question.options.length)) draft = { options: [...cur, id] };
      }
    }
  }

  // ---- recompensa
  const after = $derived(finished ? game.derived : null);
  const gained = $derived(after && before ? after.progression.xp - before.progression.xp : 0);
  const advanced = $derived(
    after && before
      ? ix.active
          .map((l) => ({ lens: l, from: before!.progress[l.id].progress, to: after!.progress[l.id].progress, status: after!.progress[l.id].status }))
          .filter((x) => x.to > x.from + 1e-9)
      : [],
  );
  const unlocked = $derived(
    after && before ? after.progression.achievements.filter((a) => !before!.progression.achievements.includes(a)) : [],
  );
  const nodeLit = $derived(after && node ? after.nodes[node.id]?.lit : false);
  const levelUp = $derived(after && before && after.progression.level !== before.progression.level);

  $effect(() => {
    if (finished && unlocked.length) game.markSeen(unlocked);
  });

  const achievement = (id: string) => content.progression.achievements.find((a) => a.id === id)!;
  const levelName = (id: string) => tx(content.progression.levels.find((l) => l.id === id)!.name);
</script>

<svelte:window onkeydown={onKey} />

{#if !finished}
  {#if question}
    <section class="stack rise">
      <div class="spread small">
        <a href={href({ name: 'tree' })}>← {t('nav.tree')}</a>
        {#if lens}<span class="muted">{tx(lens.name)}{node ? ` · ${tx(node.name)}` : ''}</span>{/if}
      </div>
      {#if queue.length > 1}
        <div
          class="dots"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={queue.length}
          aria-valuenow={step + 1}
          aria-label={t('play.step', { n: step + 1, total: queue.length })}
        >
          {#each queue as _, i}<span class:done={i < step} class:now={i === step}></span>{/each}
        </div>
      {/if}

      {#key question.id}
        <h1 class="q rise">{tx(question.text)}</h1>
        <QuestionInput {question} {style} bind:draft />
      {/key}

      {#if noteOpen}
        <label class="stack small">
          <span class="muted">{t('play.nuance.help')}</span>
          <textarea bind:value={note} maxlength="2000"></textarea>
        </label>
      {/if}

      <div class="actions">
        <button class="primary" disabled={!valid} onclick={confirm}>{t('play.continue')}</button>
        {#if !noteOpen}
          <button class="ghost" onclick={() => (noteOpen = true)}>{t('play.nuance')}</button>
        {/if}
        <button class="ghost" onclick={skip}>{mode.kind === 'single' ? t('play.cancel') : t('play.skip')}</button>
      </div>
      <p class="muted small">{t('play.keys')}</p>
    </section>
  {:else}
    <section class="stack rise center">
      <p class="lore">{t('tree.all-lit')}</p>
      <a class="btn" href={href({ name: 'tree' })}>{t('nav.tree')}</a>
    </section>
  {/if}
{:else}
  <section class="stack reward center">
    <div class="burst" aria-hidden="true">
      <svg viewBox="0 0 160 160">
        <circle cx="80" cy="80" r="44" class="halo" />
        {#if nodeLit}
          {#each Array(14) as _, i}
            {@const a = (2 * Math.PI * i) / 14}
            <circle
              cx="80"
              cy="80"
              r={i % 3 === 0 ? 2.6 : 1.8}
              class="spark"
              style="--dx: {Math.cos(a) * (58 + (i % 4) * 8)}px; --dy: {Math.sin(a) * (58 + (i % 4) * 8)}px; --d: {i * 25}ms"
            />
          {/each}
        {/if}
        <circle cx="80" cy="80" r="22" class="core" class:dim={!nodeLit} />
      </svg>
    </div>
    <h1>{nodeLit && node ? t('reward.lit', { node: tx(node.name) }) : t('reward.progress')}</h1>
    {#if node?.lore}<p class="lore">{tx(node.lore)}</p>{/if}
    <p class="xp">+{gained} XP</p>
    {#if levelUp && after}
      <p class="badge lit">{t('reward.level', { level: levelName(after.progression.level) })}</p>
    {/if}
    {#each advanced as a}
      <div class="panel adv">
        <div class="spread"><strong>{tx(a.lens.name)}</strong><span>{pct(a.from)} → {pct(a.to)}</span></div>
        <div class="bar"><span style="width: {a.to * 100}%"></span></div>
        {#if a.status === 'complete'}<span class="small lit">{t('reward.branch-complete')}</span>{/if}
      </div>
    {/each}
    {#each unlocked as id}
      <div class="panel ach rise">
        <span class="badge lit">{t('reward.achievement')}</span>
        <strong>{tx(achievement(id).name)}</strong>
        <span class="muted small">{tx(achievement(id).description)}</span>
      </div>
    {/each}
    <div class="actions">
      {#if mode.kind === 'travel' && game.derived?.next}
        <button class="primary" onclick={begin}>{t('reward.next')}</button>
      {:else if mode.kind === 'lens' && game.nextFor(mode.id)}
        <button class="primary" onclick={begin}>{t('reward.next')}</button>
      {/if}
      {#if lens}<a class="btn" href={href({ name: 'lens', id: lens.id })}>{t('reward.see-branch')}</a>{/if}
      <a class="btn ghost" href={href({ name: 'tree' })}>{t('nav.tree')}</a>
    </div>
  </section>
{/if}

<style>
  .q { font-family: var(--f-ui); font-weight: 650; font-size: 1.45rem; letter-spacing: 0; }
  .dots { display: flex; gap: 6px; }
  .dots span { flex: 1; height: 4px; border-radius: 4px; background: var(--grieta); }
  .dots span.done { background: var(--estrella); }
  .dots span.now { background: var(--estrella-viva); }
  .actions { display: flex; gap: 10px; flex-wrap: wrap; }
  .center { text-align: center; justify-items: center; }
  .reward .actions { justify-content: center; }
  .burst svg { width: 160px; height: 160px; overflow: visible; }
  .spark { fill: var(--estrella-viva); opacity: 0; animation: spark 1100ms ease-out var(--d) both; }
  @keyframes spark {
    0% { transform: translate(0, 0) scale(0.6); opacity: 0; }
    15% { opacity: 1; }
    100% { transform: translate(var(--dx), var(--dy)) scale(1); opacity: 0; }
  }
  .halo { fill: rgba(242, 196, 109, 0.12); stroke: var(--estrella); stroke-opacity: 0.4; animation: grow 900ms ease-out both; transform-origin: center; }
  .core { fill: var(--estrella); filter: drop-shadow(0 0 12px var(--estrella)); animation: grow 600ms ease-out both; transform-origin: center; }
  .core.dim { fill: var(--piedra); stroke: var(--estrella); filter: none; }
  @keyframes grow { from { transform: scale(0.3); opacity: 0; } to { transform: scale(1); opacity: 1; } }
  .xp { font-family: var(--f-titulo); font-size: 1.6rem; color: var(--estrella); margin: 0; }
  .adv, .ach { width: 100%; display: grid; gap: 6px; text-align: left; }
  .lit { color: var(--estrella); }
</style>
