// Ideas para probar y ejercicios guiados (D67): qué se enseña y cómo se escribe.
// El motor dice qué ideas se cumplen; aquí se decide cuáles tienen sentido ya.
import { game } from '../state/game.svelte';
import { tx } from '../i18n/i18n';
import { varName } from './summary';
import type { Exercise, Idea, RuleVar, Step, Text } from '../engine/types';

export interface Shown {
  idea: Idea;
  title: string;
  text: string;
}

const fill = (t: Text, vars: Record<string, RuleVar>) =>
  tx(t).replace(/\{([a-z0-9_]+)\}/g, (_, k: string) => (vars[k] ? varName(vars[k]) : '…'));

/**
 * Ideas visibles ahora, por prioridad: las de un nodo solo cuando has respondido algo
 * de ese nodo; las genéricas (sin condición) solo si ese nodo no tiene otra mejor.
 */
export function shownIdeas(): Shown[] {
  const c = game.content;
  const d = game.derived;
  if (!c || !d) return [];
  const byId = new Map((c.ideas ?? []).map((i) => [i.id, i]));
  const fired = d.ideas
    .map((f) => ({ idea: byId.get(f.id), vars: f.vars }))
    .filter((x): x is { idea: Idea; vars: Record<string, RuleVar> } => !!x.idea)
    .filter((x) => !x.idea.node || (d.nodes[x.idea.node]?.answered ?? 0) > 0);
  const specific = new Set(fired.filter((x) => x.idea.when && x.idea.node).map((x) => x.idea.node));
  return fired
    .filter((x) => x.idea.when || !x.idea.node || !specific.has(x.idea.node))
    .map((x) => ({ idea: x.idea, title: fill(x.idea.title, x.vars), text: fill(x.idea.text, x.vars) }));
}

/** El paso más reciente nacido de esta idea, si lo hay. */
export function stepFor(ideaId: string): Step | undefined {
  const steps = (game.state?.steps ?? []).filter((s) => s.prompt === ideaId);
  return steps[steps.length - 1];
}

export const noteKey = (ex: Exercise, stepId: string) => `ej:${ex.id}:${stepId}`;

/** Cuántos pasos del ejercicio tienen algo escrito. */
export function exerciseDone(ex: Exercise): number {
  const notes = game.state?.notes ?? {};
  return ex.steps.filter((s) => (notes[noteKey(ex, s.id)] ?? '').trim()).length;
}

export const regionColor = (lensId: string) => {
  const c = game.content!;
  const lens = c.lenses.find((l) => l.id === lensId);
  return c.groups.find((g) => g.id === lens?.group)?.color ?? '#3ee6cf';
};
