import { makeRng } from '../core/rng';
import { CHALLENGE } from '../data/challenge';
import { ENEMIES, type EnemyId } from '../data/enemies';
import { STAGES, stageInfo } from '../data/stages';
import { WAVES, type WaveDef } from '../data/waves';

const S = STAGES, C = CHALLENGE;

export function stageHp(stage: number): number {
  return 1 + S.hpPerStage * (stage - 1);
}

/** Start Sugar on a journey stage (before the co-op share). */
export function stageStartSugar(mapGold: number, stage: number): number {
  return mapGold + S.start.step * Math.floor((stage - 1) / S.start.every);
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
  if (w === S.puffAt) { const main = pick(pool(false)); return [[main, count(budget, main, 4)], ['puff', 1]]; }
  const main = pick(pool(null));
  const partners = C.partners[main];
  const rest = partners ?? pool(null).filter((k) => k !== main);
  if (!rest.length || (!partners && rng.next() >= C.secondaryChance)) return [[main, count(budget, main, 4)]];
  const sec = pick(rest);
  return [[main, count(budget * (1 - C.secondaryShare), main, 3)], [sec, count(budget * C.secondaryShare, sec, 2)]];
}
