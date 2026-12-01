// Disposición del árbol, calculada desde los datos: nada se coloca a mano.
// Escala de 6 a 28 ramas: si hay más de MAX_OPEN ramas, solo se despliega
// la constelación elegida y las demás se muestran plegadas como un astro.

import type { Content } from '../engine/types';

export const W = 360;
const STAR_Y = 62;
const HUB_Y = 158;
const LENS_Y = 228;
const NODE_Y0 = 290;
const NODE_GAP = 54;
export const MAX_OPEN = 8;

export interface TreeNode { id: string; x: number; y: number; bridge: boolean }
export interface TreeLens {
  id: string; x: number; y: number; sealed: boolean; glyph: string; nodes: TreeNode[];
}
export interface TreeGroup { id: string; x: number; y: number; open: boolean; lenses: TreeLens[] }
export interface TreeLayout { width: number; height: number; star: { x: number; y: number }; groups: TreeGroup[] }

export function glyphOf(name: string): string {
  return name.trim().charAt(0).toUpperCase();
}

export function layoutTree(content: Content, lang: 'es' | 'en', openGroup?: string): TreeLayout {
  const groups = [...content.groups].sort((a, b) => a.order - b.order);
  const totalLenses = content.lenses.length;
  const allOpen = totalLenses <= MAX_OPEN;
  const open = (gid: string) => allOpen || gid === (openGroup ?? groups[0]?.id);

  const openLensCount = groups
    .filter((g) => open(g.id))
    .reduce((n, g) => n + content.lenses.filter((l) => l.group === g.id).length, 0);
  // Ancho proporcional a ramas desplegadas; las constelaciones plegadas ocupan un hueco fijo.
  const closedCount = groups.filter((g) => !open(g.id)).length;
  const slot = W / Math.max(1, openLensCount + closedCount * 0.8);

  let cursor = 0;
  let maxNodes = 0;
  const out: TreeGroup[] = groups.map((g) => {
    const lenses = content.lenses.filter((l) => l.group === g.id).sort((a, b) => a.order - b.order);
    const isOpen = open(g.id);
    const span = isOpen ? lenses.length * slot : 0.8 * slot;
    const left = cursor;
    cursor += span;
    const x = left + span / 2;
    const placed: TreeLens[] = isOpen
      ? lenses.map((l, i) => {
          const lx = left + slot * (i + 0.5);
          maxNodes = Math.max(maxNodes, l.nodes.length);
          return {
            id: l.id,
            x: lx,
            y: LENS_Y,
            sealed: l.status === 'sealed',
            glyph: glyphOf(l.name[lang] ?? l.name.es),
            nodes: l.nodes.map((n, j) => ({ id: n.id, x: lx, y: NODE_Y0 + j * NODE_GAP, bridge: n.bridge })),
          };
        })
      : [];
    return { id: g.id, x, y: HUB_Y, open: isOpen, lenses: placed };
  });

  return {
    width: W,
    height: NODE_Y0 + Math.max(1, maxNodes) * NODE_GAP,
    star: { x: W / 2, y: STAR_Y },
    groups: out,
  };
}
