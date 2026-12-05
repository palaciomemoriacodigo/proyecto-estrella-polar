// Preguntas de profundización (D89): cómo se escriben en pantalla. El motor decide a quién
// le tocan y qué reflejo corresponde; aquí se rellenan los huecos con lo que respondió.
import { game } from '../state/game.svelte';
import { t, tx } from '../i18n/i18n';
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

/** Lo que se sabe de quien responde para rellenar los huecos de una profundización. */
function autoVars(q: Question): Record<string, string> {
  const answers = game.state?.answers ?? {};
  const auto: Record<string, string> = {};
  const parent = parentOf(q);
  if (parent) {
    // {tema} sale de la pregunta de origen, aunque esta cuelgue de otra profundización (D90).
    const dim = scaleOf(rootOf(q));
    if (dim) auto.tema = dimName(dim);
    const v = answers[parent.id]?.value;
    if (v !== undefined) auto.valor = String(v);
    // {antes}: lo elegido en la pregunta madre, para devolverlo con sus palabras (D91).
    const picked = answers[parent.id]?.options;
    if (picked?.length) auto.antes = joinList(picked.map((o) => lower(tx(parent.options.find((x) => x.id === o)?.text))));
  }
  const own = answers[q.id];
  if (own?.value !== undefined) auto.resp = String(own.value);
  if (own?.options?.length) {
    auto.elegido = joinList(own.options.map((o) => lower(tx(q.options.find((x) => x.id === o)?.text))));
  }
  return auto;
}

/** La pregunta del banco de la que nace una cadena, y cuántos eslabones hay hasta ella. */
function rootOf(q: Question): Question {
  let root = q;
  for (let up = parentOf(root); up; up = parentOf(root)) root = up;
  return root;
}
function depthOf(q: Question): number {
  let n = 0;
  for (let up = parentOf(q); up; up = parentOf(up)) n += 1;
  return n;
}
const scaleOf = (q: Question) => q.dims.find((d) => game.content?.dimensions.find((x) => x.id === d)?.kind === 'scale');

function fill(txt: Text | undefined, q: Question): string {
  const vars = varsOf(q.id);
  const auto = autoVars(q);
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

/**
 * El hilo de un área (D91): lo más hondo que se ha contado en la cadena que nace de esa escala
 * (qué se interpone y, si lo hay, el plan). '' si la cadena no llegó tan lejos.
 */
export function threadOf(dim: string): string {
  let best: FollowupState | null = null;
  let deepest = 2;
  for (const f of game.derived?.followups ?? []) {
    const q = byId(f.id);
    if (!f.answered || !q?.follow || scaleOf(rootOf(q)) !== dim) continue;
    const d = depthOf(q);
    if (d > deepest) [best, deepest] = [f, d];
  }
  return best ? reflectText(best) : '';
}

/** Un plan o una práctica, dichos como un pequeño paso que se puede guardar (D91). */
export function stepText(f: FollowupState): string {
  const q = byId(f.id);
  const kind = q?.follow?.kind;
  if (!q || !f.answered || (kind !== 'plan' && kind !== 'practica')) return '';
  if ((game.state?.answers[q.id]?.options ?? []).includes('nose')) return '';
  const v = autoVars(q);
  if (!v.antes || !v.elegido) return '';
  return sentenceCase(kind === 'plan' ? t('follow.step.plan', v) : t('follow.step.practica', v));
}

/** De qué plan salió un paso: `f:<profundización>:<opción>`, para preguntar luego cómo fue (D92). */
export function stepPrompt(f: FollowupState): string {
  const option = game.state?.answers[f.id]?.options?.[0];
  return option ? `f:${f.id}:${option}` : '';
}

/** De las opciones de esta pregunta, las que otras veces le sirvieron como plan (D92). */
export function workedHere(q: Question, worked: string[]): string {
  if (q.follow?.kind !== 'plan') return '';
  const mine = q.options.filter((o) => worked.includes(o.id)).map((o) => lower(tx(o.text)));
  return mine.length ? joinList(mine) : '';
}
