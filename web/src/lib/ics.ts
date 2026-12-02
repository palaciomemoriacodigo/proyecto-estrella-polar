// Recordatorio en el calendario (D74): un fichero .ics que se genera en el navegador
// y se descarga. No se envía nada a ningún sitio: el jugador lo abre con su calendario.

export type Reminder = {
  uid: string;
  summary: string;
  description: string;
  url?: string;
  /** Día y hora locales del aviso (hora «flotante»: la del calendario de quien lo abre). */
  start: Date;
  minutes?: number;
};

const pad = (n: number) => String(n).padStart(2, '0');

/** Fecha y hora locales sin zona: 20261209T190000. */
function local(d: Date): string {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
}

/** Instante en UTC: 20261202T101500Z. */
function utc(d: Date): string {
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

/** Escapa un texto para iCalendar (RFC 5545, 3.3.11). */
export function escapeText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Parte una línea en trozos de 75 octetos como mucho, sin cortar un carácter UTF-8 por la mitad. */
export function fold(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    const limit = out.length ? 74 : 75; // las continuaciones empiezan con un espacio
    if (bytes + n > limit) {
      out.push(cur);
      cur = '';
      bytes = 0;
    }
    cur += ch;
    bytes += n;
  }
  out.push(cur);
  return out.join('\r\n ');
}

export function buildIcs(r: Reminder, now = new Date()): string {
  const end = new Date(r.start.getTime() + (r.minutes ?? 15) * 60_000);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Estrella Polar//Pequeños pasos//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${r.uid}`,
    `DTSTAMP:${utc(now)}`,
    `DTSTART:${local(r.start)}`,
    `DTEND:${local(end)}`,
    `SUMMARY:${escapeText(r.summary)}`,
    `DESCRIPTION:${escapeText(r.description)}`,
    ...(r.url ? [`URL:${r.url}`] : []),
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(r.summary)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

/** El día dentro de `days` días a la hora indicada (por defecto, las 19:00). */
export function inDays(days: number, hour = 19, from = new Date()): Date {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days, hour, 0, 0);
  return d;
}

export function downloadIcs(ics: string, filename: string) {
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
