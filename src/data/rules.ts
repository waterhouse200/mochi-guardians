// Guardians rule numbers that are not per-tower or per-enemy. BRIEF.md §3.
export const RULES = {
  jars: 20,
  wavesPerLevel: 10,
  /** Waves auto-start after this many seconds. No bonus for sending early. */
  autoStart: 20,
  /** With the player's "No wait" option on, the next wave is sent this soon instead (s). No Sugar is paid for it. */
  noWaitStart: 0.8,
  /** Sugar paid at the end of every stage wave, by difficulty (owner 2026-12-14; was 20 + 3 × wave on all). Co-op pays Easy's. */
  waveBonus: { easy: 45, hard: 60, abyss: 75 },
  /**
   * Owner 2026-12-16: extra random blocked squares each run, by difficulty: a stone or a tree, picked at random from the
   * build squares next to a lane. Stages, the 200-Wave Challenge and co-op (co-op: this many on each player's side).
   */
  extraBlocks: { easy: 0, hard: 1, abyss: 2 },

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

  // Owner decision 2026-12-12: an upgrade never costs less than the guardian itself (was 0.8).
  lv2: { dmgMul: 1.6, rateMul: 1.1, rangeAdd: 0.2, costMul: 1.0, genAdd: 1 },
  // Owner decision 2026-12-18: upgrade prices grow exponentially, ×1.6 each step (was 1.0 / 1.4 / 2.2 / 4.0).
  lv3: { costMul: 1.6 },
  /** Two more levels after the Lv3 split. auraAdd is added to aura buffs, genAdd to Sugar per tick. */
  lv4: { costMul: 2.56, dmgMul: 1.3, rangeAdd: 0.2, auraAdd: 0.05, genAdd: 1 },
  lv5: { costMul: 4.096, dmgMul: 1.3, rangeAdd: 0.2, auraAdd: 0.05, genAdd: 1 },
  /** Highest level, 0-based (4 = Lv5). */
  maxLvl: 4,
  /** Bodyguard: takes this share of damage dealt to runners within the radius (tiles). */
  bodyguard: { radius: 1, share: 0.5 },
  /** Shielded: shield worth this share of HP; immune to one element until it breaks. */
  shieldedFrac: 0.2,
  sellRefund: 1.0,

  /** Speed multiplier while slowed (0.6 = 40% slow) and while in mist (0.7 = 30% slow). */
  slowFactor: 0.6,
  mistFactor: 0.7,
  mistLinger: 0.25,
  frostbiteMul: 1.25,
  burnDuration: 3,
  critMul: 2,
  /** A critical hit's number: red, slams in at `slam` × a normal number and settles at `rest` × within `slamTime` s. */
  critFloat: { color: '#ff2d2d', life: 1.1, slam: 10, rest: 3, slamTime: 0.16 },
  evasiveDodge: 0.2,
  bossStunMul: 0.5,
  tipRadius: 2,
  /** After a stun ends the enemy cannot be stunned again for this long (stops stun-lock). */
  stunImmunity: 0.8,
  poisonDuration: 3,
  /** Guardians picked per level (BRIEF §3.1). */
  loadoutSize: 6,
  /** Co-op: each player starts with this share of the map's Sugar. */
  /** Co-op: `fullWavePerLane` sends the whole wave down each side (double the enemies, one wave per player). */
  coop: {
    startShare: 0.6, fullWavePerLane: true,
    /**
     * Online co-op (owner 2026-12-17): enemy HP, Hard/Hell minions and Sugar follow the 200-wave mode (CHALLENGE.hp,
     * CHALLENGE.tier, CHALLENGE.income), and each player gets the full end-of-wave bonus. Waves 1–10 stay Level 1's.
     */
    /** Each player's own Forge: price of each level and total damage bonus by level (owner's sheet, 2026-12-18). */
    forge: { prices: [500, 850, 1350, 2000, 2750, 3500, 4250, 5000, 6000, 7250], bonus: [0.01, 0.02, 0.03, 0.05, 0.07, 0.09, 0.12, 0.15, 0.18, 0.21] },
    /**
     * After wave `from`, enemies may resist cold (slows and mist work `cut` as well) or stuns (stun, root and
     * knock-back `cut` as long/far). The share of enemies with one grows from 0 at `from` to all of them at `fullAt`.
     */
    resist: { from: 100, fullAt: 200, cut: 0.5 },
  },
  /**
   * Sugar Forge (owner's sheet, 2026-12-18). `bonus[n-1]` is the total damage bonus at level n. Prices are per mode
   * (`prices[n-1]` = Sugar for level n). In co-op each player has their own Forge: own Sugar, own guardians.
   */
  forge: { bonus: [0.01, 0.02, 0.03, 0.05, 0.07, 0.09, 0.12, 0.15, 0.18, 0.21] },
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
export const TIERS: Tier[] = ['easy', 'hard', 'abyss'];
/** What the player sees. */
export const TIER_NAME: Record<Tier, string> = { easy: 'Easy', hard: 'Hard', abyss: 'Hell' };
