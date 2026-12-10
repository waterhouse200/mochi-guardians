import { describe, expect, it } from 'vitest';
import { COLS, COOP_MAPS, MAPS, ROWS } from '../src/data/maps';
import { RULES } from '../src/data/rules';
import { TOWERS } from '../src/data/towers';
import { Game } from '../src/guardians/game';
import { upCost } from '../src/guardians/towers';
import { loadMap } from '../src/guardians/map';

const DT = 0.05;
const coop = (mode: 'solo' | 'challenge' = 'solo') => new Game('lanes', 5, { coop: true, mode });

describe('co-op maps', () => {
  for (const id of COOP_MAPS)
    it(`${MAPS[id].name}: a lane each that merges in the centre, with pads for both players and a shared strip`, () => {
      const def = MAPS[id], map = loadMap(def);
      expect(def.lanes.length).toBe(2);
      expect(def.coop).toBeDefined();
      expect(map.exits[0]).toEqual(map.exits[1]);
      const z = def.coop!, g = new Game(id, 1, { coop: true });
      if (z.split === 'cols') {
        expect(def.lanes[0][0][0]).toBeLessThan(COLS / 2);
        expect(def.lanes[1][0][0]).toBeGreaterThan(COLS / 2);
        // Before the merge row, lane 0 stays left of the shared column and lane 1 right of it.
        for (const [x, y] of map.lanes[0].cells) if (y < z.sharedFromRow - 1) expect(x).toBeLessThan(4);
        for (const [x, y] of map.lanes[1].cells) if (y < z.sharedFromRow - 1) expect(x).toBeGreaterThan(4);
      } else {
        // Player 1 enters at the top, Player 2 at the bottom; outside the shared band each lane stays in its own half.
        expect(def.lanes[0][0][1]).toBeLessThan(ROWS / 2);
        expect(def.lanes[1][0][1]).toBeGreaterThan(ROWS / 2);
        for (const [, y] of map.lanes[0].cells) if (!z.sharedRows.includes(y)) expect(y).toBeLessThan(ROWS / 2);
        for (const [, y] of map.lanes[1].cells) if (!z.sharedRows.includes(y)) expect(y).toBeGreaterThan(ROWS / 2);
        // The merged stretch is a straight line, and it is the border: nothing on it can be built on.
        const merged = map.lanes[0].cells.filter(([x, y]) => map.lanes[1].cells.some(([a, b]) => a === x && b === y)).length;
        expect(merged).toBe(COLS - 1);
        for (let x = 0; x < COLS; x++) for (const y of z.sharedRows) expect(map.buildable(x, y)).toBe(false);
      }
      const count = [0, 0, 0];
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (map.buildable(x, y)) count[g.zone(x, y)]++;
      expect(count[0]).toBeGreaterThanOrEqual(8);
      expect(count[0]).toBe(count[1]);
      if (def.coop!.split === 'cols') expect(count[2]).toBeGreaterThanOrEqual(5);
      else expect(count[2]).toBe(0);
    });
});

describe('co-op rules', () => {
  it('each player starts with 60% of the map Sugar', () => {
    const g = coop(), each = Math.round(MAPS.lanes.gold * RULES.coop.startShare);
    expect([g.gold, g.gold2]).toEqual([each, each]);
  });
  it('the pad decides who pays: your side, or half each in the centre', () => {
    const g = coop(), start = g.gold;
    expect(g.zone(2, 4)).toBe(0);
    expect(g.zone(6, 4)).toBe(1);
    expect(g.zone(4, 5)).toBe(2);
    expect(g.zone(2, 11)).toBe(2);
    expect(g.build(2, 4, 'pip')!.owner).toBe(0);
    expect([g.gold, g.gold2]).toEqual([start - TOWERS.pip.cost, start]);
    expect(g.build(6, 4, 'mimi')!.owner).toBe(1);
    expect(g.gold2).toBe(start - TOWERS.mimi.cost);
    const before = [g.gold, g.gold2];
    expect(g.build(4, 5, 'ichi')!.owner).toBe(2);
    expect(before[0] - g.gold + (before[1] - g.gold2)).toBe(TOWERS.ichi.cost);
    expect(before[0] - g.gold).toBe(TOWERS.ichi.cost / 2);
  });
  it('a player cannot build on their side with their partner\'s Sugar', () => {
    const g = coop();
    g.gold = 0; g.gold2 = 9999;
    expect(g.build(2, 4, 'pip')).toBeNull();
    expect(g.build(4, 5, 'pip')).toBeNull(); // shared needs both halves
    expect(g.build(6, 4, 'pip')).not.toBeNull();
  });
  it('upgrading and selling use the owner\'s purse', () => {
    const g = coop();
    const t = g.build(6, 4, 'mimi')!;
    g.gold = 9999; g.gold2 = 0;
    expect(g.upgrade(t)).toBe(false);
    g.gold2 = upCost(t);
    expect(g.upgrade(t)).toBe(true);
    g.sell(t);
    expect([g.gold, g.gold2]).toEqual([9999, t.spent]);
    const sh = g.build(4, 5, 'pip')!;
    const a = g.gold, b = g.gold2;
    g.sell(sh);
    expect([g.gold - a, g.gold2 - b]).toEqual([25, 25]);
  });
  it('each lane gets half the wave and pays its own player; the wave bonus is split', () => {
    const g = coop();
    g.gold = g.gold2 = 5000;
    for (const [x, y] of [[2, 4], [2, 5], [0, 4], [6, 4], [6, 5], [8, 4]]) g.upgrade(g.build(x, y, 'pip')!);
    for (const [x, y] of [[4, 5], [4, 7]]) g.upgrade(g.build(x, y, 'pip')!);
    const a = g.gold, b = g.gold2;
    g.startWave();
    const perLane = [0, 0];
    for (const q of g.queue) perLane[q.lane]++;
    let guard = 0;
    while (g.phase === 'wave' && guard++ < 20000) g.update(DT);
    expect(g.kills).toBe(8);
    expect(perLane).toEqual([4, 4]); // co-op splits a wave evenly between the two lanes
    const bonus = 23;
    expect(g.gold - a).toBe(perLane[0] * 5 + Math.ceil(bonus / 2));
    expect(g.gold2 - b).toBe(perLane[1] * 5 + Math.floor(bonus / 2));
  });
  it('a Sugar Mill pays its owner; a shared one pays both', () => {
    const g = coop();
    g.gold = g.gold2 = 1000;
    g.build(6, 4, 'mitsu')!.cd = 0;
    g.startWave();
    let a = g.gold, b = g.gold2;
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
  it('outside co-op there is one purse and no zones', () => {
    const g = new Game('twin', 1);
    expect(g.zone(6, 4)).toBe(0);
    expect(g.build(6, 4, 'mimi')!.owner).toBe(0);
    expect([g.gold, g.gold2]).toEqual([MAPS.twin.gold - TOWERS.mimi.cost, 0]);
  });
});
