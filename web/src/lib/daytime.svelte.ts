// Momento del día según la hora local del jugador (D50): cambia la luz del juego,
// nunca lo que se puede hacer. Se comprueba cada pocos minutos. Para probar un
// momento concreto: ?momento=amanecer|dia|atardecer|noche en la dirección.

export type Phase = 'amanecer' | 'dia' | 'atardecer' | 'noche';
const PHASES: Phase[] = ['amanecer', 'dia', 'atardecer', 'noche'];

/** De 6 a 9 amanece, de 9 a 18 es de día, de 18 a 21 atardece y el resto es de noche. */
export function phaseAt(hour: number): Phase {
  if (hour >= 6 && hour < 9) return 'amanecer';
  if (hour >= 9 && hour < 18) return 'dia';
  if (hour >= 18 && hour < 21) return 'atardecer';
  return 'noche';
}

function forced(): Phase | null {
  if (typeof location === 'undefined') return null;
  const q = new URLSearchParams(location.search).get('momento');
  return q && (PHASES as string[]).includes(q) ? (q as Phase) : null;
}

export const daytime = $state<{ phase: Phase }>({ phase: phaseAt(new Date().getHours()) });

/** Pone el momento en `<html data-momento>` (para el CSS) y lo mantiene al día. */
export function startClock(): () => void {
  const tick = () => {
    daytime.phase = forced() ?? phaseAt(new Date().getHours());
    document.documentElement.dataset.momento = daytime.phase;
  };
  tick();
  const id = setInterval(tick, 5 * 60 * 1000);
  return () => clearInterval(id);
}
