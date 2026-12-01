// Formas de ilustración reutilizables: devuelven el atributo `d` de un path.
// Coordenadas locales: la base de cada forma está en y = 0 y crece hacia arriba (y negativa).

const f = (n: number) => Math.round(n * 10) / 10;

/** Pino de tres pisos. Devuelve el cuerpo, su mitad iluminada y el tronco. */
export function pine(cx: number, by: number, h: number): { body: string; light: string; trunk: string } {
  const w = h * 0.42;
  const t = by - h * 0.12; // el follaje empieza un poco sobre el suelo: se ve el tronco
  const hh = h * 0.88;
  const p = (dx: number, dy: number) => `${f(cx + dx)} ${f(t - dy)}`;
  const body =
    `M ${p(0, hh)} L ${p(-w * 0.45, hh * 0.64)} L ${p(-w * 0.26, hh * 0.64)} L ${p(-w * 0.75, hh * 0.32)} ` +
    `L ${p(-w * 0.5, hh * 0.32)} L ${p(-w, 0)} L ${p(w, 0)} L ${p(w * 0.5, hh * 0.32)} L ${p(w * 0.75, hh * 0.32)} ` +
    `L ${p(w * 0.26, hh * 0.64)} L ${p(w * 0.45, hh * 0.64)} Z`;
  const light =
    `M ${p(0, hh)} L ${p(w * 0.45, hh * 0.64)} L ${p(w * 0.26, hh * 0.64)} L ${p(w * 0.75, hh * 0.32)} ` +
    `L ${p(w * 0.5, hh * 0.32)} L ${p(w, 0)} L ${p(w * 0.15, 0)} L ${p(w * 0.1, hh * 0.3)} L ${p(0.5, hh * 0.62)} Z`;
  const trunk = `M ${f(cx - h * 0.04)} ${f(t)} V ${f(by)} H ${f(cx + h * 0.04)} V ${f(t)} Z`;
  return { body, light, trunk };
}

/** Mata redonda hecha de bultos. */
export function bush(cx: number, by: number, w: number): string {
  const h = w * 0.62;
  return (
    `M ${f(cx - w / 2)} ${f(by)} C ${f(cx - w / 2 - 4)} ${f(by - h * 0.6)}, ${f(cx - w * 0.25)} ${f(by - h)}, ${f(cx - w * 0.05)} ${f(by - h * 0.82)} ` +
    `C ${f(cx + w * 0.1)} ${f(by - h * 1.1)}, ${f(cx + w * 0.45)} ${f(by - h * 0.85)}, ${f(cx + w * 0.38)} ${f(by - h * 0.45)} ` +
    `C ${f(cx + w * 0.58)} ${f(by - h * 0.4)}, ${f(cx + w * 0.56)} ${f(by)}, ${f(cx + w / 2)} ${f(by)} Z`
  );
}

/** Cristal hexagonal inclinado `ang` grados: cara izquierda, cara derecha. */
export function crystal(cx: number, by: number, h: number, w: number, ang: number): { left: string; right: string } {
  const r = (ang * Math.PI) / 180;
  const rot = (x: number, y: number) => {
    const X = x * Math.cos(r) - y * Math.sin(r);
    const Y = x * Math.sin(r) + y * Math.cos(r);
    return `${f(cx + X)} ${f(by + Y)}`;
  };
  const tip = -h;
  const shoulder = -h * 0.72;
  const left = `M ${rot(-w / 2, 0)} L ${rot(-w / 2, shoulder)} L ${rot(0, tip)} L ${rot(0, 0)} Z`;
  const right = `M ${rot(0, 0)} L ${rot(0, tip)} L ${rot(w / 2, shoulder)} L ${rot(w / 2, 0)} Z`;
  return { left, right };
}

/** Roca irregular: semilla para que no salgan todas iguales. */
export function rock(cx: number, by: number, w: number, h: number, seed = 0): string {
  const k = (i: number) => 0.82 + (((seed * 7 + i * 13) % 10) / 10) * 0.3;
  return (
    `M ${f(cx - w / 2)} ${f(by)} L ${f(cx - w * 0.44)} ${f(by - h * 0.55 * k(1))} L ${f(cx - w * 0.18)} ${f(by - h * k(2))} ` +
    `L ${f(cx + w * 0.2)} ${f(by - h * 0.92 * k(3))} L ${f(cx + w * 0.46)} ${f(by - h * 0.48 * k(4))} L ${f(cx + w / 2)} ${f(by)} Z`
  );
}

/** Nube de algodón (base plana). */
export function cloud(cx: number, by: number, w: number): string {
  const h = w * 0.36;
  return (
    `M ${f(cx - w / 2)} ${f(by)} C ${f(cx - w / 2)} ${f(by - h * 0.7)}, ${f(cx - w * 0.3)} ${f(by - h * 0.8)}, ${f(cx - w * 0.2)} ${f(by - h * 0.6)} ` +
    `C ${f(cx - w * 0.15)} ${f(by - h * 1.2)}, ${f(cx + w * 0.2)} ${f(by - h * 1.25)}, ${f(cx + w * 0.18)} ${f(by - h * 0.62)} ` +
    `C ${f(cx + w * 0.35)} ${f(by - h * 0.9)}, ${f(cx + w * 0.52)} ${f(by - h * 0.5)}, ${f(cx + w / 2)} ${f(by)} Z`
  );
}

/** Flecha de cartel: tabla con punta hacia `dir` (1 derecha, -1 izquierda). */
export function signBoard(x: number, y: number, w: number, h: number, dir: 1 | -1): string {
  const tip = 7 * dir;
  if (dir === 1) return `M ${f(x)} ${f(y)} H ${f(x + w)} L ${f(x + w + tip)} ${f(y + h / 2)} L ${f(x + w)} ${f(y + h)} H ${f(x)} Z`;
  return `M ${f(x)} ${f(y)} H ${f(x - w)} L ${f(x - w + tip)} ${f(y + h / 2)} L ${f(x - w)} ${f(y + h)} H ${f(x)} Z`;
}
