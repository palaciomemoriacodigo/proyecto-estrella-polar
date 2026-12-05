import { describe, expect, it } from 'vitest';
import type { ThemeResult } from '../engine/types';
import { crossedThemes, outOfTen, pendingThemes } from './themes';

const th = (id: string, state: ThemeResult['state']): ThemeResult => ({ id, views: [], state });

describe('temas que cruzan ramas', () => {
  const all = [th('a', 'agree-mid'), th('b', null), th('c', 'split'), th('d', 'mixed'), th('e', 'agree-low'), th('f', 'agree-high'), th('g', 'split')];

  it('pone primero los choques y deja para el final lo que no destaca', () => {
    expect(crossedThemes(all).map((x) => x.id)).toEqual(['c', 'g', 'f', 'e', 'd', 'a']);
  });

  it('separa los temas que aún no se pueden cruzar', () => {
    expect(pendingThemes(all).map((x) => x.id)).toEqual(['b']);
  });

  it('escribe las notas sobre 10 en el idioma del jugador', () => {
    expect(outOfTen(62.4, 'es')).toBe('6,2');
    expect(outOfTen(70, 'es')).toBe('7');
    expect(outOfTen(45, 'en')).toBe('4.5');
  });
});
