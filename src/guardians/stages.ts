import { makeRng } from '../core/rng';
import { CHALLENGE } from '../data/challenge';
import { ENEMIES, type EnemyId } from '../data/enemies';
import { STAGES, stageInfo } from '../data/stages';
import { COLS, ROWS, type MapDef, type Pt } from '../data/maps';
import type { Tier } from '../data/rules';
import { loadMap } from './map';
import { WAVES, type WaveDef } from '../data/waves';

const S = STAGES, C = CHALLENGE;

export function stageHp(stage: number): number {
  return 1 + S.hpPerStage * (stage - 1);
}

/** Start Sugar on a journey stage (before the co-op share). */
export function stageStartSugar(stage: number, tier: Tier = 'easy'): number {
  const T = S.start, early = Math.min(stage, T.lateFrom - 1);
  const late = stage >= T.lateFrom ? Math.floor((stage - T.lateFrom) / T.every) + 1 : 0;
  const easy = T.base + T.step * Math.floor((early - 1) / T.every) + T.lateStep * late;
  return tier === 'easy' ? easy : Math.ceil(Math.round(easy * S.startTierMul[tier] * 100) / 1000) * 10;
}

/** Kill Sugar multiplier on a journey stage. */
export function stageKillMul(stage: number): number {
  return S.killSugar * (1 + S.killPerStage * (stage - 1));
}

function count(budget: number, id: EnemyId, min: number): number {
  return Math.max(min, Math.round(budget / ((C.weight[id] ?? 1) * (ENEMIES[id].runner ? S.runnerCost : 1))));
}

/** Wave `w` (1..10) of stage `n` (1..100). Stage 1 is the hand-made Level 1. Never more than two enemy types. */
export function stageWave(n: number, w: number): WaveDef {
  if (n <= 1) return WAVES[w - 1];
  const theme = stageInfo(n).theme, rng = makeRng(S.seed + n * 1009 + w * 7919);
  const depth = n * S.unlockPerStage + w;
  const pool = (air: boolean | null): EnemyId[] => {
    const all = (Object.keys(C.unlock) as EnemyId[]).filter((k) => C.unlock[k]! <= depth && (air === null || ENEMIES[k].air === air));
    const themed = all.filter((k) => theme.els.includes(ENEMIES[k].el));
    return themed.length && rng.next() >= S.offTheme ? themed : all;
  };
  const pick = (ids: EnemyId[]) => ids[rng.int(ids.length)];
  const budget = S.creeps * Math.min(S.budget.max, S.budget.base + S.budget.perWave * w + S.budget.perStage * n);

  if (w === S.bossAt) {
    const boss = theme.boss;
    const escort = C.bossEscort[boss] ?? pick(pool(ENEMIES[boss].air ? true : false));
    return [[boss, 1], [escort, count(budget * S.escortShare, escort, 4)]];
  }
  if (w === S.airRaidAt) {
    const main = pick(pool(true)), other = pool(true).find((k) => k !== main);
    if (!other) return [[main, count(budget, main, 4)]];
    return [[main, count(budget * (1 - C.secondaryShare), main, 4)], [other, count(budget * C.secondaryShare, other, 2)]];
  }
  if (w === S.bountyAt) { const main = pick(pool(false)); return [[main, count(budget, main, 4)], [C.bounties[n % C.bounties.length], 1]]; }
  if (w === S.puffAt) {
    const main = pick(pool(false));
    // Two types at most per wave (owner rule), so the mini boss takes the Lost Puff's place.
    return [[w === S.miniBoss.at && n >= S.miniBoss.from ? theme.boss : 'puff', 1], [main, count(budget, main, 4)]];
  }
  const main = pick(pool(null));
  const partners = C.partners[main];
  const rest = partners ?? pool(null).filter((k) => k !== main);
  if (!rest.length || (!partners && rng.next() >= C.secondaryChance)) return [[main, count(budget, main, 4)]];
  const sec = pick(rest);
  return [[main, count(budget * (1 - C.secondaryShare), main, 3)], [sec, count(budget * C.secondaryShare, sec, 2)]];
}

/** The [lowest, highest] share of non-path tiles that rocks and trees cover on this stage and difficulty. */
export function stageObstacleRange(stage: number, tier: Tier): [number, number] {
  const O = S.obstacles;
  const t = Math.min(1, Math.max(0, (stage - O.rampFrom) / (O.rampTo - O.rampFrom)));
  const [a0, b0] = O.start[tier], [a1, b1] = O.end[tier];
  return [a0 + (a1 - a0) * t, b0 + (b1 - b0) * t];
}

export function stageMapDef(def: MapDef, stage: number, tier: Tier): MapDef {
  const O = S.obstacles;
  const bare: MapDef = { ...def, trees: [], rocks: [], pads: undefined };
  const m = loadMap(bare);
  const free: Pt[] = [];
  let kept = 0, total = 0;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (m.isPath(x, y)) continue;
    total++;
    if (m.buildable(x, y)) free.push([x, y]); else kept++;
  }
  const rng = makeRng(9001 + stage * 31 + (tier === 'easy' ? 0 : tier === 'hard' ? 7 : 13));
  const [lo, hi] = stageObstacleRange(stage, tier);
  const want = Math.max(0, Math.round((lo + (hi - lo) * rng.next()) * total) - kept);
  const picks = rng.shuffle(free).slice(0, want);
  const nRocks = Math.round(picks.length * O.rockShare);
  return { ...bare, rocks: picks.slice(0, nRocks), trees: picks.slice(nRocks) };
}
