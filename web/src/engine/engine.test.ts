// Paridad con el motor de referencia en Python: mismos fixtures, mismo resultado.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { derive, indexOf, mulberry32, nextNode, pendingFollowups } from './engine';
import type { Content } from './types';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..', '..');
const content: Content = JSON.parse(readFileSync(join(root, 'web', 'public', 'content.json'), 'utf8'));
const fixturesDir = join(root, 'fixtures');

/** Compara en profundidad con tolerancia para decimales. */
function close(actual: unknown, expected: unknown, path = '$'): void {
  if (typeof expected === 'number' && typeof actual === 'number') {
    expect(Math.abs(actual - expected), path).toBeLessThan(1e-9);
    return;
  }
  if (Array.isArray(expected)) {
    expect(Array.isArray(actual), path).toBe(true);
    expect((actual as unknown[]).length, path).toBe(expected.length);
    expected.forEach((e, i) => close((actual as unknown[])[i], e, `${path}[${i}]`));
    return;
  }
  if (expected && typeof expected === 'object') {
    expect(actual && typeof actual === 'object', path).toBeTruthy();
    expect(Object.keys(actual as object).sort(), path).toEqual(Object.keys(expected).sort());
    for (const k of Object.keys(expected)) close((actual as never)[k], (expected as never)[k], `${path}.${k}`);
    return;
  }
  expect(actual, path).toEqual(expected);
}

describe('paridad con el motor de Python', () => {
  const files = readdirSync(fixturesDir).filter((f) => f.endsWith('.json'));
  it('hay fixtures', () => expect(files.length).toBeGreaterThan(0));
  for (const f of files) {
    it(f, () => {
      const { state, expected } = JSON.parse(readFileSync(join(fixturesDir, f), 'utf8'));
      const { next_by_lens, ...rest } = expected;
      close(derive(content, state), rest);
      const ix = indexOf(content);
      const byLens = Object.fromEntries(ix.active.map((l) => [l.id, nextNode(ix, state, l.id)]));
      close(byLens, next_by_lens);
    });
  }
});

describe('mulberry32', () => {
  it('coincide con los valores de referencia', () => {
    expect(mulberry32(0)).toBeCloseTo(0.26642920868471265, 15);
    expect(mulberry32(1)).toBeCloseTo(0.6270739405881613, 15);
  });
});

describe('preguntas a tu medida en el viaje (D92)', () => {
  const ix = indexOf(content);
  const v = (value: number, at = '2') => ({ value, at });
  const low = { 'q.rueda.salud': v(2, '1'), 'q.rueda.dinero': v(1, '1'), 'q.rueda.carrera': v(5, '1'), 'q.rueda.crecimiento': v(7, '1') };
  const next = (answers: Record<string, unknown>, asked: string[]) =>
    pendingFollowups(ix, derive(content, { answers, skipped: [], notes: {} } as never).followups, 'rueda.cimientos', asked);
  const first = ['f.importa.dinero', 'f.importa.salud'];
  it('tras la primera tanda sigue un solo hilo, lo más hondo antes, hasta el tope', () => {
    expect([...next(low, [])].sort()).toEqual(first);
    const two = { ...low, 'f.importa.salud': v(9), 'f.importa.dinero': v(9) };
    expect(next(two, first)).toEqual(['f.confia.dinero']);
    const three = { ...two, 'f.confia.dinero': v(2) };
    expect(next(three, [...first, 'f.confia.dinero'])).toEqual(['f.freno.dinero']);
    const four = { ...three, 'f.freno.dinero': { options: ['momento'], at: '3' } };
    expect(next(four, [...first, 'f.confia.dinero', 'f.freno.dinero'])).toEqual(['f.plan.dinero']);
    expect(next(four, [...first, 'f.confia.dinero', 'f.freno.dinero', 'f.plan.dinero'])).toEqual([]);
    expect(next(two, ['f.contraste.cimientos'])).toEqual([]);
  });
});
