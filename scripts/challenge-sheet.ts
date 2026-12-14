// Non-stop Challenge (200 waves) breakdown for a spreadsheet: every wave and enemy type, units sent, HP on Easy/Hard/Hell,
// Sugar per kill and the end-of-wave bonus. Reads the real wave builder. Run: npx vite-node scripts/challenge-sheet.ts <outDir>
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ENEMIES } from '../src/data/enemies';
import { BEATEN_BY } from '../src/data/elements';
import { TIERS, TIER_NAME } from '../src/data/rules';
import { STAGES } from '../src/data/stages';
import { CHALLENGE } from '../src/data/challenge';
import { challengeHp, challengeWave } from '../src/guardians/challenge';

const out = process.argv[2] ?? 'docs/sheets';
mkdirSync(out, { recursive: true });
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const csv = (rows: (string | number)[][]) => rows.map((r) => r.map((v) => (typeof v === 'string' && /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(',')).join('\n') + '\n';
const I = CHALLENGE.income;
const bonus = (n: number) => I.bonusBase + I.bonusStep * Math.floor(n / I.bonusEvery);
const kind = (n: number) => (n % 10 === 0 ? 'Boss' : n % 10 === CHALLENGE.airRaidAt ? 'Air raid' : n % 10 === CHALLENGE.bountyAt ? 'Bounty' : n % 10 === CHALLENGE.puffAt ? 'Puff' : '');

const rows: (string | number)[][] = [['Wave', 'Wave type', 'Enemy', 'Units sent', 'Element', 'Weak to (x1.5)', 'Air', 'Boss',
  ...TIERS.map((t) => `HP ${TIER_NAME[t]}`), 'Sugar per kill', 'Sugar from kills', 'End-of-wave Sugar']];
const sum: (string | number)[][] = [['Wave', 'Wave type', 'Units sent', 'Enemy types', 'HP multiplier', 'Wave HP total Easy', 'Wave HP total Hard', 'Wave HP total Hell', 'Sugar from kills', 'End-of-wave Sugar', 'Wave Sugar total', 'Sugar so far']];
let run = 0;
for (let n = 1; n <= CHALLENGE.waves; n++) {
  const mul = challengeHp(n); let units = 0, kills = 0; const tot = TIERS.map(() => 0); const names: string[] = [];
  challengeWave(n).forEach(([id, c], i) => {
    const e = ENEMIES[id], rw = Math.round(e.rw * I.killMul);
    const hp = TIERS.map((t) => Math.round(e.hp * mul * STAGES.tierHp[t]));
    units += c; kills += rw * c; hp.forEach((h, k) => (tot[k] += h * c)); names.push(`${e.name} x${c}`);
    rows.push([n, i === 0 ? kind(n) : '', e.name, c, cap(e.el), BEATEN_BY[e.el] ? cap(BEATEN_BY[e.el]!) : '-', e.air ? 'Yes' : '', e.boss ? 'Yes' : '', ...hp, rw, rw * c, i === 0 ? bonus(n) : '']);
  });
  run += kills + bonus(n);
  sum.push([n, kind(n), units, names.join(' + '), `x${mul.toFixed(2)}`, ...tot, kills, bonus(n), kills + bonus(n), run]);
}
writeFileSync(join(out, 'challenge-waves.csv'), csv(rows));
writeFileSync(join(out, 'challenge-summary.csv'), csv(sum));
console.log(`${sum.length - 1} waves, ${rows.length - 1} rows -> ${out}`);
