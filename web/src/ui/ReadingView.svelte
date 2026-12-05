<script lang="ts">
  // Pinta la lectura de cualquier rama según su tipo. Un tipo nuevo se añade aquí.
  import { t, tx } from '../i18n/i18n';
  import { dimName, itemName, joinList } from './names';
  import Radar from './Radar.svelte';
  import Pillars from './Pillars.svelte';
  import Venn from './Venn.svelte';
  import Rings from './Rings.svelte';
  import Quadrant from './Quadrant.svelte';
  import Scoreboard from './Scoreboard.svelte';
  import type { Lens, Reading, Text } from '../engine/types';
  import { sentenceText } from './summary';
  import { game } from '../state/game.svelte';

  // `compact`: solo el dibujo de la lectura, sin sus paneles de detalle ni edición
  // (para la recompensa al completar una rama, D80).
  let { lens, reading, shown, compact = false }: { lens: Lens; reading: Reading; shown: boolean; compact?: boolean } = $props();
  const detail = $derived(shown && !compact);

  const cfg = $derived(lens.reading!);
  const names = $derived(Object.fromEntries(game.content!.dimensions.map((d) => [d.id, d.name])) as Record<string, Text>);
  // Radar editable: cada eje lo alimenta una sola pregunta de la rama, y es un slider.
  // Si un eje mezcla sliders y dilemas, arrastrar no movería el punto donde se espera.
  const sliderFor = $derived.by(() => {
    const map: Record<string, string> = {};
    if (cfg.kind !== 'radar') return map;
    const touching: Record<string, string[]> = {};
    for (const n of lens.nodes) {
      for (const qid of n.questions) {
        const q = game.content!.questions.find((x) => x.id === qid);
        if (!q) continue;
        const dims = new Set([...q.effects.map((e) => e.dim), ...q.options.flatMap((o) => o.effects.map((e) => e.dim))]);
        for (const d of dims) (touching[d] ??= []).push(qid);
      }
    }
    for (const [dim, qids] of Object.entries(touching)) {
      const q = game.content!.questions.find((x) => x.id === qids[0])!;
      if (qids.length === 1 && q.format === 'slider' && q.effects.length === 1) map[dim] = q.id;
    }
    return map;
  });
  const editable = $derived(!compact && cfg.kind === 'radar' && cfg.axes.every((a) => a in sliderFor));
  function setAxis(dim: string, value: number) {
    const qid = sliderFor[dim];
    const q = game.content!.questions.find((x) => x.id === qid)!;
    const v = Math.round(q.min + (value / 10) * (q.max - q.min));
    if (game.state!.answers[qid]?.value !== v) game.answer(qid, { value: v });
  }

  // Frase del Círculo hecha tuya: se guarda en el diario como «frase:<rama>».
  const phraseKey = $derived(`frase:${lens.id}`);
  let editing = $state(false);
  let draftPhrase = $state('');
  function startEdit(generated: string) {
    draftPhrase = game.state!.notes[phraseKey] ?? generated;
    editing = true;
  }
  function savePhrase() {
    game.note(phraseKey, draftPhrase);
    editing = false;
  }

  // Color de la región de la rama: lo usan el tablero y las lecturas (`--rc`).
  const regionColor = $derived(game.content!.groups.find((g) => g.id === lens.group)?.color ?? '#3ee6cf');

  const catalogOf = (dim: string) => game.content!.dimensions.find((d) => d.id === dim)?.catalog ?? 'domains';
</script>

<div class="reading" style:--rc={regionColor}>

{#if reading.kind === 'radar' && cfg.kind === 'radar'}
  <Radar
    values={reading.values}
    {names}
    lowest={shown ? reading.lowest : []}
    highest={shown ? reading.highest : []}
    label={t('lens.reading')}
    onset={editable ? setAxis : undefined}
  />
  {#if editable}<p class="muted small center">{t('radar.drag')}</p>{/if}
  {#if detail}
    <div class="grid2">
      <div class="panel">
        <h3>{tx(cfg.labels.highest)}</h3>
        <ul>{#each reading.highest as dim}<li>{dimName(dim)}</li>{/each}</ul>
      </div>
      <div class="panel">
        <h3>{tx(cfg.labels.lowest)}</h3>
        <ul>{#each reading.lowest as dim}<li>{dimName(dim)}</li>{/each}</ul>
      </div>
    </div>
    {#each reading.lowest as dim}
      {#if cfg.explanations?.[dim]}
        <p class="panel lore">{tx(cfg.explanations[dim])}</p>
      {/if}
    {/each}
    {#if reading.balance && cfg.balance && cfg.labels.balance}
      <div class="panel">
        <h3>{tx(cfg.labels.balance)}</h3>
        <p class="lore">{tx(cfg.balance.bands[reading.balance.band].text)}</p>
      </div>
    {/if}
  {/if}

{:else if reading.kind === 'pillars' && cfg.kind === 'pillars'}
  <Pillars
    values={reading.values}
    strongest={shown ? reading.strongest : null}
    weakest={shown ? reading.weakest : null}
    label={t('lens.reading')}
  />
  {#if detail}
    <div class="grid2">
      {#if reading.strongest}
        <div class="panel"><h3>{tx(cfg.labels.strongest)}</h3><p>{dimName(reading.strongest)}</p></div>
      {/if}
      {#if reading.weakest}
        <div class="panel"><h3>{tx(cfg.labels.weakest)}</h3><p>{dimName(reading.weakest)}</p></div>
      {/if}
    </div>
    {#if reading.weakest && cfg.reflections?.[reading.weakest]}
      <p class="panel lore">{tx(cfg.reflections[reading.weakest])}</p>
    {/if}
  {/if}

{:else if reading.kind === 'venn' && cfg.kind === 'venn'}
  {@const cat = catalogOf(cfg.circles[0])}
  <Venn {reading} {cfg} {shown} itemLabel={(k) => itemName(cat, k)} label={t('lens.reading')} lit={cfg.labels.best ? reading.best !== null : reading.center.length > 0} />
{#if !compact}
  <div class="circles">
    {#each reading.circles as c}
      <div class="panel small">
        <strong>{cfg.circle_names?.[c.dim] ? tx(cfg.circle_names[c.dim]) : dimName(c.dim)}</strong>
        <div class="muted">{c.top.length ? joinList(c.top.map((x) => itemName(cat, x.item))) : '—'}</div>
      </div>
    {/each}
  </div>
  {/if}
  {#if detail}
    {#if cfg.labels.best}
      <div class="panel hero">
        <h3>{tx(cfg.labels.best)}</h3>
        {#if reading.best}
          <p class="big">{itemName(cat, reading.best.item)}</p>
        {:else}
          <p class="muted">{t('venn.no-best')}</p>
        {/if}
      </div>
    {/if}
    {#if cfg.labels.center}
      <div class="panel" class:hero={!cfg.labels.best}>
        <h3>{tx(cfg.labels.center)}</h3>
        {#if reading.center.length}
          <p class="big">{joinList(reading.center.map((k) => itemName(cat, k)))}</p>
        {:else}
          <p class="muted">{t('venn.no-center')}</p>
        {/if}
      </div>
    {/if}
    {#if cfg.labels.near && reading.near.length}
      {#each reading.near.slice(0, 2) as nr}
        <p class="panel">
          <strong>{itemName(cat, nr.item)}</strong> · {tx(cfg.labels.near).replace('{circle}', dimName(nr.missing).toLowerCase())}
        </p>
      {/each}
    {/if}
    {#if cfg.intersections.length}
      {#if cfg.labels.intersections}<h3>{tx(cfg.labels.intersections)}</h3>{/if}
      <div class="grid2">
        {#each cfg.intersections as it}
          {@const hit = reading.intersections.find((x) => x.id === it.id)}
          <div class="panel small">
            <strong>{tx(it.name)}</strong>
            {#if it.description}<div class="muted">{tx(it.description)}</div>{/if}
            <div>{hit && hit.items.length ? joinList(hit.items.map((k) => itemName(cat, k))) : '—'}</div>
          </div>
        {/each}
      </div>
    {/if}
    {#if reading.emptiest && (cfg.labels.best ? !reading.best : !reading.center.length)}
      <p class="muted small">{tx(cfg.labels.emptiest)}: <strong>{dimName(reading.emptiest)}</strong></p>
    {/if}
  {/if}

{:else if reading.kind === 'quadrant' && cfg.kind === 'quadrant'}
  <Quadrant {reading} {cfg} label={t('lens.reading')} />
  {#if detail}
    <div class="grid2">
      {#each cfg.quadrants as q}
        {@const items = reading.zones[q.id] ?? []}
        <div class="panel small" class:hero={q.x === 'high' && q.y === 'high'}>
          <strong>{tx(q.name)}</strong>
          {#if q.description}<div class="muted">{tx(q.description)}</div>{/if}
          <div>{items.length ? joinList(items.map((k, i) => (i ? itemName(reading.catalog, k).toLowerCase() : itemName(reading.catalog, k)))) : '—'}</div>
        </div>
      {/each}
    </div>
  {/if}

{:else if reading.kind === 'scoreboard' && cfg.kind === 'scoreboard'}
  <Scoreboard {lens} {reading} {cfg} {shown} {compact} />

{:else if reading.kind === 'sentence' && cfg.kind === 'sentence'}
  {@const filled = cfg.parts.map((p) => (reading.parts[p.id]?.items.length ?? 0) > 0)}
  <Rings names={cfg.parts.map((p) => tx(p.name))} {filled} label={t('lens.reading')} />
  {#if compact && shown}<blockquote class="panel sentence">{game.state!.notes[phraseKey] || sentenceText(reading, cfg)}</blockquote>{/if}
  {#if detail}
    {@const generated = sentenceText(reading, cfg)}
    {@const own = game.state!.notes[phraseKey]}
    {#if editing}
      <label class="stack small">
        <span class="muted">{t('phrase.edit.help')}</span>
        <textarea bind:value={draftPhrase} maxlength="400"></textarea>
      </label>
      <div class="row">
        <button class="primary" onclick={savePhrase}>{t('phrase.save')}</button>
        <button class="ghost" onclick={() => (editing = false)}>{t('play.cancel')}</button>
      </div>
    {:else}
      <blockquote class="panel sentence">{own ?? generated}</blockquote>
      {#if own}<p class="muted small">{t('phrase.yours')} · {t('phrase.original')}: «{generated}»</p>{/if}
      <div class="row">
        <button class="ghost" onclick={() => startEdit(generated)}>{own ? t('phrase.edit') : t('phrase.make-yours')}</button>
        {#if own}<button class="ghost" onclick={() => game.note(phraseKey, '')}>{t('phrase.reset')}</button>{/if}
      </div>
    {/if}
  {/if}
{/if}
</div>

<style>
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px; }
  .grid2 h3, .panel h3 { margin-top: 0; }
  .grid2 ul { margin: 0; padding-left: 1.1em; }
  .circles { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 8px; margin: 8px 0; }
  .circles .panel, .grid2 .panel.small { padding: 10px 12px; }
  .hero { border-color: var(--rc); box-shadow: inset 0 0 0 2px var(--rc), 0 6px 0 var(--tinta); margin: 10px 0; }
  .big { font-family: var(--f-titulo); font-size: 1.35rem; color: var(--pergamino); margin: 0.2em 0; text-decoration: underline 3px; text-decoration-color: var(--rc); text-underline-offset: 4px; }
  .sentence { font-family: var(--f-lore); font-size: 1.3rem; line-height: 1.5; color: var(--pergamino); margin: 12px 0; border-color: var(--rc); box-shadow: inset 0 0 0 2px var(--rc), 0 6px 0 var(--tinta); }
  p.panel { margin: 10px 0; }
  .center { text-align: center; }
</style>
