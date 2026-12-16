// Writes docs/maps/coop-planner.html: draw co-op mazes (a Player 1 lane and a Player 2 lane that join), then copy
// them to Claude. Starts from the game's co-op mazes. Run: npx vite-node scripts/coop-planner.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { COOP_MAPS, MAPS } from '../src/data/maps';

// Mirror is on when Player 2's lane is Player 1's flipped top to bottom.
const maps = COOP_MAPS.map((k) => {
  const m = MAPS[k], rows = m.rows ?? 13, [a, b] = m.lanes;
  return { name: m.name, lanes: m.lanes.slice(0, 2), mirror: JSON.stringify(a.map(([x, y]) => [x, rows - 1 - y])) === JSON.stringify(b) };
});
writeFileSync('docs/maps/coop-planner.html', readFileSync('scripts/coop-planner.template.html', 'utf8').replace('__DATA__', JSON.stringify({ maps })));
console.log('ok');
