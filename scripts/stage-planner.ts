// Writes docs/maps/stage-planner.html: edit up to 8 map templates and pick which one each stage 1–100 uses.
// Starts from the game's stage mazes and stage plan. Run: npx vite-node scripts/stage-planner.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { MAPS, STAGE_MAPS } from '../src/data/maps';
import { STAGES, stageInfo } from '../src/data/stages';

const templates = STAGE_MAPS.map((k) => ({ name: MAPS[k].name, path: MAPS[k].lanes[0] }));
const stages = Array.from({ length: STAGES.count }, (_, i) => STAGE_MAPS.indexOf(stageInfo(i + 1).map));
const html = readFileSync('scripts/stage-planner.template.html', 'utf8').replace('__DATA__', JSON.stringify({ templates, stages }));
writeFileSync('docs/maps/stage-planner.html', html);
console.log('ok');
