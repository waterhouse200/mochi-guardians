import { describe, expect, it } from 'vitest';
import { makeRng } from '../src/core/rng';
import { META } from '../src/data/meta';
import { SPECIAL } from '../src/data/towers';
import { buyMochi, grantPack, newMeta, owns, recordRun, roster, specialRank, stageStars, tierOpen, toggleLoadout, type RunResult } from '../src/meta/meta';

const T0 = Date.UTC(2026, 11, 11, 12);
const win = (stage: number, tier: 'easy' | 'hard' | 'abyss' = 'easy', used: RunResult['used'] = ['pip', 'ichi']): RunResult =>
  ({ mode: 'solo', map: 'meadow', wave: 10, won: true, stars: 2, kills: 80, used, stage, tier });

describe('stage treasure box', () => {
  it('first clear opens a box: fragments all go to one guardian that was used', () => {
    const s = newMeta(), sum = recordRun(s, win(1), T0, makeRng(1));
    expect(sum.box).toBe(true);
    const keys = Object.keys(sum.reward.frags);
    expect(keys).toHaveLength(1);
    expect(['pip', 'ichi']).toContain(keys[0]);
    expect(Object.values(sum.reward.frags)[0]).toBe(META.stageBox.frags);
  });
  it('the box feeds the guardian closest to its next star', () => {
    const s = newMeta();
    s.frags.ichi = META.star.need[0] - 1;
    expect(Object.keys(recordRun(s, win(1), T0, makeRng(1)).reward.frags)).toEqual(['ichi']);
  });
  it('boss stages give a bigger box, replays a small one and no box', () => {
    const s = newMeta();
    for (let n = 1; n <= 9; n++) recordRun(s, win(n), T0, makeRng(n));
    expect(Object.values(recordRun(s, win(10), T0, makeRng(3)).reward.frags)[0]).toBe(META.stageBox.bossFrags);
    const again = recordRun(s, win(10), T0, makeRng(4));
    expect(again.box).toBe(false);
    expect(Object.values(again.reward.frags)[0]).toBe(META.stageBox.replayFrags);
  });
});

describe('Easy, Hard, Hell', () => {
  it('Hard opens per stage after Easy, Hell after Hard', () => {
    const s = newMeta();
    expect(tierOpen(s, 1, 'hard')).toBe(false);
    expect(recordRun(s, win(1, 'hard'), T0, makeRng(1)).box).toBe(false); // not open: nothing recorded
    expect(stageStars(s, 1, 'hard')).toBeUndefined();
    recordRun(s, win(1), T0, makeRng(1));
    expect(tierOpen(s, 1, 'hard')).toBe(true);
    expect(tierOpen(s, 2, 'hard')).toBe(false);
    expect(tierOpen(s, 1, 'abyss')).toBe(false);
    const hard = recordRun(s, win(1, 'hard'), T0, makeRng(2));
    expect(hard.box).toBe(true);
    expect(Object.values(hard.reward.frags)[0]).toBe(Math.round(META.stageBox.frags * META.stageBox.tierMul.hard));
    expect(tierOpen(s, 1, 'abyss')).toBe(true);
    expect(s.stages).toEqual([2]); // Hard does not move the Easy journey
  });
});

describe('what Special Tokens buy', () => {
  it('special mochi are locked until bought, then can join the team', () => {
    const s = newMeta(), id = SPECIAL[0];
    expect(owns(s, id)).toBe(false);
    expect(roster(s)).not.toContain(id);
    s.loadout.pop();
    expect(toggleLoadout(s, id)).toBe(false);
    expect(buyMochi(s, id)).toBe(false);
    grantPack(s, 'jar');
    expect(buyMochi(s, id)).toBe(true);
    expect(s.special).toBe(800 - META.special.mochi[id]);
    expect(buyMochi(s, id)).toBe(false);
    expect(toggleLoadout(s, id)).toBe(true);
  });
  it('a level can be paid in tokens, for one mochi, up to the same cap', () => {
    const s = newMeta();
    expect(specialRank(s, 'pip')).toBe(false);
    grantPack(s, 'jar');
    expect(specialRank(s, 'pip')).toBe(true);
    expect(s.ranks.pip).toBe(1);
    expect(s.ranks.ichi).toBe(0);
    expect(s.special).toBe(800 - Math.ceil(30 / META.special.candyPerToken));
    s.ranks.pip = META.rank.max;
    expect(specialRank(s, 'pip')).toBe(false);
  });
});

describe('old saves', () => {
  it('a shared rank from before becomes that level on every mochi', async () => {
    const { loadMeta } = await import('../src/meta/save');
    const old = { ...newMeta(), rank: 2 } as Record<string, unknown>;
    const store = { getItem: () => JSON.stringify(old), setItem: () => {} };
    const s = loadMeta(store as unknown as Storage);
    expect(s.ranks.pip).toBe(2);
    expect(s.ranks.yuki).toBe(2);
    expect('rank' in s).toBe(false);
  });
});

describe('evolutions', () => {
  it('a star unlocks a look, wears it, and the player can switch back but not ahead', async () => {
    const { setSkin, upgradeChar, metaBonus } = await import('../src/meta/meta');
    const s = newMeta();
    expect(setSkin(s, 'pip', 1)).toBe(false);
    s.frags.pip = META.star.need[0] + META.star.need[1];
    expect(upgradeChar(s, 'pip')).toBe(true); // 1★: still Classic
    expect(s.skins.pip).toBe(0);
    expect(upgradeChar(s, 'pip')).toBe(true); // 2★: Sprinkle
    expect(s.skins.pip).toBe(1);
    expect(setSkin(s, 'pip', 0)).toBe(true);
    expect(setSkin(s, 'pip', 2)).toBe(false);
    expect(metaBonus(s).skin.pip).toBe(0);
  });
  it('tokens buy fragments for one mochi, and not past five stars', async () => {
    const { specialFragsFor } = await import('../src/meta/meta');
    const { META } = await import('../src/data/meta');
    const s = newMeta();
    expect(specialFragsFor(s, 'pip')).toBe(false);
    s.special = META.special.fragOneCost;
    expect(specialFragsFor(s, 'pip')).toBe(true);
    expect([s.special, s.frags.pip]).toEqual([0, META.special.fragOne]);
    s.special = 99; s.stars.ichi = 5;
    expect(specialFragsFor(s, 'ichi')).toBe(false);
  });
  it('an old save wears the newest look it has', async () => {
    const { loadMeta } = await import('../src/meta/save');
    const old = newMeta() as unknown as Record<string, unknown>; (old.stars as Record<string, number>).pip = 2; delete old.skins; delete old.starsV; // old 3★ = new 3★ after the move up
    const s = loadMeta({ getItem: () => JSON.stringify(old), setItem: () => {} } as unknown as Storage);
    expect(s.skins.pip).toBe(2);
    expect(s.skins.ichi).toBe(0);
  });
});

describe('special looks', () => {
  it('cost tokens, are per mochi, are worn on purchase and cannot be bought twice or worn unowned', async () => {
    const { buyLook, setSkin, canWear } = await import('../src/meta/meta');
    const { META } = await import('../src/data/meta');
    const L = META.special.looks[0], s = newMeta();
    expect(buyLook(s, 'pip', L.id)).toBe(false);
    expect(setSkin(s, 'pip', L.id)).toBe(false);
    s.special = L.cost + 1;
    expect(buyLook(s, 'pip', L.id)).toBe(true);
    expect([s.special, s.skins.pip]).toEqual([1, L.id]);
    s.special = 99;
    expect(buyLook(s, 'pip', L.id)).toBe(false);
    expect(canWear(s, 'ichi', L.id)).toBe(false);
    expect(setSkin(s, 'pip', 0)).toBe(true);
    expect(setSkin(s, 'pip', L.id)).toBe(true);
    const { loadMeta } = await import('../src/meta/save');
    const back = loadMeta({ getItem: () => JSON.stringify(s), setItem: () => {} } as unknown as Storage);
    expect(back.skins.pip).toBe(L.id);
    expect(back.looksOwned.pip).toEqual([L.id]);
  });
});
