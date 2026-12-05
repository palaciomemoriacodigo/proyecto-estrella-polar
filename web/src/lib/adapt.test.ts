import { describe, expect, it } from 'vitest';
import type { Content, Derived, PlayerState, ThemeResult } from '../engine/types';
import { bestLens, boost, crossedNow, deepHint, echo, paceHint, plansWorked, rankIdeas, styleHint, usage, welcomeBack } from './adapt';

const T = (s: string) => ({ es: s });
const NOW = Date.parse('2026-12-10T12:00:00Z');
const ago = (min: number) => new Date(NOW - min * 60_000).toISOString();

// Dos nodos de fichas sobre un catálogo y unas cuantas ideas.
const chips = (id: string, node: string) => ({
  id, node, format: 'chips', pick: 2, min: 0, max: 10, text: T(id), effects: [], dims: ['pasion'],
  options: ['ensenar', 'crear', 'cuidar'].map((x) => ({ id: x, text: T(x), effects: [{ dim: 'pasion', item: x, weight: 1 }] })),
});
const content = {
  questions: [chips('q1', 'a'), chips('q2', 'a'), chips('q3', 'b'), chips('q4', 'b')],
  dimensions: [{ id: 'pasion', kind: 'affinity', name: T('P'), catalog: 'domains' }],
  catalogs: { domains: { id: 'domains', name: T('D'), items: ['ensenar', 'crear', 'cuidar'].map((x) => ({ id: x, name: T(x) })) } },
  ideas: [
    { id: 'i.a', lens: 'uno', effort: 'minutos', title: T('a'), text: T('a') },
    { id: 'i.b', lens: 'dos', effort: 'semana', title: T('b'), text: T('b') },
  ],
  rules: [{ id: 'r1', propose: { effort: 'rato', title: T('r'), text: T('r') } }],
} as unknown as Content;

const state = (over: Partial<PlayerState> = {}): PlayerState =>
  ({ answers: {}, notes: {}, skipped: [], steps: [], sourcesOpened: [], snapshots: [], seenAchievements: [], settings: { lang: 'es', style: 'equilibrado' }, ...over }) as PlayerState;
const derived = (nodes: Record<string, string>): Derived =>
  ({ nodes: Object.fromEntries(Object.entries(nodes).map(([id, at]) => [id, { lit: !!at, lit_at: at, answered: 2, skipped: 0, total: 2 }])) }) as unknown as Derived;
const pick = (min: number, ...options: string[]) => ({ options, at: ago(min) });

describe('cómo usas el juego', () => {
  it('cuenta los matices de tus últimas respuestas y los nodos de la sentada', () => {
    const s = state({
      answers: { q1: pick(200, 'crear'), q2: pick(190, 'crear'), q3: pick(12, 'crear'), q4: pick(2, 'cuidar') },
      notes: { q4: 'porque sí', q1: '  ' },
    });
    const u = usage(content, s, derived({ a: ago(190), b: ago(2) }), NOW);
    expect(u).toMatchObject({ answered: 4, recent: 4, recentNotes: 1, sessionNodes: 1, daysAway: 0 });
  });

  it('sin respuestas no inventa nada', () => {
    const u = usage(content, state(), derived({}), NOW);
    expect(u).toMatchObject({ answered: 0, sessionNodes: 0, daysAway: null, favouriteEffort: null });
    expect(welcomeBack(u, derived({}))).toBeNull();
  });

  it('aprende el tamaño que te propones y cómo te fue con cada rama', () => {
    const step = (id: string, prompt: string, done?: boolean) => ({ id, text: id, prompt, created: ago(5000), ...(done ? { done: ago(4000) } : {}) });
    const s = state({
      steps: [step('s1', 'i.b', true), step('s2', 'i.a', true), step('s3', 'r:r1'), step('s4', 'i.b')],
      notes: { 'paso:s1': 'bien', 'paso:s2': 'no' },
    });
    const u = usage(content, s, derived({}), NOW);
    expect(u.effort).toEqual({ minutos: 2, rato: 1, semana: 3 });
    expect(u.favouriteEffort).toBe('semana');
    expect(u.lens).toEqual({ dos: 2, uno: -2 });
    expect(bestLens(u)).toBe('dos');
    expect(u.daysAway).toBe(2); // el último paso se cumplió hace 4.000 minutos
  });
});

describe('lo que cambia con ello', () => {
  const base = usage(content, state(), derived({}), NOW);

  it('ofrece Cronista a quien matiza y Equilibrado a quien no usa el cuadro abierto', () => {
    expect(styleHint({ ...base, recent: 10, recentNotes: 4 }, 'equilibrado')).toBe('cronista');
    expect(styleHint({ ...base, recent: 10, recentNotes: 3 }, 'equilibrado')).toBeNull();
    expect(styleHint({ ...base, recent: 6, recentNotes: 6 }, 'explorador')).toBeNull(); // aún es pronto
    expect(styleHint({ ...base, recent: 12, recentNotes: 0 }, 'cronista')).toBe('equilibrado');
    expect(styleHint({ ...base, recent: 12, recentNotes: 1 }, 'cronista')).toBeNull();
    expect(styleHint({ ...base, recent: 10, recentNotes: 9 }, 'equilibrado', ['style:cronista'])).toBeNull(); // ya dijo que no
  });

  it('avisa del ritmo cada cinco nodos de una sentada', () => {
    expect([4, 5, 6, 10].map((n) => paceHint({ ...base, sessionNodes: n }))).toEqual([false, true, false, true]);
  });

  it('sube las ideas de tu tamaño y de las ramas que te sirvieron, y baja las que no encajaron', () => {
    const u = { ...base, favouriteEffort: 'semana' as const, lens: { dos: 2, uno: -2 } };
    const ideas = [
      { id: 'x', priority: 60, effort: 'minutos' as const, lens: 'uno' },
      { id: 'y', priority: 50, effort: 'semana' as const, lens: 'dos' },
      { id: 'z', priority: 50, effort: 'rato' as const, lens: 'tres' },
    ];
    expect(boost(ideas[1], u)).toBe(20);
    expect(rankIdeas(ideas, u).map((i) => i.id)).toEqual(['y', 'z', 'x']);
    expect(rankIdeas(ideas, base).map((i) => i.id)).toEqual(['x', 'y', 'z']); // sin señales, el orden de siempre
  });

  it('devuelve el eco de lo que más repites entre lo recién elegido', () => {
    const s = state({ answers: { q1: pick(9, 'crear', 'cuidar'), q2: pick(8, 'crear'), q3: pick(7, 'crear', 'ensenar'), q4: pick(6, 'cuidar') } });
    expect(echo(content, s, 'b')).toEqual({ catalog: 'domains', item: 'crear', times: 3 });
    // «cuidar» va dos veces: aún no es un eco.
    expect(echo(content, state({ answers: { q1: pick(9, 'cuidar'), q4: pick(6, 'cuidar') } }), 'b')).toBeNull();
    // «crear» se repite, pero no en este nodo.
    expect(echo(content, state({ answers: { q1: pick(9, 'crear'), q2: pick(8, 'crear'), q3: pick(7, 'ensenar') } }), 'b')).toBeNull();
  });

  it('detecta los temas que pasan a poder cruzarse', () => {
    const th = (id: string, st: ThemeResult['state']): ThemeResult => ({ id, views: [], state: st });
    expect(crossedNow([th('a', null), th('b', 'mixed')], [th('a', 'split'), th('b', 'agree-mid'), th('c', null)]).map((x) => x.id)).toEqual(['a']);
  });

  it('da la bienvenida tras tres días, con el último nodo encendido', () => {
    const u = { ...base, answered: 5, daysAway: 4 };
    expect(welcomeBack(u, derived({ a: ago(9000), b: ago(6000), c: '' }))).toEqual({ days: 4, node: 'b' });
    expect(welcomeBack({ ...u, daysAway: 2 }, derived({ a: ago(9000) }))).toBeNull();
  });
});

describe('deepHint', () => {
  const withFollow = { ...content, questions: [...content.questions, { ...chips('f1', 'a'), follow: {} }, { ...chips('f2', 'a'), follow: {} }] } as unknown as Content;
  it('se ofrece dejarlas en la rama a quien salta dos preguntas a su medida', () => {
    expect(deepHint(withFollow, state({ skipped: ['f1'] }))).toBe(false);
    expect(deepHint(withFollow, state({ skipped: ['f1', 'q1'] }))).toBe(false);
    expect(deepHint(withFollow, state({ skipped: ['f1', 'f2'] }))).toBe(true);
  });
  it('no insiste: ni tras un «no» ni con el ajuste ya puesto', () => {
    const skipped = ['f1', 'f2'];
    expect(deepHint(withFollow, state({ skipped, settings: { lang: 'es', style: 'equilibrado', hints: ['deep'] } }))).toBe(false);
    expect(deepHint(withFollow, state({ skipped, settings: { lang: 'es', style: 'equilibrado', deep: 'later' } }))).toBe(false);
  });
});

describe('plansWorked', () => {
  const step = (id: string, prompt: string, done = true) => ({ id, text: id, prompt, created: ago(90), ...(done ? { done: ago(30) } : {}) });
  it('recuerda los planes cumplidos que sirvieron, lo más reciente antes y sin repetir', () => {
    const s = state({
      steps: [step('a', 'f:f.plan.salud:dos'), step('b', 'f:f.plan.ocio:fecha'), step('c', 'f:f.plan.dinero:dos'), step('d', 'f:f.plan.pareja:alguien', false), step('e', 'i.a')],
      notes: { 'paso:a': 'bien', 'paso:b': 'no', 'paso:c': 'bien', 'paso:d': 'bien', 'paso:e': 'bien' },
    });
    expect(plansWorked(s)).toEqual(['dos']);
    expect(plansWorked(state({ steps: [step('a', 'f:f.plan.salud:dos'), step('b', 'f:f.plan.ocio:fecha')], notes: { 'paso:a': 'bien', 'paso:b': 'bien' } }))).toEqual(['fecha', 'dos']);
  });
});
