// Runs the real game with no screen: (A) a simple bot plays the 200-Wave Challenge on Easy with no mochi levels or
// stars, logging Sugar and enemy HP every wave; (B) every build spot filled at Lv5 for waves 191–200.
// Run: npx vite-node scripts/challenge-sim.ts [map]   (TIER=easy|hard|abyss, SEEDS=11,22; changes nothing)
import { COLS, ROWS, MAPS, type MapId } from '../src/data/maps';
import { RULES } from '../src/data/rules';
import { ENEMIES } from '../src/data/enemies';
import { CHALLENGE } from '../src/data/challenge';
import { TOWERS, type TowerId } from '../src/data/towers';
import { Game } from '../src/guardians/game';
import { upCost, stats, type BranchKey } from '../src/guardians/towers';
import { challengeHp, challengeWave } from '../src/guardians/challenge';

// Sim-only overrides to try numbers without editing data: COST=1.2 COSTN=1.5 QUAD=0.0055 LIN=0.16
{ const C = CHALLENGE as any, E = process.env;
  if (E.COST) C.costMul = +E.COST; if (E.COSTN) C.costMulEl = { neutral: +E.COSTN };
  if (E.BSTEP) C.income = { ...C.income, bonusStep: +E.BSTEP };
  if (E.LIVES) C.income = { ...C.income, livesSugar: +E.LIVES };
  if (E.CROWD) C.lateCrowd = { ...C.lateCrowd, perWave: +E.CROWD };
  if (E.QUAD || E.LIN) C.hp = { lin: +(E.LIN ?? C.hp.lin), quad: +(E.QUAD ?? C.hp.quad) }; }
const MAP = (process.argv[2] ?? 'maze') as MapId;
const NONE = undefined; // no mochi levels, no stars
const TIER = (process.env.TIER ?? 'easy') as 'easy' | 'hard' | 'abyss'; // abyss = Hell
const cover = (g: Game, x: number, y: number, r: number) => { let n = 0; for (const l of g.map.lanes) for (const [cx, cy] of l.cells) if (Math.hypot(cx - x, cy - y) <= r) n++; return n; };
const pads = (g: Game) => { const p: [number, number][] = []; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (g.map.buildable(x, y)) p.push([x, y]); return p; };

// The team: ground splash, ground single, air multi, slow, plus both-ways. Branch with the best Lv5 numbers.
const TEAM: [TowerId, BranchKey][] = [['kuri', 'a'], ['ichi', 'a'], ['sobe', 'a'], ['mimi', 'a'], ['macchi', 'a'], ['pip', 'b']];
const AIR = new Set<TowerId>(['sobe', 'pip']);
const lv5Cost = (id: TowerId) => TOWERS[id].cost + [0, 1, 2, 3].reduce((a, L) => a + upCost({ type: id, lvl: L } as never), 0);

function waveHp(n: number) { let hp = 0; for (const [id, c] of challengeWave(n)) hp += ENEMIES[id].hp * challengeHp(n) * c; return hp; }

// ---------- A: bot plays the whole run ----------
function botRun(seed: number) {
  const g = new Game(MAP, seed, { mode: 'challenge', hero: 'momo', meta: NONE });
  g.tier = TIER; g.reset(MAP);
  const rows: { n: number; hp: number; earned: number; total: number; spent: number; towers: number; maxed: number; jars: number }[] = [];
  let earned = g.gold, spent = 0, waveEarn = 0, k = 0;
  const pay = (f: () => unknown) => { const before = g.gold; f(); spent += Math.max(0, before - g.gold); };
  const spend = () => {
    for (let guard = 0; guard < 60; guard++) {
      // Build while good spots are free (team in turn, air mochi on air-heavy waves are still useful later).
      const [id, br] = TEAM[k % TEAM.length];
      const free = pads(g).filter(([x, y]) => !g.towerAt(x, y)).map(([x, y]) => ({ x, y, c: cover(g, x, y, TOWERS[id].range) })).sort((a, b) => b.c - a.c)[0];
      const up = g.towers.filter((t) => t.lvl < RULES.maxLvl).sort((a, b) => a.lvl - b.lvl || g.upCostOf(a) - g.upCostOf(b))[0];
      // Prefer building on a spot that reaches 4+ lane tiles; otherwise upgrade the lowest guardian.
      if (free && free.c >= 4 && (!up || up.lvl >= 1)) {
        if (g.gold < g.buildCost(id)) return;
        pay(() => g.build(free.x, free.y, id)); k++; continue;
      }
      if (up) {
        if (g.gold < g.upCostOf(up)) return;
        const b = TEAM.find(([t]) => t === up.type)?.[1] ?? 'a';
        pay(() => (up.lvl === 1 ? g.chooseBranch(up, b) : g.upgrade(up))); continue;
      }
      if (g.gold < g.forgeCost) return;
      const before = g.gold; if (!g.forge()) return; spent += before - g.gold;
    }
  };
  let last = 0;
  for (let step = 0; step < 4_000_000 && !g.over; step++) {
    spend();
    if (g.pendingPerks) g.pickPerk(0);
    if (g.phase === 'build') g.startWave();
    if (g.heroReady && g.enemies.length >= 4) { const lead = g.enemies.reduce((a, b) => (b.dist > a.dist ? b : a)); g.meteor(lead.x, lead.y); }
    const before = g.gold; g.update(0.05); const got = Math.max(0, g.gold - before); earned += got; waveEarn += got;
    if (g.wave !== last && g.phase === 'build' || g.over) {
      if (g.wave !== last) { rows.push({ n: g.wave, hp: waveHp(g.wave), earned: waveEarn, total: earned, spent, towers: g.towers.length, maxed: g.towers.filter((t) => t.lvl >= RULES.maxLvl).length, jars: g.jars }); waveEarn = 0; last = g.wave; }
    }
  }
  return { rows, reached: g.wave, won: g.won, jars: g.jars, forge: g.forgeLvls[0], perks: g.perksTaken.map((p) => p.id) };
}

// ---------- B: every spot filled at Lv5 for waves 191–200 ----------
function fullBoard(fromWave: number, forgeLvls: number) {
  const g = new Game(MAP, 7, { mode: 'challenge', hero: 'momo', meta: NONE });
  g.tier = 'easy'; g.reset(MAP); g.gold = 1e9;
  let cost = 0, i = 0;
  const all = pads(g).map(([x, y]) => ({ x, y })).sort((a, b) => cover(g, b.x, b.y, 2.5) - cover(g, a.x, a.y, 2.5));
  let dps = 0;
  for (const p of all) {
    if (cover(g, p.x, p.y, 3.2) === 0) continue; // a spot that reaches no lane is useless
    const [id, br] = TEAM[i++ % TEAM.length];
    const t = g.build(p.x, p.y, id)!; g.upgrade(t); g.chooseBranch(t, br); g.upgrade(t); g.upgrade(t);
    cost += lv5Cost(id);
    const s = stats(t); dps += s.dmg * s.rate * s.multi + s.poison;
  }
  let forgeCost = 0;
  for (let L = 0; L < forgeLvls; L++) { forgeCost += g.forgeCost; g.forge(); }
  g.wave = fromWave - 1; g.jars = RULES.jars;
  const startJars = g.jars;
  const lost: number[] = [];
  let w = g.wave, jarsAt = g.jars;
  for (let step = 0; step < 2_000_000 && !g.over && g.wave <= 200; step++) {
    if (g.pendingPerks) g.pickPerk(0);
    if (g.phase === 'build') { if (g.wave >= Math.min(200, fromWave + 9)) break; g.startWave(); }
    if (g.heroReady && g.enemies.length >= 4) { const lead = g.enemies.reduce((a, b) => (b.dist > a.dist ? b : a)); g.meteor(lead.x, lead.y); }
    g.update(0.05);
    if (g.wave !== w && g.phase === 'build') { lost.push(jarsAt - g.jars); jarsAt = g.jars; w = g.wave; }
  }
  if (g.phase !== 'build' || g.over) lost.push(jarsAt - g.jars);
  return { guardians: g.towers.length, cost, forgeCost, dps: Math.round(dps), lost, jarsLeft: g.jars, over: g.over, won: g.won, startJars };
}

const seeds = (process.env.SEEDS ?? '11,22,33').split(',').map(Number);
const runs = seeds.map(botRun);
console.log(JSON.stringify({ map: MAP, pads: pads(new Game(MAP, 1, { mode: 'challenge' })).length,
  tier: TIER, runs: runs.map((r) => ({ seed: 0, reached: r.reached, won: r.won, jars: r.jars, forge: r.forge, perks: r.perks, rows: r.rows })),
  full: process.env.SEEDS ? [] : [0, 5, 10].map((f) => ({ forge: f, ...fullBoard(191, f) })),
  start: MAPS[MAP].gold, killMul: CHALLENGE.income.killMul }));
