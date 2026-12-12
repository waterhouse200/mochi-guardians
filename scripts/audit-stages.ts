// Sugar audit for journey stages on Easy, no mochi levels or stars. For each stage: the most Sugar the stage can give,
// and the least Sugar a bot needs to clear it when it takes each guardian to Lv5 before building the next ("minimum
// build"). Headroom = Sugar available ÷ Sugar needed: near 1 is tense, 2+ is relaxed, below 1 cannot be cleared.
// Run: npx vite-node scripts/audit-stages.ts [old]   ("old" = the rules before 2026-12-12: +6 start Sugar a stage, flat kill Sugar)
import { COLS, ROWS } from '../src/data/maps';
import { RULES } from '../src/data/rules';
import { STAGES, stageInfo } from '../src/data/stages';
import { TOWERS, type TowerId } from '../src/data/towers';
import { Game } from '../src/guardians/game';
import { upCost, type BranchKey } from '../src/guardians/towers';

if (process.argv[2] === 'old') Object.assign(STAGES as unknown as Record<string, unknown>, { start: { step: 6, every: 1 }, killPerStage: 0 });
// Try other knobs without editing data: CREEPS=2 KILL=0.4 (wave size and kill Sugar multipliers).
if (process.env.CREEPS || process.env.KILL) Object.assign(STAGES as unknown as Record<string, unknown>, { creeps: Number(process.env.CREEPS ?? 1), killSugar: Number(process.env.KILL ?? 1) });
// Mochi levels: POWER=0.25 gives every mochi +25% damage (about rank 5, 3 stars); 0.51 is rank 10, 5 stars.
const POWER = Number(process.env.POWER ?? 0), POWER_RANK = Math.round(POWER / 0.051);
const STAGE_LIST = (process.env.STAGES ?? '1,10,20,30,40,50,60,70,80,90,100').split(',').map(Number);
const TEAM: [TowerId, BranchKey][] = [['kuri', 'a'], ['ichi', 'a'], ['sobe', 'a'], ['mimi', 'a'], ['macchi', 'a'], ['pip', 'b']];
const LV5FIRST = process.env.POLICY === 'lv5first';
const cover = (g: Game, x: number, y: number, r: number) => { let n = 0; for (const l of g.map.lanes) for (const [cx, cy] of l.cells) if (Math.hypot(cx - x, cy - y) <= r) n++; return n; };

function run(st: number, cap: number) {
  const m = stageInfo(st).map, g = new Game(m, 5, { mode: 'solo', hero: 'momo', meta: POWER ? { rank: 0, heroRank: POWER_RANK, char: Object.fromEntries(Object.keys(TOWERS).map((k) => [k, POWER])) as Record<TowerId, number> } : undefined });
  g.tier = 'easy'; g.stage = st; g.reset(m);
  const start = g.gold;
  let spent = 0, gathered = g.gold, k = 0;
  const can = (c: number) => g.gold >= c && spent + c <= cap;
  const hasSpot = (id: TowerId) => { for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (g.map.buildable(x, y) && !g.towerAt(x, y) && cover(g, x, y, TOWERS[id].range) > 3) return true; return false; };
  const spend = () => {
    for (let guard = 0; guard < 20; guard++) {
      const up = g.towers.filter((t) => t.lvl < RULES.maxLvl).sort((a, b) => a.lvl - b.lvl)[0];
      // WIDE (default): build on every good spot once the others are Lv2, then upgrade the lowest. LV5FIRST: finish each guardian first.
      const wantBuild = !LV5FIRST && (!up || up.lvl >= 1) && hasSpot(TEAM[k % TEAM.length][0]);
      if (up && !wantBuild) {
        const c = upCost(up); if (!can(c)) return;
        const br = TEAM.find(([t]) => t === up.type)?.[1] ?? 'a';
        if (up.lvl === 1) g.chooseBranch(up, br); else g.upgrade(up);
        spent += c; continue;
      }
      const [id] = TEAM[k % TEAM.length];
      let best: [number, number] | null = null, bc = 3;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (g.map.buildable(x, y) && !g.towerAt(x, y)) { const c = cover(g, x, y, TOWERS[id].range); if (c > bc) { bc = c; best = [x, y]; } }
      if (!best) { if (up) continue; return; }
      if (!can(TOWERS[id].cost)) return;
      g.build(best[0], best[1], id); spent += TOWERS[id].cost; k++;
    }
  };
  for (let step = 0; step < 600000 && !g.over; step++) {
    spend();
    if (g.phase === 'build') g.startWave();
    if (g.heroReady && g.enemies.length >= 4) { const l = g.enemies.reduce((a, b) => (b.dist > a.dist ? b : a)); g.meteor(l.x, l.y); }
    const b = g.gold; g.update(0.05); gathered += Math.max(0, g.gold - b);
  }
  return { won: g.won, jars: g.jars, wave: g.wave, spent, gathered, start, team: g.towers.map((t) => `${TOWERS[t.type].name} Lv${t.lvl + 1}`) };
}

const out = [];
for (const st of STAGE_LIST) {
  const all = run(st, 1e9);
  let lo = 0, hi = all.won ? all.spent : 0, best = all.won ? all : null;
  if (all.won) {
    while (hi - lo > 40) { const mid = Math.round((lo + hi) / 2); const r = run(st, mid); if (r.won) { hi = mid; best = r; } else lo = mid; }
  }
  out.push({ stage: st, map: stageInfo(st).map, start: all.start, available: all.gathered, clears: all.won, jarsIfAllSpent: all.jars,
    minNeeded: best ? best.spent : null, headroom: best ? +(all.gathered / Math.max(1, best.spent)).toFixed(2) : null, minTeam: best?.team ?? null, minJars: best?.jars ?? null });
  console.error(JSON.stringify(out[out.length - 1]));
}
console.log(JSON.stringify(out));
