// Solo journey breakdown for a spreadsheet: every stage, wave and enemy type on Easy, Hard and Hell, with HP, element,
// resistances, units sent and Sugar (per kill, per wave from kills, and the end-of-wave bonus).
// Reads the data files and the real wave builder only. Run: npx vite-node scripts/solo-sheet.ts <outDir>
// Writes waves.csv (one row per stage, wave and enemy type) and stages.csv (one row per stage).
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ENEMIES } from '../src/data/enemies';
import { BEATEN_BY, MATRIX, ELEMENTS, TIER_RESIST, type Element } from '../src/data/elements';
import { RULES, TIERS, TIER_NAME } from '../src/data/rules';
import { STAGES, stageInfo } from '../src/data/stages';
import { MAPS } from '../src/data/maps';
import { stageHp, stageKillMul, stageStartSugar, stageWave } from '../src/guardians/stages';

const out = process.argv[2] ?? 'docs/sheets';
mkdirSync(out, { recursive: true });
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const csv = (rows: (string | number)[][]) => rows.map((r) => r.map((v) => (typeof v === 'string' && /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(',')).join('\n') + '\n';
const resists = (el: Element) => ELEMENTS.filter((a) => MATRIX[a][el] < 1).map(cap).join(', ') || '-';
const wavePow = (w: number) => Math.pow(RULES.hpPerWave, w - 1);
const bonus = (w: number) => RULES.waveBonus.easy;

const waves: (string | number)[][] = [[
  'Stage', 'World', 'Maze', 'Wave', 'Enemy', 'Units sent', 'Element', 'Weak to (x1.5)', 'Resists', 'Trait', 'Air', 'Boss', 'Speed (tiles/s)',
  ...TIERS.map((t) => `HP ${TIER_NAME[t]}`), ...TIERS.map((t) => `Wave HP total ${TIER_NAME[t]}`),
  'Sugar per kill', 'Sugar from kills', 'End-of-wave Sugar', 'Wave Sugar total',
]];
const stages: (string | number)[][] = [[
  'Stage', 'World', 'Maze', 'Boss', 'Start Sugar', 'Units sent (10 waves)', 'Sugar from kills', 'End-of-wave Sugar', 'Sugar total (start + kills + waves)',
  ...TIERS.map((t) => `Stage HP total ${TIER_NAME[t]}`),
]];

for (let n = 1; n <= STAGES.count; n++) {
  const info = stageInfo(n), killMul = stageKillMul(n);
  let units = 0, killSugar = 0, waveSugar = 0; const hpTot = TIERS.map(() => 0);
  for (let w = 1; w <= RULES.wavesPerLevel; w++) {
    let wKill = 0; const rows: (string | number)[][] = [];
    for (const [id, count] of stageWave(n, w)) {
      const e = ENEMIES[id], rw = Math.round(e.rw * killMul);
      const hp = TIERS.map((t) => Math.round(e.hp * wavePow(w) * STAGES.tierHp[t] * stageHp(n)));
      units += count; wKill += rw * count;
      hp.forEach((h, i) => (hpTot[i] += h * count));
      rows.push([n, info.theme.name, MAPS[info.map].name, w, e.name, count, cap(e.el), BEATEN_BY[e.el] ? cap(BEATEN_BY[e.el]!) : '-', resists(e.el), e.tdesc ?? '', e.air ? 'Yes' : '', e.boss ? 'Yes' : '', e.sp,
        ...hp, ...hp.map((h) => h * count), rw, rw * count]);
    }
    rows.forEach((r, i) => r.push(i === 0 ? bonus(w) : '', i === 0 ? wKill + bonus(w) : ''));
    waves.push(...rows);
    killSugar += wKill; waveSugar += bonus(w);
  }
  const start = stageStartSugar(n);
  stages.push([n, info.theme.name, MAPS[info.map].name, ENEMIES[info.theme.boss].name, start, units, killSugar, waveSugar, start + killSugar + waveSugar, ...hpTot]);
}

const notes: (string | number)[][] = [
  ['How the numbers work (from src/data, change them there)'],
  ['HP', `Base HP x ${RULES.hpPerWave}^(wave-1) x (1 + ${STAGES.hpPerStage} x (stage-1)) x difficulty`],
  ['Difficulty HP', TIERS.map((t) => `${TIER_NAME[t]} x${STAGES.tierHp[t]}`).join(', ')],
  ['Defence (element)', TIERS.map((t) => `${TIER_NAME[t]}: wrong element does x${TIER_RESIST[t].weak} (lowest x${TIER_RESIST[t].floor})`).join('; ') + '. Right element always x1.5, Neutral x1.'],
  ['Traits', 'Brittle +25% from one element, Soaked/Armoured -25% from one element, Shielded: immune to one element until a shield of 20% HP breaks, Evasive: dodges 20% of single shots.'],
  ['Sugar per kill', `Base Sugar x (1 + ${STAGES.killPerStage} x (stage-1)). Same on every difficulty. Units a boss spawns pay no Sugar.`],
  [`End-of-wave Sugar`, `Easy ${RULES.waveBonus.easy} · Hard ${RULES.waveBonus.hard} · Hell ${RULES.waveBonus.abyss} every wave`],
  ['Start Sugar', `${STAGES.start.base}, +${STAGES.start.step} every ${STAGES.start.every} stages, +${STAGES.start.lateStep} from stage ${STAGES.start.lateFrom}. Same on every maze`],
  ['Not counted', 'Sugar Mill income, Double Sugar, perks and the Puff\'s escape Sugar.'],
];
writeFileSync(join(out, 'waves.csv'), csv(waves));
writeFileSync(join(out, 'stages.csv'), csv(stages));
writeFileSync(join(out, 'notes.csv'), csv(notes));
console.log('rows', waves.length - 1, 'stages', stages.length - 1);
