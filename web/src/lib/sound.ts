// Sonidos del juego sintetizados con Web Audio: sin ficheros, sin coste y sin red.
// Siempre apagados salvo que el jugador los encienda en Ajustes (`settings.sound`).
// Volumen bajo y notas cortas: acompañan, no reclaman atención.

export type Cue = 'pick' | 'step' | 'light' | 'level' | 'region' | 'walk';

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Una nota con envolvente rápida (ataque corto, caída suave). */
function note(a: AudioContext, freq: number, at: number, dur: number, type: OscillatorType, vol: number) {
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(a.destination);
  o.start(at);
  o.stop(at + dur + 0.02);
}

// Escala pentatónica: cualquier combinación suena bien.
const C5 = 523.25, D5 = 587.33, E5 = 659.25, G5 = 783.99, A5 = 880, C6 = 1046.5, E6 = 1318.5, G4 = 392;

const CUES: Record<Cue, [number, number, number, OscillatorType, number][]> = {
  pick: [[E6, 0, 0.05, 'square', 0.025]],
  step: [[G5, 0, 0.08, 'triangle', 0.06], [C6, 0.06, 0.1, 'triangle', 0.05]],
  walk: [[G4, 0, 0.05, 'triangle', 0.035]],
  light: [[C5, 0, 0.16, 'triangle', 0.08], [E5, 0.09, 0.16, 'triangle', 0.08], [G5, 0.18, 0.2, 'triangle', 0.08], [C6, 0.27, 0.34, 'triangle', 0.07]],
  level: [[C5, 0, 0.14, 'square', 0.04], [E5, 0.1, 0.14, 'square', 0.04], [G5, 0.2, 0.14, 'square', 0.04], [C6, 0.3, 0.5, 'triangle', 0.08], [E6, 0.3, 0.5, 'triangle', 0.04]],
  region: [[D5, 0, 0.2, 'triangle', 0.06], [A5, 0.14, 0.24, 'triangle', 0.06], [E6, 0.3, 0.45, 'sine', 0.06]],
};

/** Suena `cue` solo si el jugador encendió el sonido. Nunca lanza errores. */
export function play(cue: Cue, enabled: boolean | undefined): void {
  if (!enabled) return;
  try {
    const a = audio();
    if (!a) return;
    const t0 = a.currentTime + 0.01;
    for (const [f, at, dur, type, vol] of CUES[cue]) note(a, f, t0 + at, dur, type, vol);
  } catch {
    /* sin audio: el juego sigue igual */
  }
}
