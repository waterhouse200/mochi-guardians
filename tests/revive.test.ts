import { describe, expect, it } from 'vitest';
import { Game } from '../src/guardians/game';

describe('revive', () => {
  it('a lost run comes back with the given jars; a quit or a win does not', () => {
    const g = new Game('meadow', 1);
    g.startWave();
    g.jars = 1; g.quit();
    expect(g.revive(5)).toBe(false); // quit from the menu
    g.reset('meadow'); g.startWave();
    (g as unknown as { endGame(w: boolean): void }).endGame(false);
    expect(g.over).toBe(true);
    expect(g.revive(5)).toBe(true);
    expect([g.over, g.jars]).toEqual([false, 5]);
    (g as unknown as { endGame(w: boolean): void }).endGame(true);
    expect(g.revive(5)).toBe(false);
  });
});
