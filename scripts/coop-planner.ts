// Writes docs/maps/coop-planner.html: draw co-op mazes (a Player 1 lane and a Player 2 lane that join), then copy
// them to Claude. Starts from the game's co-op mazes. Run: npx vite-node scripts/coop-planner.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { COOP_MAPS, MAPS } from '../src/data/maps';

const maps = COOP_MAPS.map((k) => ({ name: MAPS[k].name, lanes: MAPS[k].lanes.slice(0, 2) }));
writeFileSync('docs/maps/coop-planner.html', readFileSync('scripts/coop-planner.template.html', 'utf8').replace('__DATA__', JSON.stringify({ maps })));
console.log('ok');
