<script lang="ts">
  import { calm } from '../lib/motion';
  import { ICONS, hasIcon } from '../ui/icons';
  // Recorre un nodo pregunta a pregunta y termina con la recompensa.
  // mode: viaje (el juego elige), rama (Especialización) o una sola pregunta (cambiar respuesta).
  import { onMount, tick } from 'svelte';
  import { game } from '../state/game.svelte';
  import { router, href } from '../lib/router.svelte';
  import { indexOf } from '../engine/engine';
  import { t, tx, pct } from '../i18n/i18n';
  import QuestionInput from '../ui/QuestionInput.svelte';
  import Say from '../ui/Say.svelte';
  import Brazier from '../ui/Brazier.svelte';
  import IdeaCard from '../ui/IdeaCard.svelte';
  import { shownIdeas } from '../ui/ideas';
  import { learned } from '../ui/adaptive';
  import { adaptOff, crossedNow, deepHint, echo, paceHint, plansWorked, styleHint } from '../lib/adapt';
  import { itemName } from '../ui/names';
  import { parentContext, questionText, reflectText, stepPrompt, stepText, whyText, workedHere } from '../ui/followups';
  import { pendingFollowups } from '../engine/engine';
  import ReadingView from '../ui/ReadingView.svelte';
  import { summarize } from '../ui/summary';
  import SceneStrip from '../ui/SceneStrip.svelte';
  import NodeCard from '../ui/NodeCard.svelte';
  import Medal, { medalColor } from '../ui/Medal.svelte';
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { claimScene } from '../lib/scene.svelte';
  import { trail } from '../lib/trail';
  import { hash } from '../ui/worldLayout';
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

  // A fondo (D91): abierta desde la rama, una pregunta a tu medida sigue su hilo (la que cuelga de
  // ella, y la siguiente) y al acabar devuelve lo entendido, en vez de volver sin más.
  let closing = $state(false);
  function nextInChain(): string | null {
    if (!ix.questions.get(queue[0])?.follow || queue.length >= 4) return null;
    const next = game.derived!.followups.find(
      (f) => !f.answered && !f.skipped && !queue.includes(f.id) && ix.questions.get(f.id)!.follow!.after.some((a) => queue.includes(a)),
    );
    return next?.id ?? null;
  }
  const leave = () => (history.length > 1 ? history.back() : router.go({ name: 'tree' }));

  function advance() {
    if (step + 1 < queue.length) {
      step += 1;
      load(queue[step]);
    } else if (mode.kind === 'single') {
      const next = nextInChain();
      if (next) {
        queue = [...queue, next];
        step += 1;
        load(queue[step]);
      } else if (game.derived!.followups.some((f) => queue.includes(f.id) && f.answered)) {
        closing = true;
      } else {
        leave();
      }
    } else {
      // Con el nodo respondido ya se sabe qué merece una pregunta más: se añaden al final. Y al
      // responderlas puede tocar alguna que cuelga de ellas (D90), hasta el tope total del nodo.
      const asked = queue.filter((q) => ix.questions.get(q)?.follow);
      // Quien prefiere encontrarlas en la rama no las recibe en el viaje (D91).
      const later = game.state!.settings.deep === 'later';
      const more = node && !later ? pendingFollowups(ix, game.derived!.followups, node.id, asked) : [];
      if (more.length) {
        queue = [...queue, ...more];
        step += 1;
        load(queue[step]);
      } else {
        finished = true;
      }
    }
  }

  function confirm() {
    if (!question || !valid) return;
    game.answer(question.id, $state.snapshot(draft));
    game.note(question.id, note);
    game.sfx('step');
    advance();
  }

  function skip() {
    if (!question) return;
    game.skip(question.id);
    game.note(question.id, note);
    advance();
  }

  function onKey(e: KeyboardEvent) {
    if (finished || closing || !question) return;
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

  // «Matizar» abre el cuadro y lleva hasta él: con muchas opciones queda fuera de la pantalla.
  let noteBox = $state<HTMLTextAreaElement>();
  async function openNote() {
    noteOpen = true;
    await tick();
    noteBox?.focus({ preventScroll: true });
    noteBox?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
  }

  // Cuántas llevas elegidas, para verlo en el botón sin tener que subir (solo donde se eligen varias).
  const picks = $derived(
    question && (question.format === 'chips' || question.format === 'rank')
      ? { n: (draft.options ?? []).length, max: question.pick ?? question.options.length }
      : null,
  );
  // Mientras hay una pregunta en pantalla, el móvil cambia las pestañas por la barra de responder (D84).
  $effect(() => {
    if (finished || closing || !question) return;
    document.documentElement.dataset.play = 'question';
    return () => {
      delete document.documentElement.dataset.play;
    };
  });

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
  // Una rama está terminada cuando está completa y todos sus nodos están encendidos: las
  // que se nutren de otra (Las cuatro zonas, del Ikigai) no se celebran antes de llegar a ellas.
  const finishedLens = (dd: Derived, l: { id: string; nodes: Node[] }) =>
    dd.progress[l.id].status === 'complete' && l.nodes.every((n) => dd.nodes[n.id]?.lit);
  // Ramas que esta partida deja terminadas: su lectura se enseña aquí mismo (D80).
  const completedNow = $derived(
    after && before
      ? ix.path.filter((l) => finishedLens(after!, l) && !finishedLens(before!, l) && l.reading && after!.readings[l.id]).slice(0, 2)
      : [],
  );
  const unlocked = $derived(
    after && before ? after.progression.achievements.filter((a) => !before!.progression.achievements.includes(a)) : [],
  );
  const nodeLit = $derived(after && node ? after.nodes[node.id]?.lit : false);
  const regionGroup = $derived(lens ? content.groups.find((g) => g.id === lens.group) : undefined);
  const showCard = $derived(!!(nodeLit && node && lens && regionGroup));
  const regionColor = $derived((lens && content.groups.find((g) => g.id === lens.group)?.color) ?? 'var(--estrella)');
  const levelUp = $derived(after && before && after.progression.level !== before.progression.level);
  // Accesorio que trae el nivel recién alcanzado (si lo trae).
  const newGear = $derived.by(() => {
    if (!levelUp || !after) return '';
    const g = content.progression.levels.find((l) => l.id === after.progression.level)?.gear;
    return g === 'farol' ? t('gear.farol') : g === 'gorro' ? t('gear.gorro') : g === 'capa' ? t('gear.capa') : '';
  });
  const levelNum = $derived(after ? content.progression.levels.findIndex((l) => l.id === after.progression.level) + 1 : 0);
  // Regiones que esta partida ha dejado completas (todas sus ramas activas al 100 %).
  // Al encender un nodo, la idea mejor ligada a él (o a su rama).
  const rewardIdea = $derived.by(() => {
    if (!finished || !nodeLit || !node) return undefined;
    const all = shownIdeas();
    return all.find((x) => x.node === node!.id) ?? all.find((x) => x.lens === node!.lens);
  });
  const regionDone = (dd: Derived, gid: string) => {
    const ls = ix.active.filter((l) => l.group === gid);
    return ls.length > 0 && ls.every((l) => finishedLens(dd, l));
  };
  const regionsDone = $derived(
    after && before ? content.groups.filter((g) => regionDone(after!, g.id) && !regionDone(before!, g.id)) : [],
  );

  // Lo que dice el búho: el momento más importante de esta partida.
  const NODE_LINES = [t('guide.node.1'), t('guide.node.2'), t('guide.node.3')];
  const owlLine = $derived.by(() => {
    if (!after || !before) return '';
    if (regionsDone.length) return t('guide.region', { region: tx(regionsDone[0].name) });
    if (completedNow.length) return t('guide.branch', { lens: tx(completedNow[0].name) });
    if (levelUp) return t('guide.level', { level: levelName(after.progression.level) });
    if (nodeLit) return after.next ? NODE_LINES[Math.floor(hash(node?.id ?? '') * NODE_LINES.length)] : t('guide.all');
    return t('guide.progress');
  });

  // Lo entendido en las profundizaciones respondidas en este nodo (D89).
  const understood = $derived(
    finished || closing
      ? game.derived!.followups
          .filter((f) => queue.includes(f.id) && f.answered)
          .map((f) => ({ id: f.id, line: reflectText(f), step: stepText(f), prompt: stepPrompt(f) }))
          .filter((x) => x.line)
      : [],
  );
  // Un plan se puede guardar como pequeño paso (D91): «ok» si entró, «full» si ya hay tres en marcha.
  let kept = $state<Record<string, 'ok' | 'full'>>({});
  const keep = (id: string, text: string, prompt: string) => (kept[id] = game.addStep(text, prompt || undefined) ? 'ok' : 'full');

  // Lo que el búho ha notado de ti en este nodo (D88): como mucho una cosa, la que más pesa.
  // Una oferta de cambiar de estilo, un tema que ya se puede cruzar, algo que se repite o el ritmo.
  type Noticed =
    | { kind: 'style'; to: 'cronista' | 'equilibrado' }
    | { kind: 'deep' }
    | { kind: 'theme'; name: string }
    | { kind: 'echo'; item: string; times: number }
    | { kind: 'pace'; nodes: number };
  let styleAnswered = $state(false);
  let deepAnswered = $state(false);
  function takeDeep(yes: boolean) {
    if (yes) game.setDeep(true);
    else game.dismissHint('deep');
    deepAnswered = true;
  }
  const noticed = $derived.by((): Noticed | null => {
    if (!after || !before || !nodeLit) return null;
    const u = learned();
    if (!u) return null;
    const to = styleHint(u, game.state!.settings.style, game.state!.settings.hints);
    if (!styleAnswered && (to === 'cronista' || to === 'equilibrado')) return { kind: 'style', to };
    if (!deepAnswered && deepHint(content, game.state!)) return { kind: 'deep' };
    const theme = crossedNow(before.themes ?? [], after.themes ?? [])[0];
    const cfg = theme && content.themes?.themes.find((x) => x.id === theme.id);
    if (cfg) return { kind: 'theme', name: tx(cfg.name) };
    const again = node ? echo(content, game.state!, node.id) : null;
    if (again) return { kind: 'echo', item: itemName(again.catalog, again.item).toLowerCase(), times: again.times };
    if (paceHint(u)) return { kind: 'pace', nodes: u.sessionNodes };
    return null;
  });
  function takeStyle(to: 'cronista' | 'equilibrado', yes: boolean) {
    if (yes) game.state!.settings.style = to;
    else game.dismissHint(`style:${to}`);
    styleAnswered = true;
  }

  // Sonido de la recompensa (si está encendido) y rastro para que el búho camine en el mapa.
  $effect(() => {
    if (!finished) return;
    if (node) trail.from = node.id;
    game.sfx(nodeLit ? 'light' : 'step');
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (levelUp) timers.push(setTimeout(() => game.sfx('level'), 750));
    if (regionsDone.length) timers.push(setTimeout(() => game.sfx('region'), levelUp ? 1600 : 900));
    return () => timers.forEach(clearTimeout);
  });

  $effect(() => {
    if (finished && unlocked.length) game.markSeen(unlocked);
  });

  // De fondo, la escena de la región de la rama que se juega.
  $effect(() => claimScene(lens?.group));

  // La experiencia ganada sube como un contador de juego (sin animar si se pide menos movimiento).
  const still = calm();
  const xpShown = new Tween(0, { duration: still ? 0 : 900, easing: cubicOut });
  $effect(() => {
    if (finished) {
      xpShown.set(0, { duration: 0 });
      xpShown.set(gained, { delay: still ? 0 : 250 });
    }
  });

  const achievement = (id: string) => content.progression.achievements.find((a) => a.id === id)!;
  const levelName = (id: string) => tx(content.progression.levels.find((l) => l.id === id)!.name);
</script>

<svelte:window onkeydown={onKey} />

{#snippet toldLines()}
  {#each understood as u (u.id)}
    <p>{u.line}</p>
    {#if u.step}
      {#if kept[u.id] === 'ok'}
        <p class="small kept">{t('follow.step.saved')}</p>
      {:else if kept[u.id] === 'full'}
        <p class="small kept">{t('steps.full', { n: content.steps.max_active })}</p>
      {:else}
        <button class="ghost keep" onclick={() => keep(u.id, u.step, u.prompt)}>{t('follow.step.save')}</button>
      {/if}
    {/if}
  {/each}
{/snippet}

{#if closing}
  <!-- Fin de un hilo abierto desde la rama (D91): lo entendido, y de vuelta. -->
  <section class="stack rise closing">
    <h1>{t('follow.understood')}</h1>
    <Say mood="happy" size={54}><p>{t('follow.closing')}</p></Say>
    <div class="panel noticed understood">
      {@render toldLines()}
    </div>
    <button class="primary" onclick={leave}>{t('follow.back')}</button>
  </section>
{:else if !finished}
  {#if question}
    <section class="stack rise" style:--region={regionColor}>
      <div class="spread small">
        <a href={href({ name: 'tree' })}>← {t('nav.tree')}</a>
        {#if lens}<span class="muted">{tx(lens.name)}{node && tx(node.name) !== tx(lens.name) ? ` · ${tx(node.name)}` : ''}</span>{/if}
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
          <!-- El brasero del nodo junta brasas a cada respuesta (D65). -->
          <Brazier color={regionColor} size={34} state="embers" frac={step / queue.length} />
          {#each queue as _, i}<span class:done={i < step} class:now={i === step}></span>{/each}
        </div>
      {/if}

      {#key question.id}
        <div class="rise">
          {#if regionGroup?.biome}
            <SceneStrip group={regionGroup} seed={node?.id ?? question.node} owl />
            <div class="speech"><h1 class="q">{questionText(question)}</h1></div>
          {:else}
            <Say><h1 class="q">{questionText(question)}</h1></Say>
          {/if}
        </div>
        {#if question.follow}
          <!-- Una pregunta a tu medida (D89): de qué respuesta nace y por qué se hace. -->
          {@const ctx = parentContext(question)}
          {@const worked = adaptOff(game.state) ? '' : workedHere(question, plansWorked(game.state!))}
          <div class="deep">
            <span class="badge deep-badge">{t('follow.badge')}</span>
            {#if ctx}<p class="small muted deep-ctx">{t('follow.context', { question: ctx.text, answer: ctx.answer })}</p>{/if}
            <p class="small deep-why">{whyText(question)}</p>
            {#if worked}<p class="small deep-worked">{t('follow.worked', { plan: worked })}</p>{/if}
          </div>
        {/if}
        <QuestionInput {question} {style} bind:draft label={questionText(question)} />
      {/key}

      {#if noteOpen}
        <label class="stack small">
          <span class="muted">{t('play.nuance.help')}</span>
          <textarea bind:this={noteBox} bind:value={note} maxlength="2000"></textarea>
        </label>
      {/if}

    </section>
    <!-- En el móvil esta barra ocupa el sitio de las pestañas mientras hay pregunta (D84).
         Va fuera de la sección: su animación de entrada la dejaría pegada a ella, no a la pantalla. -->
    <div class="answer">
      <div class="actions dock">
        <button class="primary" disabled={!valid} onclick={confirm}>
          {t('play.continue')}{#if picks}<span class="picks" aria-hidden="true">{picks.n}/{picks.max}</span>{/if}
        </button>
        {#if !noteOpen}
          <button class="ghost" onclick={openNote}>{t('play.nuance')}</button>
        {/if}
        <button class="ghost" onclick={skip}>{mode.kind === 'single' ? t('play.cancel') : t('play.skip')}</button>
      </div>
      <p class="muted small keys">{t('play.keys')}</p>
    </div>
  {:else}
    <section class="stack rise center">
      <Say mood="think"><p class="lore">{t('tree.all-lit')}</p></Say>
      <a class="btn" href={href({ name: 'tree' })}>{t('nav.tree')}</a>
    </section>
  {/if}
{:else}
  <section class="stack reward center" style:--rg={regionColor}>
    {#if showCard}
      <!-- Nodo encendido: el brasero prende, rótulo y su carta, que se revela girando (D48, D63). -->
      <Brazier color={regionColor} size={58} ignite />
      <h1 class="banner">
        <span class="banner-word">{t('reward.banner')}</span>
        <span class="sr-only">{tx(node!.name)}</span>
      </h1>
      <div class="card-reveal">
        <div class="card-glow" aria-hidden="true"></div>
        <NodeCard node={node!} lens={lens!} group={regionGroup!} flip />
      </div>
    {:else}
    <div class="burst" aria-hidden="true">
      <svg viewBox="0 0 160 160">
        <!-- Estallido de tinta del color de la región, detrás del emblema. -->
        <polygon
          class="splash"
          class:dim={!nodeLit}
          style:--c={regionColor}
          points={Array.from({ length: 22 }, (_, i) => {
            const a = (2 * Math.PI * i) / 22;
            const r = i % 2 ? 44 : 64 + ((i * 37) % 11);
            return `${80 + r * Math.cos(a)},${80 + r * Math.sin(a)}`;
          }).join(' ')}
        />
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
        <circle cx="80" cy="80" r="30" class="core" class:dim={!nodeLit} />
        {#if lens && hasIcon(lens.icon)}
          <g transform="translate(62 62) scale(1.5)"><path d={ICONS[lens.icon]} class="core-icon" class:dim={!nodeLit} /></g>
        {/if}
      </svg>
    </div>
    {#if nodeLit && node}
      <h1 class="banner">
        <span class="banner-word">{t('reward.banner')}</span>
        <span class="banner-node">{tx(node.name)}</span>
      </h1>
    {:else}
      <h1>{t('reward.progress')}</h1>
    {/if}
    {#if node?.lore}<p class="lore">{tx(node.lore)}</p>{/if}
    {/if}
    {#if owlLine}
      <div class="owl-says"><Say mood={nodeLit ? 'happy' : 'idle'} size={54}><p>{owlLine}</p></Say></div>
    {/if}
    {#if noticed}
      <!-- El juego se adapta a ti (D88): lo que ha notado en lo que respondes o en cómo juegas. -->
      <aside class="panel noticed" aria-label={t('adapt.kicker')}>
        <p class="noticed-kicker">{t('adapt.kicker')}</p>
        {#if noticed.kind === 'style'}
          <p>{noticed.to === 'cronista' ? t('adapt.style.cronista') : t('adapt.style.equilibrado')}</p>
          <div class="row">
            <button onclick={() => takeStyle(noticed.to, true)}>{noticed.to === 'cronista' ? t('adapt.style.cronista.yes') : t('adapt.style.equilibrado.yes')}</button>
            <button class="ghost" onclick={() => takeStyle(noticed.to, false)}>{t('adapt.no')}</button>
          </div>
        {:else if noticed.kind === 'deep'}
          <p>{t('adapt.deep')}</p>
          <div class="row">
            <button onclick={() => takeDeep(true)}>{t('adapt.deep.yes')}</button>
            <button class="ghost" onclick={() => takeDeep(false)}>{t('adapt.no')}</button>
          </div>
        {:else if noticed.kind === 'theme'}
          <p>{t('adapt.theme', { theme: noticed.name })}</p>
          <a class="small" href={href({ name: 'cenital' })}>{t('tree.cenital')}</a>
        {:else if noticed.kind === 'echo'}
          <p>{t('adapt.echo', { item: noticed.item, n: noticed.times })}</p>
        {:else}
          <p>{t('adapt.pace', { n: noticed.nodes })}</p>
        {/if}
      </aside>
    {/if}
    {#if understood.length}
      <!-- Lo que el juego devuelve tras las preguntas a tu medida (D89), con tus propias palabras. -->
      <aside class="panel noticed understood" aria-label={t('follow.understood')}>
        <p class="noticed-kicker">{t('follow.understood')}</p>
        {@render toldLines()}
      </aside>
    {/if}
    {#each completedNow as c}
      <!-- La rama queda completa: su lectura, dibujada con lo que has contestado (D80). -->
      <div class="panel reveal" style:--c={content.groups.find((g) => g.id === c.group)?.color ?? 'var(--estrella)'}>
        <span class="badge lit">{t('reward.branch-complete')}</span>
        <h2 class="reveal-title">{t('reward.reading', { lens: tx(c.name) })}</h2>
        <ReadingView lens={c} reading={after!.readings[c.id]} shown compact />
        {#if c.reading!.kind !== 'sentence'}<p class="reveal-line">{summarize(c, after!.readings[c.id])}</p>{/if}
        <a href={href({ name: 'lens', id: c.id })}>{t('reward.reading.more')}</a>
      </div>
    {/each}
    {#if rewardIdea}
      <!-- Lo que el nodo te propone para tu vida (D67). -->
      <div class="reward-idea">
        <h2 class="reward-idea-title">{t('reward.idea')}</h2>
        <IdeaCard shown={rewardIdea} />
      </div>
    {/if}
    <p class="xp">+{Math.round(xpShown.current)} XP</p>
    {#if levelUp && after}
      <!-- Subida de nivel: blasón carmín con el número nuevo, que entra de golpe. -->
      <div class="levelup">
        <svg viewBox="0 0 120 120" class="crest" aria-hidden="true">
          <!-- Ramitas a los lados del escudo -->
          <path class="crest-stem" d="M30 104 C 12 92, 8 66, 16 40 M90 104 C 108 92, 112 66, 104 40" />
          {#each [[13, 50, -30], [10, 68, -12], [14, 86, 10], [22, 100, 34]] as [lx, ly, rot]}
            <ellipse class="crest-leaf" cx={lx} cy={ly} rx="9" ry="4.5" transform="rotate({rot} {lx} {ly})" />
            <ellipse class="crest-leaf" cx={120 - lx} cy={ly} rx="9" ry="4.5" transform="rotate({-rot} {120 - lx} {ly})" />
          {/each}
          <path class="crest-shield" d="M60 10 L 96 24 V 58 C 96 84, 78 100, 60 110 C 42 100, 24 84, 24 58 V 24 Z" />
          <text x="60" y="74" text-anchor="middle" class="crest-num">{levelNum}</text>
        </svg>
        <p class="levelup-word">{t('reward.level.up')}</p>
        <p class="levelup-name">{t('reward.level', { level: levelName(after.progression.level) })}</p>
        {#if newGear}<p class="gear-new">{t('reward.gear', { gear: newGear })}</p>{/if}
      </div>
    {/if}
    {#each regionsDone as g}
      <div class="panel region-done" style:--c={g.color ?? 'var(--estrella)'}>
        <span class="badge region-badge">{t('reward.region')}</span>
        <strong>{tx(g.name)}</strong>
        {#if g.description}<span class="muted small">{tx(g.description)}</span>{/if}
      </div>
    {/each}
    {#if advanced.length}
      <!-- Todas las ramas que avanzan en un solo panel: una fila por rama. -->
      <ul class="panel adv-list">
        {#each advanced as a}
          <li class="adv">
            <strong>{tx(a.lens.name)}</strong>
            <span class="adv-pct">{pct(a.from)} → {pct(a.to)}</span>
            <div class="bar"><span class="fill" style="--from: {a.from * 100}%; --to: {a.to * 100}%"></span></div>
            {#if a.status === 'complete'}<span class="small ok">{t('reward.branch-complete')}</span>{/if}
          </li>
        {/each}
      </ul>
    {/if}
    {#each unlocked as id}
      <div class="panel ach medal-won">
        <div class="medal-spin"><Medal icon={achievement(id).icon} color={medalColor(content.progression.achievements.findIndex((x) => x.id === id))} got size={58} /></div>
        <div class="ach-text">
          <span class="badge lit">{t('reward.achievement')}</span>
          <strong>{tx(achievement(id).name)}</strong>
          <span class="muted small">{tx(achievement(id).description)}</span>
        </div>
      </div>
    {/each}
    <div class="actions">
      {#if mode.kind === 'travel' && game.derived?.next}
        <button class="primary" onclick={begin}>{t('reward.next')}</button>
      {:else if mode.kind === 'lens' && game.nextFor(mode.id)}
        <button class="primary" onclick={begin}>{t('reward.next')}</button>
      {/if}
      {#if lens}<a class="btn" href={href({ name: 'lens', id: lens.id })}>{t('reward.see-branch')}</a>{/if}
    </div>
    <a class="btn ghost" href={href({ name: 'tree' })}>{t('nav.tree')}</a>
  </section>
{/if}

<style>
  .noticed { width: 100%; box-sizing: border-box; display: grid; gap: 8px; text-align: left; box-shadow: inset 4px 0 0 var(--escarcha), 0 6px 0 var(--tinta); animation: rise 420ms ease 700ms both; }
  .noticed p { margin: 0; }
  .understood { box-shadow: inset 4px 0 0 var(--estrella), 0 6px 0 var(--tinta); }
  .understood .noticed-kicker { color: var(--estrella); }
  .understood .keep { justify-self: start; }
  .understood p.small.kept { font-family: inherit; font-size: 0.85rem; color: var(--estrella); }
  .understood p:not(.noticed-kicker) { font-family: var(--f-lore); font-size: 1.08rem; line-height: 1.35; }
  .deep { display: grid; gap: 4px; justify-items: start; }
  .deep p { margin: 0; }
  .deep-worked { color: var(--estrella); }
  .deep-badge { background: var(--escarcha); color: var(--tinta); border-color: var(--tinta); }
  .deep-why { color: var(--pergamino); }
  .noticed-kicker { font-size: 0.8rem; font-weight: 700; color: var(--escarcha); }
  .reward-idea { display: grid; gap: 8px; text-align: left; width: 100%; }
  .reward-idea-title::after { display: none; }
  .reward-idea-title { margin: 6px 0 0; text-align: center; font-family: var(--f-titulo); font-weight: 800; font-size: 1.2rem; color: var(--ambar); }
  .q {
    font-family: var(--f-titulo);
    font-weight: 700;
    font-size: 1.6rem;
    line-height: 1.15;
    letter-spacing: 0;
  }
  @media (max-width: 420px) { .q { font-size: 1.4rem; } }
  /* Bocadillo bajo la viñeta: la cola señala al búho. */
  .speech {
    position: relative;
    margin-top: 16px;
    background: var(--pergamino);
    color: var(--tinta);
    border: 3px solid var(--tinta);
    border-radius: 16px;
    padding: 14px 16px;
    box-shadow: 0 6px 0 var(--tinta);
  }
  .speech::before,
  .speech::after {
    content: '';
    position: absolute;
    left: 34px;
    top: -17px;
    border-style: solid;
    border-width: 0 11px 17px 11px;
    border-color: transparent transparent var(--tinta) transparent;
  }
  .speech::after { top: -11px; left: 37px; border-width: 0 8px 12px 8px; border-color: transparent transparent var(--pergamino) transparent; }
  .speech .q { margin: 0; color: var(--tinta); text-shadow: none; }
  /* Progreso del nodo: pasos del camino. */
  .dots { display: flex; gap: 8px; align-items: center; justify-content: center; padding: 4px 0; }
  .dots :global(.brazier) { margin: -8px 4px 0 0; }
  .dots > span { width: 14px; height: 14px; border-radius: 50%; border: 2.5px solid var(--pergamino); background: var(--tinta); }
  .dots > span.done { background: var(--region, var(--estrella)); border-color: var(--tinta); }
  .dots > span.now { border-color: var(--region, var(--estrella)); box-shadow: 0 0 0 3px color-mix(in srgb, var(--region, var(--estrella)) 35%, transparent); }
  .actions { display: flex; gap: 10px; flex-wrap: wrap; }
  .center { text-align: center; justify-items: center; }
  .reward .actions { justify-content: center; }
  .burst { position: relative; }
  .card-reveal { position: relative; width: min(230px, 66vw); margin: 4px auto 6px; }
  .card-glow { position: absolute; inset: -18px; border-radius: 30px; background: radial-gradient(closest-side, color-mix(in srgb, var(--rg) 45%, transparent), transparent); animation: rise 600ms ease 900ms both; }
  .burst > svg { width: 160px; height: 160px; overflow: visible; }
  .owl-says { width: 100%; text-align: left; animation: rise 420ms ease 500ms both; }
  .owl-says p { font-family: var(--f-lore); font-weight: 700; font-size: 1.1rem; line-height: 1.3; }
  /* Barra de progreso de la rama: crece desde donde estaba hasta donde llega. */
  .fill { width: var(--to); animation: fill 1100ms cubic-bezier(0.3, 1.2, 0.5, 1) 450ms both; }
  @keyframes fill { from { width: var(--from); } to { width: var(--to); } }
  .spark { fill: var(--pergamino); opacity: 0; animation: spark 1100ms ease-out var(--d) both; }
  @keyframes spark {
    0% { transform: translate(0, 0) scale(0.6); opacity: 0; }
    15% { opacity: 1; }
    100% { transform: translate(var(--dx), var(--dy)) scale(1); opacity: 0; }
  }
  .splash { fill: var(--c); stroke: var(--tinta); stroke-width: 4; stroke-linejoin: round; transform-origin: 80px 80px; animation: pop 520ms cubic-bezier(0.2, 1.6, 0.4, 1) both; }
  .splash.dim { fill: var(--piedra); }
  .core { fill: var(--tinta); stroke: var(--pergamino); stroke-width: 4; transform-origin: 80px 80px; animation: pop 600ms cubic-bezier(0.2, 1.6, 0.4, 1) 80ms both; }
  .core-icon { fill: none; stroke: var(--pergamino); stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
  @keyframes pop { from { transform: scale(0.2) rotate(-20deg); opacity: 0; } to { transform: none; opacity: 1; } }
  .xp { font-family: var(--f-titulo); font-weight: 800; font-size: 2rem; color: var(--ambar); margin: 0; text-shadow: 3px 3px 0 var(--tinta); }
  /* Cartel de nodo encendido: rótulo grande que entra de golpe, como en un juego de acción. */
  .banner { display: grid; gap: 2px; margin: 0; text-shadow: none; }
  .banner-word {
    font-size: clamp(2.3rem, 11vw, 3.4rem);
    line-height: 1;
    color: var(--pergamino);
    text-shadow: 4px 4px 0 var(--carmin), 7px 7px 0 var(--tinta);
    animation: slam 520ms cubic-bezier(0.2, 1.4, 0.4, 1) both;
  }
  .banner-node { font-family: var(--f-lore); font-weight: 700; font-size: 1.35rem; color: var(--estrella); }
  @keyframes slam { from { transform: scale(1.8); opacity: 0; } to { transform: none; opacity: 1; } }
  .ach, .region-done { width: 100%; display: grid; gap: 6px; text-align: left; }
  .reveal { width: 100%; box-sizing: border-box; display: grid; gap: 8px; justify-items: center; text-align: center; border-color: var(--c); box-shadow: inset 0 0 0 2px var(--c), 0 6px 0 var(--tinta); animation: rise 420ms ease 600ms both; }
  .reveal :global(.reading) { width: 100%; }
  .reveal-title { margin: 0; font-size: 1.35rem; }
  .reveal-title::after { display: none; }
  .reveal-line { margin: 0; font-family: var(--f-lore); font-size: 1.12rem; color: var(--pergamino); }
  .adv-list { width: 100%; box-sizing: border-box; list-style: none; margin: 0; display: grid; gap: 12px; text-align: left; }
  .adv { display: grid; grid-template-columns: 1fr auto; gap: 4px 10px; align-items: baseline; }
  .adv .bar, .adv .ok { grid-column: 1 / -1; }
  .adv-pct { font-variant-numeric: tabular-nums; white-space: nowrap; color: var(--ceniza); }
  .answer { display: grid; gap: 12px; margin-top: 16px; }
  .answer .keys { margin: 0; }
  .picks {
    display: inline-block; margin-left: 8px; padding: 0.05em 0.5em; border-radius: 99px;
    background: var(--tinta); color: var(--pergamino); font-family: var(--f-ui); font-size: 0.8em; font-variant-numeric: tabular-nums;
  }
  /* En pantallas grandes los botones acompañan al bajar: con doce opciones quedaban fuera de la vista. */
  @media (min-width: 641px) {
    /* Sin caja propia, la barra se pega al pie de toda la pantalla y no solo al de su envoltorio. */
    .answer { display: contents; }
    .dock { position: sticky; bottom: 0; z-index: 2; margin-top: 4px; padding: 14px 0 12px; background: linear-gradient(transparent, var(--cielo) 14px); }
  }
  /* El teclado solo se explica donde lo hay. */
  @media (hover: none) { .keys { display: none; } }
  /* En el móvil los botones de seguir quedan siempre a mano al pie de la pantalla. */
  @media (max-width: 640px) {
    .dock {
      position: fixed; left: 0; right: 0; bottom: 0; z-index: 20; box-sizing: border-box; min-height: var(--tabbar);
      flex-wrap: nowrap; align-items: center; gap: 8px; padding: 8px 12px calc(8px + env(safe-area-inset-bottom));
      background: var(--abismo); border-top: 3px solid var(--tinta); box-shadow: 0 -4px 0 rgba(10, 7, 13, 0.35);
    }
    .dock button { padding: 0.6em 0.8em; white-space: nowrap; }
    .dock .primary { flex: 1; min-width: 0; }
    @media (max-width: 350px) { .dock { gap: 6px; padding-left: 8px; padding-right: 8px; } .dock button { padding: 0.6em 0.55em; font-size: 0.92rem; } .picks { margin-left: 5px; } }

    .reward .actions {
      position: sticky; bottom: var(--tabbar); z-index: 2; width: calc(100% + 32px); margin: 0 -16px; padding: 12px 16px;
      background: linear-gradient(transparent, var(--cielo) 18px); box-sizing: border-box;
      flex-wrap: nowrap;
    }
  }
  /* Medalla ganada: entra girando como una moneda. */
  .medal-won { grid-template-columns: auto 1fr; align-items: center; gap: 14px; animation: rise 420ms ease 700ms both; }
  .ach-text { display: grid; gap: 4px; }
  .medal-spin { animation: coin 900ms cubic-bezier(0.2, 1.2, 0.4, 1) 800ms both; }
  @keyframes coin { from { transform: rotateY(540deg) scale(0.4); opacity: 0; } to { transform: none; opacity: 1; } }
  .levelup { display: grid; justify-items: center; gap: 2px; margin: 6px 0; }
  .crest { width: 112px; height: 112px; overflow: visible; animation: crest 700ms cubic-bezier(0.2, 1.5, 0.4, 1) 350ms both; }
  @keyframes crest { from { transform: scale(0.1) rotate(-25deg); opacity: 0; } to { transform: none; opacity: 1; } }
  .crest-shield { fill: var(--carmin); stroke: var(--tinta); stroke-width: 5; stroke-linejoin: round; }
  .crest-stem { fill: none; stroke: var(--tinta); stroke-width: 3.5; stroke-linecap: round; }
  .crest-leaf { fill: var(--estrella); stroke: var(--tinta); stroke-width: 2.5; }
  .crest-num { font-family: var(--f-titulo); font-weight: 800; font-size: 46px; fill: var(--pergamino); paint-order: stroke; stroke: var(--tinta); stroke-width: 6px; stroke-linejoin: round; }
  .levelup-word { margin: 0; font-family: var(--f-titulo); font-weight: 800; font-size: 1.9rem; color: var(--pergamino); text-shadow: 3px 3px 0 var(--carmin), 5px 5px 0 var(--tinta); animation: slam 520ms cubic-bezier(0.2, 1.4, 0.4, 1) 650ms both; }
  .gear-new { margin: 6px 0 0; padding: 4px 12px; border: 2.5px solid var(--tinta); border-radius: 99px; background: var(--ambar); color: var(--tinta); font-weight: 800; font-size: 0.9rem; box-shadow: 0 3px 0 var(--tinta); animation: slam 520ms cubic-bezier(0.2, 1.4, 0.4, 1) 1100ms both; }
  .levelup-name { margin: 0; font-family: var(--f-lore); font-size: 1.15rem; color: var(--ambar); font-weight: 700; }
  /* Región completada: carta con el color de la región a la izquierda. */
  .region-done { border-left: 10px solid var(--c); animation: rise 420ms ease 900ms both; }
  .region-done strong { font-family: var(--f-titulo); font-size: 1.4rem; }
  .region-badge { background: var(--c); color: var(--tinta); }
  .ok { color: var(--estrella); font-weight: 700; }
</style>
