// Rótulos de los puntos de un plano (D81): cada marca lleva al lado el nombre de lo que
// hay en ella. Se colocan uno a uno donde no pisen otro rótulo, otra marca ni el borde.

export interface Mark { cx: number; cy: number; r: number; text: string; first?: boolean }
export interface Label { x: number; y: number; anchor: 'start' | 'end' | 'middle'; text: string }
type Box = { x0: number; y0: number; x1: number; y1: number };

const CHAR = 5.6, H = 11; // ancho medio de un carácter y alto de línea, a 10 px
const hits = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** Un rótulo por marca, o `null` si no cabe sin pisar nada (su nombre se lee fuera del plano). */
export function placeLabels(marks: Mark[], bounds: Box): (Label | null)[] {
  const taken: Box[] = marks.map((m) => ({ x0: m.cx - m.r, y0: m.cy - m.r, x1: m.cx + m.r, y1: m.cy + m.r }));
  const out: (Label | null)[] = marks.map(() => null);
  // Primero las marcas destacadas; después, de arriba abajo y de izquierda a derecha.
  const order = marks.map((_, i) => i).sort((a, b) => Number(!!marks[b].first) - Number(!!marks[a].first) || marks[a].cy - marks[b].cy || marks[a].cx - marks[b].cx);
  for (const i of order) {
    const m = marks[i];
    const w = m.text.length * CHAR;
    const options: { label: Label; box: Box }[] = [
      { label: { x: m.cx + m.r + 4, y: m.cy + 3.5, anchor: 'start', text: m.text }, box: { x0: m.cx + m.r + 3, y0: m.cy - H / 2, x1: m.cx + m.r + 5 + w, y1: m.cy + H / 2 } },
      { label: { x: m.cx - m.r - 4, y: m.cy + 3.5, anchor: 'end', text: m.text }, box: { x0: m.cx - m.r - 5 - w, y0: m.cy - H / 2, x1: m.cx - m.r - 3, y1: m.cy + H / 2 } },
      { label: { x: m.cx, y: m.cy + m.r + 11, anchor: 'middle', text: m.text }, box: { x0: m.cx - w / 2, y0: m.cy + m.r + 2, x1: m.cx + w / 2, y1: m.cy + m.r + 2 + H } },
      { label: { x: m.cx, y: m.cy - m.r - 4, anchor: 'middle', text: m.text }, box: { x0: m.cx - w / 2, y0: m.cy - m.r - 3 - H, x1: m.cx + w / 2, y1: m.cy - m.r - 3 } },
    ];
    const fit = options.find(
      (o) => o.box.x0 >= bounds.x0 && o.box.x1 <= bounds.x1 && o.box.y0 >= bounds.y0 && o.box.y1 <= bounds.y1 && !taken.some((t, k) => k !== i && hits(o.box, t)),
    );
    if (fit) {
      out[i] = fit.label;
      taken.push(fit.box);
    }
  }
  return out;
}
