// Persistencia del estado en localStorage, con migraciones y exportar/importar.
// El estado guarda solo lo que hizo el jugador; todo lo demás se deriva.

import type { Lang, PlayerState, Snapshot, Step, Style } from '../engine/types';

export const STORAGE_KEY = 'estrella-polar:v1';
export const SCHEMA_VERSION = 3;
export const MAX_SNAPSHOTS = 24;
/** Límite de la bitácora de pequeños pasos (cumplidos y en marcha). */
export const MAX_STEPS = 200;

const STYLES: Style[] = ['explorador', 'equilibrado', 'cronista'];
const LANGS: Lang[] = ['es', 'en'];

export function newState(lang: Lang, style: Style, contentVersion: string, seed?: number, focus?: string): PlayerState {
  return {
    schemaVersion: 3,
    contentVersion,
    createdAt: new Date().toISOString(),
    settings: { lang, style, modifiers: [], ...(focus ? { focus } : {}) },
    seed: seed ?? randomSeed(),
    answers: {},
    skipped: [],
    notes: {},
    sourcesOpened: [],
    seenAchievements: [],
    snapshots: [],
    steps: [],
  };
}

export function randomSeed(): number {
  const buf = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buf);
  return buf[0] % 2147483647;
}

/** Migraciones por versión de esquema: MIGRATIONS[n] lleva de n a n + 1. */
export const MIGRATIONS: Record<number, (s: Record<string, unknown>) => Record<string, unknown>> = {
  // v1 -> v2: aparecen las instantáneas de «Tu evolución».
  1: (s) => ({ ...s, schemaVersion: 2, snapshots: [] }),
  // v2 -> v3: aparecen los pequeños pasos (Kaizen).
  2: (s) => ({ ...s, schemaVersion: 3, steps: [] }),
};

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/**
 * Convierte cualquier cosa leída (localStorage o fichero importado) en un estado
 * válido, o lanza un error legible. Nunca devuelve un estado a medias.
 */
export function parseState(raw: unknown): PlayerState {
  if (!isObj(raw)) throw new Error('not-an-object');
  let s = { ...raw };
  let v = typeof s.schemaVersion === 'number' ? s.schemaVersion : NaN;
  if (!Number.isInteger(v) || v < 1) throw new Error('bad-schema');
  if (v > SCHEMA_VERSION) throw new Error('newer-schema');
  while (v < SCHEMA_VERSION) {
    s = MIGRATIONS[v](s);
    v += 1;
  }
  const settings = isObj(s.settings) ? s.settings : {};
  const answers = isObj(s.answers) ? s.answers : {};
  const notes = isObj(s.notes) ? s.notes : {};
  const strList = (x: unknown) => (Array.isArray(x) ? x.filter((i): i is string => typeof i === 'string') : []);
  const snapshots: Snapshot[] = (Array.isArray(s.snapshots) ? s.snapshots : [])
    .filter((x): x is Record<string, unknown> => isObj(x) && typeof x.id === 'string' && typeof x.at === 'string' && isObj(x.answers))
    .slice(-MAX_SNAPSHOTS)
    .map((x) => ({
      id: x.id as string,
      at: x.at as string,
      ...(typeof x.label === 'string' && x.label.trim() ? { label: x.label } : {}),
      answers: Object.fromEntries(Object.entries(x.answers as object).filter(([, a]) => isObj(a))) as Snapshot['answers'],
    }));
  const steps: Step[] = (Array.isArray(s.steps) ? s.steps : [])
    .filter((x): x is Record<string, unknown> => isObj(x) && typeof x.id === 'string' && typeof x.text === 'string' && typeof x.created === 'string')
    .slice(-MAX_STEPS)
    .map((x) => ({
      id: x.id as string,
      text: x.text as string,
      created: x.created as string,
      ...(typeof x.prompt === 'string' ? { prompt: x.prompt } : {}),
      ...(typeof x.done === 'string' ? { done: x.done } : {}),
    }));
  return {
    schemaVersion: 3,
    contentVersion: typeof s.contentVersion === 'string' ? s.contentVersion : '',
    createdAt: typeof s.createdAt === 'string' ? s.createdAt : new Date().toISOString(),
    settings: {
      lang: LANGS.includes(settings.lang as Lang) ? (settings.lang as Lang) : 'es',
      style: STYLES.includes(settings.style as Style) ? (settings.style as Style) : 'equilibrado',
      modifiers: strList(settings.modifiers),
      ...(typeof settings.focus === 'string' && settings.focus ? { focus: settings.focus } : {}),
      ...(settings.sound === true ? { sound: true } : {}),
      ...(Array.isArray(settings.gear) ? { gear: strList(settings.gear) } : {}),
      ...(settings.motion === 'on' || settings.motion === 'off' ? { motion: settings.motion } : {}),
      ...(settings.adapt === false ? { adapt: false as const } : {}),
      ...(Array.isArray(settings.hints) && settings.hints.length ? { hints: strList(settings.hints) } : {}),
      ...(settings.deep === 'later' ? { deep: 'later' as const } : {}),
    },
    seed: typeof s.seed === 'number' && Number.isInteger(s.seed) ? s.seed : randomSeed(),
    answers: Object.fromEntries(
      Object.entries(answers).filter(([, a]) => isObj(a)),
    ) as PlayerState['answers'],
    skipped: strList(s.skipped),
    notes: Object.fromEntries(Object.entries(notes).filter(([, t]) => typeof t === 'string')) as Record<string, string>,
    sourcesOpened: strList(s.sourcesOpened),
    seenAchievements: strList(s.seenAchievements),
    snapshots,
    steps,
  };
}

export function loadState(storage: Storage = localStorage): PlayerState | null {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    return raw ? parseState(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveState(state: PlayerState, storage: Storage = localStorage): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* almacenamiento lleno o bloqueado: el juego sigue en memoria */
  }
}

export function clearState(storage: Storage = localStorage): void {
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    /* nada que hacer */
  }
}

export function exportState(state: PlayerState): string {
  return JSON.stringify(state, null, 2);
}

export function importState(text: string): PlayerState {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('not-json');
  }
  return parseState(raw);
}
