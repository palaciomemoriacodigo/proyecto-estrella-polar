// Mapa del mundo: un camino que sube serpenteando desde el valle hasta la cumbre.
// Cada región (constelación) es una franja con su paisaje; dentro, cada rama es un
// hito en el camino precedido por sus nodos. Todo sale de los datos: nada a mano.
// Escala a 28 ramas alargando el mapa; nunca se solapan nodos.

import type { Biome, Content } from '../engine/types';

export const WW = 360;
const MID = WW / 2;
const AMP = 96; // cuánto se aleja el camino del centro
const PERIOD = 360; // distancia vertical entre dos recodos del mismo lado
const START = 64;
const GATE = 92;
const NODE_STEP = 42;
const LENS_GAP = 12; // aire extra antes y después de un hito
const LENS_STEP = 60;
const SUMMIT_BASE = 70;
const SUMMIT_H = 250;

/** `d`: distancia por el eje del camino desde el pie (para recorrerlo con `roadX`). */
export interface Stop { kind: 'node' | 'lens'; id: string; lens: string; group: string; x: number; y: number; d: number }
export interface Band { id: string; y0: number; y1: number; gate: { x: number; y: number } }
export interface Piece { biome: Biome; kind: 'big' | 'small'; variant: 0 | 1; x: number; y: number; scale: number; flip: boolean }
export interface WorldLayout {
  width: number;
  height: number;
  summit: { x: number; y: number };
  road: string;
  stops: Stop[];
  bands: Band[];
  pieces: Piece[];
}

/** X del camino a una altura `d` medida desde el pie del mapa. */
export const roadX = (d: number) => MID + AMP * Math.sin((2 * Math.PI * d) / PERIOD);

/** Hash determinista (FNV-1a + fmix32): el mismo mapa en cada visita. */
export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export function layoutWorld(content: Content, biomeOf: (gid: string) => Biome | undefined = () => undefined): WorldLayout {
  const groups = [...content.groups].sort((a, b) => a.order - b.order);
  // Recorrido de abajo arriba, en distancias `d` desde el pie; al final se pasa a `y`.
  const stops: Omit<Stop, 'y'>[] = [];
  const bands: { id: string; d0: number; d1: number; gate: number }[] = [];
  let d = START;
  for (const g of groups) {
    const lenses = content.lenses.filter((l) => l.group === g.id).sort((a, b) => a.order - b.order);
    if (!lenses.length) continue;
    const d0 = d - 34;
    const gate = d + 10;
    d += GATE;
    for (const l of lenses) {
      for (const n of l.nodes) {
        stops.push({ kind: 'node', id: n.id, lens: l.id, group: g.id, x: r1(roadX(d)), d });
        d += NODE_STEP;
      }
      d += LENS_GAP;
      stops.push({ kind: 'lens', id: l.id, lens: l.id, group: g.id, x: r1(roadX(d)), d });
      d += LENS_STEP;
    }
    bands.push({ id: g.id, d0, d1: d - 34, gate });
  }
  // Las franjas se tocan: cada una llega hasta donde empieza la siguiente.
  bands.forEach((b, i) => (b.d1 = i + 1 < bands.length ? bands[i + 1].d0 : d + 10));
  if (bands.length) bands[0].d0 = 0;

  const base = d + SUMMIT_BASE;
  const height = base + SUMMIT_H;
  const y = (dd: number) => r1(height - dd);
  const summit = { x: MID, y: y(base + 150) };

  // Camino: muestreado cada 6 unidades y rematado con una curva hasta el pie de la cumbre.
  const pts: string[] = [];
  for (let dd = 0; dd <= base - 30; dd += 6) pts.push(`${r1(roadX(dd))} ${y(dd)}`);
  const last = base - 30;
  const road = `M ${pts.join(' L ')} Q ${r1(roadX(last))} ${y(base + 20)}, ${MID} ${y(base + 44)}`;

  // Paisaje: una pieza grande en cada recodo, del lado contrario al camino, y
  // relleno pequeño en los márgenes. Siempre lejos del camino.
  const bandAt = (dd: number) => bands.find((b) => dd >= b.d0 && dd < b.d1);
  const pieces: Piece[] = [];
  for (let k = 0; ; k++) {
    const dk = PERIOD / 4 + (k * PERIOD) / 2;
    if (dk > base - 60) break;
    const b = bandAt(dk);
    const biome = b && biomeOf(b.id);
    if (!biome) continue;
    const side = roadX(dk) > MID ? -1 : 1; // lado libre
    const key = `${b!.id}:big:${k}`;
    pieces.push({
      biome, kind: 'big', variant: ((k + (hash(b!.id) < 0.5 ? 0 : 1)) % 2) as 0 | 1, // se alternan dentro de la región
      x: r1(MID + side * 82), y: y(dk - 44), scale: 0.86 + hash(key + ":s") * 0.16, flip: side < 0 ? hash(key + ':f') < 0.5 : hash(key + ':f') >= 0.5,
    });
  }
  for (let dd = 24, i = 0; dd < base - 40; dd += 30, i++) {
    const b = bandAt(dd);
    const biome = b && biomeOf(b.id);
    if (!biome) continue;
    for (const mx of [18, WW - 18]) {
      const key = `${b!.id}:small:${i}:${mx}`;
      if (hash(key) < 0.45) continue;
      const x = mx + (hash(key + ':x') * 2 - 1) * 6;
      if (Math.abs(x - roadX(dd)) < 44) continue;
      pieces.push({ biome, kind: 'small', variant: hash(key + ':v') < 0.55 ? 0 : 1, x: r1(x), y: y(dd), scale: 0.85 + hash(key + ':s') * 0.35, flip: hash(key + ':f') < 0.5 });
    }
  }
  // Las de atrás (más arriba) se pintan antes.
  pieces.sort((a, b) => a.y - b.y);

  return {
    width: WW,
    height: r1(height),
    summit,
    road,
    stops: stops.map((s) => ({ ...s, y: y(s.d) })),
    bands: bands.map((b) => ({ id: b.id, y0: y(b.d1), y1: y(b.d0), gate: { x: r1(Math.min(WW - 86, Math.max(86, roadX(b.gate)))), y: y(b.gate) } })),
    pieces,
  };
}
