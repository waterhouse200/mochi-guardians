import { describe, expect, it } from 'vitest';
import { MAPS } from '../src/data/maps';
import { RULES } from '../src/data/rules';
import { COOP_LOADOUT, TOWERS } from '../src/data/towers';
import { Game } from '../src/guardians/game';
import { upCost } from '../src/guardians/towers';

const DT = 0.05;
const coop = (mode: 'solo' | 'challenge' = 'solo') => new Game('meadow', 5, { coop: true, mode });

describe('co-op (same device)', () => {
  it('each player starts with 60% of the map Sugar', () => {
    const g = coop(), each = Math.round(MAPS.meadow.gold * RULES.coop.startShare);
    expect(g.gold).toBe(each);
    expect(g.gold2).toBe(each);
  });
  it('the cast is split, both can build Mitsu', () => {
    expect(COOP_LOADOUT[0].filter((k) => COOP_LOADOUT[1].includes(k))).toEqual(['mitsu']);
    expect(new Set([...COOP_LOADOUT[0], ...COOP_LOADOUT[1]]).size).toBe(7);
    const g = coop();
    expect(g.build(3, 2, 'mimi', 0)).toBeNull();
    expect(g.build(3, 2, 'pip', 1)).toBeNull();
    expect(g.build(3, 2, 'pip', 0)!.owner).toBe(0);
    expect(g.build(5, 2, 'mimi', 1)!.owner).toBe(1);
  });
  it('building, upgrading and selling use the owner\'s purse only', () => {
    const g = coop(), start = g.gold;
    const t = g.build(5, 2, 'mimi', 1)!;
    expect(g.gold).toBe(start);
    expect(g.gold2).toBe(start - TOWERS.mimi.cost);
    g.gold = 9999; g.gold2 = 0;
    expect(g.upgrade(t)).toBe(false); // player 1's Sugar cannot pay for player 2's guardian
    g.gold2 = upCost(t);
    expect(g.upgrade(t)).toBe(true);
    expect(g.gold2).toBe(0);
    g.sell(t);
    expect(g.gold2).toBe(t.spent);
    expect(g.gold).toBe(9999);
  });
  it('kill Sugar and the wave bonus are split evenly', () => {
    const g = coop();
    g.gold = g.gold2 = 5000;
    for (const [x, y] of [[3, 2], [4, 2], [5, 2]]) g.upgrade(g.build(x, y, 'pip', 0)!);
    const a = g.gold, b = g.gold2;
    g.startWave();
    let guard = 0;
    while (g.phase === 'wave' && guard++ < 20000) g.update(DT);
    const total = 8 * 5 + 23; // 8 crumbs + wave 1 bonus
    expect(g.gold - a + (g.gold2 - b)).toBe(total);
    expect(Math.abs(g.gold - a - (g.gold2 - b))).toBeLessThanOrEqual(1);
  });
  it('a Sugar Mill pays its owner', () => {
    const g = coop();
    g.gold = g.gold2 = 1000;
    const m = g.build(4, 0, 'mitsu', 1)!;
    m.cd = 0;
    g.startWave();
    const a = g.gold, b = g.gold2;
    g.update(DT);
    expect(g.gold).toBe(a);
    expect(g.gold2).toBeGreaterThan(b);
  });
  it('gifting moves 25 Sugar and needs the Sugar', () => {
    const g = coop();
    g.gold = 30; g.gold2 = 0;
    expect(g.gift(1)).toBe(false);
    expect(g.gift(0)).toBe(true);
    expect([g.gold, g.gold2]).toEqual([5, 25]);
    expect(g.gift(0)).toBe(false);
    expect(new Game('meadow', 1).gift(0)).toBe(false);
  });
  it('the Forge is paid half each', () => {
    const g = coop('challenge'), c = g.forgeCost;
    g.gold = c; g.gold2 = 0;
    expect(g.forge()).toBe(false);
    g.gold = g.gold2 = c;
    expect(g.forge()).toBe(true);
    expect(g.gold + g.gold2).toBe(c);
  });
  it('outside co-op there is one purse', () => {
    const g = new Game('meadow', 1);
    expect(g.gold2).toBe(0);
    expect(g.build(3, 2, 'mimi', 1)!.owner).toBe(0);
    expect(g.gold).toBe(MAPS.meadow.gold - TOWERS.mimi.cost);
  });
});
