// Online co-op (endless) breakdown for a spreadsheet: per wave, what ONE player's lane gets (the whole wave goes down
// each side), HP on Easy/Hard/Hell, and the Sugar one player earns (own-lane kills + half the end-of-wave bonus).
// Reads the real wave builders. Run: npx vite-node scripts/coop-sheet.ts <outDir> [waves]
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ENEMIES } from '../src/data/enemies';
import { RULES, TIERS, TIER_NAME } from '../src/data/rules';
import { MAPS, COOP_MAPS } from '../src/data/maps';
import { soloWave } from '../src/guardians/waves';
import { challengeWave } from '../src/guardians/challenge';
import { stageKillMul } from '../src/guardians/stages';

const out = process.argv[2] ?? 'docs/sheets';
const N = Number(process.argv[3] ?? 200);
mkdirSync(out, { recursive: true });
const csv = (rows: (string | number)[][]) => rows.map((r) => r.map((v) => (typeof v === 'string' && /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(',')).join('\n') + '\n';
const T = <X>(f: (t: (typeof TIERS)[number]) => X) => TIERS.map((t) => f(t));
const def = (n: number) => (n <= RULES.wavesPerLevel ? soloWave(n) : challengeWave(n));
const hpMul = (n: number) => Math.pow(RULES.hpPerWave, n - 1);
const bonusEach = RULES.waveBonus.easy / 2;
const kind = (n: number) => (n <= RULES.wavesPerLevel ? (n === 10 ? 'Boss' : '') : n % 10 === 0 ? 'Boss' : n % 10 === 7 ? 'Air raid' : n % 10 === 4 ? 'Bounty' : n % 10 === 5 ? 'Puff' : '');

const rows: (string | number)[][] = [['Wave', 'Wave type', 'Enemies per player', 'Units per player', 'HP multiplier',
  ...T((t) => `Wave HP per player ${TIER_NAME[t]}`), 'Kill Sugar per player', 'End-of-wave Sugar per player', 'Sugar earned this wave', 'Sugar earned so far (incl. start)',
  ...T((t) => `HP per Sugar so far ${TIER_NAME[t]}`)]];
const startEach = Math.round(MAPS[COOP_MAPS[0]].gold * RULES.coop.startShare);
let bank = startEach;
for (let n = 1; n <= N; n++) {
  const d = def(n), mul = hpMul(n);
  const units = d.reduce((a, [, c]) => a + c, 0);
  const hp = T((t) => d.reduce((a, [id, c]) => a + Math.round(ENEMIES[id].hp * mul * RULES.tierHp[t]) * c, 0));
  const kills = d.reduce((a, [id, c]) => a + Math.round(ENEMIES[id].rw * stageKillMul(1)) * c, 0);
  bank += kills + bonusEach;
  rows.push([n, kind(n), d.map(([id, c]) => `${ENEMIES[id].name} x${c}`).join(' + '), units, `x${mul >= 100 ? Math.round(mul) : mul.toFixed(2)}`,
    ...hp, kills, bonusEach, kills + bonusEach, bank, ...T((t) => Math.round(hp[TIERS.indexOf(t)] / bank))]);
}
const maps: (string | number)[][] = [['Map', 'Map Sugar', 'Start Sugar per player']];
for (const id of COOP_MAPS) maps.push([MAPS[id].name, MAPS[id].gold, Math.round(MAPS[id].gold * RULES.coop.startShare)]);
writeFileSync(join(out, 'coop-waves.csv'), csv(rows));
writeFileSync(join(out, 'coop-maps.csv'), csv(maps));
console.log(`co-op: ${N} waves, start ${startEach} each`);
