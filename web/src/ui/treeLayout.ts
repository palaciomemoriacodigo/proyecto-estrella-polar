// Disposición del árbol, calculada desde los datos: nada se coloca a mano.
// Escala de 6 a 28 ramas: si hay más de MAX_OPEN ramas, solo se despliega
// la constelación elegida y las demás se muestran plegadas como un astro.

import type { Biome, Content } from '../engine/types';

export const W = 360;
const STAR_Y = 62;
const HUB_Y = 158;
const LENS_Y = 232;
const NODE_Y0 = 302;
const NODE_GAP = 54;
export const MAX_OPEN = 8;

export interface TreeNode { id: string; x: number; y: number; bridge: boolean }
export interface TreeLens {
  id: string; x: number; y: number; sealed: boolean; glyph: string; icon?: string; nodes: TreeNode[];
}
export interface TreeGroup {
  id: string; x: number; y: number; open: boolean; lenses: TreeLens[];
  /** Inicial o signo para la constelación plegada. */
  glyph: string;
  /** Fila de su nombre (0 o 1): al plegar, los nombres se alternan en altura para no pisarse. */
  labelRow: 0 | 1;
  /** X del nombre: centrado sobre el astro, pero sin salirse del lienzo. */
  labelX: number;
  /** Franja horizontal que ocupan sus ramas (para pintar el suelo de la región). */
  x0: number;
  x1: number;
}

/** Ancho aproximado de un nombre de constelación (Grenze, 12–13 px). */
const labelWidth = (name: string) => name.length * 7;
const clampLabel = (x: number, name: string) => {
  const half = labelWidth(name) / 2 + 2;
  return Math.min(W - half, Math.max(half, x));
};
export interface TreeLayout { width: number; height: number; star: { x: number; y: number }; folded: boolean; groups: TreeGroup[] }

export function glyphOf(name: string): string {
  return name.trim().charAt(0).toUpperCase();
}

/** «La Encrucijada» → «E»: la inicial sin artículo. */
export function groupGlyph(name: string): string {
  return glyphOf(name.trim().replace(/^(el|la|los|las|the)\s+/i, ''));
}

export function layoutTree(content: Content, lang: 'es' | 'en', openGroup?: string): TreeLayout {
  const groups = [...content.groups].sort((a, b) => a.order - b.order);
  const folded = content.lenses.length > MAX_OPEN;
  const openId = folded ? (groups.some((g) => g.id === openGroup) ? openGroup : groups[0]?.id) : undefined;
  const isOpen = (gid: string) => !folded || gid === openId;
  const lensesOf = (gid: string) => content.lenses.filter((l) => l.group === gid).sort((a, b) => a.order - b.order);
  const place = (l: Content['lenses'][number], lx: number): TreeLens => ({
    id: l.id,
    x: lx,
    y: LENS_Y,
    sealed: l.status === 'sealed',
    glyph: glyphOf(l.name[lang] ?? l.name.es),
    icon: l.icon,
    nodes: l.nodes.map((n, j) => ({ id: n.id, x: lx, y: NODE_Y0 + j * NODE_GAP, bridge: n.bridge })),
  });

  let out: TreeGroup[];
  if (!folded) {
    // Todo desplegado: cada constelación ocupa el ancho de sus ramas.
    const slot = W / Math.max(1, content.lenses.length);
    let cursor = 0;
    out = groups.map((g) => {
      const ls = lensesOf(g.id);
      const left = cursor;
      cursor += ls.length * slot;
      const gx = left + (ls.length * slot) / 2;
      return {
        id: g.id, x: gx, y: HUB_Y, open: true, labelRow: 0, labelX: clampLabel(gx, g.name[lang] ?? g.name.es),
        x0: left, x1: cursor,
        glyph: g.glyph ?? groupGlyph(g.name[lang] ?? g.name.es),
        lenses: ls.map((l, i) => place(l, left + slot * (i + 0.5))),
      };
    });
  } else {
    // Plegado: las constelaciones forman una fila propia a todo lo ancho y la
    // abierta despliega sus ramas debajo, también a todo lo ancho.
    const gslot = W / Math.max(1, groups.length);
    out = groups.map((g, i) => {
      const ls = isOpen(g.id) ? lensesOf(g.id) : [];
      const slot = W / Math.max(1, ls.length);
      const gx = gslot * (i + 0.5);
      return {
        id: g.id, x: gx, y: HUB_Y, open: isOpen(g.id), labelRow: (groups.length > 3 ? i % 2 : 0) as 0 | 1,
        labelX: clampLabel(gx, g.name[lang] ?? g.name.es),
        x0: isOpen(g.id) ? 0 : gx - gslot / 2,
        x1: isOpen(g.id) ? W : gx + gslot / 2,
        glyph: g.glyph ?? groupGlyph(g.name[lang] ?? g.name.es),
        lenses: ls.map((l, j) => place(l, slot * (j + 0.5))),
      };
    });
  }
  const maxNodes = Math.max(1, ...out.flatMap((g) => g.lenses.map((l) => l.nodes.length)));
  return {
    width: W,
    height: NODE_Y0 + maxNodes * NODE_GAP,
    star: { x: W / 2, y: STAR_Y },
    folded,
    groups: out,
  };
}

// ---- Paisaje: suelo de cada región abierta y decoración sembrada entre caminos.

export interface Ground { id: string; x: number; y: number; w: number; h: number }
export interface Deco { kind: Biome; variant: 0 | 1; x: number; y: number; scale: number; flip: boolean }

/** Suelo de las regiones abiertas: de la fila de ramas hasta el pie del mapa. */
export function grounds(lay: TreeLayout): Ground[] {
  return lay.groups
    .filter((g) => g.open && g.lenses.length)
    .map((g) => ({ id: g.id, x: g.x0 + 4, y: LENS_Y - 48, w: g.x1 - g.x0 - 8, h: lay.height - (LENS_Y - 48) - 6 }));
}

/** Hash FNV-1a: la misma partida ve siempre el mismo paisaje. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // Mezcla final (fmix32): cadenas casi iguales dan valores bien repartidos.
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

const DECO_ROW = 34;
const DECO_CLEAR = 24; // distancia mínima a un camino de nodos

/**
 * Decoración entre las columnas de nodos de cada región abierta: nunca encima de
 * un camino (se queda a DECO_CLEAR del eje) y siempre por debajo de los caminos
 * que bajan de las constelaciones a las ramas.
 */
export function decorations(lay: TreeLayout, biomeOf: (gid: string) => Biome | undefined): Deco[] {
  const out: Deco[] = [];
  for (const g of lay.groups) {
    const biome = biomeOf(g.id);
    if (!g.open || !g.lenses.length || !biome) continue;
    const xs = g.lenses.map((l) => l.x).sort((a, b) => a - b);
    const cols = [g.x0 + 14, ...xs.slice(1).map((x, i) => (x + xs[i]) / 2), g.x1 - 14];
    cols.forEach((cx, ci) => {
      const gap = Math.min(...xs.map((x) => Math.abs(x - cx)));
      if (gap < DECO_CLEAR + 2) return; // columna demasiado estrecha: mejor vacía
      // Junto a la rama (círculo de r24 y su porcentaje) solo si hay sitio de sobra.
      const top = gap >= 44 ? LENS_Y + 4 : LENS_Y + 56;
      for (let y = top, ri = 0; y < lay.height - 18; y += DECO_ROW, ri++) {
        const r = hash(`${g.id}:${ci}:${ri}`);
        if (r < 0.58) continue;
        const room = gap - DECO_CLEAR;
        const jitter = Math.max(0, Math.min(room, 10));
        const x = cx + (hash(`${g.id}:${ci}:${ri}:x`) * 2 - 1) * jitter;
        out.push({
          kind: biome,
          variant: hash(`${g.id}:${ci}:${ri}:v`) < 0.6 ? 0 : 1,
          x: Math.min(W - 10, Math.max(10, x)),
          y: y + hash(`${g.id}:${ci}:${ri}:y`) * 12,
          scale: 0.8 + hash(`${g.id}:${ci}:${ri}:s`) * 0.45,
          flip: hash(`${g.id}:${ci}:${ri}:f`) > 0.5,
        });
      }
    });
  }
  return out;
}
