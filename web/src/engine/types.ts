// Tipos del contenido compilado (web/public/content.json) y del estado del jugador.
// Reflejan tools/estrella/compile.py; si cambias uno, cambia el otro.

export type Lang = 'es' | 'en';
export type Text = Record<Lang, string>;

export interface CatalogItem { id: string; name: Text; phrase?: Text }
export interface Catalog { id: string; name: Text; items: CatalogItem[] }

export type DimKind = 'scale' | 'affinity' | 'selection';
export interface Dimension { id: string; kind: DimKind; name: Text; description?: Text; catalog?: string }

export interface Group { id: string; order: number; name: Text; description?: Text }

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
}

export interface Thresholds { provisional: number; min_dim: number; complete: number }

export interface RadarReadingCfg {
  kind: 'radar';
  scope: 'global' | 'lens';
  axes: string[];
  highlights: { lowest: number; highest: number };
  labels: { lowest: Text; highest: Text; balance: Text };
  balance?: { min_answered: number; bands: { max: number; text: Text }[] };
}
export type ReadingCfg = RadarReadingCfg;

export interface Credits {
  authors: string[];
  origin?: Text;
  work: Text;
  year: number;
  summary: Text;
  notice?: Text;
  links: { label: string; url: string }[];
}

export interface Lens {
  id: string;
  status: 'active' | 'sealed';
  group: string;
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
  | { score: string; lte?: number; lt?: number; gte?: number; gt?: number };

export interface Rule {
  id: string;
  kind: 'coincidence' | 'tension';
  priority: number;
  requires_lenses: string[];
  when: Condition;
  text: Text;
}

export interface Achievement { id: string; when: Record<string, { gte?: number; lte?: number }>; name: Text; description: Text }
export interface Progression {
  xp: { answer: number; nuance: number; node_complete: number; branch_complete: number };
  levels: { id: string; xp: number; name: Text }[];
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
  progression: Progression;
  ui: Record<string, Text>;
}

// ----------------------------------------------------------------- estado

export type Style = 'explorador' | 'equilibrado' | 'cronista';

export interface Answer { value?: number; options?: string[]; at: string }
export type Draft = { value?: number; options?: string[] };

export interface PlayerState {
  schemaVersion: 1;
  contentVersion: string;
  createdAt: string;
  settings: { lang: Lang; style: Style };
  seed: number;
  answers: Record<string, Answer>;
  skipped: string[];
  notes: Record<string, string>;
  sourcesOpened: string[];
  seenAchievements: string[];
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
export type Reading = RadarReading;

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
  rules: { coincidences: string[]; tensions: string[] };
  progression: ProgressionResult;
  next: string | null;
}
