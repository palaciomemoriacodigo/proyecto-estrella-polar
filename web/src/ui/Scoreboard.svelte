<script lang="ts">
  // Opciones × criterios (Planes Odisea y futuras comparaciones de decisiones).
  // Es una tabla de verdad, no un dibujo: se lee igual con lector de pantalla.
  // Cada opción puede llevar un título propio, guardado en el diario como «titulo:<rama>.<opción>».
  import { t, tx } from '../i18n/i18n';
  import { game } from '../state/game.svelte';
  import { optionLabel, titleKey } from './summary';
  import { joinList } from './names';
  import type { Lens, ScoreboardReading, ScoreboardReadingCfg } from '../engine/types';

  // `compact`: solo la tabla, sin los títulos editables ni los paneles (recompensa, D80).
  let { lens, reading, cfg, shown, compact = false }: { lens: Lens; reading: ScoreboardReading; cfg: ScoreboardReadingCfg; shown: boolean; compact?: boolean } =
    $props();

  const ten = (v: number | null) => (v === null ? '—' : (Math.round(v) / 10).toLocaleString('es-ES', { maximumFractionDigits: 1 }));
  const isLeader = (o: string, c: string) => reading.table[o][c] !== null && reading.leaders[c].includes(o) && reading.leaders[c].length < cfg.options.length;
  const best = $derived.by(() => {
    if (!reading.ranking.length) return [];
    const top = reading.totals[reading.ranking[0]]!;
    return reading.ranking.filter((o) => Math.abs(reading.totals[o]! - top) < 1e-9);
  });
  // Opciones que lideran algún indicador sin liderar el marcador: el espejo más útil.
  const hidden = $derived(
    cfg.options
      .filter((o) => !best.includes(o.id))
      .map((o) => ({ o, crits: cfg.criteria.filter((c) => isLeader(o.id, c.id)) }))
      .filter((x) => x.crits.length),
  );

  function saveTitle(opt: string, value: string) {
    const v = value.trim().slice(0, 80);
    if ((game.state!.notes[titleKey(lens.id, opt)] ?? '') !== v) game.note(titleKey(lens.id, opt), v);
  }
</script>

{#if !compact}
<div class="titles">
  {#each cfg.options as o}
    <label class="panel small">
      <span><strong>{tx(o.name)}</strong>{#if o.description}<span class="muted small desc-line">{tx(o.description)}</span>{/if}</span>
      <input
        type="text"
        maxlength="80"
        placeholder={t('scoreboard.title.placeholder')}
        value={game.state!.notes[titleKey(lens.id, o.id)] ?? ''}
        onchange={(e) => saveTitle(o.id, e.currentTarget.value)}
      />
    </label>
  {/each}
</div>
{/if}

<div class="wrap">
  <table>
    <caption class="sr-only">{t('lens.reading')}</caption>
    <thead>
      <tr>
        <th scope="col"><span class="sr-only">{t('scoreboard.criterion')}</span></th>
        {#each cfg.options as o}
          {@const own = game.state!.notes[titleKey(lens.id, o.id)]?.trim()}
          <th scope="col">{tx(o.name)}{#if own}<span class="ttl">«{own}»</span>{/if}</th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each cfg.criteria as c}
        <tr>
          <th scope="row">
            {tx(c.name)}
            {#if c.description}<div class="muted desc">{tx(c.description)}</div>{/if}
          </th>
          {#each cfg.options as o}
            {@const v = reading.table[o.id][c.id]}
            <td class:lead={shown && isLeader(o.id, c.id)}>
              <span class="cellbar" aria-hidden="true"><span style:width="{v ?? 0}%"></span></span>
              <span class="num">{ten(v)}</span>
              {#if shown && isLeader(o.id, c.id)}<span class="star" aria-label={t('scoreboard.leads')}>▲</span>{/if}
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
    <tfoot>
      <tr>
        <th scope="row">{cfg.labels.total ? tx(cfg.labels.total) : t('scoreboard.total')}</th>
        {#each cfg.options as o}
          <td class:lead={shown && best.includes(o.id) && best.length < cfg.options.length}><span class="num">{ten(reading.totals[o.id])}</span></td>
        {/each}
      </tr>
    </tfoot>
  </table>
</div>
<p class="muted small center">{t('scoreboard.scale')}</p>

{#if shown && !compact}
  {#if best.length && best.length < cfg.options.length}
    <div class="panel hero">
      <h3>{cfg.labels.best ? tx(cfg.labels.best) : t('scoreboard.best')}</h3>
      <p class="big">{best.map((o) => optionLabel(lens, o)).join(' · ')}</p>
    </div>
  {:else if best.length}
    <p class="panel">{t('scoreboard.tie')}</p>
  {/if}
  {#each hidden as h}
    <p class="panel">
      {t('scoreboard.hidden').replace('{option}', optionLabel(lens, h.o.id)).replace('{criteria}', joinList(h.crits.map((c) => tx(c.name).toLowerCase())))}
    </p>
  {/each}
  {#if cfg.labels.next}<p class="panel lore">{tx(cfg.labels.next)}</p>{/if}
{/if}

<style>
  .titles { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 8px; margin: 8px 0 12px; }
  .titles label { display: flex; flex-direction: column; gap: 6px; padding: 10px 12px; }
  .titles input { width: 100%; margin-top: auto; }
  .desc-line { display: block; }
  .wrap { overflow-x: auto; }
  table { width: 100%; table-layout: fixed; border-collapse: separate; border-spacing: 4px; font-size: 0.95rem; }
  thead th:first-child { width: 34%; }
  .ttl { display: block; font-family: var(--f-lore); font-size: 0.85rem; font-variant: normal; text-transform: none; color: var(--pergamino); overflow-wrap: anywhere; }
  th { text-align: left; font-weight: 600; vertical-align: top; }
  thead th { text-align: center; font-family: var(--f-titulo); color: var(--pergamino); padding-bottom: 4px; }
  tbody th { padding-right: 8px; overflow-wrap: anywhere; }
  .desc { font-weight: 400; font-size: 0.8rem; }
  td {
    background: var(--niebla);
    border: 2px solid var(--tinta);
    border-radius: 6px;
    padding: 6px 8px;
    text-align: center;
    position: relative;
  }
  td.lead { border-color: var(--rc, var(--estrella)); box-shadow: inset 0 0 0 2px var(--rc, var(--estrella)); }
  .cellbar { display: block; height: 4px; border-radius: 2px; background: rgba(255, 255, 255, 0.08); margin-bottom: 4px; overflow: hidden; }
  .cellbar span { display: block; height: 100%; background: var(--rc, var(--estrella)); }
  .num { font-variant-numeric: tabular-nums; }
  .star { color: var(--rc, var(--estrella)); margin-left: 4px; }
  tfoot th, tfoot td { font-weight: 700; }
  .hero { border-color: var(--rc, var(--estrella)); box-shadow: inset 0 0 0 2px var(--rc, var(--estrella)), 0 6px 0 var(--tinta); margin: 10px 0; }
  .big { font-family: var(--f-titulo); font-size: 1.35rem; color: var(--pergamino); margin: 0.2em 0; }
  p.panel { margin: 10px 0; }
  .center { text-align: center; }
</style>
