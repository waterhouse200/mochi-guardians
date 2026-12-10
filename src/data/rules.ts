// Guardians rule numbers that are not per-tower or per-enemy. BRIEF.md §3.
export const RULES = {
  jars: 20,
  wavesPerLevel: 10,
  /** Waves auto-start after this many seconds. No bonus for sending early. */
  autoStart: 20,
  waveBonusBase: 20,
  waveBonusPerWave: 3,

  hpPerWave: 1.14,
  hpPerLevel: 1.25,
  rewardPerLevel: 1.05,
  tierHp: { easy: 1.0, hard: 1.75, abyss: 3.0 },

  /** Seconds between spawns: max(min, base − perWave × wave). */
  spawnGap: { base: 0.9, perWave: 0.04, min: 0.35 },
  /** Two-lane maps: `heavy` of every `cycle` spawns go to the heavy lane (60/40). */
  laneSplit: { cycle: 5, heavy: 3 },
  /** Bounty / special units are inserted at this fraction of the shuffled wave. */
  specialInsertAt: 0.4,

  lv2: { dmgMul: 1.6, rateMul: 1.1, rangeAdd: 0.2, costMul: 0.8, genInterval: 2 },
  lv3: { costMul: 1.4 },
  sellRefund: 1.0,

  /** Speed multiplier while slowed (0.6 = 40% slow) and while in mist (0.7 = 30% slow). */
  slowFactor: 0.6,
  mistFactor: 0.7,
  mistLinger: 0.25,
  frostbiteMul: 1.25,
  burnDuration: 3,
  critMul: 2,
  evasiveDodge: 0.2,
  bossStunMul: 0.5,
  tipRadius: 2,
  /** After a stun ends the enemy cannot be stunned again for this long (stops stun-lock). */
  stunImmunity: 0.8,
  poisonDuration: 3,
  /** Guardians picked per level (BRIEF §3.1). */
  loadoutSize: 6,
  /** Co-op: each player starts with this share of the map's Sugar; gift = Sugar sent per tap. */
  coop: { startShare: 0.6, gift: 25 },
  /** Extra-target search radius around the primary target, by target count. */
  multiRadius: { 2: 1.2, 3: 0.7 } as Record<number, number>,

  puff: { shield: 3, cooldown: 20, tapRadius: 0.7 },
  /** Jars left needed for 3 and 2 stars; anything above 0 is 1 star. */
  stars: { three: 20, two: 11 },
  starCandy: { base: 40, perStar: 10 },
  /** +4% base damage per meta rank (rank is 0 until phase 3). */
  rankDmg: 0.04,
} as const;

export type Tier = keyof typeof RULES.tierHp;
