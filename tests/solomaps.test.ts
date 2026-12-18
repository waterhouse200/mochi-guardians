import { CHALLENGE } from '../src/data/challenge';
import { describe, expect, it } from 'vitest';
import { CHALLENGE_MAPS, COLS, COOP_MAPS, MAPS, ROWS, STAGE_MAPS } from '../src/data/maps';
import { META } from '../src/data/meta';
import { STAGES } from '../src/data/stages';
import { Game } from '../src/guardians/game';
import { newMeta, recordRun } from '../src/meta/meta';
import { makeRng } from '../src/core/rng';
import { doubleCover, loadMap } from '../src/guardians/map';
import { botPlay } from './bot';

describe('single-player mazes', () => {
  it('stage mazes are one lane each, edge to edge, never crossing, and never a co-op maze', () => {
    for (const id of STAGE_MAPS) {
      const m = loadMap(MAPS[id]), cells = m.lanes[0].cells;
      expect(new Set(cells.map(([x, y]) => x + ',' + y)).size).toBe(cells.length);
      for (const [x, y] of [m.entrances[0], m.exits[0]]) expect(x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1).toBe(true);
    }
    for (const id of STAGE_MAPS) { expect(MAPS[id].lanes.length).toBe(1); expect(COOP_MAPS).not.toContain(id); expect(MAPS[id].coop).toBeUndefined(); }
  });
  for (const id of ['ribbon', 'hook', 'maze'] as const)
    it(`${MAPS[id].name}: lane runs edge to edge without crossing itself, with room to build, and a bot gets past wave 10`, () => {
      const m = loadMap(MAPS[id]), cells = m.lanes[0].cells;
      expect(new Set(cells.map(([x, y]) => x + ',' + y)).size).toBe(cells.length);
      for (const [x, y] of [m.entrances[0], m.exits[0]]) expect(x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1).toBe(true);
      let pads = 0;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (m.buildable(x, y)) pads++;
      expect(pads).toBeGreaterThanOrEqual(20);
      expect(botPlay(id, 7, 'challenge').wave).toBeGreaterThan(10);
    }, 120000);
});

describe('solo Challenge', () => {
  it('uses one-lane mazes where many pads reach the lane on two passes', () => {
    for (const id of CHALLENGE_MAPS) {
      expect(MAPS[id].lanes.length).toBe(1);
      expect(doubleCover(loadMap(MAPS[id]), 2).length, MAPS[id].name).toBeGreaterThanOrEqual(8);
    }
    // In Mochi Maze pads between two switchbacks, away from the turn that joins them, are two-pass spots even at short range.
    const maze = loadMap(MAPS.maze), spots = doubleCover(maze, 1.5).map(([x, y]) => x + ',' + y);
    for (const [x, y] of [[5, 3], [2, 5], [5, 7], [2, 9]]) expect(spots).toContain(x + ',' + y);
  });
  it('Hard and Hell raise enemy HP and pay more Star Candy; runs are tagged with the difficulty', () => {
    const hp = (tier: 'easy' | 'hard' | 'abyss') => { const g = new Game('maze', 1, { mode: 'challenge' }); g.tier = tier; g.startWave(); return g.hpMul; };
    expect(hp('hard') / hp('easy')).toBeCloseTo(CHALLENGE.tier.hard.hp);
    expect(hp('abyss') / hp('easy')).toBeCloseTo(CHALLENGE.tier.abyss.hp);
    const run = { mode: 'challenge' as const, map: 'maze' as const, wave: 10, won: false, stars: 0, kills: 0, used: ['pip' as const] };
    const a = newMeta(), b = newMeta();
    const easy = recordRun(a, run, 1, makeRng(1)), hell = recordRun(b, { ...run, tier: 'abyss' }, 1, makeRng(1));
    expect(hell.reward.candy).toBe(easy.reward.candy * META.stageBox.tierMul.abyss);
    expect(a.runs[0].tier).toBeUndefined();
    expect(b.runs[0].tier).toBe('abyss');
  });
});

describe('difficulty and elements', () => {
  it('element hits by difficulty (owner 2026-12-14): weak 0.7 / 0.6 / 0.5, strong 1.5 / 1.65 / 1.85, neutral 1', async () => {
    const { totalMult } = await import('../src/core/elements');
    const { TIER_RESIST: R } = await import('../src/data/elements');
    expect([R.easy, R.hard, R.abyss].map((r) => totalMult('water', 'earth', undefined, r))).toEqual([0.7, 0.6, 0.5]);
    expect([R.easy, R.hard, R.abyss].map((r) => totalMult('wood', 'earth', undefined, r))).toEqual([1.5, 1.65, 1.85]);
    for (const r of [R.easy, R.hard, R.abyss]) {
      expect(totalMult('neutral', 'earth', undefined, r)).toBe(1);
      expect(totalMult('fire', 'fire', undefined, r)).toBe(1);
    }
    const g = new Game('maze', 1, { mode: 'challenge' });
    expect(g.resist).toEqual(R.easy);
    g.tier = 'abyss';
    expect(g.resist).toEqual(R.abyss);
    const c = new Game('lanes', 1, { coop: true });
    c.tier = 'abyss';
    expect(c.resist).toEqual(R.easy);
  });

});

describe('no wait option', () => {
  const clearWave = (g: Game) => { g.startWave(); let n = 0; while (g.phase === 'wave' && n++ < 20000) g.update(0.05); };
  it('by default the next wave waits 20 s; with No wait it is sent almost at once, for no extra Sugar', async () => {
    const { RULES } = await import('../src/data/rules');
    const run = (noWait: boolean) => {
      const g = new Game('meadow', 3); g.noWait = noWait; g.gold = 5000;
      for (const [x, y] of [[3, 2], [5, 2], [3, 3], [5, 3]]) g.build(x, y, 'pip');
      clearWave(g);
      return g;
    };
    const a = run(false), b = run(true);
    expect(a.phase).toBe('build');
    expect(a.countdown).toBeCloseTo(RULES.autoStart, 0);
    expect(b.countdown).toBeLessThanOrEqual(RULES.noWaitStart);
    expect(b.gold).toBe(a.gold);
    for (let i = 0; i < 30; i++) b.update(0.05);
    expect([b.phase, b.wave]).toEqual(['wave', 2]);
    for (let i = 0; i < 30; i++) a.update(0.05);
    expect([a.phase, a.wave]).toEqual(['build', 1]);
  });
});

describe('stage Sugar Forge and clearing', () => {
  it('a solo stage has a seven-level Forge: 250–2250 Sugar a level, +1/2/3/5/7/9/12% damage in total', () => {
    const g = new Game('meadow', 1);
    expect(g.hasForge).toBe(true);
    g.gold = 249;
    expect(g.forge()).toBe(false);
    const dmg0 = (() => { g.gold = 5000; const t = g.build(3, 2, 'pip')!; return () => g.statsOf(t).dmg; })();
    const base = dmg0(), costs: number[] = [], total: number[] = [];
    for (let i = 0; i < STAGES.forge.prices.length; i++) { const c = g.forgeCost; costs.push(c); g.gold = c; expect(g.forge()).toBe(true); expect(g.gold).toBe(0); total.push(Math.round((dmg0() / base - 1) * 100)); }
    expect(costs).toEqual([250, 500, 800, 1200, 1500, 1900, 2250]);
    expect(total).toEqual([1, 2, 3, 5, 7, 9, 12]);
    g.gold = 99999;
    expect(g.forgeMaxed).toBe(true);
    expect(g.forge()).toBe(false);
    expect(new Game('lanes', 1, { coop: true }).hasForge).toBe(true); // online co-op has its own Forge (owner 2026-12-17)
  });
  it('a tree or rock can be cleared for Sugar and built on (stages pay a tenth of the Challenge price); the lane and entrance tiles cannot', () => {
    // Stage 100 on Hell rolls plenty of rocks and trees; take the first of each.
    const g = new Game('meadow', 1); g.stage = 100; g.tier = 'abyss'; g.reset('meadow');
    const tiles = Array.from({ length: 9 * 13 }, (_, i): [number, number] => [i % 9, Math.floor(i / 9)]);
    const [tx, ty] = tiles.find(([x, y]) => g.map.tileKind(x, y) === 'tree' && g.map.clearable(x, y))!, [rx, ry] = tiles.find(([x, y]) => g.map.tileKind(x, y) === 'rock' && g.map.clearable(x, y))!; // Hell's extra stones are never cleared
    expect(STAGES.clearCost).toBe(CHALLENGE.clearCost / 10);
    expect(g.clearCost(tx, ty)).toBe(200);
    expect(new Game('meadow', 1, { mode: 'challenge' }).clearCost(...MAPS.meadow.trees![0])).toBe(2000);
    expect(g.map.buildable(tx, ty)).toBe(false);
    g.gold = STAGES.clearCost - 1;
    expect(g.clearTile(tx, ty)).toBe(false);
    g.gold = STAGES.clearCost * 2 + g.buildCost('pip');
    expect(g.clearTile(tx, ty)).toBe(true);
    expect(g.clearTile(rx, ry)).toBe(true);
    expect(g.gold).toBe(g.buildCost('pip'));
    expect(g.map.tileKind(tx, ty)).toBe('pad');
    expect(g.build(tx, ty, 'pip')).not.toBeNull();
    g.gold = 99999;
    expect(g.clearTile(tx, ty)).toBe(false); // nothing left to clear
    const [lx, ly] = g.map.lanes[0].cells[3];
    expect(g.clearCost(lx, ly)).toBe(0);
    const [ex, ey] = g.map.entrances[0];
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0]]) if (!g.map.isPath(ex + dx, ey + dy) && ey + dy >= 0) expect(g.clearCost(ex + dx, ey + dy)).toBe(0);
    const again = new Game('meadow', 1); again.stage = 100; again.tier = 'abyss'; again.reset('meadow');
    expect(again.map.buildable(tx, ty)).toBe(false); // a new run of the same stage has the tree back
    const c = new Game('twin', 1, { coop: true }), [cx, cy] = MAPS.twin.trees![0];
    expect(c.clearCost(cx, cy)).toBe(0);
  });
});
