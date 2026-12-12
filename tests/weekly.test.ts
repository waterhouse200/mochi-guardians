import { describe, expect, it } from 'vitest';
import { makeRng } from '../src/core/rng';
import { META } from '../src/data/meta';
import { claimWeekly, newMeta, recordRun, touchDay, weekKey, weeklyReady } from '../src/meta/meta';

const MON = new Date(2026, 11, 7, 12).getTime(); // a Monday
const base = { mode: 'solo' as const, map: 'twin' as never, wave: 10, won: true, stars: 3, kills: 50, used: ['pip' as never] };

describe('weekly quests and co-op rewards', () => {
  it('the week starts on Monday', () => {
    expect(weekKey(MON + 3 * 86400000)).toBe(weekKey(MON));
    expect(weekKey(MON + 7 * 86400000)).not.toBe(weekKey(MON));
  });
  it('a co-op game and a stage clear each tick their weekly quest once claimed; a new week resets', () => {
    const s = newMeta(), rng = makeRng(1);
    touchDay(s, MON);
    recordRun(s, { ...base, coop: true }, MON, rng);
    recordRun(s, { ...base, map: 'meadow' as never, stage: 1 }, MON, rng);
    expect(weeklyReady(s, 'coop') && weeklyReady(s, 'solo')).toBe(true);
    const r = claimWeekly(s, 'coop', rng)!;
    expect(r.candy).toBe(META.weekly[0].candy);
    expect(weeklyReady(s, 'coop')).toBe(false);
    touchDay(s, MON + 7 * 86400000);
    expect([s.weekly.coop, s.weekly.solo, s.weekly.claimed.length]).toEqual([0, 0, 0]);
  });
  it('co-op pays on waves cleared, more than a solo clear of the same length, every game, and more on Hell', () => {
    const rng = makeRng(2);
    const solo = recordRun(newMeta(), { ...base, map: 'meadow' as never }, MON, rng).reward.candy;
    const s = newMeta();
    const c1 = recordRun(s, { ...base, coop: true }, MON, rng).reward.candy;
    const c2 = recordRun(s, { ...base, coop: true }, MON, rng).reward.candy;
    const hell = recordRun(newMeta(), { ...base, coop: true, tier: 'abyss' }, MON, rng).reward.candy;
    expect(c1).toBeGreaterThan(solo);
    expect(c2).toBe(c1);
    expect(hell).toBe(c1 * META.stageBox.tierMul.abyss);
  });
});
