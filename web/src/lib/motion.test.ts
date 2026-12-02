import { describe, expect, it } from 'vitest';
import { calmFor } from './motion';

describe('movimiento', () => {
  it('la elección del jugador manda sobre el sistema; sin elección, el sistema', () => {
    expect(calmFor('on', true)).toBe(false);
    expect(calmFor('off', false)).toBe(true);
    expect(calmFor(undefined, true)).toBe(true);
    expect(calmFor(undefined, false)).toBe(false);
  });
});
