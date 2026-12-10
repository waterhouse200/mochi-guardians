import { describe, expect, it } from 'vitest';
import { makeRng } from '../src/core/rng';
import { META } from '../src/data/meta';
import {
  buyRank, calendarReady, charBonus, chestReady, claimAll, claimCalendar, claimMilestone, claimQuest, claimableCount,
  fragNeed, metaBonus, newMeta, openChest, rankCost, recordRun, touchDay, upgradeChar,
} from '../src/meta/meta';
import { loadMeta, saveMeta } from '../src/meta/save';

const T0 = new Date(2026, 11, 10, 9, 0, 0).getTime();
const HOUR = 3600000, DAY = 24 * HOUR;
const rng = () => makeRng(1);

describe('base damage ranks', () => {
  it('cost 20 × 1.3^(r−1), +4% each, capped at 10', () => {
    const s = newMeta();
    s.candy = 100000;
    const costs: number[] = [];
    while (rankCost(s) !== null) { costs.push(rankCost(s)!); expect(buyRank(s)).toBe(true); }
    expect(costs.slice(0, 4)).toEqual([20, 26, 34, 44]);
    expect(s.rank).toBe(10);
    expect(buyRank(s)).toBe(false);
    expect(metaBonus(s).rank * META.rank.dmg).toBeCloseTo(0.4);
  });
  it('cannot buy without enough Star Candy', () => {
    const s = newMeta();
    s.candy = 19;
    expect(buyRank(s)).toBe(false);
    expect(s.rank).toBe(0);
  });
});

describe('character fragments', () => {
  it('stars cost 10/20/40/80 fragments and cap at +8%', () => {
    const s = newMeta();
    s.frags.pip = 9;
    expect(upgradeChar(s, 'pip')).toBe(false);
    s.frags.pip = 150;
    for (let i = 0; i < 4; i++) expect(upgradeChar(s, 'pip')).toBe(true);
    expect(s.frags.pip).toBe(0);
    expect(charBonus(s, 'pip')).toBe(0.08);
    expect(fragNeed(s, 'pip')).toBeNull();
    s.frags.pip = 999;
    expect(upgradeChar(s, 'pip')).toBe(false);
    expect(charBonus(s, 'taro')).toBe(0);
  });
});

describe('daily surprise', () => {
  it('opens once, then again 20 hours later', () => {
    const s = newMeta();
    expect(chestReady(s, T0)).toBe(true);
    const r = openChest(s, T0, rng())!;
    expect(r.candy).toBeGreaterThanOrEqual(20);
    expect(r.candy).toBeLessThanOrEqual(40);
    const frags = Object.values(r.frags).reduce((a, b) => a + b, 0);
    expect(frags).toBeGreaterThanOrEqual(3);
    expect(frags).toBeLessThanOrEqual(6);
    expect(s.candy).toBe(r.candy);
    expect(openChest(s, T0 + 19 * HOUR, rng())).toBeNull();
    expect(openChest(s, T0 + 20 * HOUR, rng())).not.toBeNull();
  });
});

describe('login calendar', () => {
  it('one claim per calendar day, loops after day 7', () => {
    const s = newMeta();
    expect(claimCalendar(s, T0, rng())!.candy).toBe(20);
    expect(calendarReady(s, T0 + HOUR)).toBe(false);
    expect(claimCalendar(s, T0 + HOUR, rng())).toBeNull();
    for (let d = 1; d < 7; d++) expect(claimCalendar(s, T0 + d * DAY, rng())).not.toBeNull();
    expect(s.cal.claimed).toBe(7);
    expect(claimCalendar(s, T0 + 7 * DAY, rng())!.candy).toBe(20);
    expect(s.cal.claimed).toBe(1);
  });
});

describe('runs, quests and milestones', () => {
  it('a Challenge run pays per 5 waves and gives fragments to guardians used', () => {
    const s = newMeta();
    const sum = recordRun(s, { mode: 'challenge', map: 'meadow', wave: 23, won: false, stars: 0, kills: 300, used: ['pip', 'ichi'] }, T0, rng());
    expect(sum.reward.candy).toBe(4 * 15);
    expect(Object.keys(sum.reward.frags).every((k) => k === 'pip' || k === 'ichi')).toBe(true);
    expect(Object.values(sum.reward.frags).reduce((a, b) => a + b, 0)).toBe(4);
    expect(sum.newBest).toBe(true);
    expect(sum.place).toBe(1);
    expect(s.bestWave).toBe(23);
    expect(s.candy).toBe(60);
  });
  it('the chart keeps the best 20 runs, highest first', () => {
    const s = newMeta();
    for (let w = 1; w <= 25; w++) recordRun(s, { mode: 'challenge', map: 'twin', wave: w, won: false, stars: 0, kills: 0, used: ['pip'] }, T0, rng());
    expect(s.runs.length).toBe(20);
    expect(s.runs[0].wave).toBe(25);
    expect(s.runs[19].wave).toBe(6);
    const low = recordRun(s, { mode: 'challenge', map: 'twin', wave: 2, won: false, stars: 0, kills: 0, used: ['pip'] }, T0, rng());
    expect(low.place).toBe(0);
    expect(low.newBest).toBe(false);
  });
  it('Solo pays in full on first clear and 25% on replay', () => {
    const s = newMeta();
    const first = recordRun(s, { mode: 'solo', map: 'meadow', wave: 10, won: true, stars: 3, kills: 80, used: ['pip'] }, T0, rng());
    expect(first.reward.candy).toBe(70);
    const again = recordRun(s, { mode: 'solo', map: 'meadow', wave: 10, won: true, stars: 3, kills: 80, used: ['pip'] }, T0, rng());
    expect(again.reward.candy).toBe(18);
    const lost = recordRun(s, { mode: 'solo', map: 'twin', wave: 4, won: false, stars: 0, kills: 20, used: ['pip'] }, T0, rng());
    expect(lost.reward.candy).toBe(0);
  });
  it('quests fill from runs, pay once, and reset the next day', () => {
    const s = newMeta();
    touchDay(s, T0);
    expect(claimQuest(s, 'waves', rng())).toBeNull();
    recordRun(s, { mode: 'challenge', map: 'meadow', wave: 16, won: false, stars: 0, kills: 160, used: ['pip'] }, T0, rng());
    const candy = s.candy;
    expect(claimQuest(s, 'waves', rng())!.candy).toBe(20);
    expect(claimQuest(s, 'waves', rng())).toBeNull();
    expect(claimQuest(s, 'kills', rng())!.candy).toBe(20);
    expect(claimQuest(s, 'reach', rng())!.candy).toBe(30);
    expect(s.candy).toBe(candy + 70);
    touchDay(s, T0 + DAY);
    expect(s.quests.waves).toBe(0);
    expect(s.quests.claimed).toEqual([]);
  });
  it('milestones pay once when the best wave reaches them; Claim all takes everything ready', () => {
    const s = newMeta();
    touchDay(s, T0);
    expect(claimMilestone(s, 10, rng())).toBeNull();
    recordRun(s, { mode: 'challenge', map: 'meadow', wave: 26, won: false, stars: 0, kills: 10, used: ['pip'] }, T0, rng());
    // calendar + waves quest + reach quest + milestones 10 and 25
    expect(claimableCount(s, T0)).toBe(5);
    const before = s.candy;
    const r = claimAll(s, T0, rng());
    expect(r.candy).toBe(20 + 20 + 30 + 30 + 60);
    expect(s.candy).toBe(before + r.candy);
    expect(claimableCount(s, T0)).toBe(0);
    expect(claimMilestone(s, 10, rng())).toBeNull();
  });
  it('login streak counts consecutive days', () => {
    const s = newMeta();
    touchDay(s, T0); touchDay(s, T0 + HOUR);
    expect(s.streak.count).toBe(1);
    touchDay(s, T0 + DAY);
    expect(s.streak.count).toBe(2);
    touchDay(s, T0 + 3 * DAY);
    expect(s.streak.count).toBe(1);
  });
});

describe('save', () => {
  it('round-trips and survives bad data', () => {
    const mem = new Map<string, string>();
    const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    const s = newMeta();
    s.candy = 123; s.stars.goma = 2; s.bestWave = 40;
    saveMeta(store, s);
    expect(loadMeta(store)).toEqual(s);
    for (const k of mem.keys()) mem.set(k, '{not json');
    expect(loadMeta(store)).toEqual(newMeta());
  });
});
