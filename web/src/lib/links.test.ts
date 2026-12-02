import { describe, expect, it } from 'vitest';
import { spanishFirst } from './links';
describe('spanishFirst', () => {
  it('pone primero lo que está en español y conserva el índice original', () => {
    const r = spanishFirst([{ label: 'A (en inglés)' }, { label: 'B (en español)' }, { label: 'C' }]);
    expect(r.map((x) => x.i)).toEqual([1, 0, 2]);
  });
});
