// Textos: TODOS viven en content/*.yaml. Aquí solo se buscan.
// Usa siempre t(<clave literal entre comillas>), nunca una clave calculada: el build de
// Python busca esas llamadas y falla si una clave no existe en content/ui.yaml.

import { game } from '../state/game.svelte';
import type { Text } from '../engine/types';

export function t(key: string, vars: Record<string, string | number> = {}): string {
  const entry = game.content?.ui[key];
  let s = entry ? (entry[game.lang] ?? entry.es) : key;
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

/** Texto de contenido (pregunta, rama, crédito…) en el idioma actual. */
export function tx(text: Text | undefined): string {
  return text ? (text[game.lang] ?? text.es) : '';
}

export function pct(x: number): string {
  return `${Math.round(x * 100)}\u00a0%`; // espacio de no separación: «100 %» nunca se parte en dos líneas
}
