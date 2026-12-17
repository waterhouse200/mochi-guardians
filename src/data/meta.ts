// Out-of-level progression: Star Candy, fragments, daily rewards, milestones. First-pass numbers.
/**
 * Owner's own players (Game Center IDs): Mochi Pro is always on for them, with no purchase (owner 2026-12-17).
 * Only these IDs; nobody else gets anything.
 */
export const OWNER_GC_IDS: string[] = ['T:_3fc6c676cb63e8eb6ad2275b96cc0757'];

export const META = {
  /** Level of one mochi (each has its own). Up to `max` before any evolution. */
  rank: { max: 10 },
  /**
   * Owner table 2026-12-14 (balance sheet "What to Change Candy" and "Damage" columns).
   * cost[i] = Star Candy for level i+1. dmg[i] = total damage bonus at level i+1 (not per level).
   */
  levels: {
    cost: [30, 50, 80, 120, 180, 220, 280, 350, 425, 525, 575, 625, 700, 775, 875, 925, 975, 1050, 1150, 1325, 1400, 1475, 1575, 1700, 1950, 2050, 2150, 2300, 2500, 2750, /* Lv 31–35, placeholders until the owner sets them: */ 2950, 3150, 3400, 3650, 3950],
    dmg: [0.03, 0.045, 0.06, 0.075, 0.1, 0.115, 0.13, 0.145, 0.16, 0.18, 0.195, 0.21, 0.225, 0.24, 0.27, 0.285, 0.3, 0.315, 0.33, 0.37, 0.385, 0.4, 0.415, 0.43, 0.46, 0.475, 0.49, 0.505, 0.52, 0.55, /* Lv 31–35 placeholders */ 0.565, 0.58, 0.595, 0.61, 0.64],
  },
  /** Owner decision 2026-12-14: each evolution (star) unlocks `levelsPerStar` more levels past rank.max (owner 2026-12-17: 0★ to 5★, so 5★ = Lv 35). */
  evolveLevels: { levelsPerStar: 5 },
  /**
   * Character stars from fragments (owner 2026-12-17): a mochi starts at 0★; need[i] = fragments to go from i★ to (i+1)★.
   * bonus[i] = damage bonus at i★. 0★ and 1★ are the same until the owner sets the bonus (cap +8%, BRIEF §1 pillar 5).
   */
  star: { need: [15, 45, 85, 135, 175], bonus: [0, 0, 0.02, 0.04, 0.06, 0.08] },
  /** Evolution looks. 0★ and 1★ wear Classic; looks[i] unlocks at (i+1)★ from 2★ up. Looks change nothing but the drawing. */
  looks: ['Classic', 'Sprinkle', 'Ribbon', 'Crown', 'Radiant'],
  /**
   * Special Tokens: the paid currency. They come only from token packs, never from play, quests or chests.
   * Packs have no prices here; the store sets them. What tokens buy stays inside the normal power caps.
   */
  /**
   * Energy. Every game (stage, Challenge or co-op) costs `cost`, win or lose. One comes back every `regenMin` minutes
   * while below `max`. Gifts and the video bonus (`video`) can push it above `max`. A new player starts with `start`.
   */
  /** Out of jars: bring back `lives` jars for gemsPerLife × lives Special gems, or once per run for a video. */
  revive: { lives: 5, gemsPerLife: 1, videosPerRun: 1 },
  energy: { max: 30, regenMin: 15, cost: 5, /** Asking for a helper on your own stage. The helper pays the normal cost. */ helpCost: 10, /** Start a stage with Double Sugar: total energy for that start, and the Sugar multiplier. First-pass values. */ doubleCost: 10, doubleMul: 2, start: 60, video: 10, /** Special Tokens for `tokenGain` energy. First-pass price. */ tokenCost: 20, tokenGain: 10 },
  /** Saved line-ups a player can switch between. */
  teamSets: 3,
  /**
   * Mochi Pro (owner decision 2026-12-12): a subscription. No ads, 3× speed always, `gems` Special Tokens each month
   * of the plan (the first month's at purchase), and one free special look the first time ever. Prices live in the stores.
   */
  pro: {
    plans: [
      { id: 'pro1', months: 1, gems: 300, name: '1 month' },
      { id: 'pro3', months: 3, gems: 300, name: '3 months' },
      { id: 'pro6', months: 6, gems: 300, name: '6 months' },
    ],
    monthDays: 30,
  },
  /** Day-7 login-streak gift for free players: one day without ads. Pro players have none to skip. */
  adFreeStreak: 7,
  /**
   * Skip a stage with Special Tokens: skip[n] is the price of star n+1 on a stage you have n stars on. Three buys for
   * three stars, each dearer, so a full-star skip costs more than most players will pay for one stage.
   */
  skip: [5, 12, 20],
  special: {
    packs: [{ id: 'handful', tokens: 100 }, { id: 'pouch', tokens: 300 }, { id: 'jar', tokens: 800 }],
    /** Open one extra Daily Surprise right now (the daily timer is untouched). */
    chestCost: 30,
    /** Fragments for every guardian on the team. */
    fragCost: 80,
    fragEach: 3,
    /** Fragments for one chosen mochi. */
    /** Special looks: bought per mochi, with tokens only. Drawing only, no power. `id` continues after the five evolution looks. */
    looks: [{ id: 5, name: 'Sakura', cost: 100 }, { id: 6, name: 'Stargazer', cost: 150 }, { id: 7, name: 'Snow Day', cost: 200 }],
    fragOneCost: 30,
    fragOne: 5,
    /** A level can be paid in tokens instead: its Star Candy cost ÷ this, rounded up. Same 10-level cap. */
    candyPerToken: 2.5,
    /** Price of each special mochi. */
    mochi: { saku: 400, kina: 600 } as Record<string, number>,
  },
  /**
   * Treasure box for clearing a stage. First clear on a difficulty: the full box. Fragments all go to one guardian
   * from the team used: the one closest to its next star. Replays give `replayFrags`.
   */
  stageBox: { frags: 4, bossFrags: 8, replayFrags: 1, tierMul: { easy: 1, hard: 1.5, abyss: 2 } },
  /** Daily Surprise chest. */
  chest: { hours: 20, candy: [20, 40] as [number, number], frags: [3, 6] as [number, number] },
  /** 7-login calendar. Advances once per calendar day you open the game; loops after day 7. */
  calendar: [
    { candy: 20 }, { candy: 30 }, { frags: 5 }, { candy: 40 }, { frags: 8 }, { candy: 60 }, { candy: 100, frags: 10 },
  ] as { candy?: number; frags?: number }[],
  /** Daily quests, reset each calendar day. */
  quests: [
    { id: 'waves', name: 'Clear 15 waves', target: 15, candy: 20 },
    { id: 'kills', name: 'Defeat 150 Spoiled', target: 150, candy: 20 },
    { id: 'reach', name: 'Reach wave 15 in the Challenge', target: 15, candy: 30, frags: 3 },
  ] as { id: 'waves' | 'kills' | 'reach'; name: string; target: number; candy: number; frags?: number }[],
  /** Weekly quests, reset each Monday. */
  weekly: [
    { id: 'coop', name: 'Play 1 co-op game', target: 1, candy: 80, frags: 5 },
    { id: 'solo', name: 'Clear 1 stage', target: 1, candy: 50 },
  ] as { id: 'coop' | 'solo'; name: string; target: number; candy: number; frags?: number }[],
  /** One-time Challenge milestones. */
  milestones: [
    { wave: 10, candy: 30 },
    { wave: 25, candy: 60, frags: 5 },
    { wave: 50, candy: 120, frags: 10 },
    { wave: 100, candy: 300, frags: 20 },
    { wave: 150, candy: 500, frags: 30 },
    { wave: 200, candy: 1000, frags: 50 },
  ] as { wave: number; candy: number; frags?: number }[],
  /** Chart target tiers (not other players). */
  tiers: [
    { name: 'Bronze', wave: 25, color: '#c48a4a' },
    { name: 'Silver', wave: 50, color: '#c9d2dc' },
    { name: 'Gold', wave: 100, color: '#ffd27a' },
    { name: 'Legend', wave: 200, color: '#ff8c9a' },
  ],
  /** Solo: first clear of a map pays base + perStar × stars; replays pay 25%. */
  solo: { base: 40, perStar: 10, replay: 0.25 },
  /** Endless co-op, paid at the end on waves cleared: Star Candy = waves × candyPerWave × candyMul × tier; 1 fragment per fragsEvery waves × tier.
   *  10 waves on Easy = 105 Star Candy and 3 fragments, the same as the old 10-wave co-op win. */
  coop: { candyPerWave: 7, candyMul: 1.5, fragsEvery: 3 },
  /** Challenge: per 5 waves cleared. Fragments go to guardians used in the run. */
  challenge: { candyPer5: 15, fragsPer5: 1 },
  /** Challenge runs kept for each ranking. There is one ranking per maze, per difficulty, solo and co-op apart. */
  chartSize: 5,
} as const;
