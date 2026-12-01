import { describe, expect, it } from 'vitest';
import { decorations, grounds, layoutTree, MAX_OPEN, W } from './treeLayout';
import type { Content, Lens } from '../engine/types';

const t = (s: string) => ({ es: s, en: s });

function fakeContent(groups: number, perGroup: number): Content {
  const lenses: Lens[] = [];
  for (let g = 0; g < groups; g++) {
    for (let i = 0; i < perGroup; i++) {
      lenses.push({
        id: `l${g}-${i}`, status: 'active', group: `g${g}`, order: i, name: t(`Rama ${g}-${i}`), byline: t(''),
        tagline: t(''), dimensions: {}, thresholds: { provisional: 0.6, min_dim: 0.3, complete: 1 },
        nodes: [{ id: `n${g}-${i}`, name: t('n'), lens: `l${g}-${i}`, questions: [], evidence: {}, lenses: [], bridge: false }],
        credits: { authors: ['x'], work: t(''), year: 2000, summary: t(''), links: [] },
      });
    }
  }
  return {
    version: 'x', default_lang: 'es', langs: ['es', 'en'], catalogs: {}, dimensions: [], questions: [], rules: [], modifiers: [],
    groups: Array.from({ length: groups }, (_, g) => ({ id: `g${g}`, order: g, name: t(`G${g}`) })),
    lenses, progression: { xp: { answer: 0, nuance: 0, node_complete: 0, branch_complete: 0, step: 0 }, levels: [], achievements: [] },
    steps: { id: 'k', name: t('k'), byline: t(''), tagline: t(''), max_active: 3, prompts: [], credits: { authors: ['x'], work: t(''), summary: t(''), links: [] } },
    ui: {},
  };
}

describe('layoutTree', () => {
  it('con pocas ramas despliega todo dentro del ancho', () => {
    const lay = layoutTree(fakeContent(2, 3), 'es');
    expect(lay.groups.every((g) => g.open)).toBe(true);
    const xs = lay.groups.flatMap((g) => g.lenses.map((l) => l.x));
    expect(xs).toHaveLength(6);
    expect(Math.min(...xs)).toBeGreaterThan(0);
    expect(Math.max(...xs)).toBeLessThan(W);
  });

  it('con 28 ramas pliega las constelaciones y mantiene una separación legible', () => {
    const c = fakeContent(4, 7);
    expect(c.lenses.length).toBeGreaterThan(MAX_OPEN);
    const lay = layoutTree(c, 'es', 'g2');
    expect(lay.groups.filter((g) => g.open).map((g) => g.id)).toEqual(['g2']);
    const xs = lay.groups.flatMap((g) => g.lenses.map((l) => l.x)).sort((a, b) => a - b);
    expect(xs).toHaveLength(7);
    for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThanOrEqual(35);
    // Las constelaciones forman su propia fila y alternan la altura del nombre.
    const hubs = lay.groups.map((g) => g.x);
    for (let i = 1; i < hubs.length; i++) expect(hubs[i] - hubs[i - 1]).toBeGreaterThanOrEqual(W / 7);
    expect(lay.groups.map((g) => g.labelRow)).toEqual([0, 1, 0, 1]);
  });

  it('los nombres de constelación no se salen del lienzo', () => {
    const c = fakeContent(5, 2);
    c.groups[4].name = { es: 'La Constelación Muy Larga', en: 'x' };
    const lay = layoutTree(c, 'es');
    for (const g of lay.groups) {
      const half = (c.groups.find((x) => x.id === g.id)!.name.es.length * 7) / 2;
      expect(g.labelX - half).toBeGreaterThanOrEqual(0);
      expect(g.labelX + half).toBeLessThanOrEqual(W);
    }
  });

  it('nueve ramas ya pliegan y una constelación desconocida abre la primera', () => {
    const lay = layoutTree(fakeContent(3, 3), 'es', 'nope');
    expect(lay.folded).toBe(true);
    expect(lay.groups.filter((g) => g.open).map((g) => g.id)).toEqual(['g0']);
  });

  it('la inicial de la constelación se salta el artículo', async () => {
    const { groupGlyph } = await import('./treeLayout');
    expect(groupGlyph('La Encrucijada')).toBe('E');
    expect(groupGlyph('El Crisol')).toBe('C');
    expect(groupGlyph('Compass')).toBe('C');
  });
});

describe('paisaje del mapa', () => {
  it('siembra siempre la misma decoración y nunca encima de un camino', () => {
    const lay = layoutTree(fakeContent(5, 3), 'es', 'g2');
    const a = decorations(lay, () => 'bosque');
    const b = decorations(lay, () => 'bosque');
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(0);
    const xs = lay.groups.flatMap((g) => g.lenses.map((l) => l.x));
    for (const d of a) {
      expect(d.x).toBeGreaterThanOrEqual(0);
      expect(d.x).toBeLessThanOrEqual(W);
      expect(Math.min(...xs.map((x) => Math.abs(x - d.x)))).toBeGreaterThanOrEqual(24);
    }
  });

  it('sin bioma no hay decoración, y el suelo solo cubre regiones abiertas', () => {
    const lay = layoutTree(fakeContent(5, 3), 'es', 'g1');
    expect(decorations(lay, () => undefined)).toEqual([]);
    expect(grounds(lay).map((g) => g.id)).toEqual(['g1']);
  });

  it('con todo desplegado cada región tiene su suelo dentro del lienzo', () => {
    const lay = layoutTree(fakeContent(2, 3), 'es');
    const gs = grounds(lay);
    expect(gs).toHaveLength(2);
    for (const g of gs) {
      expect(g.x).toBeGreaterThanOrEqual(0);
      expect(g.x + g.w).toBeLessThanOrEqual(W);
    }
  });
});
