// Draws every journey stage's map (Easy / Hard / Hell layouts) into docs/maps/stage-maps.html.
// Run: npx vite-node scripts/stage-maps.ts
import { writeFileSync } from 'node:fs';
import { COLS, MAPS, ROWS } from '../src/data/maps';
import { STAGES, stageInfo } from '../src/data/stages';
import { loadMap } from '../src/guardians/map';
import { stageMapDef } from '../src/guardians/stages';
import type { Tier } from '../src/data/rules';

const TIERS: [Tier, string][] = [['easy', 'Easy'], ['hard', 'Hard'], ['abyss', 'Hell']];
// One letter per tile: . path, o build, t tree, r rock, x blocked by entrance, E enemies come in, J snack jars.
const grid = (n: number, tier: Tier) => {
  const m = loadMap(stageMapDef(MAPS[stageInfo(n).map], n, tier));
  let g = '', free = 0, blocked = 0;
  const [ex, ey] = m.entrances[0], [qx, qy] = m.exits[0];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (m.isPath(x, y)) { g += x === ex && y === ey ? 'E' : x === qx && y === qy ? 'J' : '.'; continue; }
    free++; const b = m.buildable(x, y); if (!b) blocked++;
    const k = m.tileKind(x, y); g += b ? 'o' : k === 'rock' ? 'r' : k === 'tree' ? 't' : 'x';
  }
  return { g, pct: Math.round(100 * blocked / free) };
};
const data = Array.from({ length: STAGES.count }, (_, i) => {
  const n = i + 1, info = stageInfo(n);
  return { n, w: info.world, world: info.theme.name, maze: MAPS[info.map].name, len: loadMap(MAPS[info.map]).lanes[0].cells.length, t: TIERS.map(([t]) => grid(n, t)) };
});
writeFileSync('docs/maps/stage-maps.html', `<!doctype html><meta charset="utf-8"><title>Mochi Guardians · all 100 stage maps</title>
<style>body{font:13px system-ui;background:#faf6ee;color:#333;margin:16px}h1{font-size:20px}h2{margin:22px 0 8px;font-size:16px}
.grid{display:flex;flex-wrap:wrap;gap:10px}.card{background:#fff;border:1px solid #e5dccb;border-radius:10px;padding:8px}
.hd{margin-bottom:6px}.hd span{color:#999;font-size:11px}.row{display:flex;gap:6px}figure{margin:0;text-align:center}figcaption{font-size:11px;color:#666}
.key i{display:inline-block;width:12px;height:12px;border-radius:2px;vertical-align:middle;margin:0 4px 0 12px}</style>
<h1>All 100 stage maps</h1><p class="key">Key:<i style="background:#d9b27c"></i>path<i style="background:#cfe8b0"></i>build here<i style="background:#3f8f4a"></i>tree<i style="background:#7b7f8c"></i>rock<i style="background:#5f9f68"></i>blocked by entrance<i style="background:#e0457b"></i>enemies come in<i style="background:#3f6fe0"></i>snack jars. % = share of tiles blocked.</p>
<div id="out"></div><script>
const D=${JSON.stringify(data)},C=${COLS},R=${ROWS},T=9,F={'.':'#d9b27c',o:'#cfe8b0',t:'#3f8f4a',r:'#7b7f8c',x:'#5f9f68',E:'#e0457b',J:'#3f6fe0'},N=['Easy','Hard','Hell'];
let html='',w=-1;for(const s of D){if(s.w!==w){if(w>=0)html+='</div>';w=s.w;html+='<h2>World '+(w+1)+' · '+s.world+'</h2><div class="grid">'}
html+='<div class="card"><div class="hd"><b>Stage '+s.n+'</b> · '+s.maze+' <span>path '+s.len+' tiles</span></div><div class="row">'+s.t.map((t,i)=>'<figure><canvas width="'+C*T+'" height="'+R*T+'" data-g="'+t.g+'"></canvas><figcaption>'+N[i]+' '+t.pct+'%</figcaption></figure>').join('')+'</div></div>'}
out.innerHTML=html+'</div>';for(const c of document.querySelectorAll('canvas')){const x=c.getContext('2d'),g=c.dataset.g;for(let i=0;i<g.length;i++){x.fillStyle=F[g[i]];x.fillRect(i%C*T,Math.floor(i/C)*T,T-1,T-1)}}
</script>`);
console.log('ok');
