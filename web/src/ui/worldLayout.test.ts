import { describe, expect, it } from 'vitest';
import { layoutWorld, WW } from './worldLayout';
import type { Content, Lens } from '../engine/types';

const t = (s: string) => ({ es: s, en: s });

function fakeContent(groups: number, perGroup: number): Content {
  const lenses: Lens[] = [];
  for (let g = 0; g < groups; g++) {
    for (let i = 0; i < perGroup; i++) {
      lenses.push({
        id: `l${g}-${i}`, status: 'active', group: `g${g}`, order: i, name: t(`Rama ${g}-${i}`), byline: t(''),
        tagline: t(''), dimensions: {}, thresholds: { provisional: 0.6, min_dim: 0.3, complete: 1 },
        nodes: Array.from({ length: 1 + ((g + i) % 3) }, (_, k) => ({ id: `n${g}-${i}-${k}`, name: t('n'), lens: `l${g}-${i}`, questions: [], evidence: {}, lenses: [], bridge: false })),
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


const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

describe('layoutWorld', () => {
  it('pone cada nodo y cada rama en el camino, de arriba abajo y sin solaparse', () => {
    const c = fakeContent(5, 3);
    const w = layoutWorld(c);
    const nodes = c.lenses.flatMap((l) => l.nodes.map((n) => n.id));
    expect(w.stops.filter((s) => s.kind === 'node').map((s) => s.id).sort()).toEqual(nodes.sort());
    expect(w.stops.filter((s) => s.kind === 'lens')).toHaveLength(15);
    for (let i = 1; i < w.stops.length; i++) {
      const a = w.stops[i - 1];
      const b = w.stops[i];
      expect(b.y).toBeGreaterThan(a.y); // se baja: el campamento arriba, la cumbre abajo
      const min = (a.kind === 'lens' ? 26 : 11) + (b.kind === 'lens' ? 26 : 11) + 8;
      expect(dist(a, b)).toBeGreaterThanOrEqual(min);
    }
    for (const s of w.stops) {
      expect(s.x).toBeGreaterThanOrEqual(40);
      expect(s.x).toBeLessThanOrEqual(WW - 40);
    }
    expect(w.summit.y).toBeGreaterThan(Math.max(...w.stops.map((s) => s.y)));
    expect(w.summitTop).toBeGreaterThan(Math.max(...w.stops.map((s) => s.y)));
  });

  it('las regiones se apilan sin huecos y contienen sus paradas', () => {
    const w = layoutWorld(fakeContent(4, 2));
    for (let i = 1; i < w.bands.length; i++) expect(w.bands[i].y0).toBe(w.bands[i - 1].y1);
    expect(w.bands[0].y0).toBe(0);
    expect(w.bands[w.bands.length - 1].y1).toBeLessThanOrEqual(w.summitTop);
    for (const s of w.stops) {
      const b = w.bands.find((x) => x.id === s.group)!;
      expect(s.y).toBeGreaterThan(b.y0);
      expect(s.y).toBeLessThan(b.y1);
    }
  });

  it('el paisaje es siempre el mismo y no tapa el camino', () => {
    const c = fakeContent(5, 3);
    const w = layoutWorld(c, () => 'bosque');
    expect(layoutWorld(c, () => 'bosque').pieces).toEqual(w.pieces);
    expect(w.pieces.some((p) => p.kind === 'big')).toBe(true);
    for (const p of w.pieces) {
      // Zona que ocupa la pieza: grande ~150×130, pequeña ~36×34 (base abajo).
      const half = p.kind === 'big' ? 58 : 14;
      const top = p.kind === 'big' ? 100 : 26;
      for (const s of w.stops) {
        const r = s.kind === 'lens' ? 26 : 11;
        const inside = s.x + r > p.x - half && s.x - r < p.x + half && s.y + r > p.y - top && s.y - r < p.y;
        expect(inside, `${p.kind} en ${p.x},${p.y} tapa ${s.id}`).toBe(false);
      }
    }
    expect(layoutWorld(c).pieces).toEqual([]);
    // Las piezas grandes seguidas de una misma región no se repiten.
    const big = w.pieces.filter((p) => p.kind === 'big').sort((a, b) => b.y - a.y);
    const band = (y: number) => w.bands.find((b) => y >= b.y0 && y < b.y1)?.id; // como bandAt en el layout
    for (let i = 1; i < big.length; i++) {
      if (band(big[i].y - 44) === band(big[i - 1].y - 44)) expect(big[i].variant).not.toBe(big[i - 1].variant);
    }
  });

  it('el clima va dentro de su región y es siempre el mismo', () => {
    const c = fakeContent(5, 3);
    const w = layoutWorld(c, () => 'lagos');
    expect(w.weather.length).toBeGreaterThan(0);
    expect(layoutWorld(c, () => 'lagos').weather).toEqual(w.weather);
    for (const p of w.weather) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(WW);
      expect(w.bands.some((b) => p.y >= b.y0 && p.y <= b.y1)).toBe(true);
      expect(p.delay).toBeLessThanOrEqual(0);
    }
    expect(layoutWorld(c).weather).toEqual([]);
  });

  it('con 28 ramas solo se alarga', () => {
    const w = layoutWorld(fakeContent(4, 7));
    expect(w.stops.filter((s) => s.kind === 'lens')).toHaveLength(28);
    expect(w.width).toBe(WW);
  });
});
