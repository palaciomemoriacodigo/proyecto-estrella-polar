import { ICONS } from './icons';
import { crystal, pine } from './scene/shapes';
// Tarjeta resumen descargable: se dibuja con Canvas en el navegador.
// Nada sale del dispositivo salvo que el jugador decida compartir el PNG.

export interface CardData {
  title: string;
  subtitle: string; // nivel · fecha
  overall: number; // progreso total 0–1
  heading: string; // «Coincidencias»
  coincidences: string[];
  lines: { label: string; text: string; color?: string }[];
  stats: { value: string; label: string }[]; // nivel, medallas, cartas, cumbre
  gear: string[]; // accesorios del búho
  footer: string;
  url: string;
}

const W = 1080;
const H = 1350;
const C = {
  abismo: '#120d18',
  niebla: '#1c1524',
  grieta: '#3f3150',
  tinta: '#0a070d',
  pergamino: '#efe6d8',
  ceniza: '#b9adc2',
  estrella: '#3ee6cf',
  carmin: '#ff4d6d',
  ambar: '#ffb23f',
};
const TITLE = '"Grenze", Georgia, serif';
const LORE = '"Grenze", Georgia, serif';
const UI = '"Inter Variable", system-ui, sans-serif';

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/** Rellena y perfila con tinta un trazado SVG. */
function shape(ctx: CanvasRenderingContext2D, d: string, fill: string, line = 5) {
  const p = new Path2D(d);
  ctx.fillStyle = fill;
  ctx.fill(p);
  if (line) {
    ctx.strokeStyle = C.tinta;
    ctx.lineWidth = line;
    ctx.stroke(p);
  }
}
function disc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, line = 0) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (line) {
    ctx.strokeStyle = C.tinta;
    ctx.lineWidth = line;
    ctx.stroke();
  }
}

/** El búho guía (mismo dibujo que ui/Guide.svelte), con sus accesorios. */
function owl(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, gear: string[]) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const L = 3.5;
  if (gear.includes('capa')) {
    shape(ctx, 'M24 58 C 6 76, 6 100, 20 110 L 80 110 C 94 100, 94 76, 76 58 Z', '#23486b', L);
    shape(ctx, 'M30 66 C 20 82, 20 98, 28 106 L 72 106 C 80 98, 80 82, 70 66 Z', '#2f5f87', 0);
  }
  ctx.strokeStyle = C.ambar;
  ctx.lineWidth = 3.5;
  ctx.stroke(new Path2D('M38 100 l-4 8 M42 100 v8 M46 100 l3 8 M58 100 l-3 8 M62 100 v8 M66 100 l4 8'));
  shape(ctx, 'M18 58 C 6 70, 8 90, 26 98 C 22 86, 24 70, 18 58 Z', '#3f2d5c', L);
  shape(ctx, 'M82 58 C 94 70, 92 90, 74 98 C 78 86, 76 70, 82 58 Z', '#3f2d5c', L);
  shape(ctx, 'M24 34 L16 8 L42 24 Z', '#5a4380', L);
  shape(ctx, 'M76 34 L84 8 L58 24 Z', '#5a4380', L);
  shape(ctx, 'M50 18 C 78 18, 88 46, 86 70 C 84 92, 68 102, 50 102 C 32 102, 16 92, 14 70 C 12 46, 22 18, 50 18 Z', '#5a4380', L);
  ctx.beginPath();
  ctx.ellipse(50, 82, 22, 17, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#e6d6bb';
  ctx.fill();
  shape(ctx, 'M50 36 C 40 28, 22 32, 22 48 C 22 60, 36 64, 50 58 C 64 64, 78 60, 78 48 C 78 32, 60 28, 50 36 Z', '#7d63a8', 0);
  for (const ex of [37, 63]) {
    disc(ctx, ex, 47, 11, C.pergamino, 3);
    disc(ctx, ex, 47, 6.5, C.estrella);
    disc(ctx, ex, 47, 3.3, C.tinta);
    disc(ctx, ex + 2.5, 44.5, 1.6, '#fff');
  }
  shape(ctx, 'M45 56 L55 56 L50 65 Z', C.ambar, 2.5);
  if (gear.includes('gorro')) {
    ctx.beginPath();
    ctx.ellipse(50, 26, 29, 5.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#8a6446';
    ctx.fill();
    ctx.strokeStyle = C.tinta;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    shape(ctx, 'M35 26 C 35 12, 41 5, 50 5 C 59 5, 65 12, 65 26 Z', '#a07a52', 2.5);
    shape(ctx, 'M35.5 20 H 64.5 V 25 H 35.5 Z', C.carmin, 0);
  }
  shape(ctx, 'M24 64 Q 50 76 76 64 L 77 72 Q 50 84 23 72 Z', C.carmin, 3);
  shape(ctx, 'M64 74 L 76 94 L 66 92 L 60 77 Z', C.carmin, 3);
  if (gear.includes('capa')) disc(ctx, 34, 70, 3.5, C.ambar, 2.5);
  if (gear.includes('farol')) {
    ctx.globalAlpha = 0.3;
    disc(ctx, 92, 84, 14, C.ambar);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = C.tinta;
    ctx.lineWidth = 2.5;
    ctx.stroke(new Path2D('M86 72 Q 92 64 98 72'));
    shape(ctx, 'M87 76 h10 v13 h-10 Z', C.ambar, 2.5);
    shape(ctx, 'M86 72 h12 v4 h-12 Z', '#5d5468', 2.5);
  }
  ctx.restore();
}

/** Cabecera: la montaña con bandera, el camino, bosque y cristales, la hoguera y el búho. */
function scene(ctx: CanvasRenderingContext2D, gear: string[]) {
  const top = 60;
  const bottom = 470;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(60, top, W - 120, bottom - top, 28);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, top, 0, bottom);
  sky.addColorStop(0, '#2b1830');
  sky.addColorStop(1, '#120d18');
  ctx.fillStyle = sky;
  ctx.fillRect(0, top, W, bottom - top);
  const sun = ctx.createRadialGradient(300, 330, 0, 300, 330, 220);
  sun.addColorStop(0, 'rgba(255,106,61,0.45)');
  sun.addColorStop(1, 'rgba(255,106,61,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, top, W, bottom - top);
  disc(ctx, 300, 330, 62, '#ff8a3d', 5);
  // sierra lejana y montaña con nieve y bandera
  shape(ctx, 'M40 380 L150 270 L240 330 L330 250 L420 320 L600 260 L700 310 L800 240 L900 300 L1040 260 V480 H40 Z', '#1f172b', 5);
  shape(ctx, 'M470 420 L700 150 Q 740 104 780 150 L1010 420 Z', '#34284a', 6);
  shape(ctx, 'M740 126 Q 762 134 780 150 L1010 420 L860 420 Z', '#463862', 0);
  shape(ctx, 'M672 186 L700 150 Q 740 104 780 150 L808 184 L782 176 L766 198 L748 178 L728 200 L712 180 Z', C.pergamino, 5);
  ctx.strokeStyle = C.pergamino;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(740, 128);
  ctx.lineTo(740, 66);
  ctx.stroke();
  shape(ctx, 'M740 66 L 790 80 L 740 96 Z', C.carmin, 4);
  // suelo y camino hacia la montaña
  shape(ctx, 'M40 410 Q 300 370 560 405 T 1040 400 V 480 H 40 Z', '#1b1426', 0);
  shape(ctx, 'M430 480 C 470 450, 650 440, 700 418 C 720 410, 735 400, 742 392 L 752 392 C 748 404, 730 420, 712 430 C 660 452, 560 462, 560 480 Z', '#4a3b4c', 5);
  // bosque a la izquierda, cristales a la derecha
  for (const [px, py, ph] of [[110, 470, 170], [190, 478, 210], [270, 472, 150]]) {
    const p = pine(px, py, ph);
    shape(ctx, p.trunk, '#6b4a35', 4);
    shape(ctx, p.body, '#18493f', 5);
    shape(ctx, p.light, '#2b7a64', 0);
    ctx.strokeStyle = C.tinta;
    ctx.lineWidth = 5;
    ctx.stroke(new Path2D(p.body));
  }
  for (const [cx, cy, ch, cw, a] of [[930, 470, 120, 34, 0], [890, 470, 80, 24, -24], [972, 470, 70, 22, 26]]) {
    const c = crystal(cx, cy, ch, cw, a);
    shape(ctx, c.left, '#ff8a3d', 4);
    shape(ctx, c.right, '#ffd49a', 4);
  }
  // hoguera y búho
  const fire = ctx.createRadialGradient(560, 440, 0, 560, 440, 60);
  fire.addColorStop(0, 'rgba(255,178,63,0.5)');
  fire.addColorStop(1, 'rgba(255,178,63,0)');
  ctx.fillStyle = fire;
  ctx.fillRect(480, 360, 160, 120);
  shape(ctx, 'M 560 462 C 540 448, 552 424, 560 404 C 568 424, 582 446, 560 462 Z', C.ambar, 4);
  owl(ctx, 380, 300, 1.55, gear);
  ctx.restore();
  ctx.strokeStyle = C.tinta;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(60, top, W - 120, bottom - top, 28);
  ctx.stroke();
}

export async function renderCard(d: CardData): Promise<HTMLCanvasElement> {
  // Asegura que las fuentes están cargadas antes de dibujar.
  await Promise.all([`800 64px ${TITLE}`, `400 38px ${LORE}`, `400 30px ${UI}`, `700 30px ${UI}`].map((f) => document.fonts.load(f)));
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.fillStyle = C.abismo;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.8, 900, 0, W * 0.8, 900, 600);
  glow.addColorStop(0, 'rgba(169,139,255,0.16)');
  glow.addColorStop(1, 'rgba(169,139,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  scene(ctx, d.gear);

  // Rótulo sobre el cielo, con la sombra de cartel del juego.
  ctx.textAlign = 'left';
  ctx.font = `800 88px ${TITLE}`;
  for (const [dx, col] of [[8, C.tinta], [4, C.carmin], [0, C.pergamino]] as const) {
    ctx.fillStyle = col;
    ctx.fillText(d.title, 100 + dx, 168 + dx);
  }
  ctx.font = `600 30px ${UI}`;
  ctx.fillStyle = C.tinta;
  ctx.fillText(d.subtitle, 107, 217);
  ctx.fillStyle = C.pergamino;
  ctx.fillText(d.subtitle, 104, 214);

  // Fila de logros: nivel, medallas, cartas y cumbre.
  let y = 520;
  const n = d.stats.length;
  const gap = 16;
  const sw = (W - 120 - gap * (n - 1)) / n;
  d.stats.forEach((st, i) => {
    const x = 60 + i * (sw + gap);
    ctx.fillStyle = C.tinta;
    ctx.beginPath();
    ctx.roundRect(x, y + 6, sw, 110, 20);
    ctx.fill();
    ctx.fillStyle = C.niebla;
    ctx.strokeStyle = C.tinta;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(x, y, sw, 110, 20);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = C.pergamino;
    ctx.font = `800 46px ${TITLE}`;
    ctx.fillText(st.value, x + sw / 2, y + 56);
    ctx.fillStyle = C.ceniza;
    ctx.font = `400 22px ${UI}`;
    ctx.fillText(st.label, x + sw / 2, y + 90);
  });
  y += 180;

  const left = 100;
  const width = W - 2 * left;
  ctx.textAlign = 'left';
  if (d.coincidences.length) {
    ctx.fillStyle = C.pergamino;
    ctx.font = `800 40px ${TITLE}`;
    ctx.fillText(d.heading, left, y);
    y += 52;
    ctx.font = `400 30px ${UI}`;
    for (const c of d.coincidences.slice(0, 2)) {
      // sello del hallazgo: círculo turquesa con un puente
      disc(ctx, left + 22, y - 10, 24, C.estrella, 4);
      ctx.save();
      ctx.translate(left + 8, y - 24);
      ctx.scale(1.15, 1.15);
      ctx.strokeStyle = C.tinta;
      ctx.lineWidth = 2.2;
      ctx.stroke(new Path2D(ICONS.puente));
      ctx.restore();
      ctx.fillStyle = C.pergamino;
      for (const line of wrap(ctx, c, width - 70).slice(0, 2)) {
        ctx.fillText(line, left + 66, y);
        y += 40;
      }
      y += 16;
    }
    y += 14;
  }

  for (const l of d.lines) {
    if (y > H - 250) break;
    ctx.fillStyle = l.color ?? C.estrella;
    ctx.beginPath();
    ctx.roundRect(left, y - 30, 14, 14, 3);
    ctx.fill();
    ctx.font = `700 28px ${UI}`;
    ctx.fillText(l.label, left + 26, y - 16);
    y += 26;
    ctx.fillStyle = C.pergamino;
    ctx.font = `400 38px ${LORE}`;
    for (const line of wrap(ctx, l.text, width).slice(0, 2)) {
      ctx.fillText(line, left, y);
      y += 44;
    }
    y += 26;
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = C.ceniza;
  ctx.font = `400 26px ${UI}`;
  ctx.fillText(d.footer, W / 2, H - 110);
  ctx.fillStyle = C.estrella;
  ctx.fillText(d.url, W / 2, H - 70);
  return canvas;
}

/** Comparte con el menú del sistema si se puede; si no, descarga el PNG. */
export async function shareOrDownload(canvas: HTMLCanvasElement, filename: string, title: string): Promise<'shared' | 'downloaded'> {
  const blob: Blob = await new Promise((res) => canvas.toBlob((b) => res(b!), 'image/png'));
  const file = new File([blob], filename, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch {
      /* cancelado: se descarga */
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return 'downloaded';
}
