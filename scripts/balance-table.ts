// Prints docs/balance.md: every guardian's numbers at each level, and Sugar earned vs enemy HP in the 200-Wave Challenge.
// Run: npx vite-node scripts/balance-table.ts > docs/balance.md   (reads only src/data and src/guardians; changes nothing)
import { TOWERS, type TowerId } from '../src/data/towers';
import { ENEMIES } from '../src/data/enemies';
import { RULES } from '../src/data/rules';
import { CHALLENGE } from '../src/data/challenge';
import { MAPS } from '../src/data/maps';
import { stats, upCost, type TowerInst, type BranchKey } from '../src/guardians/towers';
import { challengeHp, challengeWave } from '../src/guardians/challenge';
import { stageHp, stageWave } from '../src/guardians/stages';
import { STAGES } from '../src/data/stages';
import { META } from '../src/data/meta';

const f = (v: number, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toString();
const inst = (type: TowerId, lvl: number, branch: BranchKey | null = null): TowerInst =>
  ({ type, x: 0, y: 0, lvl, branch, cd: 0, spent: 0, owner: 0, buff: null } as unknown as TowerInst);
const dps = (s: ReturnType<typeof stats>) => s.dmg * s.rate * s.multi + s.poison;
const out: string[] = [];
const p = (s = '') => out.push(s);

p('# Mochi Guardians: balance sheet');
p('');
p('Made by `scripts/balance-table.ts` from the data files. Numbers are for one guardian with no perks, no Forge, no aura, no mochi level or stars (those multiply damage on top).');
p('');
p(`**How levels work.** Lv2: damage ×${RULES.lv2.dmgMul}, speed ×${RULES.lv2.rateMul}, range +${RULES.lv2.rangeAdd}. Lv3: pick a speciality. Lv4 and Lv5: damage ×${RULES.lv4.dmgMul} each, range +${RULES.lv4.rangeAdd}. Upgrade prices are the build price × ${RULES.lv2.costMul} / ${RULES.lv3.costMul} / ${RULES.lv4.costMul} / ${RULES.lv5.costMul}.`);
p('');
p('DPS = damage × attacks per second × targets (plus poison per second). Splash and stun are not in DPS.');
p('');

const ids = (Object.keys(TOWERS) as TowerId[]);
p('## Guardians, level by level');
for (const id of ids) {
  const b = TOWERS[id];
  p('');
  p(`### ${b.name} (${b.el}, ${b.tg === 'both' ? 'air + land' : b.tg === 'none' ? 'no attack' : b.tg + ' only'}) · build ${b.cost} Sugar`);
  p(`${b.desc}`);
  p('');
  if (b.gen) {
    p('| Level | Sugar per tick | Every | Sugar per minute | Upgrade price | Total spent |');
    p('|---|---|---|---|---|---|');
    let spent = b.cost;
    for (const [lvl, br, label] of [[0, null, 'Lv1'], [1, null, 'Lv2'], ...b.branches.flatMap((B, i) => [[2, 'abc'[i], `Lv3 ${B.name}`], [4, 'abc'[i], `Lv5 ${B.name}`]])] as [number, BranchKey | null, string][]) {
      const t = inst(id, lvl, br), s = stats(t);
      const total = b.cost + [0, 1, 2, 3].slice(0, lvl).reduce((a, L) => a + upCost(inst(id, L)), 0);
      p(`| ${label} | ${s.genAmt} | ${s.gen}s | ${f(s.genAmt * 60 / s.gen, 0)} | ${lvl < RULES.maxLvl ? upCost(t) : '–'} | ${total} |`);
      spent = total;
    }
    continue;
  }
  p('| Level | Damage | Speed /s | Range | DPS | Extra | Next price | Total spent | DPS per 100 Sugar |');
  p('|---|---|---|---|---|---|---|---|---|');
  const rows: [number, BranchKey | null, string][] = [[0, null, 'Lv1'], [1, null, 'Lv2']];
  b.branches.forEach((B, i) => { const k = 'abc'[i] as BranchKey; rows.push([2, k, `Lv3 ${B.name}`], [3, k, `Lv4 ${B.name}`], [4, k, `Lv5 ${B.name}`]); });
  for (const [lvl, br, label] of rows) {
    const t = inst(id, lvl, br), s = stats(t);
    const total = b.cost + [0, 1, 2, 3].slice(0, lvl).reduce((a, L) => a + upCost(inst(id, L, br)), 0);
    const ex = [s.splash ? `splash ${f(s.splash)}` : '', s.multi > 1 ? `${s.multi} targets` : '', s.stun ? `stun ${f(s.stun)}s` : '', s.root ? `root ${f(s.root)}s` : '',
      s.poison ? `poison ${f(s.poison)}/s` : '', s.burn ? `burn +${Math.round(s.burn * 100)}%` : '', s.crit ? `crit ${Math.round(s.crit * 100)}%` : '', s.frost ? 'frostbite' : '', s.mist ? 'mist slow' : '',
      s.knock ? `knock ${f(s.knock)}` : '', s.tip ? `tip +${s.tip}` : ''].filter(Boolean).join(', ');
    const d = dps(s);
    p(`| ${label} | ${f(s.dmg)} | ${f(s.rate, 2)} | ${f(s.range)} | ${f(d)} | ${ex || '–'} | ${lvl < RULES.maxLvl ? upCost(t) : '–'} | ${total} | ${d ? f(d / total * 100) : '–'} |`);
  }
}

// ---- Challenge economy ----
const maze = (MAPS as Record<string, { gold: number }>).maze ?? { gold: 220 };
p('');
p('## 200-Wave Challenge (solo, Easy): Sugar vs enemy HP');
p('');
p(`Start Sugar: ${maze.gold} (Mochi Maze). Kill Sugar is the enemy's reward × ${CHALLENGE.income.killMul}. End-of-wave bonus: ${CHALLENGE.income.bonusBase} + ${CHALLENGE.income.bonusStep} for every ${CHALLENGE.income.bonusEvery} waves. Enemy HP × (1 + ${CHALLENGE.hp.lin}·(n−1) + ${CHALLENGE.hp.quad}·(n−1)²). Kill Sugar does **not** grow with HP.`);
p('');
p('"HP per Sugar" is the wave\'s total enemy HP divided by all Sugar earned so far. When it climbs, each Sugar you spend has to beat more HP. Sugar Mills are not counted.');
p('');
p('| Wave | HP × | Wave HP | Kill Sugar | Wave bonus | Sugar so far | HP per Sugar | Lv1 Pips that Sugar buys | Lv5 Longshot DPS needed for 30 s |');
p('|---|---|---|---|---|---|---|---|---|');
let total = maze.gold;
const pip5 = dps(stats(inst('pip', 4, 'a')));
for (let n = 1; n <= 200; n++) {
  const def = challengeWave(n), mul = challengeHp(n);
  let hp = 0, kill = 0;
  for (const [id, c] of def) { hp += ENEMIES[id].hp * mul * c; kill += Math.round(ENEMIES[id].rw * CHALLENGE.income.killMul) * c; }
  const bonus = CHALLENGE.income.bonusBase + CHALLENGE.income.bonusStep * Math.floor(n / CHALLENGE.income.bonusEvery);
  total += kill + bonus;
  if (n <= 10 || n % 10 === 0 || n === 15 || n === 25) {
    p(`| ${n} | ${f(mul, 2)} | ${Math.round(hp)} | ${kill} | ${bonus} | ${total} | ${f(hp / total, 2)} | ${Math.floor(total / TOWERS.pip.cost)} | ${f(hp / 30 / pip5, 1)} Longshots |`);
  }
}

// ---- Journey stages ----
p('');
p('## Journey stages (solo, Easy): Sugar vs enemy HP');
p('');
p(`Start Sugar is the map's Sugar (220 used here) + ${STAGES.start.step} every ${STAGES.start.every} stages. Enemy HP grows ${RULES.hpPerWave}× per wave inside a stage and +${STAGES.hpPerStage * 100}% per stage. Kill Sugar is the same on every stage. Your mochi's own level and stars add at most +${Math.round(META.rank.max * META.rank.dmg * 100)}% and +${Math.round(META.star.bonus[META.star.bonus.length - 1] * 100)}% damage.`);
p('');
p('| Stage | Stage HP × | Start Sugar | Sugar from 10 waves | All 10 waves\' HP | HP per Sugar | Wave 10 HP |');
p('|---|---|---|---|---|---|---|');
for (const st of [1, 2, 5, 10, 15, 20, 30, 40, 50, 60, 70, 80, 90, 100]) {
  const start = 220 + 50 * Math.floor((st - 1) / 10);
  let hp = 0, sugar = 0, w10 = 0;
  for (let w = 1; w <= 10; w++) {
    const mul = Math.pow(RULES.hpPerWave, w - 1) * STAGES.tierHp.easy * stageHp(st);
    let h = 0;
    for (const [id, c] of stageWave(st, w)) { h += ENEMIES[id].hp * mul * c; sugar += ENEMIES[id].rw * c; }
    sugar += RULES.waveBonusBase + w * RULES.waveBonusPerWave;
    hp += h; if (w === 10) w10 = h;
  }
  p(`| ${st} | ${f(stageHp(st), 2)} | ${start} | ${sugar} | ${Math.round(hp)} | ${f(hp / (start + sugar), 2)} | ${Math.round(w10)} |`);
}
console.log(out.join('\n'));
