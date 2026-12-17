// Forge and guardian-build breakdown for a spreadsheet: Forge price ladder per mode, every guardian's damage per
// level and branch (Sugar spent, damage per hit, hits per second, damage per second, DPS per 100 Sugar), and the
// mochi level / star bonus. Reads the data files and the real stat code. Run: npx vite-node scripts/build-sheet.ts <outDir>
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { RULES } from '../src/data/rules';
import { TOWERS, type TowerId } from '../src/data/towers';
import { CHALLENGE } from '../src/data/challenge';
import { STAGES } from '../src/data/stages';
import { META } from '../src/data/meta';
import { stats, upCost, BRANCH_KEYS, type TowerInst } from '../src/guardians/towers';
import { forgeCost } from '../src/guardians/challenge';

const out = process.argv[2] ?? 'docs/sheets';
mkdirSync(out, { recursive: true });
const csv = (rows: (string | number)[][]) => rows.map((r) => r.map((v) => (typeof v === 'string' && /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(',')).join('\n') + '\n';
const r2 = (v: number) => Math.round(v * 100) / 100;

// Forge
const forge: (string | number)[][] = [['Mode', 'Forge level', 'Price of this level', 'Sugar spent in total', 'Damage bonus (total)']];
for (const [mode, def] of [['Stage', STAGES.forge], ['200 waves', CHALLENGE.forge]] as const) {
  let sum = 0;
  for (let l = 0; l < Math.min(def.levels, RULES.forge.bonus.length); l++) {
    const c = forgeCost(l, def.start); sum += c;
    forge.push([mode, l + 1, c, sum, `+${Math.round(RULES.forge.bonus[l] * 100)}%`]);
  }
}
{
  const F = RULES.coop.forge; let sum = 0;
  for (let l = 0; l < Math.min(F.levels, F.bonus.length); l++) {
    const c = forgeCost(l, F.start); sum += c;
    forge.push(['Co-op (each player)', l + 1, c, sum, `+${Math.round(F.bonus[l] * 100)}%`]);
  }
}

// Guardians
const maxMochi = META.levels.dmg[META.levels.dmg.length - 1] + META.star.bonus[META.star.bonus.length - 1];
const maxForge = RULES.forge.bonus[CHALLENGE.forge.levels - 1];
const g: (string | number)[][] = [['Guardian', 'Mochi', 'Element', 'Hits', 'Level', 'Branch', 'Sugar spent in total', 'Damage per hit', 'Hits per second',
  'Targets per shot', 'Damage per second', 'DPS per 100 Sugar', `DPS with max mochi (+${Math.round(maxMochi * 100)}%)`,
  `DPS with max mochi + max 200-wave Forge (+${Math.round(maxForge * 100)}%)`, 'Range (tiles)', 'Extra']];
for (const id of Object.keys(TOWERS) as TowerId[]) {
  const b = TOWERS[id];
  const row = (lvl: number, br: string | null, brName: string) => {
    const t = { type: id, x: 0, y: 0, lvl: 0, branch: null, cd: 0, spent: 0, angle: 0, squash: 0, buff: null, owner: 0 } as unknown as TowerInst;
    let spent = b.cost;
    for (let l = 0; l < lvl; l++) { spent += upCost(t); t.lvl = l + 1; if (t.lvl === 2) t.branch = br as TowerInst['branch']; }
    const s = stats(t);
    const dps = s.mist ? 0 : s.dmg * s.rate * s.multi * (1 + s.crit) * (1 + s.burn);
    const extra = [s.splash ? `splash ${r2(s.splash)}` : '', s.stun ? `stun ${s.stun}s` : '', s.poison ? `poison ${r2(s.poison)}/s` : '',
      s.root ? `root ${s.root}s` : '', s.knock ? `knock ${s.knock}` : '', s.crit ? `crit ${s.crit * 100}%` : '', s.burn ? `burn +${s.burn * 100}%` : '',
      s.frost ? 'frostbite' : '', s.mist ? 'mist slow' : '', s.gen ? `${s.genAmt} Sugar / ${s.gen}s` : '', s.tip ? `tip ${s.tip}` : ''].filter(Boolean).join(', ');
    g.push([b.name, b.mochi, b.el, b.tg, lvl + 1, brName, spent, r2(s.dmg), r2(s.rate), s.multi, r2(dps), spent ? r2((dps / spent) * 100) : 0,
      r2(dps * (1 + maxMochi)), r2(dps * (1 + maxMochi) * (1 + maxForge)), r2(s.range), extra]);
  };
  row(0, null, ''); row(1, null, '');
  b.branches.forEach((br, i) => { for (let l = 2; l <= RULES.maxLvl; l++) row(l, BRANCH_KEYS[i], br.name); });
}

// Mochi levels
const m: (string | number)[][] = [['Mochi level', 'Star Candy for this level', 'Star Candy in total', 'Damage bonus (total)', 'Evolutions needed']];
let cand = 0;
META.levels.cost.forEach((c, i) => { cand += c; m.push([i + 1, c, cand, `+${r2(META.levels.dmg[i] * 100)}%`, i < META.rank.max ? 0 : Math.ceil((i + 1 - META.rank.max) / META.evolveLevels.levelsPerStar)]); });
m.push([]); m.push(['Stars', 'Fragments for this star', '', 'Extra damage bonus']);
META.star.bonus.forEach((v, i) => m.push([i + 1, i ? META.star.need[i - 1] : 0, '', `+${v * 100}%`]));

writeFileSync(join(out, 'forge.csv'), csv(forge));
writeFileSync(join(out, 'guardians.csv'), csv(g));
writeFileSync(join(out, 'mochi-levels.csv'), csv(m));
console.log('forge, guardians, mochi levels written');
