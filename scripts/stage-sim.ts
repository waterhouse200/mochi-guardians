// Journey stages on Easy with no mochi levels or stars: Sugar each stage, the price of a full board at Lv5
// (including clearing every tree and rock), and whether a bot or a full board clears it. Real game, no screen.
// Run: npx vite-node scripts/stage-sim.ts [from] [to]   (changes nothing)
import { COLS, ROWS } from '../src/data/maps';
import { RULES } from '../src/data/rules';
import { ENEMIES } from '../src/data/enemies';
import { STAGES, stageInfo } from '../src/data/stages';
import { TOWERS, type TowerId } from '../src/data/towers';
import { Game } from '../src/guardians/game';
import { upCost, stats, type BranchKey } from '../src/guardians/towers';
import { stageWave, stageHp } from '../src/guardians/stages';

const from = +(process.argv[2] ?? 91), to = +(process.argv[3] ?? 100);
const TEAM: [TowerId, BranchKey][] = [['kuri', 'a'], ['ichi', 'a'], ['sobe', 'a'], ['mimi', 'a'], ['macchi', 'a'], ['pip', 'b']];
const lv5 = (id: TowerId) => TOWERS[id].cost + [0, 1, 2, 3].reduce((a, L) => a + upCost({ type: id, lvl: L } as never), 0);
const cover = (g: Game, x: number, y: number, r: number) => { let n = 0; for (const l of g.map.lanes) for (const [cx, cy] of l.cells) if (Math.hypot(cx - x, cy - y) <= r) n++; return n; };
const tiles = (g: Game, f: (x: number, y: number) => boolean) => { const p: [number, number][] = []; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (f(x, y)) p.push([x, y]); return p; };
const fresh = (st: number) => { const m = stageInfo(st).map; const g = new Game(m, 5, { mode: 'solo', hero: 'momo' }); g.tier = 'easy'; g.stage = st; g.reset(m); return g; };
const lead = (g: Game) => g.enemies.reduce((a, b) => (b.dist > a.dist ? b : a));

function play(g: Game, spend: () => void) {
  let earned = g.gold, spent = 0;
  for (let step = 0; step < 600000 && !g.over; step++) {
    const b0 = g.gold; spend(); spent += Math.max(0, b0 - g.gold);
    if (g.phase === 'build') g.startWave();
    if (g.heroReady && g.enemies.length >= 4) { const l = lead(g); g.meteor(l.x, l.y); }
    const b1 = g.gold; g.update(0.05); earned += Math.max(0, g.gold - b1);
  }
  return { won: g.won, jars: g.jars, wave: g.wave, earned, spent };
}

const rows: string[] = [];
for (let st = from; st <= to; st++) {
  // Bot: builds the team on the best spots that reach 4+ lane tiles, then upgrades the lowest, then the Forge.
  const g = fresh(st); let k = 0;
  const bot = play(g, () => {
    for (let guard = 0; guard < 40; guard++) {
      const [id] = TEAM[k % TEAM.length];
      const free = tiles(g, (x, y) => g.map.buildable(x, y) && !g.towerAt(x, y)).map(([x, y]) => ({ x, y, c: cover(g, x, y, TOWERS[id].range) })).sort((a, b) => b.c - a.c)[0];
      const up = g.towers.filter((t) => t.lvl < RULES.maxLvl).sort((a, b) => a.lvl - b.lvl || upCost(a) - upCost(b))[0];
      if (free && free.c >= 4 && (!up || up.lvl >= 1)) { if (g.gold < TOWERS[id].cost) return; g.build(free.x, free.y, id); k++; continue; }
      if (up) { if (g.gold < upCost(up)) return; const br = TEAM.find(([t]) => t === up.type)?.[1] ?? 'a'; if (up.lvl === 1) g.chooseBranch(up, br); else g.upgrade(up); continue; }
      if (!g.forge()) return;
    }
  });

  // Full board: clear every tree and rock that reaches the lane, fill every useful spot, all at Lv5.
  const f = fresh(st); f.gold = 1e9;
  const clears = tiles(f, (x, y) => f.clearCost(x, y) > 0 && cover(f, x, y, 3.2) > 0);
  let clearSugar = 0; for (const [x, y] of clears) { clearSugar += f.clearCost(x, y); f.clearTile(x, y); }
  const spots = tiles(f, (x, y) => f.map.buildable(x, y) && cover(f, x, y, 3.2) > 0);
  let cost = 0, dps = 0, i = 0;
  for (const [x, y] of spots) {
    const [id, br] = TEAM[i++ % TEAM.length];
    const t = f.build(x, y, id)!; f.upgrade(t); f.chooseBranch(t, br); f.upgrade(t); f.upgrade(t);
    cost += lv5(id); const s = stats(t); dps += s.dmg * s.rate * s.multi + s.poison;
  }
  f.sel = null;
  const full = play(f, () => {});

  // Most Sugar the stage can give: start + every kill + every wave bonus.
  let maxSugar = 220 + STAGES.sugarPerStage * (st - 1), hp = 0;
  const g0 = fresh(st); maxSugar = g0.gold;
  for (let w = 1; w <= 10; w++) {
    for (const [id, c] of stageWave(st, w)) { maxSugar += ENEMIES[id].rw * c; hp += ENEMIES[id].hp * Math.pow(RULES.hpPerWave, w - 1) * stageHp(st) * c; }
    maxSugar += RULES.waveBonusBase + w * RULES.waveBonusPerWave;
  }
  rows.push(JSON.stringify({ st, map: stageInfo(st).map, start: g0.gold, maxSugar, hp: Math.round(hp),
    bot: { won: bot.won, jars: bot.jars, wave: bot.wave, earned: bot.earned, spent: bot.spent, guardians: g.towers.length },
    full: { spots: spots.length, clears: clears.length, clearSugar, guardSugar: cost, total: cost + clearSugar, dps: Math.round(dps), won: full.won, jars: full.jars } }));
}
console.log('[' + rows.join(',\n') + ']');
