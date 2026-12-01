// Motor de Estrella Polar: funciones puras (contenido, estado) -> resultado.
// Es el espejo de tools/estrella/engine.py: los fixtures de /fixtures exigen
// que ambos den exactamente lo mismo. Si tocas uno, toca el otro.

import type {
  Answer, Condition, Content, Derived, Lens, LensProgress, LensStatus, Node, NodeState,
  PillarsReading, PillarsReadingCfg, PlayerState, Profile, ProgressionResult, Question,
  RadarReading, RadarReadingCfg, Reading, Scope, SentenceReading, SentenceReadingCfg,
  VennReading, VennReadingCfg,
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

  constructor(readonly content: Content) {
    this.dims = new Map(content.dimensions.map((d) => [d.id, d]));
    this.questions = new Map(content.questions.map((q) => [q.id, q]));
    this.lenses = new Map(content.lenses.map((l) => [l.id, l]));
    this.active = content.lenses.filter((l) => l.status === 'active');
    this.nodes = new Map(content.lenses.flatMap((l) => l.nodes.map((n) => [n.id, n] as const)));
    this.nodeOrder = this.active.flatMap((l) => l.nodes.map((n) => n.id));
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

export function nextNode(ix: Index, state: Partial<PlayerState>, lensId?: string): string | null {
  const answers = normalizeAnswers(ix, state);
  const skipped = normalizeSkipped(ix, state, answers);

  const gather = (skipAware: boolean): [Node, string[]][] => {
    const found: [Node, string[]][] = [];
    for (const lens of ix.active) {
      if (lensId !== undefined && lens.id !== lensId) continue;
      for (const n of lens.nodes) {
        const pending = n.questions.filter((q) => !(q in answers) && (!skipAware || !skipped.has(q)));
        if (pending.length) found.push([n, pending]);
      }
    }
    return found;
  };

  let candidates = gather(true);
  if (!candidates.length) candidates = gather(false);
  if (!candidates.length) return null;
  if (lensId !== undefined) return candidates[0][0].id;

  const evidence = computeEvidence(ix, answers);
  const base = computeProgress(ix, evidence);
  const states = nodeStates(ix, answers, skipped);
  const lit = Object.entries(states)
    .filter(([, s]) => s.lit)
    .map(([nid, s]) => [s.lit_at, nid] as const)
    .sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0));
  const recent = lit.slice(-2).map(([, nid]) => ix.nodes.get(nid)!.lens);
  const tiredLens = recent.length === 2 && recent[0] === recent[1] ? recent[0] : null;

  const scored: [number, string][] = [];
  for (const [node, pending] of candidates) {
    const ev = { ...evidence };
    for (const qid of pending) {
      const q = ix.questions.get(qid)!;
      for (const d of q.dims) ev[d] = (ev[d] ?? 0) + q.evidence;
    }
    let score = 0;
    for (const lens of ix.active) {
      const before = base[lens.id];
      const after = lensProgress(lens, ev);
      score += after.progress - before.progress;
      if (!LIT.includes(before.status) && LIT.includes(after.status)) score += 0.5;
      if (before.status !== 'complete' && after.status === 'complete') score += 1.0;
    }
    if (node.lens === tiredLens) score *= 0.5;
    scored.push([score, node.id]);
  }

  const best = Math.max(...scored.map(([s]) => s));
  const tied = scored.filter(([s]) => Math.abs(s - best) <= EPS).map(([, id]) => id);
  if (tied.length === 1) return tied[0];
  const pick = Math.floor(mulberry32((state.seed ?? 0) + Object.keys(answers).length) * tied.length);
  return tied[pick];
}

// ---------------------------------------------------------------- lecturas

function scoped(ix: Index, lens: Lens, answers: Answers, scope: Scope): Profile {
  const only = scope === 'lens' ? new Set(lens.nodes.flatMap((n) => n.questions)) : undefined;
  return computeProfile(ix, answers, only);
}

const cmpStr = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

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
    const entries = Object.entries(aff[c] ?? {}).filter(([, v]) => v > 0);
    entries.sort((a, b) => b[1] - a[1] || cmpStr(a[0], b[0]));
    const top = entries.slice(0, cfg.top);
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
  for (const k of candidates) {
    const score = Math.min(...circles.map((c) => get(c, k)));
    if (score > EPS && (best === null || score > best.score + EPS)) best = { item: k, score };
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

const READINGS: Record<string, (ix: Index, lens: Lens, a: Answers, s: LensStatus) => Reading> = {
  radar: readingRadar,
  pillars: readingPillars,
  venn: readingVenn,
  sentence: readingSentence,
};

export function computeReadings(ix: Index, answers: Answers, progress: Record<string, LensProgress>) {
  const out: Record<string, Reading> = {};
  for (const lens of ix.active) {
    out[lens.id] = READINGS[lens.reading!.kind](ix, lens, answers, progress[lens.id].status);
  }
  return out;
}

// ------------------------------------------------------------------ reglas

function holds(cond: Condition, scales: Record<string, number>): boolean {
  if ('all' in cond) return cond.all.every((c) => holds(c, scales));
  if ('any' in cond) return cond.any.some((c) => holds(c, scales));
  const s = scales[cond.score];
  if (s === undefined) return false;
  if (cond.lte !== undefined) return s <= cond.lte + EPS;
  if (cond.lt !== undefined) return s < cond.lt - EPS;
  if (cond.gte !== undefined) return s >= cond.gte - EPS;
  return s > cond.gt! + EPS;
}

export function evaluateRules(ix: Index, profile: Profile, progress: Record<string, LensProgress>, limit = 3) {
  const fired = ix.content.rules
    .filter((r) => r.requires_lenses.every((l) => LIT.includes(progress[l].status)) && holds(r.when, profile.scales))
    .sort((a, b) => b.priority - a.priority || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return {
    coincidences: fired.filter((r) => r.kind === 'coincidence').map((r) => r.id).slice(0, limit),
    tensions: fired.filter((r) => r.kind === 'tension').map((r) => r.id).slice(0, limit),
  };
}

// -------------------------------------------------------------- progresión

export function computeProgression(
  ix: Index, state: Partial<PlayerState>, answers: Answers,
  nodes: Record<string, NodeState>, progress: Record<string, LensProgress>,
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
  };
  const x = p.xp;
  const xp = x.answer * Object.keys(answers).length + x.nuance * notes + x.node_complete * lit.length
    + x.branch_complete * complete.length;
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
  const answers = normalizeAnswers(ix, state);
  const skipped = normalizeSkipped(ix, state, answers);
  const profile = computeProfile(ix, answers);
  const evidence = computeEvidence(ix, answers);
  const progress = computeProgress(ix, evidence);
  const nodes = nodeStates(ix, answers, skipped);
  return {
    profile,
    evidence,
    progress,
    nodes,
    readings: computeReadings(ix, answers, progress),
    rules: evaluateRules(ix, profile, progress),
    progression: computeProgression(ix, state, answers, nodes, progress),
    next: nextNode(ix, state),
  };
}
