import { describe, expect, it } from 'vitest';
import { META } from '../src/data/meta';
import { Game } from '../src/guardians/game';

describe('Double Sugar start', () => {
  it('multiplies the start Sugar on a solo stage, and only when asked', () => {
    const g = new Game('meadow', 1, { mode: 'solo', hero: 'momo' });
    g.stage = 17; g.reset('meadow');
    const normal = g.gold;
    g.startMul = META.energy.doubleMul; g.reset('meadow');
    expect(g.gold).toBe(normal * META.energy.doubleMul);
    g.startMul = 1; g.reset('meadow');
    expect(g.gold).toBe(normal);
  });
  it('does not touch co-op Sugar', () => {
    const a = new Game('twin', 1, { mode: 'solo', coop: true });
    const base = a.gold;
    a.startMul = 2; a.reset('twin');
    expect(a.gold).toBe(base);
  });
});
