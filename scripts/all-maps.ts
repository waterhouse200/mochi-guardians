// Draws every maze the game uses: journey stage mazes, 200-Wave Challenge mazes and co-op mazes,
// into docs/maps/all-maps.html. Run: npx vite-node scripts/all-maps.ts   (changes nothing in the game)
import { writeFileSync } from 'node:fs';
import { CHALLENGE_MAPS, COLS, COOP_MAPS, MAPS, STAGE_MAPS, type MapId } from '../src/data/maps';
import { STAGES, stageInfo } from '../src/data/stages';
import { loadMap } from '../src/guardians/map';

const LANE = ['#d9a066', '#8fb3e0'];
const stagesOf = (k: MapId) => Array.from({ length: STAGES.count }, (_, i) => i + 1).filter((n) => stageInfo(n).map === k);
function card(k: MapId, note: string) {
  const def = MAPS[k], m = loadMap(def), c = 22, COLS = m.cols, ROWS = m.rows;
  const laneOf = (x: number, y: number) => m.lanes.findIndex((l) => l.cells.some(([cx, cy]) => cx === x && cy === y));
  const shared = (x: number, y: number) => m.lanes.length > 1 && m.lanes.every((l) => l.cells.some(([cx, cy]) => cx === x && cy === y));
  let svg = '';
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const p = m.isPath(x, y), k2 = m.tileKind(x, y);
    const fill = p ? (shared(x, y) ? '#c9a0ff' : LANE[Math.max(0, laneOf(x, y))]) : k2 === 'tree' ? '#5f9e57' : k2 === 'rock' ? '#a39a8c' : '#cfe8b8';
    svg += `<rect x="${x * c}" y="${y * c}" width="${c - 1}" height="${c - 1}" rx="3" fill="${fill}"/>`;
  }
  for (const [x, y] of m.entrances) svg += `<rect x="${x * c}" y="${y * c}" width="${c - 1}" height="${c - 1}" rx="3" fill="#e2557a"/>`;
  for (const [x, y] of m.exits) svg += `<rect x="${x * c}" y="${y * c}" width="${c - 1}" height="${c - 1}" rx="3" fill="#3f6fd8"/>`;
  const len = m.lanes.map((l) => l.cells.length).join(' + ');
  return `<div class="card"><b>${def.name}</b><small>${len} path tiles</small><svg width="${COLS * c}" height="${ROWS * c}">${svg}</svg><small class="note">${note}</small></div>`;
}
const stageNote = (k: MapId) => { const s = stagesOf(k); return s.length ? `${s.length} stages: ${s.slice(0, 6).join(', ')}${s.length > 6 ? ' …' : ''}` : '<span class="warn">Not on any stage yet</span>'; };
const html = `<!doctype html><meta charset="utf-8"><title>Mochi Guardians · every map</title>
<style>body{font:13px system-ui;background:#faf6ee;color:#333;margin:16px}h1{font-size:20px}h2{margin:24px 0 8px;font-size:16px}
.grid{display:flex;flex-wrap:wrap;gap:12px}.card{background:#fff;border:1px solid #e5dccb;border-radius:10px;padding:8px;display:flex;flex-direction:column;gap:4px;min-width:${COLS * 22}px}
small{color:#777}.note{font-size:11px}.warn{color:#c0392b}.key span{display:inline-block;width:12px;height:12px;border-radius:3px;margin:0 4px 0 10px;vertical-align:middle}</style>
<h1>Every map in the game</h1>
<p class="key"><span style="background:#e2557a"></span>Enemies come in<span style="background:#3f6fd8"></span>Snack jars<span style="background:#d9a066"></span>Lane<span style="background:#8fb3e0"></span>Player 2 lane<span style="background:#c9a0ff"></span>Shared lane<span style="background:#5f9e57"></span>Tree<span style="background:#a39a8c"></span>Rock</p>
<h2>Stage mazes (stages 1–100)</h2><div class="grid">${STAGE_MAPS.map((k) => card(k, stageNote(k))).join('')}</div>
<h2>200-Wave Challenge mazes</h2><div class="grid">${CHALLENGE_MAPS.map((k) => card(k, STAGE_MAPS.includes(k) ? 'Same maze as the stage one' : 'Challenge only')).join('')}</div>
<h2>Co-op mazes</h2><div class="grid">${COOP_MAPS.map((k) => card(k, MAPS[k].coop?.split === 'rows' ? 'P1 top lane, P2 bottom lane, merged across the middle' : 'P1 left, P2 right, shared centre')).join('')}</div>`;
writeFileSync('docs/maps/all-maps.html', html);
console.log('ok');
