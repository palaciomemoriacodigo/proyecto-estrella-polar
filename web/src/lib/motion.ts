// ¿Hay que evitar el movimiento? (D55) El jugador puede elegirlo en Ajustes
// (`settings.motion`: 'on' con animaciones, 'off' sin ellas); si no elige, se sigue
// el ajuste del sistema «reducir movimiento». Se refleja en <html data-motion>.

export type Motion = 'on' | 'off';

export function systemReduces(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Decide con la elección del jugador; sin elección, manda el sistema. */
export function calmFor(choice: Motion | undefined, system: boolean): boolean {
  return choice === 'on' ? false : choice === 'off' ? true : system;
}

/** Lo que vale ahora mismo en la página. */
export function calm(): boolean {
  const m = typeof document === 'undefined' ? undefined : document.documentElement.dataset.motion;
  return calmFor(m === 'on' || m === 'off' ? m : undefined, systemReduces());
}
