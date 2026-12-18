import { describe, expect, it } from 'vitest';
import { makeRng } from '../src/core/rng';
import type { EnemyId } from '../src/data/enemies';
import { MAPS, MAP_ORDER } from '../src/data/maps';
import { RULES } from '../src/data/rules';
import { TOWERS, type TowerId } from '../src/data/towers';
import { WAVES } from '../src/data/waves';
import { Game } from '../src/guardians/game';
import { applyAuras, stats, upCost, type TowerInst } from '../src/guardians/towers';
import { buildQueue, soloWave, wavePreview } from '../src/guardians/waves';

const DT = 0.05;
const run = (g: Game, seconds: number) => { for (let t = 0; t < seconds; t += DT) g.update(DT); };
const mk = (type: TowerId, x: number, y: number, lvl: 0 | 1 | 2 = 0, branch: 'a' | 'b' | null = null): TowerInst =>
  ({ type, x, y, lvl, branch, cd: 0, spent: 0, angle: 0, squash: 0, buff: null, owner: 0 });

describe('aura no-stack', () => {
  it('two Wabis give the same buff as one', () => {
    const pip = mk('pip', 3, 3);
    applyAuras([pip, mk('wabi', 4, 3)]);
    const one = { ...pip.buff };
    applyAuras([pip, mk('wabi', 4, 3), mk('wabi', 2, 3)]);
    expect(pip.buff).toEqual(one);
    expect(pip.buff).toEqual({ d: 0.1, r: 0.1 });
    expect(stats(pip).dmg).toBeCloseTo(TOWERS.pip.dmg! * 1.1);
    expect(stats(pip).rate).toBeCloseTo(TOWERS.pip.rate! * 1.1);
  });
  it('the strongest aura applies, whatever the order', () => {
    const pip = mk('pip', 3, 3);
    const weak = mk('wabi', 4, 3), strong = mk('wabi', 2, 3, 1);
    applyAuras([pip, weak, strong]);
    expect(pip.buff).toEqual({ d: 0.15, r: 0.15 });
    applyAuras([strong, pip, weak]);
    expect(pip.buff).toEqual({ d: 0.15, r: 0.15 });
  });
  it('out of radius: no buff; Wabi never buffs a Wabi', () => {
    const far = mk('pip', 8, 8), w1 = mk('wabi', 4, 3), w2 = mk('wabi', 5, 3);
    applyAuras([far, w1, w2]);
    expect(far.buff).toBeNull();
    expect(w1.buff).toBeNull();
    expect(w2.buff).toBeNull();
  });
  it('holds inside the running game', () => {
    const g = new Game('meadow', 1);
    g.gold = 9999;
    const pip = g.build(3, 3, 'pip')!;
    g.build(4, 3, 'wabi'); g.build(2, 3, 'wabi'); g.build(3, 2, 'wabi');
    g.update(DT);
    expect(pip.buff).toEqual({ d: 0.1, r: 0.1 });
  });
});

describe('wave preview equals spawned composition', () => {
  const count = (ids: EnemyId[]) => {
    const m: Record<string, number> = {};
    for (const id of ids) m[id] = (m[id] || 0) + 1;
    return m;
  };
  for (const mapKey of MAP_ORDER)
    it(`${MAPS[mapKey].name}: all 10 waves, queue and lane split`, () => {
      const lanes = MAPS[mapKey].lanes.length;
      for (let n = 1; n <= WAVES.length; n++) {
        const pv = wavePreview(soloWave(n), n, lanes);
        const want = Object.fromEntries(pv.entries.map((e) => [e.id, e.count]));
        const q = buildQueue(soloWave(n), n, lanes, makeRng(n * 7 + 1));
        expect(count(q.map((x) => x.type))).toEqual(want);
        if (lanes > 1) {
          const heavy = q.filter((x) => x.lane === pv.heavy).length;
          expect(heavy).toBeGreaterThan(q.length - heavy);
          // 3 of every 5 spawns go heavy, so the share is 60% on multiples of 5 and up to 75% on an 8-unit wave.
          const want = q.filter((_, i) => i % 5 < 3).length;
          expect(heavy).toBe(want);
          expect(heavy / q.length).toBeGreaterThanOrEqual(0.6);
          expect(heavy / q.length).toBeLessThanOrEqual(0.75);
        } else expect(q.every((x) => x.lane === 0)).toBe(true);
      }
    });

  it('what actually spawns in a live game matches the preview', () => {
    const g = new Game('twin', 42);
    for (let n = 1; n <= 3; n++) {
      const pv = wavePreview(g.waveDef(g.wave + 1), g.wave + 1, g.map.lanes.length);
      g.startWave();
      expect(g.heavy).toBe(pv.heavy);
      let guard = 0;
      while (g.phase === 'wave' && !g.over && guard++ < 20000) g.update(DT);
      expect(g.spawned).toEqual(Object.fromEntries(pv.entries.map((e) => [e.id, e.count])));
      if (g.over) break;
    }
  });
});

describe('Sugar Mill (Mitsu)', () => {
  it('produces nothing in the build phase and ticks during a wave', () => {
    const g = new Game('meadow', 3);
    g.build(3, 3, 'mitsu');
    const before = g.gold;
    run(g, 15); // build phase before wave 1: no timer, no income
    expect(g.gold).toBe(before);

    g.startWave();
    run(g, 10.5); // ticks at 0 s and 10 s, 2 Sugar each
    expect(g.phase).toBe('wave');
    expect(g.gold).toBe(before + 4);
  });
  it('stops again between waves', () => {
    const g = new Game('meadow', 3);
    g.gold = 9999;
    for (const [x, y] of [[2, 2], [4, 2], [6, 2], [2, 0], [4, 0], [6, 0]]) g.build(x, y, 'pip');
    g.build(3, 6, 'mitsu');
    g.startWave();
    let guard = 0;
    while (g.phase === 'wave' && guard++ < 20000) g.update(DT);
    expect(g.phase).toBe('build');
    const between = g.gold;
    run(g, 10); // still inside the 20 s countdown
    expect(g.phase).toBe('build');
    expect(g.gold).toBe(between);
  });
});

describe('economy rules', () => {
  it('sell refunds 100% at every level', () => {
    for (const type of Object.keys(TOWERS) as TowerId[]) {
      const g = new Game('meadow', 5);
      g.gold = 1000;
      const t = g.build(3, 3, type)!;
      expect(g.gold).toBe(1000 - TOWERS[type].cost);
      g.sell(t);
      expect(g.gold).toBe(1000);

      const t2 = g.build(3, 3, type)!;
      g.upgrade(t2);
      g.chooseBranch(t2, 'b');
      expect(t2.lvl).toBe(2);
      const up = TOWERS[type].upMul ?? [1.0, 1.6];
      expect(t2.spent).toBe(TOWERS[type].cost + Math.round(TOWERS[type].cost * up[0]) + Math.round(TOWERS[type].cost * up[1]));
      expect(g.gold).toBe(1000 - t2.spent);
      g.sell(t2);
      expect(g.gold).toBe(1000);
      expect(g.towers.length).toBe(0);
    }
  });
  it('upgrade costs are 1.0× and 1.6× build: never cheaper than the guardian', () => {
    const t = mk('ichi', 0, 0);
    expect(upCost(t)).toBe(90);
    t.lvl = 1;
    expect(upCost(t)).toBe(144);
    const p = mk('pip', 1, 0); p.lvl = 1;
    expect(upCost(p)).toBe(70); // Pip keeps the old 1.4
  });
  it('no early-call gold: sending a wave early pays nothing', () => {
    const g = new Game('meadow', 9);
    const before = g.gold;
    g.startWave();
    expect(g.gold).toBe(before);
  });
  it('waves auto-start 20 s after the previous one is cleared', () => {
    const g = new Game('meadow', 9);
    g.gold = 9999;
    for (const [x, y] of [[2, 2], [4, 2], [6, 2], [2, 0], [4, 0], [6, 0]]) g.build(x, y, 'pip');
    g.startWave();
    let guard = 0;
    while (g.phase === 'wave' && guard++ < 20000) g.update(DT);
    expect(g.countdown).toBe(RULES.autoStart);
    run(g, 19.5);
    expect(g.wave).toBe(1);
    run(g, 1);
    expect(g.wave).toBe(2);
    expect(g.phase).toBe('wave');
  });
  it('cannot build on path, trees, rocks or entrance pads', () => {
    const g = new Game('meadow', 9, { mode: 'challenge' }); // the maze's own fixed trees and rocks
    expect(g.build(3, 1, 'pip')).toBeNull(); // path
    expect(g.build(3, 0, 'pip')).toBeNull(); // tree
    expect(g.build(3, 9, 'pip')).toBeNull(); // rock
    expect(g.build(0, 0, 'pip')).toBeNull(); // beside the entrance
    expect(g.build(3, 3, 'pip')).not.toBeNull();
    expect(g.build(3, 3, 'pip')).toBeNull(); // occupied
  });
});

describe('determinism', () => {
  it('same seed and inputs give the same result', () => {
    const play = () => {
      const g = new Game('cross', 1234);
      g.build(5, 3, 'pip'); g.build(3, 5, 'pip'); g.build(5, 5, 'ichi');
      g.startWave();
      run(g, 30);
      return [g.gold, g.jars, g.wave, g.enemies.length];
    };
    expect(play()).toEqual(play());
  });
});
