import { describe, expect, it } from 'vitest';
import { makeRng } from '../src/core/rng';
import { META } from '../src/data/meta';
import { claimAll, claimCalendar, grantPack, newMeta, openChest, recordRun, specialChest, specialFrags } from '../src/meta/meta';

const T0 = Date.UTC(2026, 11, 11, 12);

describe('Special Tokens', () => {
  it('nothing you can do by playing gives any', () => {
    const s = newMeta(), rng = makeRng(3);
    for (let day = 0; day < 10; day++) {
      const now = T0 + day * 86400000;
      openChest(s, now, rng); claimCalendar(s, now, rng);
      recordRun(s, { mode: 'challenge', map: 'meadow', wave: 30 + day, won: false, stars: 0, kills: 400, used: ['pip'] }, now, rng);
      recordRun(s, { mode: 'solo', map: 'meadow', wave: 10, won: true, stars: 3, kills: 80, used: ['pip'], stage: day + 1 }, now, rng);
      claimAll(s, now, rng);
    }
    expect(s.candy).toBeGreaterThan(0);
    expect(s.special).toBe(0);
  });
  it('a confirmed pack adds its tokens', () => {
    const s = newMeta();
    expect(grantPack(s, 'pouch')).toBe(true);
    expect(s.special).toBe(300);
  });
  it('spending needs the tokens, and the free Daily Surprise keeps its own timer', () => {
    const s = newMeta(), rng = makeRng(5);
    expect(specialChest(s, rng)).toBeNull();
    expect(specialFrags(s)).toBeNull();
    grantPack(s, 'handful');
    const at = s.chestAt, r = specialChest(s, rng)!;
    expect(r.candy).toBeGreaterThanOrEqual(META.chest.candy[0]);
    expect(s.chestAt).toBe(at);
    expect(s.special).toBe(100 - META.special.chestCost);
    grantPack(s, 'handful');
    const before = { ...s.frags };
    expect(specialFrags(s)).not.toBeNull();
    for (const k of s.loadout) expect(s.frags[k] - before[k]).toBe(META.special.fragEach);
  });
});

describe('co-op runs are rewarded like any other', () => {
  it('a co-op Challenge run earns Star Candy and goes on the ranking', () => {
    const s = newMeta();
    const sum = recordRun(s, { mode: 'challenge', map: 'lanes', wave: 12, won: false, stars: 0, kills: 100, used: ['pip'], coop: true }, T0, makeRng(1));
    expect(sum.reward.candy).toBeGreaterThan(0);
    expect(s.runs[0]).toMatchObject({ wave: 12, coop: true });
  });
  it('a co-op Level 1 win earns Star Candy', () => {
    const s = newMeta();
    expect(recordRun(s, { mode: 'solo', map: 'lanes', wave: 10, won: true, stars: 2, kills: 80, used: ['pip'], coop: true, stage: 1 }, T0, makeRng(1)).reward.candy).toBeGreaterThan(0);
    expect(s.stages).toEqual([]); // co-op does not move the solo journey
  });
});
