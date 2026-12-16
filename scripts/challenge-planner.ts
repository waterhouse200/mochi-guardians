// Writes docs/maps/challenge-planner.html: redraw the 200-Wave Challenge mazes, then copy them to Claude.
// Same editor as the stage planner, without the stage plan. Run: npx vite-node scripts/challenge-planner.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { CHALLENGE_MAPS, MAPS } from '../src/data/maps';

const templates = CHALLENGE_MAPS.map((k) => ({ name: MAPS[k].name, path: MAPS[k].lanes[0] }));
const swaps: [string, string][] = [
  ['__DATA__', JSON.stringify({ templates, stages: [] })],
  ['stage map planner</title>', 'Challenge map planner</title>'],
  ['<h1>Stage map planner</h1>', '<h1>200-Wave Challenge map planner</h1>'],
  ['<p>1. Pick a map template and draw its path. 2. Choose which template each stage uses. 3. Tap <b>Copy plan</b> and paste it to Claude.</p>',
    '<p>1. Pick a Challenge map and redraw its path. 2. Tap <b>Copy maps</b> and paste it to Claude.</p>'],
  ["'mochi-stage-planner-v1'", "'mochi-challenge-planner-v1'"],
  ['<h2>3 · Send it to Claude</h2>', '<h2>2 · Send it to Claude</h2>'],
  ['id="copy">Copy plan</button>', 'id="copy">Copy maps</button>'],
  ["D.stages.includes(i) && !done(cells(t.path))", "!done(cells(t.path))"],
  ["const text = 'STAGE PLAN ' + JSON.stringify(plan);", "const text = 'CHALLENGE MAPS ' + JSON.stringify({ templates: plan.templates });"],
  ['</style>', 'h2:nth-of-type(2),h2:nth-of-type(2)~p:not(.muted),#pick,#stages,#counts,.stats span:nth-of-type(3),#used{display:none}</style>'],
];
let html = readFileSync('scripts/stage-planner.template.html', 'utf8');
for (const [a, b] of swaps) { if (!html.includes(a)) throw new Error('missing: ' + a); html = html.replace(a, b); }
writeFileSync('docs/maps/challenge-planner.html', html);
console.log('ok');
