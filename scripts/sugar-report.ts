// Two tables for tuning Sugar: (1) damage per Sugar for every mochi and level, (2) Sugar per kill on each stage,
// and Sugar in hand after each wave. Reads the data files only. Run: npx vite-node scripts/sugar-report.ts
import { TOWERS, ALL_MOCHI, type TowerId } from '../src/data/towers';
import { ENEMIES } from '../src/data/enemies';
import { RULES } from '../src/data/rules';
import { stats, upCost, type TowerInst, type BranchKey } from '../src/guardians/towers';
import { stageWave, stageKillMul, stageStartSugar, stageHp } from '../src/guardians/stages';
import { stageInfo } from '../src/data/stages';
import { MAPS } from '../src/data/maps';
import { STAGES } from '../src/data/stages';
// Try other knobs without editing data: CREEPS=2 KILL=0.4 (wave size and kill Sugar multipliers).
if (process.env.CREEPS || process.env.KILL) Object.assign(STAGES as unknown as Record<string, unknown>, { creeps: Number(process.env.CREEPS ?? 1), killSugar: Number(process.env.KILL ?? 1) });


const f = (v: number, d = 0) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('en');
const inst = (type: TowerId, lvl: number, branch: BranchKey | null = null) => ({ type, x: 0, y: 0, lvl, branch, cd: 0, spent: 0, owner: 0, buff: null } as unknown as TowerInst);
const out: string[] = []; const p = (s = '') => out.push(s);

p('## Damage per Sugar: which buys are best');
p('');
p('Damage per second for every 100 Sugar spent on that guardian so far (no mochi levels). Splash, stun and slow are not counted, so Kuri, Ichi, Taro, Mimi and Kina do more than this shows against groups.');
p('');
p('| Mochi | Hits | Lv1 | Lv2 | Best Lv3 | Best Lv5 | Sugar to Lv5 |');
p('|---|---|---|---|---|---|---|---|');
const rows: { line: string; best: number }[] = [];
for (const id of ALL_MOCHI) {
  const b = TOWERS[id]; if (!b.dmg && !b.poison) continue;
  const spentTo = (lvl: number) => b.cost + [0, 1, 2, 3].slice(0, lvl).reduce((a, L) => a + upCost(inst(id, L)), 0);
  const eff = (lvl: number, br: BranchKey | null) => { const s = stats(inst(id, lvl, br)); return (s.dmg * s.rate * s.multi + s.poison) / spentTo(lvl) * 100; };
  const best = (lvl: number) => b.branches.map((B, i) => ({ n: B.name, v: eff(lvl, 'abc'[i] as BranchKey) })).sort((x, y) => y.v - x.v)[0];
  const b3 = best(2), b5 = best(4);
  const tg = b.tg === 'both' ? 'air + land' : b.tg === 'air' ? 'air' : 'land';
  rows.push({ best: eff(0, null), line: `| ${b.name} | ${tg} | ${f(eff(0, null), 1)} | ${f(eff(1, null), 1)} | ${f(b3.v, 1)} (${b3.n}) | ${f(b5.v, 1)} (${b5.n}) | ${f(spentTo(4))} |` });
}
rows.sort((a, b) => b.best - a.best).forEach((r) => p(r.line));

p('');
p('## Sugar per kill on each stage (Easy)');
p('');
p('Kill Sugar = the enemy\'s base Sugar × the stage multiplier. "Sugar in hand" adds start Sugar, every kill and every end-of-wave bonus, if nothing is spent.');
p('');
p('| Stage | Map | Kill × | Enemies | Small enemy | Big enemy | Bounty (Bunny/Bee) | Boss | Start | After wave 1 | After wave 3 | After wave 5 | After wave 10 | Enemy HP all 10 waves | HP per Sugar |');
p('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const st of (process.env.STAGES ?? '1,5,10,20,30,40,50,60,70,80,90,100').split(',').map(Number)) {
  const m = stageKillMul(st), map = stageInfo(st).map, start = stageStartSugar(MAPS[map].gold, st);
  let have = start, hp = 0, n = 0; const at: Record<number, number> = {};
  for (let w = 1; w <= 10; w++) {
    for (const [id, c] of stageWave(st, w)) { have += Math.round(ENEMIES[id].rw * m) * c; n += c; hp += ENEMIES[id].hp * Math.pow(RULES.hpPerWave, w - 1) * stageHp(st) * c; }
    have += RULES.waveBonusBase + w * RULES.waveBonusPerWave; at[w] = have;
  }
  const r = (v: number) => Math.round(v * m);
  p(`| ${st} | ${map} | ${f(m, 2)} | ${n} | ${r(5)}–${r(6)} | ${r(10)}–${r(12)} | ${r(40)} | ${r(120)} | ${start} | ${f(at[1])} | ${f(at[3])} | ${f(at[5])} | ${f(at[10])} | ${f(hp)} | ${f(hp / at[10], 1)} |`);
}
console.log(out.join('\n'));
