// Ideas para probar, propuestas de los hallazgos y ejercicios guiados (D67, D68):
// qué se enseña, en qué orden y cómo se escribe. El motor dice qué se cumple;
// aquí se decide qué tiene sentido enseñar ya.
import { sentenceCase } from './text';
import { game } from '../state/game.svelte';
import { t, tx } from '../i18n/i18n';
import { varName } from './summary';
import { learned } from './adaptive';
import { bestLens, rankIdeas } from '../lib/adapt';
import type { Effort, Exercise, Idea, RuleVar, Step, Text } from '../engine/types';

/** Lo que se enseña en una tarjeta: una idea de rama o la propuesta de un hallazgo. */
export interface Shown {
  /** Origen del paso si se lo propone: el id de la idea, o `r:<regla>` para un hallazgo. */
  id: string;
  lens?: string;
  node?: string;
  priority: number;
  effort: Effort;
  title: string;
  text: string;
  /** Hallazgos: coincidencia o tensión (da el color y la etiqueta). */
  kind?: 'coincidence' | 'tension';
  /** Práctica o lectura verificada en la que se apoya (D69). */
  source?: { label: string; url: string };
}

const fill = (txt: Text, vars: Record<string, RuleVar>) =>
  sentenceCase(tx(txt).replace(/\{([a-z0-9_]+)\}/g, (_, k: string) => (vars[k] ? varName(vars[k]) : '…')));

/**
 * Ideas de rama visibles ahora, por prioridad: las de un nodo solo cuando has respondido
 * algo de ese nodo; las genéricas (sin condición) solo si ese nodo no tiene otra mejor.
 * La prioridad se ajusta con lo que te propones y cómo te fue (D88).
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
  const u = learned();
  const list: Shown[] = fired
    .filter((x) => x.idea.when || !x.idea.node || !specific.has(x.idea.node))
    .map(({ idea, vars }) => ({
      id: idea.id,
      lens: idea.lens,
      node: idea.node,
      priority: idea.priority ?? 50,
      effort: idea.effort,
      title: fill(idea.title, vars),
      text: fill(idea.text, vars),
      source: idea.source,
    }));
  return u ? rankIdeas(list, u) : list;
}

/** Lo que proponen los hallazgos de la vista cenital (tensiones primero). */
export function findingIdeas(): Shown[] {
  const c = game.content;
  const d = game.derived;
  if (!c || !d) return [];
  return [...d.rules.tensions, ...d.rules.coincidences].flatMap((f) => {
    const r = c.rules.find((x) => x.id === f.id);
    if (!r?.propose) return [];
    return [{
      id: `r:${r.id}`,
      priority: r.priority,
      effort: r.propose.effort,
      title: fill(r.propose.title, f.vars),
      text: fill(r.propose.text, f.vars),
      kind: r.kind,
    }];
  });
}

/** La propuesta de un hallazgo concreto, si tiene. */
export const findingIdea = (ruleId: string) => findingIdeas().find((x) => x.id === `r:${ruleId}`);

/** El paso más reciente nacido de esta idea, si lo hay. */
export function stepFor(id: string): Step | undefined {
  const steps = (game.state?.steps ?? []).filter((s) => s.prompt === id);
  return steps[steps.length - 1];
}
const taken = (x: Shown) => !!stepFor(x.id);

/** ¿El paso nació de una idea o de un hallazgo (no de una pregunta pequeña)? */
export const fromIdea = (s: Step) => !!s.prompt && (s.prompt.startsWith('i.') || s.prompt.startsWith('r:'));

/**
 * Por dónde empezar: como mucho tres propuestas, cada una con su porqué.
 * Una tensión de tu vista cenital, lo mejor de tu rumbo (o lo mejor en general)
 * y algo de unos minutos para empezar hoy. Nunca repite ni ofrece lo ya propuesto.
 */
export function startHere(): { shown: Shown; why: string }[] {
  const c = game.content;
  if (!c) return [];
  const ideas = shownIdeas().filter((x) => !taken(x));
  const findings = findingIdeas().filter((x) => !taken(x));
  const out: { shown: Shown; why: string }[] = [];
  const used = new Set<string>();
  const push = (x: Shown | undefined, why: string) => {
    if (x && !used.has(x.id)) {
      used.add(x.id);
      out.push({ shown: x, why });
    }
  };
  // Lo primero, lo que tú mismo has dicho que te importa mucho y hoy tienes bajo (D89):
  // la idea cuya condición mira esa escala.
  const asking = game.derived?.gaps.find((g) => g.state === 'priority');
  if (asking) {
    const scored = (i: Idea) => !!i.when && 'score' in i.when && i.when.score === asking.dim;
    const ids = new Set((c.ideas ?? []).filter(scored).map((i) => i.id));
    push(ideas.find((x) => ids.has(x.id)), t('plan.why.gap'));
  }
  push(findings.find((x) => x.kind === 'tension'), t('plan.why.tension'));
  const focus = game.state?.settings.focus;
  const inFocus = focus ? ideas.filter((x) => c.lenses.find((l) => l.id === x.lens)?.group === focus) : [];
  // Lo aprendido de ti (D88): la rama cuyas ideas te sirvieron y el tamaño que sueles proponerte.
  const u = learned();
  const worked = u ? bestLens(u) : null;
  const fromWorked = worked ? ideas.find((x) => x.lens === worked) : undefined;
  if (inFocus.length) push(inFocus[0], t('plan.why.focus', { group: tx(c.groups.find((g) => g.id === focus)?.name) }));
  else if (fromWorked) push(fromWorked, t('plan.why.worked', { lens: tx(c.lenses.find((l) => l.id === worked)?.name) }));
  else push(ideas.find((x) => !used.has(x.id)), t('plan.why.top'));
  const size = u?.favouriteEffort && u.favouriteEffort !== 'minutos' ? u.favouriteEffort : null;
  const usual = size ? ideas.find((x) => x.effort === size && !used.has(x.id)) : undefined;
  if (usual) push(usual, t('plan.why.usual'));
  else push(ideas.find((x) => x.effort === 'minutos' && !used.has(x.id)), t('plan.why.quick'));
  if (out.length < 3) push(findings.find((x) => !used.has(x.id)), t('plan.why.finding'));
  return out.slice(0, 3);
}

/** Un paso que nació de un plan «si aparece…, entonces…» (D92): `f:<profundización>:<opción>`. */
export const fromPlan = (s: Step) => !!s.prompt && s.prompt.startsWith('f:');
/** La profundización de la que salió ese plan (para volver a ella y elegir otro). */
export const planOf = (s: Step) => (fromPlan(s) ? s.prompt!.split(':')[1] : undefined);

// ------------------------------------------------- cómo te fue (D68)

export type Outcome = 'bien' | 'medias' | 'no';
export const outcomeKey = (stepId: string) => `paso:${stepId}`;
export function outcomeOf(stepId: string): Outcome | undefined {
  const v = game.state?.notes[outcomeKey(stepId)];
  return v === 'bien' || v === 'medias' || v === 'no' ? v : undefined;
}

/** Otra idea de la misma rama que aún no te has propuesto (para cuando una no encaja). */
export function anotherIdea(prompt: string | undefined): Shown | undefined {
  if (!prompt) return undefined;
  const all = shownIdeas();
  const lens = all.find((x) => x.id === prompt)?.lens ?? game.content?.ideas?.find((i) => i.id === prompt)?.lens;
  return all.find((x) => x.id !== prompt && !taken(x) && (lens ? x.lens === lens : true));
}

// -------------------------------------------------------- ejercicios

export const noteKey = (ex: Exercise, stepId: string) => `ej:${ex.id}:${stepId}`;

/** Cuántos pasos del ejercicio tienen algo escrito. */
export function exerciseDone(ex: Exercise): number {
  const notes = game.state?.notes ?? {};
  return ex.steps.filter((s) => (notes[noteKey(ex, s.id)] ?? '').trim()).length;
}

export const regionColor = (lensId: string | undefined) => {
  const c = game.content!;
  const lens = c.lenses.find((l) => l.id === lensId);
  return c.groups.find((g) => g.id === lens?.group)?.color ?? '#3ee6cf';
};
