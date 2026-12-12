import { describe, expect, it } from 'vitest';
import { META } from '../src/data/meta';
import { Game } from '../src/guardians/game';
import { adsLeft, newMeta, useAd } from '../src/meta/meta';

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

describe('Double Sugar video', () => {
  it('is offered once a day, then the energy price applies', () => {
    const s = newMeta(), day1 = Date.UTC(2026, 11, 12, 12), day2 = day1 + 86400000;
    expect(adsLeft(s, 'sugar', day1)).toBe(1);
    expect(useAd(s, 'sugar', day1)).toBe(true);
    expect(adsLeft(s, 'sugar', day1)).toBe(0);
    expect(useAd(s, 'sugar', day1)).toBe(false);
    expect(adsLeft(s, 'sugar', day2)).toBe(1);
    // It has its own count: energy videos are untouched.
    expect(adsLeft(s, 'energy', day1)).toBeGreaterThan(0);
  });
});
