import { describe, expect, it } from 'vitest';
import { phaseAt } from './daytime.svelte';

describe('momento del día', () => {
  it('reparte las 24 horas en cuatro momentos', () => {
    expect(phaseAt(6)).toBe('amanecer');
    expect(phaseAt(8)).toBe('amanecer');
    expect(phaseAt(9)).toBe('dia');
    expect(phaseAt(17)).toBe('dia');
    expect(phaseAt(18)).toBe('atardecer');
    expect(phaseAt(20)).toBe('atardecer');
    expect(phaseAt(21)).toBe('noche');
    expect(phaseAt(0)).toBe('noche');
    expect(phaseAt(5)).toBe('noche');
  });
});
