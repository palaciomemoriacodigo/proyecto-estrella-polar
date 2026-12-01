// Resúmenes en una línea de cada lectura y textos de reglas, para la vista cenital.
import { game } from '../state/game.svelte';
import { t, tx } from '../i18n/i18n';
import { dimName, itemName, joinList } from './names';
import type { FiredRule, Lens, Reading, RuleVar, SentenceReading, SentenceReadingCfg } from '../engine/types';

export function sentenceText(r: SentenceReading, c: SentenceReadingCfg): string {
  let out = tx(c.template);
  for (const p of c.parts) {
    const part = r.parts[p.id];
    const words = part.items.map((k) => itemName(part.catalog, k, part.catalog === 'styles').toLowerCase());
    out = out.replace(`{${p.id}}`, words.length ? joinList(words) : '…');
  }
  return out;
}

export function varName(v: RuleVar): string {
  return 'dim' in v ? dimName(v.dim).toLowerCase() : itemName(v.catalog, v.item).toLowerCase();
}

export function ruleText(fired: FiredRule): string {
  const c = game.content!;
  const rule = c.rules.find((r) => r.id === fired.id) ?? c.modifiers.flatMap((m) => m.reflections).find((r) => r.id === fired.id);
  if (!rule) return '';
  return tx(rule.text).replace(/\{([a-z0-9_]+)\}/g, (_, k: string) => (fired.vars[k] ? varName(fired.vars[k]) : '…'));
}

/** ¿La lectura tiene algo concreto que contar (no solo «aún no hay…»)? */
export function hasSubstance(lens: Lens, reading: Reading): boolean {
  const cfg = lens.reading!;
  if (reading.kind === 'venn' && cfg.kind === 'venn') {
    return cfg.labels.best ? reading.best !== null : reading.center.length > 0 || reading.near.length > 0;
  }
  if (reading.kind === 'quadrant' && cfg.kind === 'quadrant') {
    const best = cfg.quadrants.find((q) => q.x === 'high' && q.y === 'high')!;
    return (reading.zones[best.id] ?? []).length > 0;
  }
  if (reading.kind === 'sentence') return Object.values(reading.parts).every((p) => p.items.length > 0);
  return true;
}

/** Una línea que resume la lectura de una rama. */
export function summarize(lens: Lens, reading: Reading): string {
  const cfg = lens.reading!;
  if (reading.kind === 'radar' && cfg.kind === 'radar') {
    const hi = joinList(reading.highest.map(dimName));
    const lo = joinList(reading.lowest.map(dimName));
    return `${tx(cfg.labels.highest)}: ${hi || '—'} · ${tx(cfg.labels.lowest)}: ${lo || '—'}`;
  }
  if (reading.kind === 'pillars' && cfg.kind === 'pillars') {
    return `${tx(cfg.labels.strongest)}: ${reading.strongest ? dimName(reading.strongest) : '—'} · ${tx(cfg.labels.weakest)}: ${reading.weakest ? dimName(reading.weakest) : '—'}`;
  }
  if (reading.kind === 'venn' && cfg.kind === 'venn') {
    const cat = game.content!.dimensions.find((d) => d.id === cfg.circles[0])?.catalog ?? 'domains';
    if (cfg.labels.best) {
      return reading.best ? `${tx(cfg.labels.best)}: ${itemName(cat, reading.best.item)}` : t('venn.no-best');
    }
    if (reading.center.length) return `${t('summary.center')}: ${joinList(reading.center.map((k) => itemName(cat, k)))}`;
    if (reading.near.length) {
      const n = reading.near[0];
      return `${t('summary.near')}: ${itemName(cat, n.item)} (${t('summary.missing')} ${dimName(n.missing).toLowerCase()})`;
    }
    return t('venn.no-center');
  }
  if (reading.kind === 'sentence' && cfg.kind === 'sentence') return sentenceText(reading, cfg);
  if (reading.kind === 'quadrant' && cfg.kind === 'quadrant') {
    const best = cfg.quadrants.find((q) => q.x === 'high' && q.y === 'high')!;
    const items = reading.zones[best.id] ?? [];
    return `${tx(best.name)}: ${items.length ? joinList(items.slice(0, 3).map((k) => itemName(reading.catalog, k))) : '—'}`;
  }
  return '';
}
