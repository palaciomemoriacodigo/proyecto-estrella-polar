import { describe, expect, it } from 'vitest';
import { placeLabels } from './quadLabels';

const B = { x0: 0, y0: 0, x1: 300, y1: 300 };

describe('rótulos del plano', () => {
  it('pone el rótulo a la derecha si cabe, y a la izquierda junto al borde derecho', () => {
    const [a, b] = placeLabels([{ cx: 50, cy: 50, r: 5, text: 'Enseñar' }, { cx: 290, cy: 150, r: 5, text: 'Ciencia' }], B);
    expect(a).toMatchObject({ anchor: 'start', x: 59 });
    expect(b).toMatchObject({ anchor: 'end', x: 281 });
  });

  it('no pisa otra marca ni otro rótulo: busca otro lado', () => {
    const labels = placeLabels([{ cx: 50, cy: 50, r: 5, text: 'Enseñar' }, { cx: 75, cy: 50, r: 5, text: 'Crear' }], B);
    // El primero no cabe a la derecha (está la otra marca): va a la izquierda.
    expect(labels[0]!.anchor).toBe('end');
    expect(labels[1]!.anchor).toBe('start');
  });

  it('si no cabe en ningún lado, se queda sin rótulo', () => {
    const tiny = { x0: 40, y0: 40, x1: 60, y1: 60 };
    expect(placeLabels([{ cx: 50, cy: 50, r: 5, text: 'Tecnología' }], tiny)).toEqual([null]);
  });
});
