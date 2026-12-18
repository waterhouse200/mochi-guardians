import { type Tier } from '../data/rules';
import { makeRng, type Rng } from '../core/rng';
import { CHALLENGE, PERKS, type PerkDef } from '../data/challenge';
import { ENEMIES, type EnemyId } from '../data/enemies';
import type { WaveDef } from '../data/waves';

const C = CHALLENGE;

export function challengeHp(n: number): number {
  return 1 + C.hp.lin * (n - 1) + C.hp.quad * (n - 1) * (n - 1);
}

/** 200 waves on a tier with `CHALLENGE.lateHp`: extra HP × after its `from` wave. */
export function lateHpMul(tier: Tier, n: number): number {
  const L = C.lateHp[tier];
  return L ? 1 + Math.max(0, n - L.from) * L.perWave : 1;
}

function unlocked(n: number, air: boolean | null): EnemyId[] {
  return (Object.keys(C.unlock) as EnemyId[]).filter((k) => C.unlock[k]! <= n && (air === null || ENEMIES[k].air === air));
}

function count(budget: number, id: EnemyId, min: number): number {
  return Math.max(min, Math.round(budget / (C.weight[id] ?? 1)));
}

/** Wave `n` of the Challenge (1..200) on a difficulty: Hard and Hell send more minions (never more bosses or cute units). */
export function challengeWave(n: number, tier: Tier = 'easy'): WaveDef {
  const def = baseWave(n);
  const boss = def.find(([id]) => ENEMIES[id].boss && C.tierUnits[id]?.[tier] !== undefined)?.[0];
  const k = boss ? C.tierUnits[boss]![tier]! : C.tier[tier].units;
  if (k === 1 && !def.some(([id]) => C.tierUnits[id]?.[tier] !== undefined)) return def;
  return def.map(([id, c]) => [id, ENEMIES[id].boss || ENEMIES[id].cute ? c : Math.round(c * (boss ? k : C.tierUnits[id]?.[tier] ?? k))]);
}

/** Wave `n` of the Challenge on Easy. Same for every player; never more than two enemy types. */
function baseWave(n: number): WaveDef {
  const rng = makeRng(C.seed + n * 7919);
  const pick = (ids: EnemyId[]) => ids[rng.int(ids.length)];
  const budget = Math.min(C.budget.max, C.budget.base + C.budget.perWave * n) * (1 + Math.max(0, n - C.lateCrowd.from + 1) * C.lateCrowd.perWave);
  const slot = n % 10;

  if (slot === 0) {
    const boss = C.bosses[(n / C.bossEvery - 1) % C.bosses.length];
    const escort = C.bossEscort[boss] ?? pick(unlocked(n, ENEMIES[boss].air ? true : null));
    return [[boss, 1 + Math.floor(n / C.extraBossEvery)], [escort, count(budget * C.escortShare, escort, 4)]];
  }
  if (slot === C.airRaidAt) {
    const fliers = unlocked(n, true);
    const main = pick(fliers);
    const other = fliers.find((k) => k !== main);
    if (!other) return [[main, count(budget, main, 4)]];
    return [[main, count(budget * (1 - C.secondaryShare), main, 4)], [other, count(budget * C.secondaryShare, other, 2)]];
  }
  const ground = unlocked(n, false);
  if (slot === C.bountyAt) {
    const main = pick(ground);
    return [[main, count(budget, main, 4)], [C.bounties[Math.floor(n / 10) % C.bounties.length], 1 + Math.floor(n / 40)]];
  }
  if (slot === C.puffAt) {
    const main = pick(ground);
    return [[main, count(budget, main, 4)], ['puff', 1]];
  }
  const all = unlocked(n, null);
  const main = pick(all);
  const partners = C.partners[main];
  const rest = partners ?? all.filter((k) => k !== main);
  if (!rest.length || (!partners && rng.next() >= C.secondaryChance)) return [[main, count(budget, main, 4)]];
  const sec = pick(rest);
  return [[main, count(budget * (1 - C.secondaryShare), main, 3)], [sec, count(budget * C.secondaryShare, sec, 2)]];
}

/** Three different perks to choose from. */
export function rollPerks(rng: Rng, allow: (p: PerkDef) => boolean = () => true): PerkDef[] {
  return rng.shuffle(PERKS.filter(allow)).slice(0, C.perkChoices);
}

/** Price of Forge level `level + 1` from a mode's price list. */
export function forgeCost(level: number, prices: readonly number[] = C.forge.prices): number {
  return prices[Math.min(level, prices.length - 1)];
}
