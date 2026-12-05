import { describe, expect, it } from 'vitest';
import { vennItems, vennZone } from './vennMap';

const top = (...items: [string, number][]) => ({ dim: 'x', total: 1, top: items.map(([item, affinity]) => ({ item, affinity })) });

describe('mapa de círculos', () => {
  it('reúne cada elemento con los círculos donde está, los de más círculos primero', () => {
    const items = vennItems([
      top(['ciencia', 1], ['ensenar', 0.5]),
      top(['ensenar', 1], ['comunidad', 0.8]),
      top(['analizar', 1], ['ensenar', 0.4]),
      top(['analizar', 1]),
    ]);
    expect(items.map((x) => x.item)).toEqual(['ensenar', 'analizar', 'ciencia', 'comunidad']);
    expect(items[0]).toMatchObject({ in: [true, true, true, false], count: 3 });
    expect(items[1]).toMatchObject({ in: [false, false, true, true], count: 2, weight: 2 });
  });

  it('lo que la lectura da por presente en todos va al centro aunque no esté arriba en alguno', () => {
    const items = vennItems([top(['a', 1]), top(['b', 1]), top(['a', 0.2])], ['b']);
    expect(items[0]).toMatchObject({ item: 'b', in: [true, true, true], count: 3 });
    expect(items[1]).toMatchObject({ item: 'a', count: 2 });
  });

  it('con cuatro círculos en corro: centro, lóbulos, cruces vecinos, triples y opuestos', () => {
    expect(vennZone([true, true, true, true])).toEqual({ kind: 'center' });
    expect(vennZone([false, true, false, false])).toEqual({ kind: 'lobe', circles: [1] });
    expect(vennZone([true, true, false, false])).toEqual({ kind: 'pair', a: 0 });
    expect(vennZone([true, false, false, true])).toEqual({ kind: 'pair', a: 3 }); // el último con el primero
    // Opuestos: solo se tocan en el centro, así que va en los dos lóbulos.
    expect(vennZone([true, false, true, false])).toEqual({ kind: 'lobe', circles: [0, 2] });
    // Falta el 3 (enfrente del 1): la zona triple es la que rodea al círculo 1.
    expect(vennZone([true, true, true, false])).toEqual({ kind: 'triple', mid: 1 });
    expect(vennZone([false, true, true, true])).toEqual({ kind: 'triple', mid: 2 });
  });

  it('con tres círculos todo par es vecino', () => {
    expect(vennZone([true, false, true])).toEqual({ kind: 'pair', a: 2 });
    expect(vennZone([false, true, true])).toEqual({ kind: 'pair', a: 1 });
    expect(vennZone([true, true, true])).toEqual({ kind: 'center' });
  });
});
