// Enlaces de crédito en el orden de lectura: primero lo que está en español (D70).
// Conserva el índice original, que es la clave de «fuente abierta» (`rama:índice`).
export function spanishFirst<T extends { label: string }>(links: T[]): { link: T; i: number }[] {
  const es = (l: T) => (/español/i.test(l.label) ? 0 : 1);
  return links.map((link, i) => ({ link, i })).sort((a, b) => es(a.link) - es(b.link) || a.i - b.i);
}
