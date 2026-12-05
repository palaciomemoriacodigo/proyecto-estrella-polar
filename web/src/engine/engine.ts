// Motor de Estrella Polar: funciones puras (contenido, estado) -> resultado.
// Es el espejo de tools/estrella/engine.py: los fixtures de /fixtures exigen
// que ambos den exactamente lo mismo. Si tocas uno, toca el otro.

import type {
  Answer, Condition, Content, Derived, FiredRule, Idea, Lens, LensProgress, LensStatus, Node, NodeState,
  PillarsReading, PillarsReadingCfg, PlayerState, QuadrantReading, QuadrantReadingCfg, Profile, ProgressionResult, Question,
  RadarReading, RadarReadingCfg, Reading, RuleVar, Scope, ScoreboardReading, ScoreboardReadingCfg, SentenceReading, SentenceReadingCfg,
  Step, ThemeResult, VennReading, VennReadingCfg, FollowupState, Gap,
} from './types';

export const EPS = 1e-9;
const LIT: LensStatus[] = ['provisional', 'complete'];

type Answers = Record<string, Answer>;

// ------------------------------------------------------------- utilidades

const sum = (xs: Iterable<number>): number => {
  let acc = 0;
  for (const x of xs) acc += x;
  return acc;
};

/** Orden de claves igual que `sorted()` de Python para ids ASCII. */
const sortedKeys = (o: object): string[] => Object.keys(o).sort();

export function mulberry32(seed: number): number {
  let a = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export class Index {
  readonly dims: Map<string, Content['dimensions'][number]>;
  readonly questions: Map<string, Question>;
  readonly lenses: Map<string, Lens>;
  readonly active: Lens[];
  readonly nodes: Map<string, Node>;
  readonly nodeOrder: string[];
  readonly path: Lens[];
  readonly dimLens: Map<string, string>;
  readonly follow: Question[];

  constructor(readonly content: Content) {
    this.dims = new Map(content.dimensions.map((d) => [d.id, d]));
    this.questions = new Map(content.questions.map((q) => [q.id, q]));
    this.lenses = new Map(content.lenses.map((l) => [l.id, l]));
    this.active = content.lenses.filter((l) => l.status === 'active');
    this.nodes = new Map(content.lenses.flatMap((l) => l.nodes.map((n) => [n.id, n] as const)));
    this.nodeOrder = this.active.flatMap((l) => l.nodes.map((n) => n.id));
    // El camino del mapa, del campamento a la cumbre: regiones y ramas por su `order` (D76).
    const groupOrder = new Map((content.groups ?? []).map((g) => [g.id, g.order ?? 0]));
    this.path = [...this.active].sort(
      (a, b) => (groupOrder.get(a.group ?? '') ?? 0) - (groupOrder.get(b.group ?? '') ?? 0) || (a.order ?? 0) - (b.order ?? 0),
    );
    // Profundizaciones (D89): preguntas condicionales, por prioridad.
    this.follow = content.questions
      .filter((q) => q.follow)
      .sort((a, b) => (b.follow!.priority ?? 50) - (a.follow!.priority ?? 50) || cmpStr(a.id, b.id));
    // Rama a la que pertenece cada dimensión; si la comparten varias, la primera del camino.
    this.dimLens = new Map();
    for (const lens of this.path) {
      for (const d of Object.keys(lens.dimensions)) if (!this.dimLens.has(d)) this.dimLens.set(d, lens.id);
    }
  }
}

const cache = new WeakMap<Content, Index>();
export function indexOf(content: Content): Index {
  let ix = cache.get(content);
  if (!ix) cache.set(content, (ix = new Index(content)));
  return ix;
}

// ----------------------------------------------------- estado y respuestas

export function normalizeAnswers(ix: Index, state: Partial<PlayerState>): Answers {
  const out: Answers = {};
  for (const [qid, a] of Object.entries(state.answers ?? {})) {
    const q = ix.questions.get(qid);
    if (!q || typeof a !== 'object' || a === null) continue;
    const at = typeof a.at === 'string' ? a.at : '';
    if (q.format === 'slider') {
      const v = a.value;
      if (typeof v !== 'number' || !Number.isFinite(v)) continue;
      out[qid] = { value: Math.min(Math.max(v, q.min), q.max), at };
    } else {
      const known = new Set(q.options.map((o) => o.id));
      const opts: string[] = [];
      for (const oid of Array.isArray(a.options) ? a.options : []) {
        if (known.has(oid) && !opts.includes(oid)) opts.push(oid);
      }
      const limit = q.format === 'dilemma' ? 1 : q.pick || opts.length;
      const kept = opts.slice(0, limit);
      if (kept.length) out[qid] = { options: kept, at };
    }
  }
  return out;
}

export function normalizeSkipped(ix: Index, state: Partial<PlayerState>, answers: Answers): Set<string> {
  return new Set((state.skipped ?? []).filter((q) => ix.questions.has(q) && !(q in answers)));
}

// ----------------------------------------------------------------- perfil

export function computeProfile(ix: Index, answers: Answers, only?: Set<string>): Profile {
  const num: Record<string, number> = {};
  const den: Record<string, number> = {};
  const aff: Record<string, Record<string, number>> = {};
  const sel: Record<string, Record<string, number>> = {};
  const addScale = (dim: string, w: number, v: number) => {
    num[dim] = (num[dim] ?? 0) + w * v;
    den[dim] = (den[dim] ?? 0) + w;
  };

  for (const qid of sortedKeys(answers)) {
    if (only && !only.has(qid)) continue;
    const q = ix.questions.get(qid)!;
    const a = answers[qid];
    if (q.format === 'slider') {
      const v = (a.value! - q.min) / (q.max - q.min);
      for (const e of q.effects) addScale(e.dim, e.weight, v);
      continue;
    }
    const options = new Map(q.options.map((o) => [o.id, o]));
    const k = a.options!.length;
    a.options!.forEach((oid, i) => {
      const mult = q.format === 'rank' ? (k - i) / k : 1;
      for (const e of options.get(oid)!.effects) {
        if ('item' in e) {
          const bucket = ix.dims.get(e.dim)!.kind === 'affinity' ? aff : sel;
          const d = (bucket[e.dim] ??= {});
          d[e.item] = (d[e.item] ?? 0) + e.weight * mult;
        } else {
          addScale(e.dim, e.weight, e.value!);
        }
      }
    });
  }

  const scales: Profile['scales'] = {};
  for (const d of sortedKeys(den)) if (den[d] > 0) scales[d] = (100 * num[d]) / den[d];
  const affinities: Profile['affinities'] = {};
  for (const dim of sortedKeys(aff)) {
    const top = Math.max(...Object.values(aff[dim]));
    affinities[dim] = {};
    for (const item of sortedKeys(aff[dim])) affinities[dim][item] = aff[dim][item] / top;
  }
  const selections: Profile['selections'] = {};
  for (const dim of sortedKeys(sel)) {
    selections[dim] = {};
    for (const item of sortedKeys(sel[dim])) selections[dim][item] = sel[dim][item];
  }
  return { scales, affinities, selections };
}

export function computeEvidence(ix: Index, answers: Answers): Record<string, number> {
  const ev: Record<string, number> = {};
  for (const qid of sortedKeys(answers)) {
    const q = ix.questions.get(qid)!;
    if (q.follow) continue; // las profundizaciones no aportan evidencia (D89)
    for (const d of q.dims) ev[d] = (ev[d] ?? 0) + q.evidence;
  }
  const out: Record<string, number> = {};
  for (const d of sortedKeys(ev)) out[d] = ev[d];
  return out;
}

// --------------------------------------------------------------- progreso

export function lensProgress(lens: Lens, evidence: Record<string, number>): LensProgress {
  const dims: Record<string, number> = {};
  for (const d of sortedKeys(lens.dimensions)) {
    dims[d] = Math.min(1, (evidence[d] ?? 0) / lens.dimensions[d].need);
  }
  const ratios = Object.values(dims);
  const progress = sum(ratios) / ratios.length;
  const t = lens.thresholds;
  let status: LensStatus;
  if (lens.status === 'sealed') status = 'sealed';
  else if (progress >= t.complete - EPS) status = 'complete';
  else if (progress >= t.provisional - EPS && Math.min(...ratios) >= t.min_dim - EPS) status = 'provisional';
  else status = 'open';
  return { progress, dims, status };
}

export function computeProgress(ix: Index, evidence: Record<string, number>): Record<string, LensProgress> {
  const out: Record<string, LensProgress> = {};
  for (const lens of ix.content.lenses) out[lens.id] = lensProgress(lens, evidence);
  return out;
}

export function nodeStates(ix: Index, answers: Answers, skipped: Set<string>): Record<string, NodeState> {
  const out: Record<string, NodeState> = {};
  for (const nid of ix.nodeOrder) {
    const qs = ix.nodes.get(nid)!.questions;
    const answered = qs.filter((q) => q in answers);
    const skip = qs.filter((q) => skipped.has(q));
    const lit = answered.length >= 1 && answered.length + skip.length === qs.length;
    const litAt = answered.map((q) => answers[q].at).reduce((m, at) => (at > m ? at : m), '');
    out[nid] = { answered: answered.length, skipped: skip.length, total: qs.length, lit, lit_at: litAt };
  }
  return out;
}

// --------------------------------------------------------- siguiente nodo

/**
 * Siguiente nodo del viaje: el primero pendiente siguiendo el camino del mapa, del
 * campamento a la cumbre (D76). Con `lensId` (modo Especialización), el primero de esa rama;
 * si sus nodos están hechos pero aún le falta alguna dimensión que se pregunta en otra rama
 * (un puente, como el Talento del Ikigai, que vive en El Foco), el primer nodo del camino que
 * la alimenta (D77). Primero se buscan preguntas sin contestar ni saltar; si solo quedan
 * saltadas, se vuelve a ellas.
 */
export function nextNode(ix: Index, state: Partial<PlayerState>, lensId?: string): string | null {
  const answers = normalizeAnswers(ix, state);
  const skipped = normalizeSkipped(ix, state, answers);
  const own = lensId === undefined ? ix.path : ix.path.filter((l) => l.id === lensId);
  let missing = new Set<string>();
  if (lensId !== undefined && own.length) {
    const dims = lensProgress(own[0], computeEvidence(ix, answers)).dims;
    missing = new Set(Object.keys(dims).filter((d) => dims[d] < 1 - EPS));
  }
  const pending = (n: Node, skipAware: boolean, feeds?: Set<string>) =>
    n.questions.some(
      (q) =>
        !(q in answers) &&
        (!skipAware || !skipped.has(q)) &&
        (feeds === undefined || ix.questions.get(q)!.dims.some((d) => feeds.has(d))),
    );
  for (const skipAware of [true, false]) {
    for (const lens of own) for (const n of lens.nodes) if (pending(n, skipAware)) return n.id;
    if (missing.size) for (const lens of ix.path) for (const n of lens.nodes) if (pending(n, skipAware, missing)) return n.id;
  }
  return null;
}

// ---------------------------------------------------------------- lecturas

function scoped(ix: Index, lens: Lens, answers: Answers, scope: Scope): Profile {
  const only = scope === 'lens' ? new Set(lens.nodes.flatMap((n) => n.questions)) : undefined;
  return computeProfile(ix, answers, only);
}

const cmpStr = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Los n mejores (valor > 0) más los empatados con el n-ésimo; si así se supera
 * 2n, el empate no dice nada y se queda solo lo que está por encima (D14).
 */
export function topWithTies(values: Record<string, number>, n: number): [string, number][] {
  const ranked = Object.entries(values)
    .filter(([, v]) => v > EPS)
    .sort((a, b) => b[1] - a[1] || cmpStr(a[0], b[0]));
  if (ranked.length <= n) return ranked;
  const cut = ranked[n - 1][1];
  let top = ranked.filter(([, v]) => v >= cut - EPS);
  if (top.length > 2 * n) top = top.filter(([, v]) => v > cut + EPS);
  return top;
}

function readingRadar(ix: Index, lens: Lens, answers: Answers, status: LensStatus): RadarReading {
  const cfg = lens.reading as RadarReadingCfg;
  const scales = scoped(ix, lens, answers, cfg.scope).scales;
  const values = cfg.axes.map((dim) => ({ dim, score: dim in scales ? scales[dim] : null }));
  const answered = values
    .map((v, i) => [i, v.dim, v.score] as const)
    .filter((x): x is readonly [number, string, number] => x[2] !== null);
  const lowest = [...answered]
    .sort((a, b) => a[2] - b[2] || a[0] - b[0])
    .slice(0, cfg.highlights.lowest)
    .map((x) => x[1]);
  const highest = answered
    .filter((x) => !lowest.includes(x[1]))
    .sort((a, b) => b[2] - a[2] || a[0] - b[0])
    .slice(0, cfg.highlights.highest)
    .map((x) => x[1]);
  let balance: RadarReading['balance'] = null;
  const bal = cfg.balance;
  if (bal && answered.length >= bal.min_answered) {
    const scores = answered.map((x) => x[2]);
    const mean = sum(scores) / scores.length;
    const sd = Math.sqrt(sum(scores.map((s) => (s - mean) * (s - mean))) / scores.length);
    let band = bal.bands.findIndex((b) => sd <= b.max + EPS);
    if (band < 0) band = bal.bands.length - 1;
    balance = { sd, band };
  }
  return { kind: 'radar', status, values, lowest, highest, balance };
}

function readingPillars(ix: Index, lens: Lens, answers: Answers, status: LensStatus): PillarsReading {
  const cfg = lens.reading as PillarsReadingCfg;
  const scales = scoped(ix, lens, answers, cfg.scope).scales;
  const values = cfg.pillars.map((dim) => ({ dim, score: dim in scales ? scales[dim] : null }));
  const answered = values
    .map((v, i) => [i, v.dim, v.score] as const)
    .filter((x): x is readonly [number, string, number] => x[2] !== null);
  const strongest = answered.length ? [...answered].sort((a, b) => b[2] - a[2] || a[0] - b[0])[0][1] : null;
  const rest = answered.filter((x) => x[1] !== strongest);
  const weakest = rest.length ? [...rest].sort((a, b) => a[2] - b[2] || a[0] - b[0])[0][1] : null;
  return { kind: 'pillars', status, values, strongest, weakest };
}

function readingVenn(ix: Index, lens: Lens, answers: Answers, status: LensStatus): VennReading {
  const cfg = lens.reading as VennReadingCfg;
  const circles = cfg.circles;
  const aff = scoped(ix, lens, answers, cfg.scope).affinities;
  const get = (d: string, k: string) => aff[d]?.[k] ?? 0;

  const tops: Record<string, string[]> = {};
  const outCircles: VennReading['circles'] = [];
  for (const c of circles) {
    const top = topWithTies(aff[c] ?? {}, cfg.top);
    tops[c] = top.map(([k]) => k);
    const total = sum(sortedKeys(aff[c] ?? {}).map((k) => get(c, k)));
    outCircles.push({ dim: c, top: top.map(([item, affinity]) => ({ item, affinity })), total });
  }
  const strength = (item: string, dims: string[]) => sum(dims.map((d) => get(d, item)));
  const items = [...new Set(circles.flatMap((c) => tops[c]))].sort();
  const member = Object.fromEntries(items.map((k) => [k, circles.filter((c) => tops[c].includes(k))]));
  const rankedItems = (dims: string[]) =>
    items
      .filter((k) => dims.every((d) => tops[d].includes(k)))
      .sort((a, b) => strength(b, dims) - strength(a, dims) || cmpStr(a, b));

  const center = rankedItems(circles);
  const intersections = (cfg.intersections ?? []).map((it) => ({ id: it.id, items: rankedItems(it.dims) }));
  const near: VennReading['near'] = [];
  if (circles.length >= 3) {
    const byStrength = [...items].sort((a, b) => strength(b, circles) - strength(a, circles) || cmpStr(a, b));
    for (const k of byStrength) {
      if (member[k].length === circles.length - 1) near.push({ item: k, missing: circles.find((c) => !member[k].includes(c))! });
    }
  }
  const candidates = [...new Set(circles.flatMap((c) => Object.keys(aff[c] ?? {})))].sort();
  let best: VennReading['best'] = null;
  let bestStrength = -Infinity;
  for (const k of candidates) {
    const score = Math.min(...circles.map((c) => get(c, k)));
    if (score <= EPS) continue;
    const st = strength(k, circles);
    if (best === null || score > best.score + EPS || (Math.abs(score - best.score) <= EPS && st > bestStrength + EPS)) {
      best = { item: k, score };
      bestStrength = st;
    }
  }
  let emptiest: string | null = null;
  let low = Infinity;
  for (const c of outCircles) if (c.total < low) { low = c.total; emptiest = c.dim; }
  return { kind: 'venn', status, circles: outCircles, center, intersections, near, best, emptiest };
}

function readingSentence(ix: Index, lens: Lens, answers: Answers, status: LensStatus): SentenceReading {
  const cfg = lens.reading as SentenceReadingCfg;
  const parts: SentenceReading['parts'] = {};
  for (const part of cfg.parts) {
    const profile = scoped(ix, lens, answers, part.scope);
    const scores: Record<string, number> = {};
    const catalog = ix.dims.get(part.dims[0])!.catalog!;
    for (const d of part.dims) {
      const raw = (ix.dims.get(d)!.kind === 'affinity' ? profile.affinities : profile.selections)[d] ?? {};
      const vals = Object.values(raw);
      const top = vals.length ? Math.max(...vals) : 0;
      for (const k of sortedKeys(raw)) if (top > 0) scores[k] = (scores[k] ?? 0) + raw[k] / top;
    }
    const ranked = Object.keys(scores)
      .filter((k) => scores[k] > EPS)
      .sort((a, b) => scores[b] - scores[a] || cmpStr(a, b));
    parts[part.id] = { catalog, items: ranked.slice(0, part.take) };
  }
  return { kind: 'sentence', status, parts };
}

function readingQuadrant(ix: Index, lens: Lens, answers: Answers, status: LensStatus): QuadrantReading {
  const cfg = lens.reading as QuadrantReadingCfg;
  const aff = scoped(ix, lens, answers, cfg.scope).affinities;
  const ax = aff[cfg.x] ?? {};
  const ay = aff[cfg.y] ?? {};
  const t = cfg.threshold;
  const zone = new Map(cfg.quadrants.map((q) => [`${q.x}|${q.y}`, q.id]));
  const points: QuadrantReading['points'] = [];
  for (const k of [...new Set([...Object.keys(ax), ...Object.keys(ay)])].sort()) {
    const x = ax[k] ?? 0;
    const y = ay[k] ?? 0;
    if (x <= EPS && y <= EPS) continue;
    const q = zone.get(`${x >= t - EPS ? 'high' : 'low'}|${y >= t - EPS ? 'high' : 'low'}`)!;
    points.push({ item: k, x, y, quadrant: q });
  }
  points.sort((a, b) => b.x + b.y - (a.x + a.y) || cmpStr(a.item, b.item));
  const zones: Record<string, string[]> = {};
  for (const q of cfg.quadrants) zones[q.id] = points.filter((p) => p.quadrant === q.id).map((p) => p.item);
  return { kind: 'quadrant', status, catalog: ix.dims.get(cfg.x)!.catalog!, points, zones };
}

function readingScoreboard(ix: Index, lens: Lens, answers: Answers, status: LensStatus): ScoreboardReading {
  const cfg = lens.reading as ScoreboardReadingCfg;
  const scales = scoped(ix, lens, answers, cfg.scope).scales;
  const cell = (o: string, c: string) => cfg.pattern.replace('{option}', o).replace('{criterion}', c);
  const table: ScoreboardReading['table'] = {};
  const totals: ScoreboardReading['totals'] = {};
  for (const o of cfg.options) {
    const row: Record<string, number | null> = {};
    for (const c of cfg.criteria) {
      const k = cell(o.id, c.id);
      row[c.id] = k in scales ? scales[k] : null;
    }
    table[o.id] = row;
    const vals = Object.values(row).filter((v): v is number => v !== null);
    totals[o.id] = vals.length ? sum(vals) / vals.length : null;
  }
  const order = new Map(cfg.options.map((o, i) => [o.id, i]));
  const ranking = Object.keys(totals)
    .filter((o) => totals[o] !== null)
    .sort((a, b) => totals[b]! - totals[a]! || order.get(a)! - order.get(b)!);
  const leaders: ScoreboardReading['leaders'] = {};
  for (const c of cfg.criteria) {
    const vals = cfg.options
      .map((o) => [table[o.id][c.id], o.id] as const)
      .filter((x): x is readonly [number, string] => x[0] !== null);
    const top = vals.length ? Math.max(...vals.map(([v]) => v)) : 0;
    leaders[c.id] = vals.filter(([v]) => v >= top - EPS).map(([, o]) => o);
  }
  const complete = Object.values(table).every((row) => Object.values(row).every((v) => v !== null));
  return { kind: 'scoreboard', status, table, totals, ranking, leaders, complete };
}

const READINGS: Record<string, (ix: Index, lens: Lens, a: Answers, s: LensStatus) => Reading> = {
  radar: readingRadar,
  pillars: readingPillars,
  venn: readingVenn,
  sentence: readingSentence,
  quadrant: readingQuadrant,
  scoreboard: readingScoreboard,
};

export function computeReadings(ix: Index, answers: Answers, progress: Record<string, LensProgress>) {
  const out: Record<string, Reading> = {};
  for (const lens of ix.active) {
    out[lens.id] = READINGS[lens.reading!.kind](ix, lens, answers, progress[lens.id].status);
  }
  return out;
}

// ------------------------------------------------------------------ reglas

type FieldRef = { catalog?: string; dim?: boolean; lens?: string; option?: boolean };

function toVar(ref: FieldRef, item: string): RuleVar {
  if (ref.option) return { lens: ref.lens!, option: item };
  return ref.dim ? { dim: item } : { catalog: ref.catalog!, item };
}

function readingField(ix: Index, readings: Record<string, Reading>, ref: string): [string[], FieldRef] {
  const dot = ref.indexOf('.');
  const lensId = ref.slice(0, dot);
  const field = ref.slice(dot + 1);
  const r = readings[lensId];
  if (!r) return [[], {}];
  if (r.kind === 'venn') {
    const catalog = { catalog: ix.dims.get(r.circles[0].dim)!.catalog! };
    if (field === 'best') return [r.best ? [r.best.item] : [], catalog];
    if (field === 'center') return [[...r.center], catalog];
    if (field === 'near') return [r.near.map((x) => x.item), catalog];
  }
  if (r.kind === 'radar' && (field === 'lowest' || field === 'highest')) return [[...r[field]], { dim: true }];
  if (r.kind === 'pillars' && (field === 'strongest' || field === 'weakest')) {
    const v = r[field];
    return [v ? [v] : [], { dim: true }];
  }
  if (r.kind === 'quadrant' && field.startsWith('quadrant.')) {
    return [[...(r.zones[field.slice('quadrant.'.length)] ?? [])], { catalog: r.catalog }];
  }
  if (r.kind === 'scoreboard') {
    const opt = { lens: lensId, option: true };
    if (field === 'best' && r.ranking.length) {
      const top = r.totals[r.ranking[0]]!;
      return [r.ranking.filter((o) => Math.abs(r.totals[o]! - top) < EPS), opt];
    }
    if (field.startsWith('leaders.')) return [[...(r.leaders[field.slice('leaders.'.length)] ?? [])], opt];
  }
  if (r.kind === 'sentence' && field.startsWith('parts.')) {
    const part = r.parts[field.slice('parts.'.length)];
    if (part) return [[...part.items], { catalog: part.catalog }];
  }
  return [[], {}];
}

type Ctx = { ix: Index; profile: Profile; progress: Record<string, LensProgress>; readings: Record<string, Reading>; answers?: Answers };
type Result = [boolean, Record<string, RuleVar>];

function cond(c: Condition, ctx: Ctx): Result {
  if ('all' in c) {
    const binds: Record<string, RuleVar> = {};
    for (const x of c.all) {
      const [ok, b] = cond(x, ctx);
      if (!ok) return [false, {}];
      Object.assign(binds, b);
    }
    return [true, binds];
  }
  if ('any' in c) {
    for (const x of c.any) {
      const r = cond(x, ctx);
      if (r[0]) return r;
    }
    return [false, {}];
  }
  const aff = ctx.profile.affinities;
  if ('top_shared' in c) {
    const cfg = c.top_shared;
    const count: Record<string, number> = {};
    for (const d of cfg.dims) for (const [k] of topWithTies(aff[d] ?? {}, cfg.top)) count[k] = (count[k] ?? 0) + 1;
    const hits = Object.keys(count).sort().filter((k) => count[k] >= cfg.min);
    if (!hits.length) return [false, {}];
    const str = (k: string) => sum(cfg.dims.map((d) => aff[d]?.[k] ?? 0));
    const best = [...hits].sort((a, b) => count[b] - count[a] || str(b) - str(a) || cmpStr(a, b))[0];
    return [true, { [cfg.bind]: { catalog: ctx.ix.dims.get(cfg.dims[0])!.catalog!, item: best } }];
  }
  if ('top_missing' in c) {
    const cfg = c.top_missing;
    for (const [k] of topWithTies(aff[cfg.source] ?? {}, cfg.top)) {
      if ((aff[cfg.absent_in]?.[k] ?? 0) <= EPS && (cfg.also_in ?? []).every((d) => (aff[d]?.[k] ?? 0) > EPS)) {
        return [true, { [cfg.bind]: { catalog: ctx.ix.dims.get(cfg.source)!.catalog!, item: k } }];
      }
    }
    return [false, {}];
  }
  if ('status' in c) return [c.status.any_of.includes(ctx.progress[c.status.lens].status), {}];
  if ('spread' in c) {
    const cfg = c.spread;
    const vals = cfg.dims
      .map((d, i) => [i, d, ctx.profile.scales[d]] as const)
      .filter((x): x is readonly [number, string, number] => x[2] !== undefined);
    if (vals.length < 2) return [false, {}];
    const hi = [...vals].sort((a, b) => b[2] - a[2] || a[0] - b[0])[0];
    const lo = [...vals].sort((a, b) => a[2] - b[2] || a[0] - b[0])[0];
    const gap = hi[2] - lo[2];
    const ok = cfg.gte !== undefined ? gap >= cfg.gte - EPS : gap <= cfg.lte! + EPS;
    if (!ok) return [false, {}];
    const binds: Record<string, RuleVar> = {};
    if (cfg.bind_high) binds[cfg.bind_high] = { dim: hi[1] };
    if (cfg.bind_low) binds[cfg.bind_low] = { dim: lo[1] };
    return [true, binds];
  }
  if ('has' in c) {
    const [items, ref] = readingField(ctx.ix, ctx.readings, c.has.field);
    const item = c.has.item;
    if (!items.length || (item !== undefined && !items.includes(item))) return [false, {}];
    return [true, c.has.bind ? { [c.has.bind]: toVar(ref, item ?? items[0]) } : {}];
  }
  if ('answer' in c) {
    // La respuesta a una pregunta concreta (D89): su valor o alguna de sus opciones.
    const cfg = c.answer;
    const a = cfg.q === undefined ? undefined : ctx.answers?.[cfg.q];
    if (!a) return [false, {}];
    if (cfg.any !== undefined) return [(a.options ?? []).some((o) => cfg.any!.includes(o)), {}];
    const v = a.value;
    if (v === undefined) return [false, {}];
    if (cfg.lte !== undefined) return [v <= cfg.lte + EPS, {}];
    if (cfg.lt !== undefined) return [v < cfg.lt - EPS, {}];
    if (cfg.gte !== undefined) return [v >= cfg.gte - EPS, {}];
    return [v > cfg.gt! + EPS, {}];
  }
  if ('agree' in c) {
    const [a, ref] = readingField(ctx.ix, ctx.readings, c.agree.a);
    const [b] = readingField(ctx.ix, ctx.readings, c.agree.b);
    const common = a.filter((k) => b.includes(k));
    if (!common.length) return [false, {}];
    if (!c.agree.bind) return [true, {}];
    return [true, { [c.agree.bind]: toVar(ref, common[0]) }];
  }
  const s = ctx.profile.scales[c.score];
  if (s === undefined) return [false, {}];
  if (c.lte !== undefined) return [s <= c.lte + EPS, {}];
  if (c.lt !== undefined) return [s < c.lt - EPS, {}];
  if (c.gte !== undefined) return [s >= c.gte - EPS, {}];
  return [s > c.gt! + EPS, {}];
}

export function evaluateRules(
  ix: Index, profile: Profile, progress: Record<string, LensProgress>, readings: Record<string, Reading>, limit = 3,
  answers?: Answers,
) {
  const ctx: Ctx = { ix, profile, progress, readings, answers };
  const fired: [Content['rules'][number], Record<string, RuleVar>][] = [];
  for (const r of ix.content.rules) {
    if (!r.requires_lenses.every((l) => LIT.includes(progress[l].status))) continue;
    const [ok, binds] = cond(r.when, ctx);
    if (ok) fired.push([r, binds]);
  }
  fired.sort((a, b) => b[0].priority - a[0].priority || cmpStr(a[0].id, b[0].id));
  const pick = (kind: string): FiredRule[] =>
    fired.filter(([r]) => r.kind === kind).map(([r, vars]) => ({ id: r.id, vars })).slice(0, limit);
  return { coincidences: pick('coincidence'), tensions: pick('tension') };
}

/** Reflexiones de cada mirada del mundo que se cumplen ahora (la UI decide cuáles mostrar). */
export function evaluateModifiers(
  ix: Index, profile: Profile, progress: Record<string, LensProgress>, readings: Record<string, Reading>, limit = 2,
  answers?: Answers,
): Record<string, FiredRule[]> {
  const ctx: Ctx = { ix, profile, progress, readings, answers };
  const out: Record<string, FiredRule[]> = {};
  for (const mod of ix.content.modifiers ?? []) {
    const fired: [Content['modifiers'][number]['reflections'][number], Record<string, RuleVar>][] = [];
    for (const r of mod.reflections) {
      if (!(r.requires_lenses ?? []).every((l) => LIT.includes(progress[l].status))) continue;
      const [ok, binds] = r.when === undefined ? [true, {}] as Result : cond(r.when, ctx);
      if (ok) fired.push([r, binds]);
    }
    fired.sort((a, b) => b[0].priority - a[0].priority || cmpStr(a[0].id, b[0].id));
    out[mod.id] = fired.map(([r, vars]) => ({ id: r.id, vars })).slice(0, limit);
  }
  return out;
}

/** Ideas para probar que se cumplen ahora, de todas las ramas, por prioridad (D67). */
export function evaluateIdeas(
  ix: Index, profile: Profile, progress: Record<string, LensProgress>, readings: Record<string, Reading>,
  answers?: Answers,
): FiredRule[] {
  const ctx: Ctx = { ix, profile, progress, readings, answers };
  const fired: [Idea, Record<string, RuleVar>][] = [];
  for (const idea of ix.content.ideas ?? []) {
    if (!(idea.requires_lenses ?? []).every((l) => LIT.includes(progress[l].status))) continue;
    const [ok, binds] = idea.when === undefined ? [true, {}] as Result : cond(idea.when, ctx);
    if (ok) fired.push([idea, binds]);
  }
  fired.sort((a, b) => (b[0].priority ?? 50) - (a[0].priority ?? 50) || cmpStr(a[0].id, b[0].id));
  return fired.map(([i, vars]) => ({ id: i.id, vars }));
}

// -------------------------------------------------------------- progresión

/** Pequeños pasos cumplidos (los que tienen fecha `done`); ignora basura. */
export function stepsDone(state: Partial<PlayerState>): number {
  const steps = (state as { steps?: unknown }).steps;
  if (!Array.isArray(steps)) return 0;
  return steps.filter(
    (s) => typeof s === 'object' && s !== null && typeof (s as Step).id === 'string' && typeof (s as Step).done === 'string',
  ).length;
}

/**
 * Temas que cruzan ramas (D82): escalas de marcos distintos que miran lo mismo.
 * Cada rama da una sola voz por tema (la media de sus escalas en él). Con dos voces o más
 * se dice si coinciden (y a qué altura) o si chocan; con menos, el tema queda sin estado.
 */
export function computeThemes(ix: Index, profile: Profile): ThemeResult[] {
  const cfg = ix.content.themes;
  if (!cfg) return [];
  const th = cfg.thresholds;
  const scales = profile.scales;
  const out: ThemeResult[] = [];
  for (const theme of cfg.themes) {
    const byLens = new Map<string, { dim: string; score: number }[]>();
    for (const d of theme.dims) {
      const lens = ix.dimLens.get(d);
      if (lens === undefined || !(d in scales)) continue;
      if (!byLens.has(lens)) byLens.set(lens, []);
      byLens.get(lens)!.push({ dim: d, score: scales[d] });
    }
    const views: ThemeResult['views'] = [];
    for (const lens of ix.path) {
      const dims = byLens.get(lens.id);
      if (!dims) continue;
      let total = 0;
      for (const x of dims) total += x.score;
      views.push({ lens: lens.id, score: total / dims.length, dims });
    }
    const row: ThemeResult = { id: theme.id, views, state: null };
    if (views.length >= 2) {
      let total = 0;
      let top = views[0];
      let bottom = views[0];
      for (const v of views) {
        total += v.score;
        if (v.score > top.score + EPS) top = v;
        if (v.score < bottom.score - EPS) bottom = v;
      }
      const mean = total / views.length;
      const spread = top.score - bottom.score;
      const level = mean >= th.high - EPS ? 'high' : mean <= th.low + EPS ? 'low' : 'mid';
      row.mean = mean;
      row.spread = spread;
      row.level = level;
      row.state = spread >= th.split - EPS ? 'split' : spread <= th.agree + EPS ? `agree-${level}` : 'mixed';
      row.top = top.lens;
      row.bottom = bottom.lens;
    }
    out.push(row);
  }
  return out;
}

// ---------------------------------------------------------------- profundizar (D89)

/** Separa las respuestas de base de las dadas a profundizaciones. */
export function splitAnswers(ix: Index, answers: Answers): [Answers, Answers] {
  const base: Answers = {};
  const deep: Answers = {};
  for (const [q, a] of Object.entries(answers)) (ix.questions.get(q)!.follow ? deep : base)[q] = a;
  return [base, deep];
}

/**
 * Profundizaciones que te tocan y las respuestas que cuentan (las de base más las suyas).
 * El perfil con el que se decide es siempre el de las respuestas de base, para que contestar
 * una profundización no pueda cambiar ese perfil y, con él, encender o apagar otras. Una
 * profundización sí puede colgar de otra (D90): le toca si su madre te toca, está respondida y
 * se cumple su condición sobre esa respuesta. Se resuelve por niveles, hasta tres.
 * Orden: prioridad; a igual prioridad, primero la que cuelga de la respuesta más alejada del
 * centro de su escala; luego el id.
 */
export function firedFollowups(
  ix: Index, base: Answers, deep: Answers, profile: Profile, progress: Record<string, LensProgress>, readings: Record<string, Reading>,
): [FiredRule[], Answers] {
  const known: Answers = { ...base };
  const ctx: Ctx = { ix, profile, progress, readings, answers: known };
  const out: { q: Question; binds: Record<string, RuleVar>; edge: number }[] = [];
  const seen = new Set<string>();
  for (let depth = 0; depth < 4; depth++) {
    const level: typeof out = [];
    for (const q of ix.follow) {
      const f = q.follow!;
      if (seen.has(q.id) || !f.after.every((p) => p in known)) continue;
      const [ok, binds] = cond(f.when, ctx);
      if (!ok) continue;
      let edge = 0;
      if (f.after.length === 1) {
        const p = ix.questions.get(f.after[0])!;
        const v = known[p.id].value;
        if (v !== undefined) edge = Math.abs(v - (p.min + p.max) / 2) / (p.max - p.min);
      }
      level.push({ q, binds, edge });
    }
    if (!level.length) break;
    for (const { q } of level) {
      seen.add(q.id);
      if (q.id in deep) known[q.id] = deep[q.id];
    }
    out.push(...level);
  }
  out.sort((a, b) => (b.q.follow!.priority ?? 50) - (a.q.follow!.priority ?? 50) || b.edge - a.edge || cmpStr(a.q.id, b.q.id));
  return [out.map(({ q, binds }) => ({ id: q.id, vars: binds })), known];
}

/** Estado de cada profundización que te toca y, si está respondida, qué reflejo le corresponde. */
export function describeFollowups(
  ix: Index, fired: FiredRule[], answers: Answers, skipped: Set<string>,
  profile: Profile, progress: Record<string, LensProgress>, readings: Record<string, Reading>,
): FollowupState[] {
  const ctx: Ctx = { ix, profile, progress, readings, answers };
  return fired.map((f) => {
    const q = ix.questions.get(f.id)!;
    let reflect: number | null = null;
    if (f.id in answers) {
      const list = q.follow!.reflect ?? [];
      for (let i = 0; i < list.length; i++) {
        if (list[i].when === undefined || cond(list[i].when!, ctx)[0]) {
          reflect = i;
          break;
        }
      }
    }
    return { id: f.id, vars: f.vars, node: q.node, answered: f.id in answers, skipped: skipped.has(f.id), reflect };
  });
}

/** Eslabones desde el banco: 0 para una pregunta de base, 1 para la primera profundización… */
function followDepth(ix: Index, qid: string): number {
  const f = ix.questions.get(qid)?.follow;
  return f ? 1 + Math.max(...f.after.map((p) => followDepth(ix, p))) : 0;
}

/** ¿Cuelga esta profundización, directa o indirectamente, de alguna de las ya preguntadas? */
function descends(ix: Index, qid: string, asked: Set<string>): boolean {
  const stack = [...(ix.questions.get(qid)?.follow?.after ?? [])];
  while (stack.length) {
    const p = stack.pop()!;
    if (asked.has(p)) return true;
    const f = ix.questions.get(p)?.follow;
    if (f) stack.push(...f.after);
  }
  return false;
}

/**
 * Las que se preguntan al acabar un nodo: sin responder ni saltar. La primera tanda, hasta
 * `max_per_node`. Después solo sigue el hilo de lo que se acaba de preguntar (D92): de una en
 * una, primero la más honda, hasta `max_total` en el nodo. Así un hilo llega al plan antes de
 * que se abran otros; lo demás espera en la rama.
 */
export function pendingFollowups(ix: Index, followups: FollowupState[], nodeId: string, asked: string[] = []): string[] {
  const cfg = ix.content.followups;
  const waiting = followups.filter((f) => f.node === nodeId && !f.answered && !f.skipped).map((f) => f.id);
  if (!asked.length) return waiting.slice(0, cfg?.max_per_node ?? 2);
  if (asked.length >= (cfg?.max_total ?? 3)) return [];
  const done = new Set(asked);
  const mine = waiting.filter((q) => descends(ix, q, done));
  if (!mine.length) return [];
  const deepest = Math.max(...mine.map((q) => followDepth(ix, q)));
  return [mine.find((q) => followDepth(ix, q) === deepest)!];
}

/**
 * Importancia frente a satisfacción, donde se han preguntado las dos. `priority`: te importa
 * mucho y hoy lo tienes bajo. `parked`: bajo, pero te importa poco. No se multiplican ni se
 * suman: la importancia solo ordena por dónde empezar.
 */
export function computeGaps(ix: Index, profile: Profile): Gap[] {
  const cfg = ix.content.followups?.importance;
  if (!cfg) return [];
  const scales = profile.scales;
  const out: Gap[] = [];
  for (const [dim, imp] of Object.entries(cfg.pairs)) {
    if (!(dim in scales) || !(imp in scales)) continue;
    const s = scales[dim];
    const i = scales[imp];
    const low = s <= cfg.satisfied + EPS;
    const state = low && i >= cfg.high - EPS ? 'priority' : low && i <= cfg.low + EPS ? 'parked' : 'open';
    const conf = cfg.confidence?.[dim];
    out.push({ dim, score: s, importance: i, gap: i - s, state, confidence: conf !== undefined && conf in scales ? scales[conf] : null });
  }
  out.sort((a, b) => b.gap - a.gap || cmpStr(a.dim, b.dim));
  return out;
}

/**
 * Red de cuidado (D90): ¿vienen bajas a la vez varias de las señales declaradas? No es un
 * diagnóstico ni una nota: solo decide si se enseña un recordatorio de que hablarlo con
 * alguien ayuda más que un mapa.
 */
export function needsCare(ix: Index, profile: Profile): boolean {
  const cfg = ix.content.followups?.care;
  if (!cfg) return false;
  const ctx: Ctx = { ix, profile, progress: {}, readings: {} };
  let low = 0;
  for (const s of cfg.signals) if (cond(s, ctx)[0]) low += 1;
  return low >= cfg.min;
}

/** Preguntas pequeñas (Kaizen) que nacen de lecturas ya provisionales o completas. */
export function evaluatePrompts(ix: Index, readings: Record<string, Reading>): FiredRule[] {
  const out: FiredRule[] = [];
  for (const p of ix.content.steps?.prompts ?? []) {
    const r = readings[p.source.split('.', 1)[0]];
    if (!r || (r.status !== 'provisional' && r.status !== 'complete')) continue;
    const [items, ref] = readingField(ix, readings, p.source);
    if (items.length) out.push({ id: p.id, vars: { x: toVar(ref, items[0]) } });
  }
  return out;
}

export function computeProgression(
  ix: Index, state: Partial<PlayerState>, answers: Answers,
  nodes: Record<string, NodeState>, progress: Record<string, LensProgress>,
  rules: { coincidences: FiredRule[]; tensions: FiredRule[] },
): ProgressionResult {
  const p = ix.content.progression;
  const notes = Object.entries(state.notes ?? {}).filter(
    ([q, t]) => ix.questions.has(q) && typeof t === 'string' && t.trim() !== '',
  ).length;
  const lit = Object.keys(nodes).filter((n) => nodes[n].lit);
  const complete = ix.active.filter((l) => progress[l.id].status === 'complete').map((l) => l.id);
  const metrics: Record<string, number> = {
    nodes_lit: lit.length,
    bridge_nodes_lit: lit.filter((n) => ix.nodes.get(n)!.bridge).length,
    notes,
    lenses_complete: complete.length,
    active_lenses_remaining: ix.active.length - complete.length,
    sources_opened: new Set(state.sourcesOpened ?? []).size,
    coincidences: rules.coincidences.length,
    snapshots: Array.isArray(state.snapshots) ? state.snapshots.length : 0,
    steps_done: stepsDone(state),
  };
  const x = p.xp;
  const xp = x.answer * Object.keys(answers).length + x.nuance * notes + x.node_complete * lit.length
    + x.branch_complete * complete.length + (x.step ?? 0) * metrics.steps_done;
  const reached = p.levels.filter((lv) => xp >= lv.xp);
  const level = reached[reached.length - 1];
  const following = p.levels.find((lv) => lv.xp > xp) ?? null;
  const ok = (cmp: { gte?: number; lte?: number }, v: number) =>
    (cmp.gte === undefined || v >= cmp.gte) && (cmp.lte === undefined || v <= cmp.lte);
  const achievements = p.achievements
    .filter((a) => Object.entries(a.when).every(([k, c]) => ok(c, metrics[k])))
    .map((a) => a.id);
  return {
    xp,
    level: level.id,
    next_level: following?.id ?? null,
    next_level_xp: following?.xp ?? null,
    metrics,
    achievements,
  };
}

// ------------------------------------------------------------ todo junto

export function derive(content: Content, state: Partial<PlayerState>): Derived {
  const ix = indexOf(content);
  // Dos pasadas (D89): con las respuestas de base se decide qué profundizaciones te tocan;
  // solo las respuestas a esas cuentan después, junto con las de base.
  const [base, deep] = splitAnswers(ix, normalizeAnswers(ix, state));
  let fired: FiredRule[] = [];
  let answers: Answers = base;
  if (ix.follow.length) {
    const bProgress = computeProgress(ix, computeEvidence(ix, base));
    [fired, answers] = firedFollowups(ix, base, deep, computeProfile(ix, base), bProgress, computeReadings(ix, base, bProgress));
  }
  const skipped = normalizeSkipped(ix, state, answers);
  const profile = computeProfile(ix, answers);
  const evidence = computeEvidence(ix, answers);
  const progress = computeProgress(ix, evidence);
  const nodes = nodeStates(ix, answers, skipped);
  const readings = computeReadings(ix, answers, progress);
  const rules = evaluateRules(ix, profile, progress, readings, 3, answers);
  return {
    profile,
    evidence,
    progress,
    nodes,
    readings,
    rules,
    modifiers: evaluateModifiers(ix, profile, progress, readings, 2, answers),
    progression: computeProgression(ix, state, answers, nodes, progress, rules),
    prompts: evaluatePrompts(ix, readings),
    ideas: evaluateIdeas(ix, profile, progress, readings, answers),
    themes: computeThemes(ix, profile),
    followups: describeFollowups(ix, fired, answers, skipped, profile, progress, readings),
    gaps: computeGaps(ix, profile),
    care: needsCare(ix, profile),
    next: nextNode(ix, state),
  };
}
