// Preguntas de profundización (D89): cómo se escriben en pantalla. El motor decide a quién
// le tocan y qué reflejo corresponde; aquí se rellenan los huecos con lo que respondió.
import { game } from '../state/game.svelte';
import { tx } from '../i18n/i18n';
import { dimName, joinList } from './names';
import { varName } from './summary';
import { sentenceCase } from './text';
import type { FollowupState, Question, RuleVar, Text } from '../engine/types';

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const byId = (id: string) => game.content?.questions.find((q) => q.id === id);

/** La pregunta madre, si es una sola (de ella salen {tema} y {valor}). */
export function parentOf(q: Question): Question | undefined {
  return q.follow && q.follow.after.length === 1 ? byId(q.follow.after[0]) : undefined;
}

/** Variables que ligó la condición de esta profundización (vacías si ahora no te toca). */
const varsOf = (qid: string): Record<string, RuleVar> => game.derived?.followups.find((f) => f.id === qid)?.vars ?? {};

/** Lo respondido, en pocas palabras: el valor o las opciones elegidas. */
export function answerText(q: Question): string {
  const a = game.state?.answers[q.id];
  if (!a) return '';
  if (a.value !== undefined) return `${a.value} / ${q.max}`;
  return (a.options ?? []).map((o) => tx(q.options.find((x) => x.id === o)?.text)).join(' · ');
}

function fill(txt: Text | undefined, q: Question): string {
  const answers = game.state?.answers ?? {};
  const vars = varsOf(q.id);
  const auto: Record<string, string> = {};
  const parent = parentOf(q);
  if (parent) {
    // {tema} sale de la pregunta de origen, aunque esta cuelgue de otra profundización (D90).
    let root = parent;
    for (let up = parentOf(root); up; up = parentOf(root)) root = up;
    const dim = root.dims.find((d) => game.content?.dimensions.find((x) => x.id === d)?.kind === 'scale');
    if (dim) auto.tema = dimName(dim);
    const v = answers[parent.id]?.value;
    if (v !== undefined) auto.valor = String(v);
  }
  const own = answers[q.id];
  if (own?.value !== undefined) auto.resp = String(own.value);
  if (own?.options?.length) {
    auto.elegido = joinList(own.options.map((o) => lower(tx(q.options.find((x) => x.id === o)?.text))));
  }
  return sentenceCase(
    tx(txt).replace(/\{([a-z0-9_]+)\}/g, (_, k: string) => auto[k] ?? (vars[k] ? varName(vars[k]) : '…')),
  );
}

/** El texto de cualquier pregunta, con los huecos rellenos si es una profundización. */
export const questionText = (q: Question): string => (q.follow ? fill(q.text, q) : tx(q.text));

/** Por qué se hace esta pregunta. */
export const whyText = (q: Question): string => (q.follow ? fill(q.follow.why, q) : '');

/** Lo que el juego devuelve tras una profundización respondida ('' si aún no hay reflejo). */
export function reflectText(f: FollowupState): string {
  const q = byId(f.id);
  if (!q?.follow || f.reflect === null) return '';
  return fill(q.follow.reflect[f.reflect]?.text, q);
}

/** De qué respuesta nace: la pregunta madre y lo que se contestó en ella. */
export function parentContext(q: Question): { text: string; answer: string } | null {
  const parent = parentOf(q);
  return parent ? { text: questionText(parent), answer: answerText(parent) } : null;
}
