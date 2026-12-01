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
  abismo: '#0b0d14',
  niebla: '#141826',
  grieta: '#2e3550',
  pergamino: '#e8e4d8',
  ceniza: '#a7a3b8',
  estrella: '#f2c46d',
  viva: '#ffe3a3',
  escarcha: '#7fb3c8',
};
const TITLE = '"Cinzel", "Times New Roman", serif';
const LORE = '"EB Garamond", Georgia, serif';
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

function star(ctx: CanvasRenderingContext2D, x: number, y: number, level: number) {
  const r = 56 + 44 * level;
  const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
  halo.addColorStop(0, 'rgba(242,196,109,0.45)');
  halo.addColorStop(1, 'rgba(242,196,109,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
  ctx.fill();
  const rays = 4 + Math.round(level * 8);
  ctx.strokeStyle = 'rgba(242,196,109,0.6)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < rays; i++) {
    const a = ((Math.PI * 2) / rays) * i;
    const k = i % 2 ? 1.5 : 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9);
    ctx.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k);
    ctx.stroke();
  }
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI / 4) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.32;
    ctx[i ? 'lineTo' : 'moveTo'](x + rr * Math.cos(a), y + rr * Math.sin(a));
  }
  ctx.closePath();
  ctx.fillStyle = C.viva;
  ctx.fill();
  ctx.strokeStyle = C.estrella;
  ctx.lineWidth = 3;
  ctx.stroke();
}

export async function renderCard(d: CardData): Promise<HTMLCanvasElement> {
  // Asegura que las fuentes están cargadas antes de dibujar.
  await Promise.all([`700 64px ${TITLE}`, `italic 38px ${LORE}`, `400 30px ${UI}`].map((f) => document.fonts.load(f)));
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createRadialGradient(W / 2, -100, 0, W / 2, -100, H);
  bg.addColorStop(0, '#1d1a14');
  bg.addColorStop(0.5, C.abismo);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = C.grieta;
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  star(ctx, W / 2, 210, d.overall);

  ctx.textAlign = 'center';
  ctx.fillStyle = C.pergamino;
  ctx.font = `700 64px ${TITLE}`;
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
      ctx.fillText('✦', left, y);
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
    ctx.font = `italic 38px ${LORE}`;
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
