import { describe, expect, it } from 'vitest';
import { exportState, importState, newState, parseState } from './storage';

describe('estado', () => {
  it('ida y vuelta por exportar e importar', () => {
    const s = newState('es', 'cronista', '2026.12.0', 42);
    s.answers['q.rueda.salud'] = { value: 7, at: '2026-12-01T10:00:00Z' };
    s.notes['q.rueda.salud'] = 'Duermo poco';
    expect(importState(exportState(s))).toEqual(s);
  });

  it('rechaza ficheros que no son JSON o no son un estado', () => {
    expect(() => importState('no es json')).toThrow('not-json');
    expect(() => importState('[1,2]')).toThrow('not-an-object');
    expect(() => importState('{"schemaVersion": 0}')).toThrow('bad-schema');
    expect(() => importState('{"schemaVersion": 99}')).toThrow('newer-schema');
  });

  it('repara campos corruptos sin perder lo válido', () => {
    const s = parseState({
      schemaVersion: 1,
      settings: { lang: 'fr', style: 'loco' },
      answers: { a: { value: 1 }, b: 'basura' },
      skipped: ['x', 3],
      notes: { a: 'ok', b: 5 },
      seed: 'no',
    });
    expect(s.settings).toEqual({ lang: 'es', style: 'equilibrado', modifiers: [] });
    expect(Object.keys(s.answers)).toEqual(['a']);
    expect(s.skipped).toEqual(['x']);
    expect(s.notes).toEqual({ a: 'ok' });
    expect(Number.isInteger(s.seed)).toBe(true);
  });
});
