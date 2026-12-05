import { describe, expect, it } from 'vitest';
import { sentenceCase } from './text';

describe('sentenceCase', () => {
  it('pone mayúscula si la frase empieza por un hueco entre comillas', () => {
    expect(sentenceCase('«el dinero» te pesa, pero no está en tu mano.')).toBe('«El dinero» te pesa, pero no está en tu mano.');
    expect(sentenceCase('Mira tu semana. «enseñar» aparece poco.')).toBe('Mira tu semana. «Enseñar» aparece poco.');
  });

  it('no toca los huecos en mitad de la frase ni las abreviaturas', () => {
    expect(sentenceCase('Te encanta «crear y diseñar» y se te da bien.')).toBe('Te encanta «crear y diseñar» y se te da bien.');
    expect(sentenceCase('Algo pequeño, p. ej. una llamada.')).toBe('Algo pequeño, p. ej. una llamada.');
  });
});
