// Non-stop Challenge (200 waves) breakdown for a spreadsheet: every wave and enemy type, units sent and HP on Easy/Hard/Hell,
// Sugar per kill and the end-of-wave bonus. Reads the real wave builder. Run: npx vite-node scripts/challenge-sheet.ts <outDir>
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ENEMIES } from '../src/data/enemies';
import { BEATEN_BY } from '../src/data/elements';
import { TIERS, TIER_NAME } from '../src/data/rules';
import { CHALLENGE } from '../src/data/challenge';
import { challengeHp, challengeWave } from '../src/guardians/challenge';

const out = process.argv[2] ?? 'docs/sheets';
mkdirSync(out, { recursive: true });
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const csv = (rows: (string | number)[][]) => rows.map((r) => r.map((v) => (typeof v === 'string' && /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(',')).join('\n') + '\n';
const I = CHALLENGE.income;
const bonus = (n: number) => I.bonusBase + I.bonusStep * Math.floor(n / I.bonusEvery);
const kind = (n: number) => (n % 10 === 0 ? 'Boss' : n % 10 === CHALLENGE.airRaidAt ? 'Air raid' : n % 10 === CHALLENGE.bountyAt ? 'Bounty' : n % 10 === CHALLENGE.puffAt ? 'Puff' : '');
const T = (f: (t: (typeof TIERS)[number]) => string) => TIERS.map((t) => f(t));

const rows: (string | number)[][] = [['Wave', 'Wave type', 'Enemy', ...T((t) => `Units ${TIER_NAME[t]}`), 'Element', 'Weak to (x1.5)', 'Air', 'Boss',
  ...T((t) => `HP ${TIER_NAME[t]}`), 'Sugar per kill']];
const sum: (string | number)[][] = [['Wave', 'Wave type', ...T((t) => `Units ${TIER_NAME[t]}`), 'Enemies (Easy)', 'HP multiplier (Easy)',
  ...T((t) => `Wave HP total ${TIER_NAME[t]}`), ...T((t) => `Sugar from kills ${TIER_NAME[t]}`), 'End-of-wave Sugar']];
const tot = { units: T(() => '0').map(Number) };
for (let n = 1; n <= CHALLENGE.waves; n++) {
  const mul = challengeHp(n);
  const defs = TIERS.map((t) => challengeWave(n, t));
  const units = defs.map((d) => d.reduce((a, [, c]) => a + c, 0));
  const hpTot = TIERS.map((t, k) => defs[k].reduce((a, [id, c]) => a + Math.round(ENEMIES[id].hp * mul * CHALLENGE.tier[t].hp) * c, 0));
  const kills = defs.map((d) => d.reduce((a, [id, c]) => a + Math.round(ENEMIES[id].rw * I.killMul) * c, 0));
  units.forEach((u, k) => (tot.units[k] += u));
  defs[0].forEach(([id, c], i) => {
    const e = ENEMIES[id];
    rows.push([n, i === 0 ? kind(n) : '', e.name, ...defs.map((d) => d[i][1]), cap(e.el), BEATEN_BY[e.el] ? cap(BEATEN_BY[e.el]!) : '-', e.air ? 'Yes' : '', e.boss ? 'Yes' : '',
      ...T((t) => String(Math.round(e.hp * mul * CHALLENGE.tier[t].hp))).map(Number), Math.round(e.rw * I.killMul)]);
  });
  sum.push([n, kind(n), ...units, defs[0].map(([id, c]) => `${ENEMIES[id].name} x${c}`).join(' + '), `x${mul.toFixed(2)}`, ...hpTot, ...kills, bonus(n)]);
}
sum.push(['Total', '', ...tot.units]);
writeFileSync(join(out, 'challenge-waves.csv'), csv(rows));
writeFileSync(join(out, 'challenge-summary.csv'), csv(sum));
console.log(`200 waves. Units in total: ${TIERS.map((t, k) => `${TIER_NAME[t]} ${tot.units[k]}`).join(', ')}`);
