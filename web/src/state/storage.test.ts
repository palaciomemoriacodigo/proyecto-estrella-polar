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

  it('migra el formato 1 hasta el actual sin perder nada', () => {
    const v1 = { schemaVersion: 1, settings: { lang: 'es', style: 'cronista' }, answers: { a: { value: 3, at: 'x' } }, seed: 9 };
    const s = parseState(v1);
    expect(s.schemaVersion).toBe(3);
    expect(s.snapshots).toEqual([]);
    expect(s.steps).toEqual([]);
    expect(s.answers).toEqual({ a: { value: 3, at: 'x' } });
    expect(s.settings.style).toBe('cronista');
  });

  it('filtra instantáneas corruptas y limita cuántas se guardan', () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ id: `s${i}`, at: `t${i}`, answers: {} }));
    const s = parseState({ schemaVersion: 2, snapshots: [...many, { id: 1 }, 'x', { id: 'ok', at: 't', answers: 'no' }] });
    expect(s.snapshots).toHaveLength(24);
    expect(s.snapshots[0].id).toBe('s6');
  });

  it('migra el formato 2 al 3 conservando las instantáneas', () => {
    const v2 = { schemaVersion: 2, seed: 4, snapshots: [{ id: 's', at: 't', answers: {} }] };
    const s = parseState(v2);
    expect(s.schemaVersion).toBe(3);
    expect(s.snapshots.map((x) => x.id)).toEqual(['s']);
    expect(s.steps).toEqual([]);
  });

  it('filtra pasos corruptos y conserva los válidos', () => {
    const s = parseState({
      schemaVersion: 3,
      steps: [
        { id: 'a', text: 'Caminar', created: 't', done: 'u', prompt: 'p.rueda' },
        { id: 'b', text: 'Leer', created: 't', done: 5 },
        { id: 3, text: 'x', created: 't' },
        'basura',
      ],
    });
    expect(s.steps).toEqual([
      { id: 'a', text: 'Caminar', created: 't', done: 'u', prompt: 'p.rueda' },
      { id: 'b', text: 'Leer', created: 't' },
    ]);
  });

  it('el sonido es un ajuste opcional: solo se guarda encendido y lo antiguo lo ignora', () => {
    const base = newState('es', 'equilibrado', 'v');
    expect(parseState({ ...base, settings: { ...base.settings, sound: true } }).settings.sound).toBe(true);
    expect(parseState({ ...base, settings: { ...base.settings, sound: 'sí' } }).settings).not.toHaveProperty('sound');
    expect(parseState(base).settings).not.toHaveProperty('sound');
    expect(parseState(base).schemaVersion).toBe(3);
  });

  it('los accesorios del búho son un ajuste opcional y solo guardan textos', () => {
    const base = newState('es', 'equilibrado', 'v');
    expect(parseState({ ...base, settings: { ...base.settings, gear: ['farol', 3, 'capa'] } }).settings.gear).toEqual(['farol', 'capa']);
    expect(parseState({ ...base, settings: { ...base.settings, gear: 'farol' } }).settings).not.toHaveProperty('gear');
    expect(parseState(base).settings).not.toHaveProperty('gear');
  });

  it('el movimiento es un ajuste opcional: solo on u off', () => {
    const base = newState('es', 'equilibrado', 'v');
    expect(parseState({ ...base, settings: { ...base.settings, motion: 'on' } }).settings.motion).toBe('on');
    expect(parseState({ ...base, settings: { ...base.settings, motion: 'quizá' } }).settings).not.toHaveProperty('motion');
    expect(parseState(base).settings).not.toHaveProperty('motion');
    // La adaptación (D88): solo se guarda si se apaga, y las sugerencias rechazadas, como lista de textos.
    expect(parseState(base).settings).not.toHaveProperty('adapt');
    expect(parseState({ ...base, settings: { ...base.settings, adapt: false } }).settings.adapt).toBe(false);
    expect(parseState({ ...base, settings: { ...base.settings, adapt: 'no' } }).settings).not.toHaveProperty('adapt');
    expect(parseState({ ...base, settings: { ...base.settings, hints: ['style:cronista', 7] } }).settings.hints).toEqual(['style:cronista']);
    expect(parseState(base).settings).not.toHaveProperty('hints');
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
