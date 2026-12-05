// Retoques de texto tras rellenar una plantilla.

/**
 * Los huecos se rellenan en minúscula («el dinero»), que es lo que toca en mitad de una frase.
 * Si la frase empieza por el hueco entre comillas, la primera letra va en mayúscula:
 * «el dinero» te pesa → «El dinero» te pesa.
 */
export function sentenceCase(s: string): string {
  return s.replace(/(^|[.!?]\s+)(«)(\p{Ll})/gu, (_, before: string, quote: string, letter: string) => before + quote + letter.toUpperCase());
}
