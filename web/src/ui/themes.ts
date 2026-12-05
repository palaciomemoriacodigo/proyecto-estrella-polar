// Temas que cruzan ramas (D82): orden de lectura en la vista cenital.
import type { ThemeResult, ThemeState } from '../engine/types';

// Primero lo que más dice: donde las ramas chocan, luego donde coinciden en un extremo.
const SALIENCE: Record<ThemeState, number> = { split: 0, 'agree-high': 1, 'agree-low': 2, mixed: 3, 'agree-mid': 4 };

/** Temas con dos voces o más, de más a menos llamativos; el orden del contenido desempata. */
export function crossedThemes(themes: ThemeResult[]): ThemeResult[] {
  return themes
    .map((th, i) => ({ th, i }))
    .filter((x) => x.th.state !== null)
    .sort((a, b) => SALIENCE[a.th.state!] - SALIENCE[b.th.state!] || a.i - b.i)
    .map((x) => x.th);
}

/** Temas que todavía solo se ven desde una rama, o desde ninguna. */
export function pendingThemes(themes: ThemeResult[]): ThemeResult[] {
  return themes.filter((th) => th.state === null);
}

/** Nota sobre 10 con un decimal como mucho: 62 → «6,2», 70 → «7». */
export function outOfTen(score: number, lang: string): string {
  const s = (Math.round(score) / 10).toFixed(1).replace(/\.0$/, '');
  return lang === 'en' ? s : s.replace('.', ',');
}
