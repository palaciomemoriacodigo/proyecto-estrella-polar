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

  it('migra el formato 1 al 2 sin perder nada', () => {
    const v1 = { schemaVersion: 1, settings: { lang: 'es', style: 'cronista' }, answers: { a: { value: 3, at: 'x' } }, seed: 9 };
    const s = parseState(v1);
    expect(s.schemaVersion).toBe(2);
    expect(s.snapshots).toEqual([]);
    expect(s.answers).toEqual({ a: { value: 3, at: 'x' } });
    expect(s.settings.style).toBe('cronista');
  });

  it('filtra instantáneas corruptas y limita cuántas se guardan', () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ id: `s${i}`, at: `t${i}`, answers: {} }));
    const s = parseState({ schemaVersion: 2, snapshots: [...many, { id: 1 }, 'x', { id: 'ok', at: 't', answers: 'no' }] });
    expect(s.snapshots).toHaveLength(24);
    expect(s.snapshots[0].id).toBe('s6');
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
