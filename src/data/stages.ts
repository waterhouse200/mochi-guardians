// The journey: 100 stages in 5 worlds of 20. A stage is 10 waves on one maze, in one world's look, against that world's Spoiled.
// Mazes repeat; what changes from world to world is the environment, the enemy mix and the boss.
import type { Element } from './elements';
import type { EnemyId } from './enemies';
import { type MapId } from './maps';

export interface Theme {
  id: string;
  name: string;
  /** Checkerboard pairs: buildable ground, lane, and the field around the board. */
  grass: [string, string];
  path: [string, string];
  rim: [string, string];
  /** Tree crown: shade and light. */
  tree: [string, string];
  /** Menu sky for this world, top to horizon. */
  sky: [string, string];
  /** Elements this world's Spoiled favour. */
  els: Element[];
  boss: EnemyId;
}

/** Five worlds of 20 stages each. */
export const THEMES: Theme[] = [
  { id: 'meadow', name: 'Snack Meadow', grass: ['#4f7a3f', '#558444'], path: ['#8a7558', '#927c5e'], rim: ['#3f6634', '#446d38'], tree: ['#2f6b3a', '#3f8a4a'], sky: ['#4f86bd', '#a5d2ea'], els: ['neutral', 'wood'], boss: 'glutton' },
  { id: 'shore', name: 'Sugar Shore', grass: ['#cdb57c', '#d6bf88'], path: ['#a37f56', '#ab875e'], rim: ['#4a9db5', '#52a7bf'], tree: ['#2f8a5a', '#55ab72'], sky: ['#3fa0c8', '#c2ecf2'], els: ['water', 'neutral'], boss: 'slurp' },
  { id: 'oven', name: 'Ember Oven', grass: ['#6b4a3a', '#735242'], path: ['#3a2f33', '#42363a'], rim: ['#4a3028', '#52362e'], tree: ['#a8452a', '#d8703a'], sky: ['#8a3a2f', '#f0a45a'], els: ['fire', 'earth'], boss: 'scorch' },
  { id: 'peak', name: 'Frosted Peak', grass: ['#c4d8e4', '#d0e2ec'], path: ['#8696ac', '#8fa0b5'], rim: ['#a4bdcf', '#aec6d7'], tree: ['#3f7486', '#6398a8'], sky: ['#6d93c4', '#e4f1f8'], els: ['water', 'neutral'], boss: 'slurp' },
  { id: 'core', name: 'Spoiled Core', grass: ['#4a2f52', '#52355a'], path: ['#2a2030', '#32263a'], rim: ['#38223f', '#3f2847'], tree: ['#8a2a4a', '#b8406a'], sky: ['#2a1438', '#a03a6a'], els: ['neutral', 'wood', 'water', 'fire', 'earth'], boss: 'glutton' },
];

/** Worlds drawn but not on the journey yet. */
export const SPARE_THEMES: Theme[] = [
  { id: 'grove', name: 'Matcha Grove', grass: ['#3f6b45', '#467550'], path: ['#6b5a45', '#74624c'], rim: ['#2c4f36', '#31563b'], tree: ['#1f5a35', '#2f7a48'], sky: ['#3d7a6a', '#b4dcb8'], els: ['wood', 'earth'], boss: 'gourd' },
  { id: 'quarry', name: 'Rock Cake Quarry', grass: ['#8a8474', '#928c7c'], path: ['#5e5648', '#665e50'], rim: ['#6e695c', '#767164'], tree: ['#566a48', '#72865c'], sky: ['#7a7f8c', '#d8d2c2'], els: ['earth', 'neutral'], boss: 'colossus' },
  { id: 'market', name: 'Moonlit Market', grass: ['#3a4468', '#404a70'], path: ['#6a6488', '#726c90'], rim: ['#2a3254', '#2f375a'], tree: ['#2a4a6a', '#3a6088'], sky: ['#1c2350', '#6a5a9a'], els: ['neutral', 'fire'], boss: 'kite' },
  { id: 'marsh', name: 'Mouldy Marsh', grass: ['#56683a', '#5e7040'], path: ['#4a5a52', '#52625a'], rim: ['#40502e', '#475734'], tree: ['#3a5a2a', '#55783a'], sky: ['#4a6a52', '#c2d49a'], els: ['wood', 'water'], boss: 'gourd' },
  { id: 'cloud', name: 'Candy Cloud', grass: ['#e3a6c1', '#eab1ca'], path: ['#f0dfba', '#f5e7ca'], rim: ['#c588ad', '#ce92b6'], tree: ['#8364c4', '#a384dc'], sky: ['#b47ad0', '#ffd6e6'], els: ['neutral', 'water', 'fire'], boss: 'kite' },
];

export const STAGES = {
  count: 100,
  perWorld: 20,
  /**
   * Owner 2026-12-14 (stage map planner): the maze each stage uses, one letter per stage, one string per world of 20.
   * M Meadow · C Canyon · R Ribbon Road · H Honey Hook · Z Mochi Maze · L Long Drive · P Pathy Newy · U U Turn.
   */
  plan: [
    'MRHMRHMRHMRHMCRHMCRH',
    'MCRHMCRHMCRHMCRHMCRH',
    'MCRHMCRHMCRHMCRHMCRH',
    'MCRHMCRHMCRHMCRHMCRH',
    'MCRHMCRHMCRHMCRHMCRH',
  ].join(''),
  planKey: { M: 'stMeadow', C: 'canyon', R: 'stRibbon', H: 'stHook', Z: 'maze', L: 'longDrive', P: 'pathyNewy', U: 'uTurn' } as Record<string, MapId>,
  /** Stages that open with the "rocks and trees block building" tip: the first one after the opener, and the first Canyon. */
  rockTip: [2, 14],
  /**
   * Rocks and trees on a journey stage (owner rule 2026-12-14), as a share of the map's non-path tiles.
   * Each stage rolls a share inside its range: the `start` range up to stage rampFrom, sliding evenly to the `end` range at rampTo.
   * Seeded by stage and difficulty, so a stage always looks the same. Tiles by an entrance count too. rockShare of them are rocks, the rest trees.
   */
  obstacles: {
    start: { easy: [0.06, 0.10], hard: [0.10, 0.15], abyss: [0.10, 0.15] },
    end: { easy: [0.10, 0.19], hard: [0.20, 0.28], abyss: [0.30, 0.46] },
    rampFrom: 10, rampTo: 100, rockShare: 0.3,
  },
  seed: 20261211,
  /** Enemy HP grows by this much per stage on top of the per-wave growth. First-pass value. */
  hpPerStage: 0.012,
  /**
   * Owner's Sugar knobs (2026-12-12). Start Sugar = the map's Sugar + `start.step` for every `start.every` stages
   * (stage 1–10 +0, 11–20 +50, …). Kill Sugar is multiplied by 1 + `killPerStage`·(stage − 1), so it grows with the
   * enemies' HP (`hpPerStage`). Check a change with `npx vite-node scripts/audit-stages.ts`.
   */
  /** Start Sugar (owner table 2026-12-14): base, +step every `every` stages; from stage lateFrom the step is lateStep. Same on every maze. */
  start: { base: 200, step: 20, every: 5, lateFrom: 81, lateStep: 25 },
  /** Start Sugar on Hard and Hell: Easy's x this, rounded up to the next 10 (owner 2026-12-14). */
  startTierMul: { easy: 1, hard: 1.1, abyss: 1.2 },
  killPerStage: 0.012,
  /** Wave size in the Challenge's weight units: base + perWave·wave + perStage·stage, capped. */
  budget: { base: 7, perWave: 1.8, perStage: 0.03, max: 30 },
  /** Every wave's size (and its cap) is multiplied by this. 1 = first-pass size. */
  creeps: 1,
  /** Every kill's Sugar is multiplied by this on top of `killPerStage`. 1 = first-pass Sugar. */
  killSugar: 1,
  /** Enemy types unlock as in the Challenge, at "wave" = stage × this + wave. */
  unlockPerStage: 2,
  /** How often a wave ignores the world's favoured elements. */
  offTheme: 0.25,
  bountyAt: 4,
  puffAt: 5,
  airRaidAt: 7,
  bossAt: 10,
  /**
   * Mini boss (owner idea 2026-12-14): from stage miniFrom, wave miniAt also brings a smaller copy of the world's boss.
   * It has `hp` of the boss's HP, no abilities, and pays `sugar` (times the stage bonus) so a good player can spend it in the same stage.
   */
  miniBoss: { at: 5, from: 2, hp: 0.4, sugar: 150, size: 0.75 },
  /** Enemy HP on each difficulty of the journey, on top of the stage's own HP. */
  tierHp: { easy: 1, hard: 1.3, abyss: 1.6 },
  /**
   * Sugar Forge on a stage: the late Sugar sink once every pad is built and upgraded. Each level is +dmg for every
   * guardian and the hero, for this stage only. costs[i] = Sugar for level i+1.
   */
  /** Sugar Forge in a stage: price of each level (owner's sheet, 2026-12-18; bonus in RULES.forge). */
  forge: { prices: [250, 500, 800, 1200, 1500, 1900, 2250] },
  /** Sugar to clear one tree or rock and build there on a journey stage: 10% of the Challenge price (CHALLENGE.clearCost). Solo only. */
  clearCost: 200,
  escortShare: 0.45,
  /** Fast runners count for this much more of a wave's size than in the Challenge, so swarms of them stay small. */
  runnerCost: 1.4,
} as const;

export interface StageInfo { n: number; world: number; theme: Theme; map: MapId }

export function stageInfo(n: number): StageInfo {
  const world = Math.floor((n - 1) / STAGES.perWorld);
  return { n, world, theme: THEMES[world % THEMES.length], map: STAGES.planKey[STAGES.plan[n - 1]] };
}
