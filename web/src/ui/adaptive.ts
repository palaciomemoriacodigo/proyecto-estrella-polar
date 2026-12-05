// Lo aprendido de tu forma de jugar (D88), listo para las pantallas.
import { game } from '../state/game.svelte';
import { adaptOff, usage, type Usage } from '../lib/adapt';

/** Lo que el juego ha notado de ti ahora mismo, o null si la adaptación está apagada. */
export function learned(now: number = Date.now()): Usage | null {
  const { content, state, derived } = game;
  if (!content || !state || !derived || adaptOff(state)) return null;
  return usage(content, state, derived, now);
}
