import { META, OWNER_GC_IDS } from '../src/data/meta';
import { describe, expect, it } from 'vitest';
import { makeRng } from '../src/core/rng';
import {
  spendEnergy,
  toggleLoadout,
  useTeam,
  buyRank, calendarReady, charBonus, chestReady, claimAll, claimCalendar, claimMilestone, claimQuest, claimableCount,
  fragNeed, maxSpeed, metaBonus, newMeta, openChest, rankCost, rankCap, needsEvolve, levelCost, RANK_TOP, mazeRuns, recordRun, touchDay, upgradeChar, canWear,
} from '../src/meta/meta';
import { SAVE_KEY, loadMeta, saveMeta } from '../src/meta/save';

const T0 = new Date(2026, 11, 10, 9, 0, 0).getTime();
const HOUR = 3600000, DAY = 24 * HOUR;
const rng = () => makeRng(1);

describe('mochi levels', () => {
  it('each mochi has its own level: costs and damage from the owner table, capped at 10', () => {
    const s = newMeta();
    s.candy = 100000;
    const costs: number[] = [];
    while (rankCost(s, 'pip') !== null) { costs.push(rankCost(s, 'pip')!); expect(buyRank(s, 'pip')).toBe(true); }
    expect(costs).toEqual([30, 50, 80, 120, 180, 220, 280, 350, 425, 525]);
    expect(s.ranks.pip).toBe(10);
    expect(buyRank(s, 'pip')).toBe(false);
    expect(s.ranks.ichi).toBe(0); // nobody else moved
    const m = metaBonus(s);
    expect(m.rank).toBe(0);
    expect(m.char.pip).toBeCloseTo(0.18);
    expect(m.char.ichi).toBe(0);
  });
  it('the hero fights at the average level of the line-up, rounded down', () => {
    const s = newMeta();
    s.loadout = ['pip', 'ichi'];
    s.ranks.pip = 5; s.ranks.ichi = 2;
    expect(metaBonus(s).heroRank).toBe(3);
  });
  it('each evolution unlocks 5 more levels, dearer than level 10; 5 stars reach level 35', () => {
    const s = newMeta();
    s.candy = 1e7;
    while (buyRank(s, 'pip'));
    expect(s.ranks.pip).toBe(10);
    expect(needsEvolve(s, 'pip')).toBe(true);
    s.frags.pip = 10000;
    expect(upgradeChar(s, 'pip')).toBe(true); // 1 star
    expect(rankCap(s, 'pip')).toBe(15);
    expect(rankCost(s, 'pip')).toBe(575); // level 11 in the owner table
    expect(rankCost(s, 'pip')!).toBeGreaterThan(levelCost(9));
    while (buyRank(s, 'pip'));
    expect(s.ranks.pip).toBe(15);
    while (upgradeChar(s, 'pip'));
    while (buyRank(s, 'pip'));
    expect(s.ranks.pip).toBe(RANK_TOP);
    expect(RANK_TOP).toBe(35);
    expect(needsEvolve(s, 'pip')).toBe(false);
    expect(rankCost(s, 'pip')).toBeNull();
    // top level, times the 5-star bonus
    expect(metaBonus(s).char.pip).toBeCloseTo((1 + META.levels.dmg[34]) * (1 + META.star.bonus[5]) - 1);
  });
  it('evolve levels do not raise the hero past the normal 10-level scale', () => {
    const s = newMeta();
    s.loadout = ['pip', 'ichi'];
    s.ranks.pip = 30; s.ranks.ichi = 10;
    expect(metaBonus(s).heroRank).toBe(10);
  });
  it('a save keeps levels above 10', () => {
    const s = newMeta();
    s.stars.pip = 4; s.ranks.pip = 27;
    const mem = new Map<string, string>(), store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    saveMeta(store, s);
    expect(loadMeta(store).ranks.pip).toBe(27);
  });
  it('cannot buy without enough Star Candy', () => {
    const s = newMeta();
    s.candy = 29;
    expect(buyRank(s, 'pip')).toBe(false);
    expect(s.ranks.pip).toBe(0);
  });
});

describe('character fragments', () => {
  it('stars start at 0★ and cost 15/45/85/135/175 fragments; capped at +8% (owner 2026-12-17)', () => {
    const s = newMeta();
    expect(s.stars.pip).toBe(0);
    s.frags.pip = 14;
    expect(upgradeChar(s, 'pip')).toBe(false);
    s.frags.pip = 455;
    for (let i = 0; i < 5; i++) expect(upgradeChar(s, 'pip')).toBe(true);
    expect(s.stars.pip).toBe(5);
    expect(s.frags.pip).toBe(0);
    expect(charBonus(s, 'pip')).toBe(0.08);
    expect(fragNeed(s, 'pip')).toBeNull();
    s.frags.pip = 999;
    expect(upgradeChar(s, 'pip')).toBe(false);
    expect(charBonus(s, 'taro')).toBe(0);
  });
});

describe('0★ start (owner 2026-12-17)', () => {
  const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
  it('1★ keeps the Classic look; 2★ unlocks Sprinkle and wears it', () => {
    const s = newMeta();
    s.frags.pip = 60;
    upgradeChar(s, 'pip');
    expect([s.stars.pip, s.skins.pip, canWear(s, 'pip', 1)]).toEqual([1, 0, false]);
    upgradeChar(s, 'pip');
    expect([s.stars.pip, s.skins.pip, canWear(s, 'pip', 1)]).toEqual([2, 1, true]);
  });
  it('an older save moves every mochi up one star and keeps its look', () => {
    const store = mem();
    const old = newMeta() as Partial<ReturnType<typeof newMeta>>;
    delete old.starsV;
    old.stars!.pip = 1; old.skins!.pip = 1; old.stars!.ichi = 4; old.ranks!.ichi = 30;
    store.setItem(SAVE_KEY, JSON.stringify(old));
    const s = loadMeta(store);
    expect([s.stars.pip, s.skins.pip, s.stars.taro, s.stars.ichi, s.ranks.ichi]).toEqual([2, 1, 1, 5, 30]);
    saveMeta(store, s);
    expect(loadMeta(store).stars.pip).toBe(2); // only once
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
  it('each maze and difficulty has its own ranking of the best 5 runs', () => {
    const s = newMeta(), run = (map: 'maze' | 'meadow', wave: number, tier?: 'hard') => recordRun(s, { mode: 'challenge', map, wave, won: false, stars: 0, kills: 0, used: ['pip'], tier }, T0, rng());
    for (let w = 1; w <= 8; w++) run('maze', w * 10);
    expect(mazeRuns(s, 'maze', false, 'easy').map((r) => r.wave)).toEqual([80, 70, 60, 50, 40]);
    // A modest run on another maze is #1 there, however deep the runs on Mochi Maze went.
    expect(run('meadow', 12).place).toBe(1);
    expect(run('meadow', 20).place).toBe(1);
    expect(run('maze', 55).place).toBe(4);
    expect(run('maze', 3).place).toBe(0);
    // Difficulties are ranked apart too.
    expect(run('maze', 9, 'hard').place).toBe(1);
    expect(mazeRuns(s, 'maze', false, 'easy').length).toBe(5);
    expect(mazeRuns(s, 'meadow', false, 'easy').map((r) => r.wave)).toEqual([20, 12]);
    expect(s.runs.length).toBe(8);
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

describe('energy', () => {
  it('a game costs 5, one comes back every 15 minutes up to 30, and bonus energy can go above the cap', async () => {
    const { addEnergy, energyNextIn, newMeta, spendEnergy, tickEnergy } = await import('../src/meta/meta');
    const { META } = await import('../src/data/meta');
    const E = META.energy, MIN = 60000, t0 = 1_000_000_000;
    const s = newMeta();
    expect(s.energy).toBe(E.start);
    expect(tickEnergy(s, t0 + 999 * MIN)).toBe(E.start); // above the cap nothing regenerates
    s.energy = E.max + 1; // 31 stays 31: no refill above the limit, and nothing is taken away
    expect(tickEnergy(s, t0 + 5000 * MIN)).toBe(E.max + 1);
    s.energy = E.start;
    s.energy = 7; s.energyAt = t0;
    expect(spendEnergy(s, t0)).toBe(true);
    expect(s.energy).toBe(2);
    expect(spendEnergy(s, t0)).toBe(false);
    expect(s.energy).toBe(2);
    expect(energyNextIn(s, t0 + 5 * MIN)).toBe(10 * MIN);
    expect(tickEnergy(s, t0 + 44 * MIN)).toBe(4); // two full intervals, the partial one is kept
    expect(energyNextIn(s, t0 + 44 * MIN)).toBe(1 * MIN);
    expect(tickEnergy(s, t0 + 10000 * MIN)).toBe(E.max);
    expect(energyNextIn(s, t0 + 10000 * MIN)).toBe(0);
    addEnergy(s, E.video, t0 + 10000 * MIN);
    expect(s.energy).toBe(E.max + E.video);
    expect(spendEnergy(s, t0 + 10001 * MIN)).toBe(true);
    expect(s.energy).toBe(E.max + E.video - E.cost);
  });
});

describe('energy for tokens', () => {
  it('tokens buy 10 energy, even above the limit; not without tokens', async () => {
    const { buyEnergy, newMeta } = await import('../src/meta/meta');
    const { META } = await import('../src/data/meta');
    const s = newMeta();
    expect(buyEnergy(s, T0)).toBe(false);
    s.special = META.energy.tokenCost + 1;
    expect(buyEnergy(s, T0)).toBe(true);
    expect([s.special, s.energy]).toEqual([1, META.energy.start + META.energy.tokenGain]);
    expect(buyEnergy(s, T0)).toBe(false);
  });
});

describe('saved team sets', () => {
  it('keeps three line-ups, edits only the one in use, and survives a save', () => {
    const s = newMeta();
    expect(s.teams.length).toBe(3);
    expect(s.loadout).toBe(s.teams[0]);
    const first = [...s.loadout], out = first[0];
    expect(useTeam(s, 1)).toBe(true);
    toggleLoadout(s, out);
    expect(s.loadout).not.toContain(out);
    expect(s.teams[0]).toEqual(first);
    expect(useTeam(s, 3)).toBe(false);
    const mem: Record<string, string> = {}, store = { getItem: (k: string) => mem[k] ?? null, setItem: (k: string, v: string) => { mem[k] = v; } };
    saveMeta(store, s);
    const back = loadMeta(store);
    expect(back.team).toBe(1);
    expect(back.teams).toEqual(s.teams);
    expect(back.loadout).toBe(back.teams[1]);
  });
  it('turns an old save with one line-up into Set 1, with the other sets copied from it', () => {
    const s = newMeta(), old = JSON.parse(JSON.stringify(s));
    delete old.teams; delete old.team; old.loadout = old.loadout.slice(0, 4);
    const back = loadMeta({ getItem: () => JSON.stringify(old), setItem: () => {} });
    expect(back.teams).toEqual([old.loadout, old.loadout, old.loadout]);
    expect(back.team).toBe(0);
  });
});

describe('asking for a helper', () => {
  it('costs the stage owner 10 energy and is refused below that', () => {
    const s = newMeta(); s.energy = 12; s.energyAt = 1e12;
    expect(spendEnergy(s, 1e12, META.energy.helpCost)).toBe(true);
    expect(s.energy).toBe(2);
    expect(spendEnergy(s, 1e12, META.energy.helpCost)).toBe(false);
    expect(META.energy.helpCost).toBe(10);
  });
});

describe('test builds: stages played ahead of progress', () => {
  const T = Date.UTC(2026, 11, 12, 10);
  const win = (s: ReturnType<typeof newMeta>, stage: number, stars: number) =>
    recordRun(s, { mode: 'solo', map: 'meadow', wave: 10, won: true, stars, kills: 50, used: ['pip'], stage, tier: 'easy', anyStage: true }, T, makeRng(1));

  it('pays and keeps stars, without leaving gaps in the cleared list', () => {
    const s = newMeta();
    const sum = win(s, 96, 3);
    expect(sum.reward.candy).toBeGreaterThan(0);
    expect(s.stages.length).toBe(0);
    expect(s.aheadStars?.[96]).toBe(3);
    expect(win(s, 96, 2).firstClear).toBe(false); // a replay, not a second first clear
    expect(s.aheadStars?.[96]).toBe(3); // best stars kept
  });

  it('moves ahead stars into the list once progress reaches them', () => {
    const s = newMeta();
    win(s, 2, 2); win(s, 3, 3);
    expect(s.stages.length).toBe(0);
    win(s, 1, 1);
    expect(s.stages).toEqual([1, 2, 3]);
    expect(s.aheadStars?.[2]).toBeUndefined();
  });
});

describe('owner tables 2026-12-14', () => {
  it('start Sugar: 200, +20 every 5 stages to 500, then +25 every 5 stages to 600', async () => {
    const { stageStartSugar } = await import('../src/guardians/stages');
    const want = Array.from({ length: 100 }, (_, i) => (i < 80 ? 200 + 20 * Math.floor(i / 5) : 500 + 25 * (Math.floor((i - 80) / 5) + 1)));
    expect(Array.from({ length: 100 }, (_, i) => stageStartSugar(i + 1))).toEqual(want);
    expect([stageStartSugar(55), stageStartSugar(80), stageStartSugar(81), stageStartSugar(100)]).toEqual([400, 500, 525, 600]);
    // Hard +10%, Hell +20%, rounded up to the next 10.
    expect([1, 50, 81, 100].map((n) => stageStartSugar(n, 'hard'))).toEqual([220, 420, 580, 660]);
    expect([1, 50, 81, 100].map((n) => stageStartSugar(n, 'abyss'))).toEqual([240, 460, 630, 720]);
  });
});

describe('owner player (2026-12-17)', () => {
  it('Mochi Pro is on for the owner\'s Game Center ID only', () => {
    const owner = newMeta(); owner.account = { kind: 'gamecenter', gcName: 'x', gcId: OWNER_GC_IDS[0] };
    const other = newMeta(); other.account = { kind: 'gamecenter', gcName: 'y', gcId: 'T:_someone' };
    touchDay(owner, Date.now()); touchDay(other, Date.now());
    expect([owner.pro, other.pro]).toEqual([true, false]);
    expect(maxSpeed(owner, false)).toBe(3);
    expect(maxSpeed(other, false)).toBe(2);
  });
});
