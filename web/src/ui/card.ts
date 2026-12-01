import { ICONS } from './icons';
// Tarjeta resumen descargable: se dibuja con Canvas en el navegador.
// Nada sale del dispositivo salvo que el jugador decida compartir el PNG.

export interface CardData {
  title: string;
  subtitle: string; // nivel · fecha
  overall: number; // progreso total 0–1, para el tamaño de la estrella
  heading: string; // «Coincidencias»
  coincidences: string[];
  lines: { label: string; text: string }[];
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
  viva: '#b8fff4',
  carmin: '#ff4d6d',
  escarcha: '#8fb8ff',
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

// La cumbre: círculo de tinta con el progreso total en su anillo y una montaña con bandera.
function summit(ctx: CanvasRenderingContext2D, x: number, y: number, level: number) {
  const r = 92;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.fillStyle = C.tinta;
  ctx.strokeStyle = C.pergamino;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (level > 0) {
    ctx.strokeStyle = C.estrella;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * Math.min(level, 0.9999));
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(x - 54, y - 56);
  ctx.scale(4.5, 4.5);
  ctx.strokeStyle = C.pergamino;
  ctx.lineWidth = 2 / 1.1;
  ctx.stroke(new Path2D(ICONS.cumbre));
  ctx.restore();
}

export async function renderCard(d: CardData): Promise<HTMLCanvasElement> {
  // Asegura que las fuentes están cargadas antes de dibujar.
  await Promise.all([`800 64px ${TITLE}`, `400 38px ${LORE}`, `400 30px ${UI}`].map((f) => document.fonts.load(f)));
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = C.abismo;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.2, 240, 0, W * 0.2, 240, 520);
  glow.addColorStop(0, 'rgba(169,139,255,0.22)');
  glow.addColorStop(1, 'rgba(169,139,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = C.tinta;
  ctx.lineWidth = 10;
  ctx.strokeRect(36, 36, W - 72, H - 72);
  ctx.strokeStyle = C.grieta;
  ctx.lineWidth = 3;
  ctx.strokeRect(46, 46, W - 92, H - 92);

  summit(ctx, W / 2, 210, d.overall);

  ctx.textAlign = 'center';
  ctx.fillStyle = C.pergamino;
  ctx.font = `800 70px ${TITLE}`;
  ctx.fillText(d.title.toUpperCase(), W / 2, 420);
  ctx.fillStyle = C.ceniza;
  ctx.font = `400 30px ${UI}`;
  ctx.fillText(d.subtitle, W / 2, 470);

  let y = 560;
  const left = 110;
  const width = W - 2 * left;
  ctx.textAlign = 'left';

  if (d.coincidences.length) {
    ctx.fillStyle = C.escarcha;
    ctx.font = `700 34px ${TITLE}`;
    ctx.fillText(d.heading.toUpperCase(), left, y);
    y += 54;
    ctx.font = `400 32px ${UI}`;
    for (const c of d.coincidences.slice(0, 3)) {
      ctx.fillStyle = C.estrella;
      ctx.fillText('+', left, y);
      ctx.fillStyle = C.pergamino;
      for (const line of wrap(ctx, c, width - 50)) {
        ctx.fillText(line, left + 50, y);
        y += 44;
      }
      y += 10;
    }
    y += 20;
  }

  for (const l of d.lines) {
    if (y > H - 220) break;
    ctx.fillStyle = C.estrella;
    ctx.font = `700 28px ${TITLE}`;
    ctx.fillText(l.label.toUpperCase(), left, y);
    y += 46;
    ctx.fillStyle = C.pergamino;
    ctx.font = `400 40px ${LORE}`;
    for (const line of wrap(ctx, l.text, width).slice(0, 3)) {
      ctx.fillText(line, left, y);
      y += 46;
    }
    y += 22;
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = C.ceniza;
  ctx.font = `400 26px ${UI}`;
  ctx.fillText(d.footer, W / 2, H - 120);
  ctx.fillStyle = C.estrella;
  ctx.font = `400 26px ${UI}`;
  ctx.fillText(d.url, W / 2, H - 80);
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
