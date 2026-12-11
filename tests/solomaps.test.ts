import { describe, expect, it } from 'vitest';
import { CHALLENGE_MAPS, COLS, COOP_MAPS, MAPS, ROWS, SOLO_MAPS } from '../src/data/maps';
import { META } from '../src/data/meta';
import { STAGES } from '../src/data/stages';
import { Game } from '../src/guardians/game';
import { newMeta, recordRun } from '../src/meta/meta';
import { makeRng } from '../src/core/rng';
import { doubleCover, loadMap } from '../src/guardians/map';
import { botPlay } from './bot';

describe('single-player Challenge mazes', () => {
  it('are one lane each and never a co-op maze', () => {
    for (const id of SOLO_MAPS) { expect(MAPS[id].lanes.length).toBe(1); expect(COOP_MAPS).not.toContain(id); expect(MAPS[id].coop).toBeUndefined(); }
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
    expect(hp('hard') / hp('easy')).toBeCloseTo(STAGES.tierHp.hard);
    expect(hp('abyss') / hp('easy')).toBeCloseTo(STAGES.tierHp.abyss);
    const run = { mode: 'challenge' as const, map: 'maze' as const, wave: 10, won: false, stars: 0, kills: 0, used: ['pip' as const] };
    const a = newMeta(), b = newMeta();
    const easy = recordRun(a, run, 1, makeRng(1)), hell = recordRun(b, { ...run, tier: 'abyss' }, 1, makeRng(1));
    expect(hell.reward.candy).toBe(easy.reward.candy * META.stageBox.tierMul.abyss);
    expect(a.runs[0].tier).toBeUndefined();
    expect(b.runs[0].tier).toBe('abyss');
  });
});

describe('difficulty and elements', () => {
  it('Hard and Hell deepen the wrong-element penalty; effective and neutral hits are unchanged', async () => {
    const { totalMult } = await import('../src/core/elements');
    const { TIER_RESIST } = await import('../src/data/elements');
    expect(totalMult('water', 'earth')).toBe(0.5);
    expect(totalMult('water', 'earth', undefined, TIER_RESIST.hard)).toBe(0.4);
    expect(totalMult('water', 'earth', undefined, TIER_RESIST.abyss)).toBe(0.25);
    for (const r of [TIER_RESIST.hard, TIER_RESIST.abyss]) {
      expect(totalMult('wood', 'earth', undefined, r)).toBe(1.5);
      expect(totalMult('neutral', 'earth', undefined, r)).toBe(1);
      expect(totalMult('fire', 'fire', undefined, r)).toBe(1);
    }
    const g = new Game('maze', 1, { mode: 'challenge' });
    expect(g.resist).toBeUndefined();
    g.tier = 'abyss';
    expect(g.resist).toEqual(TIER_RESIST.abyss);
    const c = new Game('lanes', 1, { coop: true });
    c.tier = 'abyss';
    expect(c.resist).toBeUndefined();
  });
});
