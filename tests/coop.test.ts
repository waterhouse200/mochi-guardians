import { ENEMIES } from '../src/data/enemies';
import { stageStartSugar } from '../src/guardians/stages';
import { describe, expect, it } from 'vitest';
import { COOP_MAPS, MAPS } from '../src/data/maps';
import { RULES } from '../src/data/rules';
import { CHALLENGE } from '../src/data/challenge';
import { challengeHp, challengeWave } from '../src/guardians/challenge';
import { TOWERS } from '../src/data/towers';
import { Game } from '../src/guardians/game';
import { loadMap } from '../src/guardians/map';

const DT = 0.05;
const coop = (mode: 'solo' | 'challenge' = 'solo') => new Game('coopLanes', 5, { coop: true, mode });

describe('co-op maps', () => {
  for (const id of COOP_MAPS)
    it(`${MAPS[id].name}: a lane each that merges into the middle lane, with pads for both players and none shared`, () => {
      const def = MAPS[id], map = loadMap(def), COLS = map.cols, ROWS = map.rows;
      // Owner 2026-12-16: co-op boards are 10 × 15, 10 × 7 for each player and the shared lane on row 7 (the 8th).
      expect([COLS, ROWS]).toEqual([10, 15]);
      // A lane never steps on itself, and the two lanes only meet on the shared row.
      for (const l of map.lanes) expect(new Set(l.cells.map(([x, y]) => x + ',' + y)).size).toBe(l.cells.length);
      for (const [x, y] of map.lanes[0].cells) if (map.lanes[1].cells.some(([a, b]) => a === x && b === y)) expect(y).toBe(7);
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
        expect(merged).toBeGreaterThanOrEqual(COLS - 1);
        for (let x = 0; x < COLS; x++) for (const y of z.sharedRows) expect(map.buildable(x, y)).toBe(false);
      }
      const count = [0, 0, 0];
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (map.buildable(x, y)) count[g.zone(x, y)]++;
      expect(count[0]).toBeGreaterThanOrEqual(8);
      expect(count[0]).toBe(count[1]);
      expect(count[2]).toBe(0);
    });
});

describe('extra random stones and trees (owner 2026-12-16)', () => {
  const extra = (g: Game, base: Game) => {
    const out: [number, number, string][] = [];
    for (let y = 0; y < g.map.rows; y++) for (let x = 0; x < g.map.cols; x++)
      if (g.map.tileKind(x, y) !== base.map.tileKind(x, y)) out.push([x, y, g.map.tileKind(x, y)]);
    return out;
  };
  const make = (tier: 'easy' | 'hard' | 'abyss', seed: number, o: { coop?: boolean; mode?: 'solo' | 'challenge' } = {}) => {
    const g = new Game(o.coop ? 'coopLanes' : 'maze', seed, { coop: o.coop, mode: o.mode ?? 'challenge' }); g.tier = tier; g.reset(); return g;
  };
  it('Easy 0, Hard 1, Hell 2, next to a lane, a stone (never cleared) or a tree', () => {
    for (const [tier, n] of [['easy', 0], ['hard', 1], ['abyss', 2]] as const) {
      const g = make(tier, 3), e = extra(g, make('easy', 3));
      expect(e.length).toBe(n);
      for (const [x, y, k] of e) {
        expect(['rock', 'tree']).toContain(k);
        expect(g.map.clearable(x, y)).toBe(k === 'tree');
        expect([-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => g.map.isPath(x + dx, y + dy)))).toBe(true);
      }
    }
  });
  it('they move from run to run, and two phones with the same seed get the same ones', () => {
    expect(extra(make('abyss', 7), make('easy', 7))).toEqual(extra(make('abyss', 7), make('easy', 7)));
    const spots = new Set<string>();
    for (let s = 1; s <= 6; s++) spots.add(JSON.stringify(extra(make('abyss', s), make('easy', s))));
    expect(spots.size).toBeGreaterThan(1);
  });
  it('co-op: that many on each player\'s side', () => {
    const g = make('abyss', 4, { coop: true, mode: 'solo' }), e = extra(g, make('easy', 4, { coop: true, mode: 'solo' }));
    expect(e.filter(([x, y]) => g.zone(x, y) === 0).length).toBe(2);
    expect(e.filter(([x, y]) => g.zone(x, y) === 1).length).toBe(2);
  });
});

describe('co-op rules', () => {
  it('each player starts with 60% of the map Sugar', () => {
    const g = coop(), each = Math.round(MAPS.coopLanes.gold * RULES.coop.startShare);
    expect([g.gold, g.gold2]).toEqual([each, each]);
  });
  it('the pad decides who pays: above the middle lane is Player 1, below is Player 2', () => {
    const g = coop(), start = g.gold;
    expect(g.zone(3, 2)).toBe(0);
    expect(g.zone(3, 12)).toBe(1);
    expect(g.zone(3, 6)).toBe(0);
    expect(g.zone(3, 7)).toBe(2);
    expect(g.zone(3, 8)).toBe(1);
    expect(g.build(3, 2, 'pip')!.owner).toBe(0);
    expect([g.gold, g.gold2]).toEqual([start - g.buildCost('pip'), start]);
    expect(g.build(3, 12, 'mimi')!.owner).toBe(1);
    expect(g.gold2).toBe(start - g.buildCost('mimi'));
    expect(g.build(3, 7, 'pip')).toBeNull(); // the middle lane itself
  });
  it('a player cannot build on their side with their partner\'s Sugar', () => {
    const g = coop();
    g.gold = 0; g.gold2 = 9999;
    expect(g.build(3, 2, 'pip')).toBeNull();
    expect(g.build(3, 12, 'pip')).not.toBeNull();
  });
  it('online co-op and the 200 waves charge more for mochi (Neutral most), rounded to 5, and hit harder; stages do not', () => {
    const g = coop(), stage = new Game('meadow', 1);
    expect(g.buildCost('pip')).toBe(Math.round((TOWERS.pip.cost * 1.1) / 5) * 5); // Pip: at most +10%
    expect(g.buildCost('goma')).toBe(Math.round((TOWERS.goma.cost * 1.5) / 5) * 5); // Neutral
    expect(g.buildCost('mimi')).toBe(Math.round((TOWERS.mimi.cost * 1.2) / 5) * 5); // Water
    expect(stage.buildCost('pip')).toBe(TOWERS.pip.cost);
    const a = g.build(3, 2, 'pip')!, b = stage.build(3, 2, 'pip')!;
    expect(g.statsOf(a).dmg).toBeCloseTo(stage.statsOf(b).dmg * 1.3); // Neutral power
    expect(new Game('maze', 1, { mode: 'challenge' }).buildCost('pip')).toBe(g.buildCost('pip'));
  });
  it('upgrading and selling use the owner\'s purse', () => {
    const g = coop();
    const t = g.build(3, 10, 'mimi')!;
    g.gold = 9999; g.gold2 = 0;
    expect(g.upgrade(t)).toBe(false);
    g.gold2 = g.upCostOf(t);
    expect(g.upgrade(t)).toBe(true);
    g.sell(t);
    expect([g.gold, g.gold2]).toEqual([9999, t.spent]);
  });
  it('each lane gets the full wave (in pairs) and pays its own player; each player gets the full 200-wave bonus', () => {
    const g = coop();
    g.gold = g.gold2 = 5000;
    for (const [x, y] of [[3, 2], [3, 3], [5, 2], [5, 3], [1, 2], [3, 6]]) {
      g.upgrade(g.build(x, y, 'pip')!);
      g.upgrade(g.build(x, 14 - y, 'pip')!);
    }
    const a = g.gold, b = g.gold2;
    g.startWave();
    const perLane = [0, 0];
    for (const q of g.queue) perLane[q.lane]++;
    let guard = 0;
    while (g.phase === 'wave' && guard++ < 20000) g.update(DT);
    expect(g.kills).toBe(16);
    expect(perLane).toEqual([8, 8]); // co-op sends the whole wave down each lane
    const I = CHALLENGE.income, bonus = I.bonusBase, kill = Math.round(ENEMIES.crumb.rw * I.killMul);
    expect(g.gold - a).toBe(perLane[0] * kill + bonus);
    expect(g.gold2 - b).toBe(perLane[1] * kill + bonus);
  });
  it('kill Sugar goes to the player whose guardian killed it, even in the partner\'s lane (owner 2026-12-17)', () => {
    const g = coop();
    g.startWave();
    let k = 0;
    while (!g.enemies.some((e) => e.lane === 0 && e.rw) && k++ < 2000) g.update(DT);
    const e = g.enemies.find((x) => x.lane === 0 && x.rw)!;
    const a = g.gold, b = g.gold2, pay = Math.round(e.rw * CHALLENGE.income.killMul);
    e.by = 1;
    (g as unknown as { kill(e: unknown): void }).kill(e);
    expect([g.gold - a, g.gold2 - b]).toEqual([0, pay]);
  });
  it('co-op is endless: wave 11 comes after wave 10, and the game ends only when the jars run out', () => {
    const g = coop();
    expect(g.endless).toBe(true);
    g.gold = g.gold2 = 99999;
    for (const [x, y] of [[3, 2], [3, 3], [5, 2], [5, 3], [1, 2], [3, 6]]) {
      g.upgrade(g.build(x, y, 'pip')!);
      g.upgrade(g.build(x, 14 - y, 'pip')!);
    }
    for (let w = 0; w < 11 && !g.over; w++) { g.startWave(); let k = 0; while (g.phase === 'wave' && k++ < 40000) g.update(DT); }
    expect(g.won).toBe(false);
    expect(g.wave).toBe(11);
    let k = 0;
    while (!g.over && k++ < 400000) { if (g.phase === 'build') g.startWave(); g.update(DT); }
    expect([g.over, g.won, g.jars]).toEqual([true, false, 0]);
  });
  it('a Sugar Mill pays its owner', () => {
    const g = coop();
    g.gold = g.gold2 = 1000;
    g.build(3, 10, 'mitsu')!.cd = 0;
    g.startWave();
    const a = g.gold, b = g.gold2;
    g.update(DT);
    expect(g.gold).toBe(a);
    expect(g.gold2).toBeGreaterThan(b);
  });
  it('each player has their own Forge: own Sugar, own guardians only', () => {
    const g = coop('challenge'), c = g.forgeCostFor(0);
    g.gold = g.gold2 = 5000;
    const a = g.build(3, 2, 'pip')!, b = g.build(3, 10, 'pip')!;
    const da = g.statsOf(a).dmg, db = g.statsOf(b).dmg;
    g.gold = 0; g.gold2 = c;
    expect(g.forge(0)).toBe(false); // Player 1 cannot spend Player 2's Sugar
    expect(g.forge(1)).toBe(true);
    expect([g.gold, g.gold2]).toEqual([0, 0]);
    expect(g.forgeLvls).toEqual([0, 1]);
    expect(g.statsOf(a).dmg).toBeCloseTo(da);
    expect(g.statsOf(b).dmg).toBeCloseTo(db * 1.01);
  });
  it('outside co-op there is one purse and no zones', () => {
    const g = new Game('twin', 1);
    expect(g.zone(6, 4)).toBe(0);
    expect(g.build(6, 4, 'mimi')!.owner).toBe(0);
    expect([g.gold, g.gold2]).toEqual([stageStartSugar(1) - TOWERS.mimi.cost, 0]);
  });
});

describe('online co-op follows the 200-wave mode (owner 2026-12-17)', () => {
  const at = (tier: 'easy' | 'hard' | 'abyss', wave: number) => {
    const g = new Game('coopLanes', 3, { coop: true });
    g.tier = tier; g.wave = wave - 1; g.startWave();
    return g;
  };
  it('enemy HP and Hard/Hell minions match the 200-wave mode after wave 10', () => {
    for (const t of ['easy', 'hard', 'abyss'] as const) {
      const g = at(t, 120);
      expect(g.hpMul).toBeCloseTo(challengeHp(120) * CHALLENGE.tier[t].hp, 6);
      expect(g.waveDef(120)).toEqual(challengeWave(120, t));
    }
  });
  it('each player has their own Forge with the co-op prices and ladder', () => {
    const g = new Game('coopLanes', 3, { coop: true });
    g.gold = g.gold2 = 1e6;
    expect(g.forgeCostFor(1)).toBe(RULES.coop.forge.prices[0]);
    expect(g.forge(1)).toBe(true);
    expect(g.forgeBonus(1)).toBe(RULES.coop.forge.bonus[0]);
    expect(g.forgeBonus(0)).toBe(0);
  });
  it('no cold or stun resist before wave 100; about half the enemies have one at wave 150', () => {
    const count = (wave: number) => {
      const g = at('easy', wave); const seen = new Set<object>();
      g.jars = 1e9;
      for (let k = 0; g.queue.length && k < 4000; k++) { g.update(0.05); for (const e of g.enemies) seen.add(e); }
      const all = [...seen] as { res?: string }[];
      return { n: all.length, res: all.filter((e) => e.res).length };
    };
    expect(count(90).res).toBe(0);
    let n = 0, res = 0;
    for (let w = 141; w <= 160; w++) { const c = count(w); n += c.n; res += c.res; }
    expect(res / n).toBeGreaterThan(0.3);
    expect(res / n).toBeLessThan(0.7);
  });
});

