// El juego se adapta a quien lo juega (D88): lee lo que la partida ya guarda —respuestas con
// su fecha, matices, pasos propuestos y cómo fueron— y de ahí saca qué decir y qué proponer.
// Funciones puras (contenido, estado, ahora): sin red, sin IA y sin guardar nada nuevo.
import type { Content, Derived, Effort, PlayerState, Style, ThemeResult } from '../engine/types';

const DAY = 86_400_000;
/** Dos respuestas separadas por menos de esto son de la misma sentada. */
export const SESSION_GAP = 30 * 60_000;
/** Cuántas respuestas recientes se miran para saber si matizas. */
export const RECENT = 12;

export interface Usage {
  answered: number;
  /** De tus últimas respuestas (hasta 12), cuántas llevan matiz. */
  recent: number;
  recentNotes: number;
  /** Nodos encendidos en la sentada en curso. */
  sessionNodes: number;
  /** Días enteros desde tu última respuesta o tu último paso; null si aún no hay nada. */
  daysAway: number | null;
  /** Lo que te propones, por tamaño; un paso cumplido cuenta doble. */
  effort: Record<Effort, number>;
  /** El tamaño que más eliges, si hay uno claro (dos o más, y más que cualquier otro). */
  favouriteEffort: Effort | null;
  /** Cómo te fue con las ideas de cada rama: suma de +2 (me sirvió), +1 (a medias o cumplido sin más) y −2 (no encajó). */
  lens: Record<string, number>;
  /** Fuentes del Grimorio abiertas. */
  sources: number;
}

const time = (iso: string | undefined) => {
  const x = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(x) ? x : null;
};

export function usage(content: Content, state: PlayerState, derived: Derived, now: number): Usage {
  const known = new Set(content.questions.map((q) => q.id));
  const answers = Object.entries(state.answers)
    .filter(([q]) => known.has(q))
    .map(([q, a]) => ({ q, at: time(a.at) ?? 0 }))
    .sort((a, b) => b.at - a.at);
  const recent = answers.slice(0, RECENT);
  const recentNotes = recent.filter((a) => (state.notes[a.q] ?? '').trim()).length;

  // La sentada: hacia atrás desde ahora, mientras no haya un hueco de media hora.
  let start: number | null = null;
  let edge = now;
  for (const a of answers) {
    if (edge - a.at > SESSION_GAP) break;
    start = a.at;
    edge = a.at;
  }
  const sessionNodes =
    start === null ? 0 : Object.values(derived.nodes).filter((n) => n.lit && (time(n.lit_at) ?? 0) >= start!).length;

  const signs = [answers[0]?.at ?? null, ...state.steps.flatMap((s) => [time(s.created), time(s.done)])].filter(
    (x): x is number => x !== null && x > 0,
  );
  const last = signs.length ? Math.max(...signs) : null;
  const daysAway = last === null ? null : Math.max(0, Math.floor((now - last) / DAY));

  const effort: Record<Effort, number> = { minutos: 0, rato: 0, semana: 0 };
  const lens: Record<string, number> = {};
  const ideas = new Map((content.ideas ?? []).map((i) => [i.id, i]));
  for (const s of state.steps) {
    if (!s.prompt) continue;
    const idea = ideas.get(s.prompt);
    const rule = s.prompt.startsWith('r:') ? content.rules.find((r) => `r:${r.id}` === s.prompt) : undefined;
    const size = idea?.effort ?? rule?.propose?.effort;
    if (size) effort[size] += s.done ? 2 : 1;
    if (idea && s.done) {
      const how = state.notes[`paso:${s.id}`];
      lens[idea.lens] = (lens[idea.lens] ?? 0) + (how === 'bien' ? 2 : how === 'no' ? -2 : 1);
    }
  }
  const sizes = (Object.entries(effort) as [Effort, number][]).sort((a, b) => b[1] - a[1]);
  const favouriteEffort = sizes[0][1] >= 2 && sizes[0][1] > sizes[1][1] ? sizes[0][0] : null;

  return {
    answered: answers.length,
    recent: recent.length,
    recentNotes,
    sessionNodes,
    daysAway,
    effort,
    favouriteEffort,
    lens,
    sources: state.sourcesOpened.length,
  };
}

/** ¿Está apagada la adaptación? (Ajuste opcional; si falta, está encendida.) */
export const adaptOff = (state: PlayerState | null | undefined) => state?.settings.adapt === false;

// ------------------------------------------------------------ estilo de juego

/**
 * Si matizas a menudo sin tener el cuadro siempre abierto, te ofrece Cronista; si lo tienes
 * abierto y no lo usas, Equilibrado. Solo ofrece: cambiar es cosa tuya, y un «no» se recuerda.
 */
export function styleHint(u: Usage, style: Style, dismissed: string[] = []): Style | null {
  let to: Style | null = null;
  if (style !== 'cronista' && u.recent >= 8 && u.recentNotes / u.recent >= 0.4) to = 'cronista';
  else if (style === 'cronista' && u.recent >= RECENT && u.recentNotes === 0) to = 'equilibrado';
  return to && !dismissed.includes(`style:${to}`) ? to : null;
}

/** Llevas muchos nodos de una sentada: el búho lo dice una vez cada cinco. */
export const paceHint = (u: Usage) => u.sessionNodes >= 5 && u.sessionNodes % 5 === 0;

// ----------------------------------------------------------------- las ideas

export interface Rankable { priority: number; effort: Effort; lens?: string }

/** Cuánto sube o baja una idea según lo que te propones y cómo te fue. */
export function boost(x: Rankable, u: Usage): number {
  const size = u.favouriteEffort && x.effort === u.favouriteEffort ? 8 : 0;
  const worked = x.lens ? Math.max(-18, Math.min(12, (u.lens[x.lens] ?? 0) * 6)) : 0;
  return size + worked;
}

/** Las ideas, ordenadas por su prioridad más lo aprendido de ti; el orden de partida desempata. */
export function rankIdeas<T extends Rankable>(ideas: T[], u: Usage): T[] {
  return ideas
    .map((x, i) => ({ x, i, score: x.priority + boost(x, u) }))
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map((r) => r.x);
}

/** La rama cuyas ideas mejor te han ido, si alguna te ha servido de verdad. */
export function bestLens(u: Usage): string | null {
  const top = Object.entries(u.lens).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
  return top && top[1] >= 2 ? top[0] : null;
}

// ------------------------------------------------------- el eco de lo que dices

export interface Echo { catalog: string; item: string; times: number }

/**
 * Lo que se repite: de lo que acabas de elegir en este nodo, el elemento que más veces has
 * elegido ya en preguntas distintas (tres o más). El desempate es el orden del catálogo.
 */
export function echo(content: Content, state: PlayerState, nodeId: string): Echo | null {
  const catalogOf = new Map(content.dimensions.map((d) => [d.id, d.catalog]));
  const picked = (qid: string): Set<string> => {
    const q = content.questions.find((x) => x.id === qid);
    const chosen = state.answers[qid]?.options ?? [];
    const out = new Set<string>();
    for (const o of q?.options ?? []) {
      if (!chosen.includes(o.id)) continue;
      for (const e of o.effects ?? []) {
        const cat = 'item' in e && e.item ? catalogOf.get(e.dim) : undefined;
        if (cat && 'item' in e && e.item) out.add(`${cat}\u0000${e.item}`);
      }
    }
    return out;
  };
  const times = new Map<string, number>();
  for (const q of content.questions) for (const k of picked(q.id)) times.set(k, (times.get(k) ?? 0) + 1);
  const here = new Set(content.questions.filter((q) => q.node === nodeId).flatMap((q) => [...picked(q.id)]));
  let best: Echo | null = null;
  for (const [catalog, cfg] of Object.entries(content.catalogs)) {
    for (const it of cfg.items) {
      const k = `${catalog}\u0000${it.id}`;
      const n = times.get(k) ?? 0;
      if (here.has(k) && n >= 3 && (!best || n > best.times)) best = { catalog, item: it.id, times: n };
    }
  }
  return best;
}

/** Temas que con este nodo pasan a poder cruzarse entre ramas (antes sin estado, ahora con él). */
export function crossedNow(before: ThemeResult[], after: ThemeResult[]): ThemeResult[] {
  const had = new Set(before.filter((t) => t.state !== null).map((t) => t.id));
  return after.filter((t) => t.state !== null && !had.has(t.id));
}

// -------------------------------------------------------------------- la vuelta

/** Tras tres días o más sin jugar: cuántos días y cuál fue el último nodo que encendiste. */
export function welcomeBack(u: Usage, derived: Derived): { days: number; node: string | null } | null {
  if (u.daysAway === null || u.daysAway < 3 || u.answered === 0) return null;
  const lit = Object.entries(derived.nodes)
    .filter(([, n]) => n.lit)
    .sort((a, b) => (a[1].lit_at < b[1].lit_at ? 1 : a[1].lit_at > b[1].lit_at ? -1 : a[0] < b[0] ? -1 : 1));
  return { days: u.daysAway, node: lit[0]?.[0] ?? null };
}

/**
 * Si salta las preguntas a su medida, se le ofrece dejarlas en la rama (D91): su tiempo y su
 * decisión. Se pregunta una vez; con un «no» o con el ajuste ya puesto, no vuelve a salir.
 */
export function deepHint(content: Content, state: PlayerState): boolean {
  if (state.settings.deep === 'later' || (state.settings.hints ?? []).includes('deep')) return false;
  const follow = new Set(content.questions.filter((q) => q.follow).map((q) => q.id));
  return state.skipped.filter((q) => follow.has(q)).length >= 2;
}

/**
 * Los planes que le han servido (D92): opciones de un «si aparece…, entonces…» guardadas como
 * paso (`f:<profundización>:<opción>`), cumplidas y valoradas con «me sirvió». Lo más reciente antes.
 */
export function plansWorked(state: PlayerState): string[] {
  const out: string[] = [];
  for (const s of [...state.steps].reverse()) {
    const [tag, , option] = (s.prompt ?? '').split(':');
    if (tag === 'f' && option && s.done && state.notes[`paso:${s.id}`] === 'bien' && !out.includes(option)) out.push(option);
  }
  return out;
}
