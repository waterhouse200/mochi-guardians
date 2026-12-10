// P1 acceptance: Level 1 is clearable on all four maps.
// A simple scripted player (no reflexes, no Lost Puff shielding) must win each map.
import { describe, expect, it } from 'vitest';
import { COLS, MAPS, MAP_ORDER, ROWS, type MapId } from '../src/data/maps';
import { TOWERS, type TowerId } from '../src/data/towers';
import { Game } from '../src/guardians/game';
import { upCost } from '../src/guardians/towers';

const ORDER: TowerId[] = ['pip', 'pip', 'ichi', 'pip', 'goma', 'mimi', 'ichi', 'goma', 'pip', 'ichi', 'pip', 'goma'];

function bestPad(g: Game, range: number): [number, number] | null {
  let best: [number, number] | null = null, bestScore = 0;
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      if (!g.map.buildable(x, y) || g.towerAt(x, y)) continue;
      let score = 0;
      for (const lane of g.map.lanes)
        for (const [cx, cy] of lane.cells) if (Math.hypot(cx - x, cy - y) <= range) score++;
      if (score > bestScore) { bestScore = score; best = [x, y]; }
    }
  return best;
}

export function botPlay(mapKey: MapId, seed: number): Game {
  const g = new Game(mapKey, seed);
  let next = 0;
  const spend = () => {
    for (let guard = 0; guard < 50; guard++) {
      if (next < ORDER.length) {
        const type = ORDER[next], pad = bestPad(g, TOWERS[type].range);
        if (pad) {
          if (g.gold < TOWERS[type].cost) return;
          g.build(pad[0], pad[1], type);
          next++;
          continue;
        }
        next = ORDER.length; // out of pads: upgrades only
      }
      const up = g.towers.filter((t) => t.lvl < 2).sort((a, b) => a.lvl - b.lvl || upCost(a) - upCost(b))[0];
      if (!up || g.gold < upCost(up)) return;
      if (up.lvl === 0) g.upgrade(up);
      else g.chooseBranch(up, 'a');
    }
  };
  for (let step = 0; step < 200000 && !g.over; step++) {
    spend();
    if (g.phase === 'build') g.startWave();
    g.update(0.05);
  }
  return g;
}

describe('Level 1 is clearable', () => {
  for (const mapKey of MAP_ORDER)
    it(MAPS[mapKey].name, () => {
      const results = [11, 22, 33].map((seed) => botPlay(mapKey, seed));
      for (const g of results) {
        expect(g.over).toBe(true);
        expect(g.won, `${MAPS[mapKey].name}: lost at wave ${g.wave} with ${g.jars} jars`).toBe(true);
      }
      console.log(`${MAPS[mapKey].name}: jars left ${results.map((g) => g.jars).join(', ')} · stars ${results.map((g) => g.stars).join(', ')}`);
    });
});
