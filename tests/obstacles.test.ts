import { expect, it } from 'vitest';
import { COLS, MAPS, ROWS } from '../src/data/maps';
import { loadMap } from '../src/guardians/map';

// Owner rule 2026-12-14: rocks and trees never cover more than half of a map's non-path tiles.
it('every map has at most 50% of its non-path tiles blocked', () => {
  for (const [k, d] of Object.entries(MAPS)) {
    const m = loadMap(d);
    let free = 0, open = 0;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (!m.isPath(x, y)) { free++; if (m.buildable(x, y)) open++; }
    expect((free - open) / free, k).toBeLessThanOrEqual(0.5);
  }
});

import { MAPS as M2 } from '../src/data/maps';
import { TIERS } from '../src/data/rules';
import { stageInfo } from '../src/data/stages';
import { stageMapDef, stageObstacleRange } from '../src/guardians/stages';

const share = (n: number, t: (typeof TIERS)[number]) => {
  const m = loadMap(stageMapDef(M2[stageInfo(n).map], n, t));
  let free = 0, open = 0;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (!m.isPath(x, y)) { free++; if (m.buildable(x, y)) open++; }
  return (free - open) / free;
};

it('journey stages: rocks and trees roll inside the owner ranges (Easy 6-10% → 10-19%, Hard 10-15% → 20-28%, Hell 10-15% → 30-46%)', () => {
  const pct = (r: [number, number]) => r.map((v) => Math.round(v * 100));
  expect([1, 10].map((n) => pct(stageObstacleRange(n, 'easy')))).toEqual([[6, 10], [6, 10]]);
  expect(pct(stageObstacleRange(100, 'easy'))).toEqual([10, 19]);
  expect(pct(stageObstacleRange(1, 'hard'))).toEqual([10, 15]);
  expect(pct(stageObstacleRange(100, 'hard'))).toEqual([20, 28]);
  expect(pct(stageObstacleRange(1, 'abyss'))).toEqual([10, 15]);
  expect(pct(stageObstacleRange(100, 'abyss'))).toEqual([30, 46]);
  for (const t of TIERS) {
    const seen: number[] = [];
    for (let n = 1; n <= 100; n++) {
      const sh = share(n, t), [lo, hi] = stageObstacleRange(n, t);
      // one tile is ~1.2%, so allow rounding to the nearest tile
      expect(sh, `stage ${n} ${t}`).toBeLessThanOrEqual(hi + 0.012);
      expect(sh, `stage ${n} ${t}`).toBeGreaterThanOrEqual(lo - 0.012);
      seen.push(sh);
    }
    expect(new Set(seen.map((v) => Math.round(v * 100))).size).toBeGreaterThan(5);
    expect(share(37, t)).toBe(share(37, t));
  }
});
