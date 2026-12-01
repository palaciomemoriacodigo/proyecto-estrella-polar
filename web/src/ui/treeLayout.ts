// Disposición del árbol, calculada desde los datos: nada se coloca a mano.
// Escala de 6 a 28 ramas: si hay más de MAX_OPEN ramas, solo se despliega
// la constelación elegida y las demás se muestran plegadas como un astro.

import type { Content } from '../engine/types';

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
}

/** Ancho aproximado de un nombre de constelación (Cinzel, 10–11 px, con espaciado). */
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
