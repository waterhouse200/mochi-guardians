import { describe, expect, it } from 'vitest';
import { ENEMIES } from '../src/data/enemies';
import { MAPS } from '../src/data/maps';
import { STAGES, THEMES, stageInfo } from '../src/data/stages';
import { MAX_TYPES_PER_WAVE, WAVES } from '../src/data/waves';
import { Game } from '../src/guardians/game';
import { stageHp, stageWave } from '../src/guardians/stages';
import { newMeta, recordRun } from '../src/meta/meta';
import { makeRng } from '../src/core/rng';

describe('journey stages', () => {
  it('100 stages in 5 worlds; mazes repeat, worlds change every 20', () => {
    expect(THEMES.length * STAGES.perWorld).toBe(STAGES.count);
    expect(stageInfo(1)).toMatchObject({ world: 0 });
    // Owner's stage map planner: stages 1–10 cycle Meadow, Ribbon Road, Honey Hook.
    expect([1, 2, 3, 5].map((n) => stageInfo(n).map)).toEqual(['stMeadow', 'stRibbon', 'stHook', 'stRibbon']);
    for (let n = 1; n <= STAGES.count; n++) expect(MAPS[stageInfo(n).map]).toBeDefined();
    // Beginners get the open mazes first; Canyon and its rock tip come later.
    const firstCanyon = Array.from({ length: STAGES.count }, (_, i) => i + 1).find((n) => stageInfo(n).map === 'canyon');
    expect(firstCanyon).toBe(14);
    expect(STAGES.rockTip).toEqual([2, firstCanyon]);
    expect(stageInfo(20).theme).toBe(THEMES[0]);
    expect(stageInfo(21).theme).toBe(THEMES[1]);
    expect(stageInfo(100).theme).toBe(THEMES[4]);
  });
  it('stage 1 is the hand-made Level 1', () => {
    for (let w = 1; w <= 10; w++) expect(stageWave(1, w)).toBe(WAVES[w - 1]);
  });
  it('every wave of every stage: two types at most, real enemies, same every time', () => {
    for (let n = 1; n <= STAGES.count; n++)
      for (let w = 1; w <= 10; w++) {
        const def = stageWave(n, w);
        expect(def.length).toBeGreaterThan(0);
        expect(def.length).toBeLessThanOrEqual(MAX_TYPES_PER_WAVE);
        for (const [id, c] of def) { expect(ENEMIES[id]).toBeDefined(); expect(c).toBeGreaterThan(0); }
        expect(stageWave(n, w)).toEqual(def);
      }
  });
  it('wave 10 is the world boss and wave 7 is an air raid', () => {
    for (const n of [2, 15, 37, 64, 100]) {
      expect(stageWave(n, 10)[0][0]).toBe(stageInfo(n).theme.boss);
      for (const [id] of stageWave(n, 7)) expect(ENEMIES[id].air).toBe(true);
    }
  });
  it('a world leans on its own elements', () => {
    const n = 35, els = stageInfo(n).theme.els; // Ember Oven
    let themed = 0, total = 0;
    for (let s = n - 4; s <= n + 5; s++) for (let w = 1; w <= 9; w++) { const id = stageWave(s, w)[0][0]; total++; if (els.includes(ENEMIES[id].el)) themed++; }
    expect(themed / total).toBeGreaterThan(0.6);
  });
  it('later stages have tougher enemies, and the game uses the stage', () => {
    expect(stageHp(1)).toBe(1);
    expect(stageHp(50)).toBeGreaterThan(stageHp(10));
    const g = new Game(stageInfo(24).map, 1);
    g.stage = 24;
    expect(g.waveDef(3)).toEqual(stageWave(24, 3));
    expect(g.theme).toBe(THEMES[1]);
    g.startWave();
    expect(g.hpMul).toBeCloseTo(stageHp(24));
  });
  it('clearing a stage opens the next one; replays keep the best stars', () => {
    const s = newMeta(), run = { mode: 'solo' as const, map: 'meadow' as const, wave: 10, kills: 0, used: ['pip' as const] };
    expect(recordRun(s, { ...run, stage: 1, won: true, stars: 2 }, 0, makeRng(1)).firstClear).toBe(true);
    expect(s.stages).toEqual([2]);
    recordRun(s, { ...run, stage: 1, won: true, stars: 1 }, 0, makeRng(1));
    expect(s.stages).toEqual([2]);
    recordRun(s, { ...run, stage: 2, won: false, stars: 0 }, 0, makeRng(1));
    expect(s.stages).toEqual([2]);
    recordRun(s, { ...run, stage: 5, won: true, stars: 3 }, 0, makeRng(1)); // not unlocked yet
    expect(s.stages).toEqual([2]);
    recordRun(s, { ...run, stage: 2, won: true, stars: 3 }, 0, makeRng(1));
    expect(s.stages).toEqual([2, 3]);
  });
});
