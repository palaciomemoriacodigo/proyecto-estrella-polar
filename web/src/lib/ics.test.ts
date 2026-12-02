import { describe, expect, it } from 'vitest';
import { buildIcs, escapeText, fold, inDays } from './ics';

describe('recordatorio .ics', () => {
  it('escapa comas, puntos y coma, barras y saltos de línea', () => {
    expect(escapeText('a, b; c\\d\ne')).toBe('a\\, b\\; c\\\\d\\ne');
  });

  it('parte las líneas largas a 75 octetos sin romper caracteres', () => {
    const line = 'SUMMARY:' + 'ñ'.repeat(60); // 8 + 120 octetos
    const parts = fold(line).split('\r\n');
    const enc = new TextEncoder();
    expect(parts.length).toBeGreaterThan(1);
    expect(enc.encode(parts[0]).length).toBeLessThanOrEqual(75);
    for (const p of parts.slice(1)) {
      expect(p.startsWith(' ')).toBe(true);
      expect(enc.encode(p).length).toBeLessThanOrEqual(75);
    }
    expect(parts.map((p, i) => (i ? p.slice(1) : p)).join('')).toBe(line);
  });

  it('genera un evento con hora local, aviso y líneas CRLF', () => {
    const ics = buildIcs(
      { uid: 's1-20261209@estrella-polar', summary: 'Estrella Polar: caminar, diez minutos', description: '¿Cómo fue?', url: 'https://x.test/#/pasos', start: new Date(2026, 11, 9, 19, 0) },
      new Date(Date.UTC(2026, 11, 2, 10, 15, 0)),
    );
    expect(ics).toContain('DTSTART:20261209T190000\r\n');
    expect(ics).toContain('DTEND:20261209T191500\r\n');
    expect(ics).toContain('DTSTAMP:20261202T101500Z\r\n');
    expect(ics).toContain('SUMMARY:Estrella Polar: caminar\\, diez minutos\r\n');
    expect(ics).toContain('BEGIN:VALARM');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics.split('\r\n').every((l) => !l.includes('\n'))).toBe(true);
  });

  it('calcula el día del aviso a las 19:00, también al cambiar de mes', () => {
    const d = inDays(7, 19, new Date(2026, 11, 28, 23, 30));
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2027, 0, 4, 19]);
  });
});
