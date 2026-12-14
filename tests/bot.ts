import { RULES, type Tier } from '../src/data/rules';
// A simple scripted player used by acceptance tests: no reflexes, no Lost Puff shielding, branch A only.
import { COLS, ROWS, type MapId } from '../src/data/maps';
import { LOADOUT, TOWERS, type TowerId } from '../src/data/towers';
import { TIER_RESIST, type Element } from '../src/data/elements';
import { totalMult } from '../src/core/elements';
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

export function botPlay(mapKey: MapId, seed: number, mode: Mode = 'solo', stage = 1, meta?: MetaBonus, tier: Tier = 'easy', order: TowerId[] = ORDER): Game {
  const g = new Game(mapKey, seed, { mode, hero: 'momo', meta });
  g.tier = tier;
  if (stage !== 1) { g.stage = stage; g.reset(mapKey); }
  let next = 0;
  const spend = () => {
    for (let guard = 0; guard < 50; guard++) {
      if (next < order.length) {
        const type = order[next], pad = bestPad(g, TOWERS[type].range);
        if (pad) {
          if (g.gold < TOWERS[type].cost) return;
          g.build(pad[0], pad[1], type);
          next++;
          continue;
        }
        next = order.length; // out of pads: upgrades only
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

/**
 * A build order that counters a stage's enemies: the two hardest-hitting free mochi against the world's elements
 * (on this difficulty's element numbers), and the best one that hits Air. Pip opens, as it is cheap.
 */
export function counterOrder(els: readonly Element[], tier: Tier): TowerId[] {
  const R = TIER_RESIST[tier];
  const score = (id: TowerId) => {
    const t = TOWERS[id];
    const m = els.reduce((a, e) => a + totalMult(t.el, e, undefined, R), 0) / els.length;
    return (t.dmg ?? 0) * (t.rate ?? 0) * (t.multi ?? 1) * m;
  };
  const free = LOADOUT.filter((id) => (TOWERS[id].dmg ?? 0) > 0 && id !== 'pip' && id !== 'wabi');
  // First mochi that beat a world element and are weak to none, then ones weak to none, then the rest.
  const group = (id: TowerId) => {
    const ms = els.map((e) => totalMult(TOWERS[id].el, e, undefined, R));
    return ms.some((m) => m < 1) ? 2 : ms.some((m) => m > 1) ? 0 : 1;
  };
  const rank = (a: TowerId, b: TowerId) => group(a) - group(b) || score(b) - score(a);
  const land = free.filter((id) => TOWERS[id].tg !== 'air').sort(rank);
  const air = free.filter((id) => TOWERS[id].tg !== 'ground').sort(rank);
  const [a, b] = land, sky = air.find((id) => id !== a && id !== b) ?? air[0];
  return ['pip', a, b, sky, a, b, 'pip', sky, a, b, sky, a];
}
