import { RULES, type Tier } from '../src/data/rules';
// A simple scripted player used by acceptance tests: no reflexes, no Lost Puff shielding, branch A only.
import { COLS, ROWS, type MapId } from '../src/data/maps';
import { TOWERS, type TowerId } from '../src/data/towers';
import { Game, type MetaBonus, type Mode } from '../src/guardians/game';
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

export function botPlay(mapKey: MapId, seed: number, mode: Mode = 'solo', stage = 1, meta?: MetaBonus, tier: Tier = 'easy'): Game {
  const g = new Game(mapKey, seed, { mode, hero: 'momo', meta });
  g.tier = tier;
  if (stage !== 1) { g.stage = stage; g.reset(mapKey); }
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
      const up = g.towers.filter((t) => t.lvl < RULES.maxLvl).sort((a, b) => a.lvl - b.lvl || upCost(a) - upCost(b))[0];
      if (!up) { if (!g.forge()) return; continue; }
      if (g.gold < upCost(up)) return;
      if (up.lvl === 1) g.chooseBranch(up, 'a');
      else g.upgrade(up);
    }
  };
  for (let step = 0; step < 2000000 && !g.over; step++) {
    spend();
    if (g.pendingPerks) g.pickPerk(0);
    if (g.phase === 'build') g.startWave();
    if (g.heroReady && g.enemies.length >= 4) {
      const lead = g.enemies.reduce((a, b) => (b.dist > a.dist ? b : a));
      g.meteor(lead.x, lead.y);
    }
    g.update(0.05);
  }
  return g;
}
