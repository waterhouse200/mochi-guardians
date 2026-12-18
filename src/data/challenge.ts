// Non-stop Challenge: 200 generated waves, a perk pick every 5, and the Sugar Forge as the late-game sink.
import type { Element } from './elements';
import type { EnemyId } from './enemies';
import type { TowerId } from './towers';
import type { Tier } from './rules';

export const CHALLENGE = {
  waves: 200,
  /** Everyone faces the same 200 waves, so builds can be compared. */
  seed: 20261210,
  /**
   * HP multiplier = 1 + lin·(n−1) + quad·(n−1)². About ×2.9 at wave 10, ×21 at 50, ×67 at 100, ×230 at 200.
   * Owner request 2026-12-18: about 20% tougher than before (quad 0.004 → 0.005; 0.007 was too tough).
   * Owner request 2026-12-18 (mochi dearer, so enemies a bit tougher to balance): quad 0.005 → 0.0055 (+9% at wave 200).
   */
  hp: { lin: 0.16, quad: 0.0055 },
  /** Wave size in "weight" units: base + perWave·n, capped. */
  budget: { base: 8, perWave: 0.35, max: 36 },
  /** How much of the budget one unit uses. */
  weight: { crumb: 1, rush: 1, leafbun: 1, dumpling: 3, rockcake: 3.5, bat: 1.2, ghost: 1.2, tortoise: 4, spark: 1, hare: 1.1, crust: 3.5, ray: 3, toad: 2, spore: 2 } as Partial<Record<EnemyId, number>>,
  /** First wave each type can appear on. */
  unlock: { crumb: 1, rush: 2, leafbun: 3, bat: 4, dumpling: 5, rockcake: 6, ghost: 7, spark: 8, hare: 9, crust: 11, ray: 13, toad: 15, spore: 17 } as Partial<Record<EnemyId, number>>,
  /** A wave is one type, or a main type plus one secondary. Never more than two. */
  secondaryChance: 0.55,
  secondaryShare: 0.35,
  /** Positions inside each block of ten waves. */
  bountyAt: 4,
  puffAt: 5,
  airRaidAt: 7,
  /** Supports that only make sense beside a partner: the second type is picked from this list. */
  partners: { crust: ['rush', 'spark', 'hare'], spore: ['dumpling', 'rockcake', 'crust'] } as Partial<Record<EnemyId, EnemyId[]>>,
  /** Bounty unit on the bounty wave, alternating. */
  bounties: ['bunny', 'bee'] as EnemyId[],
  bossEvery: 10,
  /** Boss order: wave 10, 20, 30… then round again. */
  bosses: ['glutton', 'scorch', 'slurp', 'gourd', 'colossus', 'kite'] as EnemyId[],
  /** Bosses whose ability needs a fixed escort (keeps the two-type rule). */
  bossEscort: { gourd: 'leafbun', colossus: 'tortoise', kite: 'ghost' } as Partial<Record<EnemyId, EnemyId>>,
  /** One extra boss per this many waves. */
  extraBossEvery: 50,
  /**
   * Jars an extra boss takes if it gets through (the first boss of the wave takes its full 5). Owner report
   * 2026-12-18: 4 Hungry Kites at wave 180 took 18 of 20 jars on Hell; 4 bosses now take at most 5 + 3 × 2 = 11.
   */
  extraBossJars: 2,
  escortShare: 0.6,
  perkEvery: 5,
  perkChoices: 3,
  /** Sugar Forge: spend Sugar for a permanent (this run) damage boost. cost = base × growth^level. */
  /** Sugar Forge in the Challenge: price of each level (owner's sheet, 2026-12-18; bonus in RULES.forge). */
  forge: { prices: [500, 850, 1350, 2000, 2750, 3500, 4250, 5000, 6000, 7250] },
  /** Sugar to clear one tree or rock in the solo Challenge. Journey stages pay a tenth (STAGES.clearCost). */
  clearCost: 2000,
  /**
   * Sugar income in the Challenge. The end-of-wave bonus is bonusBase + bonusStep for every full `bonusEvery` waves
   * (so it only changes once every 5 waves), and kill bounties are multiplied by killMul.
   * 2026-12-18 (Claude's pick, owner asked for Forge 7 to be reachable): bonusStep 3 → 5 (wave 100 = 120, wave 200 = 220).
   * Owner request 2026-12-18 (no big free Sugar, it must be earned): the +300 from wave 150 is gone; instead every
   * `livesEvery` waves the bonus adds `livesSugar` per Snack Jar left (owner: 20 jars = 20 Sugar).
   */
  income: { bonusBase: 20, bonusStep: 5, bonusEvery: 5, killMul: 0.85, livesEvery: 10, livesSugar: 1 },
  /**
   * Owner request 2026-12-18 (more Sugar to farm late): from wave `from` the wave size grows by `perWave` a wave
   * (Claude's pick 0.01: wave 200 has ×1.5 the minions of wave 149).
   */
  lateCrowd: { from: 150, perWave: 0.01 },
  minEnemySpeed: 0.5,
  /**
   * In the 200 waves and online co-op a mochi's price is × `costMul` (`costMulEl` for an element) × `priceAdj` for that
   * mochi, rounded to 5; its power is × `dmgMul` (`dmgMulEl`). Stages keep normal numbers.
   * Owner requests 2026-12-18: ×1.15 for all was too easy, ×1.3 too steep; Neutral was too cheap. Now ×1.2 price and
   * ×1.2 power, Neutral ×1.5 price and ×1.3 power. Per mochi from the owner's marks on the value table: Pip +20%;
   * Kina, Kuri, Yuki, Yomo, Macchi −10%; Saku, Sobe −5% (owner said 5–10%; Claude split it by value per Sugar).
   * Owner 2026-12-18: Pip at +20% (×1.8) was too hard to play; Pip may cost at most 10% over its normal price, so
   * owner: Pip starts at 80, so `priceSet` gives Pip ×1.6 in place of Neutral ×1.5 (power stays Neutral ×1.3).
   */
  costMul: 1.2,
  costMulEl: { neutral: 1.5 } as Partial<Record<Element, number>>,
  dmgMul: 1.2,
  dmgMulEl: { neutral: 1.3 } as Partial<Record<Element, number>>,
  priceAdj: { kina: 0.9, kuri: 0.9, yuki: 0.9, yomo: 0.9, macchi: 0.9, saku: 0.95, sobe: 0.95 } as Partial<Record<TowerId, number>>,
  priceSet: { pip: 1.6 } as Partial<Record<TowerId, number>>,
  /**
   * Solo Challenge difficulty (owner request 2026-12-14: Hard and Hell were too easy).
   * units: minions per wave × this (bosses and the Bunny, Bee and Puff are not counted). hp: enemy HP × this.
   */
  tier: { easy: { units: 1, hp: 1 }, hard: { units: 1.2, hp: 1.4 }, abyss: { units: 1.5, hp: 1.8 } },
  /** Owner request 2026-12-19: late Hell too easy. Enemy HP × (1 + perWave × waves past `from`) on these tiers (wave 200 = ×1.8). */
  lateHp: { abyss: { from: 120, perWave: 0.01 } } as Partial<Record<Tier, { from: number; perWave: number }>>,
  /**
   * Owner request 2026-12-18: ray and Kite waves too hard on Hard/Hell. These enemies get this units × / HP × instead of the tier's.
   * A boss listed here sets it for its whole wave (the Kite's ghosts too).
   */
  tierUnits: { ray: { hard: 1, abyss: 1 }, kite: { hard: 1.1, abyss: 1.25 } } as Partial<Record<EnemyId, Partial<Record<Tier, number>>>>,
  /** Owner request 2026-12-18: the Kite was too hard to kill. Enemy HP × in 200 waves and online co-op, every level. */
  hpAdj: { kite: 0.75 } as Partial<Record<EnemyId, number>>,
  tierHp: { ray: { hard: 1, abyss: 1 }, kite: { hard: 1.2, abyss: 1.4 } } as Partial<Record<EnemyId, Partial<Record<Tier, number>>>>,
} as const;

export interface PerkMod {
  /** All-damage bonus (0.12 = +12%). */
  dmg?: number;
  rate?: number;
  /** Flat range in tiles. */
  range?: number;
  /** Kill Sugar bonus. */
  reward?: number;
  air?: number;
  ground?: number;
  el?: { el: Element; v: number };
  stun?: number;
  /** Enemy speed change (−0.06 = 6% slower). */
  enemySpeed?: number;
  /** Instant effects. */
  jars?: number;
  sugar?: number;
}

export interface PerkDef {
  id: string;
  name: string;
  desc: string;
  /** Element glyph colour used on the card, or 'gold'. */
  tone: Element | 'gold' | 'jar';
  mod: PerkMod;
}

export const PERKS: PerkDef[] = [
  { id: 'sharp', name: 'Sharp Sticks', desc: '+12% damage for every guardian', tone: 'gold', mod: { dmg: 0.12 } },
  { id: 'quick', name: 'Quick Paws', desc: '+10% attack speed for every guardian', tone: 'gold', mod: { rate: 0.1 } },
  { id: 'reach', name: 'Long Reach', desc: '+0.3 range for every guardian', tone: 'gold', mod: { range: 0.3 } },
  { id: 'sweet', name: 'Sweet Tooth', desc: '+20% Sugar from kills', tone: 'gold', mod: { reward: 0.2 } },
  { id: 'windfall', name: 'Windfall', desc: '+150 Sugar right now', tone: 'gold', mod: { sugar: 150 } },
  { id: 'patch', name: 'Jar Patch', desc: 'Restore 3 Snack Jars', tone: 'jar', mod: { jars: 3 } },
  { id: 'skynet', name: 'Sky Net', desc: '+30% damage to Air enemies', tone: 'gold', mod: { air: 0.3 } },
  { id: 'pound', name: 'Ground Pound', desc: '+20% damage to Land enemies', tone: 'gold', mod: { ground: 0.2 } },
  { id: 'sticky', name: 'Sticky Floor', desc: 'All enemies move 6% slower', tone: 'gold', mod: { enemySpeed: -0.06 } },
  { id: 'daze', name: 'Dizzy Spell', desc: 'Stuns last 25% longer', tone: 'gold', mod: { stun: 0.25 } },
  { id: 'surge-fire', name: 'Fire Surge', desc: '+30% damage for Fire guardians', tone: 'fire', mod: { el: { el: 'fire', v: 0.3 } } },
  { id: 'surge-water', name: 'Water Surge', desc: '+30% damage for Water guardians', tone: 'water', mod: { el: { el: 'water', v: 0.3 } } },
  { id: 'surge-wood', name: 'Wood Surge', desc: '+30% damage for Wood guardians', tone: 'wood', mod: { el: { el: 'wood', v: 0.3 } } },
  { id: 'surge-earth', name: 'Earth Surge', desc: '+30% damage for Earth guardians', tone: 'earth', mod: { el: { el: 'earth', v: 0.3 } } },
  { id: 'surge-neutral', name: 'Plain Power', desc: '+20% damage for Neutral guardians', tone: 'neutral', mod: { el: { el: 'neutral', v: 0.2 } } },
];
