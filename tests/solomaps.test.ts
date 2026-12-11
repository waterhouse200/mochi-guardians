import { describe, expect, it } from 'vitest';
import { COLS, COOP_MAPS, MAPS, ROWS, SOLO_MAPS } from '../src/data/maps';
import { loadMap } from '../src/guardians/map';
import { botPlay } from './bot';

describe('single-player Challenge mazes', () => {
  it('are one lane each and never a co-op maze', () => {
    for (const id of SOLO_MAPS) { expect(MAPS[id].lanes.length).toBe(1); expect(COOP_MAPS).not.toContain(id); expect(MAPS[id].coop).toBeUndefined(); }
  });
  for (const id of ['ribbon', 'hook'] as const)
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
