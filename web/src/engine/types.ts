// Tipos del contenido compilado (web/public/content.json) y del estado del jugador.
// Reflejan tools/estrella/compile.py; si cambias uno, cambia el otro.

export type Lang = 'es' | 'en';
/** El español es obligatorio; el inglés es opcional (D16). */
export type Text = { es: string; en?: string };

export interface CatalogItem { id: string; name: Text; phrase?: Text; short?: Text }
export interface Catalog { id: string; name: Text; items: CatalogItem[] }

export type DimKind = 'scale' | 'affinity' | 'selection';
export interface Dimension { id: string; kind: DimKind; name: Text; description?: Text; catalog?: string }

export interface Group { id: string; order: number; name: Text; description?: Text; glyph?: string; invite?: Text; color?: string; biome?: Biome; guide?: Text; propose?: Text }
export type Biome = 'bosque' | 'lagos' | 'cristales' | 'senales' | 'flores';

export interface ScaleEffect { dim: string; weight: number; value?: number }
export interface CatalogEffect { dim: string; item: string; weight: number }
export type Effect = ScaleEffect | CatalogEffect;

export interface Option { id: string; text: Text; effects: Effect[] }

export type Format = 'slider' | 'chips' | 'dilemma' | 'rank';
export interface Question {
  id: string;
  node: string;
  format: Format;
  text: Text;
  evidence: number;
  min: number;
  max: number;
  labels?: { min: Text; max: Text };
  effects: ScaleEffect[];
  pick?: number;
  exact: boolean;
  options: Option[];
  dims: string[];
  /** Solo en las profundizaciones (D89): de qué cuelga, cuándo toca, por qué se pregunta y qué devuelve. */
  follow?: Follow;
}

export type FollowKind =
  | 'importancia' | 'confianza' | 'freno' | 'apoyo' | 'cuidar' | 'palanca' | 'excepcion' | 'escalera' | 'motivo' | 'contraste' | 'prueba' | 'discrepancia'
  | 'plan' | 'coherencia' | 'practica' | 'huella';
export interface Follow {
  kind: FollowKind;
  after: string[];
  when: Condition;
  priority?: number;
  why: Text;
  reflect: { when?: Condition; text: Text }[];
}

export interface Node {
  id: string;
  name: Text;
  lore?: Text;
  lens: string;
  questions: string[];
  evidence: Record<string, number>;
  lenses: string[];
  bridge: boolean;
  /** Profundizaciones que cuelgan de este nodo (D89). */
  followups?: string[];
}

export interface Thresholds { provisional: number; min_dim: number; complete: number }

export type Scope = 'global' | 'lens';

export interface RadarReadingCfg {
  kind: 'radar';
  scope: Scope;
  axes: string[];
  highlights: { lowest: number; highest: number };
  labels: { lowest: Text; highest: Text; balance?: Text };
  balance?: { min_answered: number; bands: { max: number; text: Text }[] };
  explanations: Record<string, Text>;
}

export interface PillarsReadingCfg {
  kind: 'pillars';
  scope: Scope;
  pillars: string[];
  labels: { strongest: Text; weakest: Text };
  reflections: Record<string, Text>;
}

export interface VennReadingCfg {
  kind: 'venn';
  scope: Scope;
  circles: string[];
  top: number;
  intersections: { id: string; dims: string[]; name: Text; description?: Text }[];
  circle_names?: Record<string, Text>;
  circle_phrases?: Record<string, { has: Text; lacks: Text }>;
  labels: { center?: Text; intersections?: Text; near?: Text; best?: Text; emptiest: Text };
}

export interface SentenceReadingCfg {
  kind: 'sentence';
  parts: { id: string; dims: string[]; take: number; scope: Scope; name: Text }[];
  template: Text;
}

export interface QuadrantReadingCfg {
  kind: 'quadrant';
  scope: Scope;
  x: string;
  y: string;
  threshold: number;
  quadrants: { id: string; x: 'high' | 'low'; y: 'high' | 'low'; name: Text; description?: Text }[];
  axis_labels: { x?: Text; y?: Text };
}

export interface ScoreboardReadingCfg {
  kind: 'scoreboard';
  scope: Scope;
  pattern: string;
  options: { id: string; name: Text; description?: Text }[];
  criteria: { id: string; name: Text; description?: Text }[];
  labels: { best?: Text; total?: Text; next?: Text };
}

export type ReadingCfg =
  | RadarReadingCfg | PillarsReadingCfg | VennReadingCfg | SentenceReadingCfg | QuadrantReadingCfg | ScoreboardReadingCfg;

export interface Credits {
  authors: string[];
  origin?: Text;
  work: Text;
  year?: number;
  summary: Text;
  notice?: Text;
  links: { label: string; url: string }[];
}

export interface Lens {
  id: string;
  status: 'active' | 'sealed';
  group: string;
  /** Nodos en orden: el viaje solo propone el primero pendiente. */
  sequential?: boolean;
  /** Icono propio del árbol (ui/icons.ts); si falta, se usa la inicial. */
  icon?: string;
  order: number;
  name: Text;
  byline: Text;
  tagline: Text;
  dimensions: Record<string, { need: number }>;
  thresholds: Thresholds;
  nodes: Node[];
  reading?: ReadingCfg;
  planned_reading?: string;
  credits: Credits;
}

export type Condition =
  | { all: Condition[] }
  | { any: Condition[] }
  | { top_shared: { dims: string[]; min: number; top: number; bind: string } }
  | { top_missing: { source: string; absent_in: string; top: number; also_in?: string[]; bind: string } }
  | { status: { lens: string; any_of: LensStatus[] } }
  | { agree: { a: string; b: string; bind?: string } }
  | { spread: { dims: string[]; gte?: number; lte?: number; bind_high?: string; bind_low?: string } }
  | { has: { field: string; item?: string; bind?: string } }
  | { answer: { q?: string; lte?: number; lt?: number; gte?: number; gt?: number; any?: string[] } }
  | { score: string; lte?: number; lt?: number; gte?: number; gt?: number };

/** Variable ligada por una regla: un elemento de catálogo o una dimensión. */
export type RuleVar = { catalog: string; item: string } | { dim: string } | { lens: string; option: string };
export interface FiredRule { id: string; vars: Record<string, RuleVar> }

export interface Rule {
  id: string;
  kind: 'coincidence' | 'tension';
  priority: number;
  requires_lenses: string[];
  when: Condition;
  text: Text;
  /** Qué puedes probar a partir de este hallazgo (D68). */
  propose?: { effort: Effort; title: Text; text: Text };
}

export interface Reflection { id: string; priority: number; requires_lenses: string[]; when?: Condition; text: Text }
export interface Modifier {
  id: string;
  order: number;
  name: Text;
  byline: Text;
  tagline: Text;
  credits: Credits;
  reflections: Reflection[];
}

/** Temas que cruzan ramas (D82): escalas de marcos distintos que miran lo mismo. */
export interface ThemesCfg {
  thresholds: { high: number; low: number; agree: number; split: number };
  themes: { id: string; name: Text; description?: Text | null; dims: string[] }[];
}

/** Pequeños pasos (Kaizen): no es una rama; sus preguntas nacen de las lecturas. */
export interface StepsCfg {
  id: string;
  name: Text;
  byline: Text;
  tagline: Text;
  credits: Credits;
  max_active: number;
  prompts: { id: string; source: string; text: Text }[];
}

/** Idea para probar (D67): invitación concreta ligada a una rama y, a veces, a un nodo. */
export type Effort = 'minutos' | 'rato' | 'semana';
export interface Idea {
  id: string;
  lens: string;
  priority?: number;
  node?: string;
  requires_lenses?: string[];
  when?: Condition;
  effort: Effort;
  title: Text;
  text: Text;
  /** Práctica o lectura verificada en la que se apoya (D69). */
  source?: { label: string; url: string };
}
export interface Exercise {
  id: string;
  lens: string;
  effort: Effort;
  title: Text;
  intro: Text;
  steps: { id: string; prompt: Text; hint?: Text }[];
  outro?: Text;
  source?: { label: string; url: string };
}

export interface Achievement { id: string; when: Record<string, { gte?: number; lte?: number }>; name: Text; description: Text; icon?: string }
export interface Progression {
  xp: { answer: number; nuance: number; node_complete: number; branch_complete: number; step: number };
  levels: { id: string; xp: number; name: Text; gear?: string }[];
  achievements: Achievement[];
}

export interface Content {
  version: string;
  default_lang: Lang;
  langs: Lang[];
  catalogs: Record<string, Catalog>;
  dimensions: Dimension[];
  groups: Group[];
  lenses: Lens[];
  questions: Question[];
  rules: Rule[];
  modifiers: Modifier[];
  steps: StepsCfg;
  ideas?: Idea[];
  exercises?: Exercise[];
  themes?: ThemesCfg;
  /** Profundizaciones (D89): cuántas por nodo y los pares importancia-satisfacción. */
  followups?: {
    max_per_node: number;
    max_total?: number;
    importance?: { high: number; low: number; satisfied: number; pairs: Record<string, string>; confidence?: Record<string, string> };
    care?: { min: number; signals: Condition[] };
  };
  progression: Progression;
  ui: Record<string, Text>;
}

// ----------------------------------------------------------------- estado

export type Style = 'explorador' | 'equilibrado' | 'cronista';

export interface Answer { value?: number; options?: string[]; at: string }
export type Draft = { value?: number; options?: string[] };

/** Instantánea de las respuestas en un momento, para comparar con el presente. */
export interface Snapshot { id: string; at: string; label?: string; answers: Record<string, Answer> }
/** Un pequeño paso: `done` es la fecha en que se cumplió. */
export interface Step { id: string; text: string; prompt?: string; created: string; done?: string }

export interface PlayerState {
  schemaVersion: 3;
  contentVersion: string;
  createdAt: string;
  /** `modifiers`: miradas del mundo activadas (solo UI; no cambian los cálculos). */
  /** `focus`: constelación elegida como rumbo (prioridad en «Tu plan» y atajo en el árbol; no cambia el viaje, D76). */
  /** `sound`: efectos de sonido (opcional, apagado si falta; solo interfaz). */
  /** `gear`: accesorios que lleva el búho (opcional; si falta, todos los ganados). */
  /** `adapt`: false apaga la adaptación a tu forma de jugar (opcional; encendida si falta, D88). */
  /** `hints`: sugerencias del búho que ya has rechazado, para no repetirlas (opcional, D88). */
  settings: { lang: Lang; style: Style; modifiers?: string[]; focus?: string; sound?: boolean; gear?: string[]; motion?: 'on' | 'off'; adapt?: false; hints?: string[]; deep?: 'later' };
  seed: number;
  answers: Record<string, Answer>;
  skipped: string[];
  notes: Record<string, string>;
  sourcesOpened: string[];
  seenAchievements: string[];
  snapshots: Snapshot[];
  steps: Step[];
}

// ------------------------------------------------------------- resultados

export type LensStatus = 'sealed' | 'open' | 'provisional' | 'complete';

export interface Profile {
  scales: Record<string, number>;
  affinities: Record<string, Record<string, number>>;
  selections: Record<string, Record<string, number>>;
}

export interface LensProgress { progress: number; dims: Record<string, number>; status: LensStatus }

export interface NodeState { answered: number; skipped: number; total: number; lit: boolean; lit_at: string }

export interface RadarReading {
  kind: 'radar';
  status: LensStatus;
  values: { dim: string; score: number | null }[];
  lowest: string[];
  highest: string[];
  balance: { sd: number; band: number } | null;
}

export interface PillarsReading {
  kind: 'pillars';
  status: LensStatus;
  values: { dim: string; score: number | null }[];
  strongest: string | null;
  weakest: string | null;
}

export interface VennReading {
  kind: 'venn';
  status: LensStatus;
  circles: { dim: string; top: { item: string; affinity: number }[]; total: number }[];
  center: string[];
  intersections: { id: string; items: string[] }[];
  near: { item: string; missing: string }[];
  best: { item: string; score: number } | null;
  emptiest: string | null;
}

export interface SentenceReading {
  kind: 'sentence';
  status: LensStatus;
  parts: Record<string, { catalog: string; items: string[] }>;
}

export interface QuadrantReading {
  kind: 'quadrant';
  status: LensStatus;
  catalog: string;
  points: { item: string; x: number; y: number; quadrant: string }[];
  zones: Record<string, string[]>;
}

export interface ScoreboardReading {
  kind: 'scoreboard';
  status: LensStatus;
  table: Record<string, Record<string, number | null>>;
  totals: Record<string, number | null>;
  ranking: string[];
  leaders: Record<string, string[]>;
  complete: boolean;
}

export type Reading = RadarReading | PillarsReading | VennReading | SentenceReading | QuadrantReading | ScoreboardReading;

export type ThemeState = 'agree-high' | 'agree-mid' | 'agree-low' | 'mixed' | 'split';

/** Un tema visto desde cada rama: una voz por rama (la media de sus escalas en el tema). */
export interface ThemeResult {
  id: string;
  views: { lens: string; score: number; dims: { dim: string; score: number }[] }[];
  state: ThemeState | null;
  mean?: number;
  spread?: number;
  level?: 'high' | 'mid' | 'low';
  top?: string;
  bottom?: string;
}

/** Una profundización que te toca: su estado y, si está respondida, qué reflejo le corresponde. */
export interface FollowupState { id: string; vars: Record<string, RuleVar>; node: string; answered: boolean; skipped: boolean; reflect: number | null }

/** Importancia frente a satisfacción en una escala donde se han preguntado las dos. */
export interface Gap { dim: string; score: number; importance: number; gap: number; state: 'priority' | 'parked' | 'open'; confidence: number | null }

export interface ProgressionResult {
  xp: number;
  level: string;
  next_level: string | null;
  next_level_xp: number | null;
  metrics: Record<string, number>;
  achievements: string[];
}

export interface Derived {
  profile: Profile;
  evidence: Record<string, number>;
  progress: Record<string, LensProgress>;
  nodes: Record<string, NodeState>;
  readings: Record<string, Reading>;
  rules: { coincidences: FiredRule[]; tensions: FiredRule[] };
  modifiers: Record<string, FiredRule[]>;
  progression: ProgressionResult;
  prompts: FiredRule[];
  ideas: FiredRule[];
  themes: ThemeResult[];
  followups: FollowupState[];
  gaps: Gap[];
  /** Red de cuidado (D90): varias señales bajas a la vez. No es un diagnóstico. */
  care: boolean;
  next: string | null;
}
