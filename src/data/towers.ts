// BRIEF.md §3.2. The first seven guardians (the prototype set).
import type { Element } from './elements';

export type Targets = 'ground' | 'air' | 'both' | 'none';
export type TowerId = 'pip' | 'taro' | 'ichi' | 'mimi' | 'goma' | 'wabi' | 'mitsu';

/** What a Lv3 branch changes. Everything not listed stays as Lv2. */
export interface BranchMod {
  rangeAdd?: number;
  dmgMul?: number;
  rateMul?: number;
  splashMul?: number;
  /** Total targets hit per shot. */
  multi?: number;
  /** Replaces the stun duration (s). */
  stun?: number;
  crit?: number;
  /** Burn: extra fraction of the hit dealt over RULES.burnDuration. */
  burn?: number;
  /** Slowed enemies take RULES.frostbiteMul from all sources. */
  frost?: boolean;
  /** No shots: constant slow aura in range. */
  mist?: boolean;
  /** Sugar per tick. */
  genAmt?: number;
  /** Sugar per kill within RULES.tipRadius. */
  tip?: number;
  /** Replaces the aura buff: [damage, rate]. */
  aura?: [number, number];
}

export interface Branch {
  name: string;
  desc: string;
  mod: BranchMod;
}

export interface Tower {
  id: TowerId;
  name: string;
  /** Role label carried over from the prototype. */
  sub: string;
  mochi: string;
  el: Element;
  tg: Targets;
  cost: number;
  dmg?: number;
  /** Attacks per second. */
  rate?: number;
  range: number;
  splash?: number;
  /** Slow duration in seconds. */
  slow?: number;
  /** Hits everything in range instead of firing a projectile. */
  pulse?: boolean;
  stun?: number;
  /** Aura radius by level. */
  aura?: number[];
  /** Aura damage & rate buff by level. */
  buff?: number[];
  /** Seconds per Sugar tick. */
  gen?: number;
  /** Projectile speed, tiles/s. */
  proj?: number;
  color: string;
  desc: string;
  branches: [Branch, Branch];
}

export const TOWERS: Record<TowerId, Tower> = {
  pip: {
    id: 'pip', name: 'Pip', sub: 'Archer', mochi: 'shiratama', el: 'neutral', tg: 'both',
    cost: 50, dmg: 8, rate: 2.5, range: 2.6, proj: 11, color: '#f3eee4',
    desc: 'Fast, hits ground and air. The safe pick.',
    branches: [
      { name: 'Ranger', desc: '+0.8 range, +25% dmg, 20% crits x2', mod: { rangeAdd: 0.8, dmgMul: 1.25, crit: 0.2 } },
      { name: 'Volley', desc: '3 targets, -20% speed', mod: { multi: 3, rateMul: 0.8 } },
    ],
  },
  taro: {
    id: 'taro', name: 'Taro Tots', sub: 'Stompers', mochi: 'taro', el: 'earth', tg: 'ground',
    cost: 70, dmg: 10, rate: 0.5, range: 1.3, pulse: true, stun: 0.6, color: '#9b6fc9',
    desc: 'Ground slam every 2 s: low Earth splash + 0.6 s stun.',
    branches: [
      { name: 'Quake', desc: 'stun 1.0 s', mod: { stun: 1.0 } },
      { name: 'Tremor', desc: 'stomps twice as often, 0.4 s stun', mod: { rateMul: 2, stun: 0.4 } },
    ],
  },
  ichi: {
    id: 'ichi', name: 'Ichi', sub: 'Cannon', mochi: 'ichigo daifuku', el: 'fire', tg: 'ground',
    cost: 90, dmg: 30, rate: 0.7, range: 2.4, splash: 0.9, proj: 6, color: '#ef6b4a',
    desc: 'Slow splash. Burns Wood, fizzles on Water.',
    branches: [
      { name: 'Inferno', desc: 'hits burn for +30% over 3 s', mod: { burn: 0.3 } },
      { name: 'Big Boom', desc: '+50% splash, -20% speed', mod: { splashMul: 1.5, rateMul: 0.8 } },
    ],
  },
  mimi: {
    id: 'mimi', name: 'Mimi', sub: 'Mage', mochi: 'mizu shingen', el: 'water', tg: 'both',
    cost: 75, dmg: 14, rate: 1.2, range: 2.8, slow: 1.5, proj: 8, color: '#4aa3df',
    desc: 'Slows. Douses Fire, weak on Earth.',
    branches: [
      { name: 'Frostbite', desc: 'slowed enemies take +25% from everyone', mod: { frost: true } },
      { name: 'Mist', desc: 'no shots: constant 30% slow to all in range', mod: { mist: true } },
    ],
  },
  goma: {
    id: 'goma', name: 'Goma', sub: 'Sky Ballista', mochi: 'black sesame', el: 'neutral', tg: 'air',
    cost: 110, dmg: 60, rate: 0.8, range: 3.4, proj: 12, color: '#4a4652',
    desc: 'Air only, very hard hits, long range.',
    branches: [
      { name: 'Sniper', desc: '+1 range, +60% dmg, -30% speed', mod: { rangeAdd: 1, dmgMul: 1.6, rateMul: 0.7 } },
      { name: 'Twin Kites', desc: '2 bolts per shot', mod: { multi: 2 } },
    ],
  },
  wabi: {
    id: 'wabi', name: 'Wabi', sub: 'Lantern', mochi: 'warabi', el: 'neutral', tg: 'both',
    cost: 80, dmg: 6, rate: 0.8, range: 2.0, aura: [1.5, 1.5, 2.0], buff: [0.10, 0.15, 0.20], proj: 7, color: '#ffd27a',
    desc: 'Buffs guardians in its ring. Does not stack.',
    branches: [
      { name: 'Tempo', desc: '+30% speed, +10% dmg aura', mod: { aura: [0.10, 0.30] } },
      { name: 'Might', desc: '+30% dmg, +10% speed aura', mod: { aura: [0.30, 0.10] } },
    ],
  },
  mitsu: {
    id: 'mitsu', name: 'Mitsu', sub: 'Sugar Mill', mochi: 'kuromitsu', el: 'neutral', tg: 'none',
    cost: 60, gen: 3, range: 2.0, color: '#f6c86a',
    desc: 'No attack. Makes sugar while a wave runs.',
    branches: [
      { name: 'Jam Jar', desc: '2 sugar per tick', mod: { genAmt: 2 } },
      { name: 'Tip Jar', desc: '+3 sugar per kill within 2 tiles', mod: { tip: 3 } },
    ],
  },
};

/** Phase 1 has no loadout picker: all seven are offered, as in the prototype. */
export const LOADOUT: TowerId[] = ['pip', 'taro', 'ichi', 'mimi', 'goma', 'wabi', 'mitsu'];
/** Co-op (same device): each player builds a different half of the cast, so they need each other. Both can build Mitsu. */
export const COOP_LOADOUT: [TowerId[], TowerId[]] = [['pip', 'taro', 'ichi', 'mitsu'], ['mimi', 'goma', 'wabi', 'mitsu']];
