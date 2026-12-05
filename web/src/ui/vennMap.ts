// El mapa de unos círculos que se cruzan (D81): cada elemento que está arriba en algún
// círculo, con los círculos donde está, y la zona del dibujo que le corresponde.
import type { VennReading } from '../engine/types';

// Cada círculo es una luz de un color. El color va con la dimensión, para que
// «Lo que amas» sea el mismo rojo en el Ikigai y en El Foco.
const DIM_HUE: Record<string, string> = { pasion: '#ff4d6d', talento: '#ffb23f', necesidad: '#3ee6cf', sustento: '#8ee05a' };
const HUES = ['#ff4d6d', '#ffb23f', '#3ee6cf', '#8ee05a', '#a98bff'];
export const hueOf = (dim: string, i: number) => DIM_HUE[dim] ?? HUES[i % HUES.length];

export interface VennItem {
  item: string;
  /** En qué círculos está arriba, en el orden de `reading.circles`. */
  in: boolean[];
  count: number;
  /** Suma de sus afinidades en esos círculos: desempata dentro del mismo número de círculos. */
  weight: number;
}

/**
 * Los elementos del mapa: primero los que están en más círculos; a igualdad, los de más peso.
 * `all`: elementos que la lectura da por presentes en todos los círculos aunque no estén
 * arriba en alguno (el foco de El Foco, que se elige por su afinidad mínima).
 */
export function vennItems(circles: VennReading['circles'], all: string[] = []): VennItem[] {
  const map = new Map<string, VennItem>();
  for (const item of all) map.set(item, { item, in: circles.map(() => true), count: circles.length, weight: circles.length });
  circles.forEach((c, i) => {
    for (const top of c.top) {
      let it = map.get(top.item);
      if (!it) {
        it = { item: top.item, in: circles.map(() => false), count: 0, weight: 0 };
        map.set(top.item, it);
      }
      if (!it.in[i]) {
        it.in[i] = true;
        it.count += 1;
        it.weight += top.affinity;
      }
    }
  });
  const seen = [...map.keys()];
  return [...map.values()].sort(
    (a, b) => b.count - a.count || b.weight - a.weight || seen.indexOf(a.item) - seen.indexOf(b.item),
  );
}

export type VennZone =
  | { kind: 'center' }
  /** La parte de un círculo que no toca a nadie. Con dos círculos opuestos (que solo se
   *  tocan en el centro) el elemento va en los dos. */
  | { kind: 'lobe'; circles: number[] }
  /** El cruce de dos círculos vecinos en el corro: `a` y el siguiente. */
  | { kind: 'pair'; a: number }
  /** Con cuatro círculos: todos menos el de enfrente de `mid`. */
  | { kind: 'triple'; mid: number };

/** Lo que una lectura da por presente en todos los círculos (ver `vennItems`). */
export const vennAll = (reading: VennReading, hasBest: boolean) => (hasBest && reading.best ? [reading.best.item] : []);

/** La zona del dibujo que corresponde a estar en esos círculos (en corro). */
export function vennZone(inside: boolean[]): VennZone {
  const n = inside.length;
  const idx = inside.flatMap((on, i) => (on ? [i] : []));
  if (idx.length === n) return { kind: 'center' };
  if (idx.length === 2) {
    const [a, b] = idx;
    if (b - a === 1) return { kind: 'pair', a };
    if (a === 0 && b === n - 1) return { kind: 'pair', a: b };
  }
  if (n === 4 && idx.length === 3) return { kind: 'triple', mid: (inside.indexOf(false) + 2) % 4 };
  return { kind: 'lobe', circles: idx };
}
