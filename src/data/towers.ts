// BRIEF.md §3.2. All twelve launch guardians.
import type { Element } from './elements';

export type Targets = 'ground' | 'air' | 'both' | 'none';
export type TowerId =
  | 'pip' | 'taro' | 'ichi' | 'mimi' | 'goma' | 'wabi' | 'mitsu'
  | 'macchi' | 'kuri' | 'sobe' | 'yuki' | 'yomo'
  | 'saku' | 'kina';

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
  /** Replaces the root duration (s). */
  root?: number;
  /** A poisoning hit also poisons every target within this many tiles. */
  poisonSplash?: number;
  /** Replaces the knock-back distance (tiles). */
  knock?: number;
  /** Replaces the aura radius. */
  auraRad?: number;
  /** Extra aura damage for Wood guardians. */
  auraWood?: number;
  /** Aura also adds range (tiles). */
  auraRange?: number;
  /** Replaces what the guardian can hit. */
  tg?: Targets;
  /** Replaces the guardian's element. */
  el?: Element;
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
  /** Upgrade prices (Lv2…Lv5) × build price, if this mochi keeps its own instead of RULES.lv2…lv5. */
  upMul?: readonly number[];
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
  /** The aura buffs damage only (no rate). */
  auraDmgOnly?: boolean;
  /** Targets hit per shot (default 1) and how far the extra hits may be from the first. */
  multi?: number;
  multiRad?: number;
  /** Burn: extra fraction of the hit dealt over RULES.burnDuration. */
  burn?: number;
  /** On hit: holds a ground enemy in place (s). Bosses half; shares the stun immunity window. */
  root?: number;
  /** On hit: damage per second for RULES.poisonDuration. Does not stack; strongest applies. */
  poison?: number;
  /** On hit: pushes ground enemies back along the path (tiles). Not bosses. */
  knock?: number;
  /** Seconds per Sugar tick. Never shortened by upgrades. */
  gen?: number;
  /** Sugar per tick at Lv1. */
  genAmt?: number;
  /** Projectile speed, tiles/s. */
  proj?: number;
  color: string;
  desc: string;
  /** Two or three Lv3 paths. */
  branches: Branch[];
}

export const TOWERS: Record<TowerId, Tower> = {
  pip: {
    id: 'pip', name: 'Pip', sub: 'Archer', mochi: 'shiratama', el: 'neutral', tg: 'both',
    cost: 50, dmg: 8, rate: 2.5, range: 2.6, proj: 11, color: '#f3eee4',
    // Owner 2026-12-18: Pip keeps the old upgrade prices when the rest moved to ×1.6 a step.
    upMul: [1.0, 1.4, 2.2, 4.0],
    desc: 'Fast, hits ground and air. Splits three ways at level 3.',
    branches: [
      { name: 'Longshot', desc: 'range 6. +60% dmg, half speed, crits', mod: { rangeAdd: 3.2, dmgMul: 1.6, rateMul: 0.5, crit: 0.2 } },
      { name: 'Sky Watch', desc: 'Air only. Double dmg, hits 3 fliers', mod: { tg: 'air', dmgMul: 2, multi: 3 } },
      { name: 'Banner', desc: 'allies within 1.5 tiles: +15% dmg and speed', mod: { aura: [0.15, 0.15], auraRad: 1.5 } },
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
    cost: 110, dmg: 66, rate: 0.8, range: 3.9, proj: 12, color: '#4a4652',
    desc: 'Air only, very hard hits, long range.',
    branches: [
      { name: 'Sniper', desc: 'turns Earth. +1 range, +60% dmg, -30% speed', mod: { el: 'earth', rangeAdd: 1, dmgMul: 1.6, rateMul: 0.7 } },
      { name: 'Twin Kites', desc: 'turns Wood. 2 bolts per shot', mod: { el: 'wood', multi: 2 } },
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
    cost: 60, gen: 10, genAmt: 2, range: 2.0, color: '#f6c86a',
    desc: 'No attack. +2 sugar every 10 s while a wave runs. Slow to pay back.',
    branches: [
      { name: 'Jam Jar', desc: '5 sugar per tick', mod: { genAmt: 5 } },
      { name: 'Tip Jar', desc: '+1 sugar per kill within 2 tiles', mod: { tip: 1 } },
    ],
  },
  macchi: {
    id: 'macchi', name: 'Macchi', sub: 'Thorn Grove', mochi: 'matcha', el: 'wood', tg: 'ground',
    cost: 80, dmg: 8, rate: 1.0, range: 2.8, proj: 8, root: 1, poison: 10, color: '#8cc152',
    desc: 'Roots for 1 s and poisons. Strong on Earth.',
    branches: [
      { name: 'Deep Roots', desc: 'root lasts 2 s', mod: { root: 2 } },
      { name: 'Spores', desc: 'poison spreads to all within 1.5 tiles', mod: { poisonSplash: 1.5 } },
    ],
  },
  kuri: {
    id: 'kuri', name: 'Kuri', sub: 'Catapult', mochi: 'chestnut', el: 'earth', tg: 'ground',
    cost: 140, dmg: 70, rate: 0.4, range: 3.6, splash: 1.3, proj: 5, knock: 0.2, color: '#b5793a',
    desc: 'Siege. Huge splash, longest ground range, very slow.',
    branches: [
      { name: 'Boulder', desc: '+50% splash', mod: { splashMul: 1.5 } },
      { name: 'Caltrops', desc: 'hits knock enemies back 0.6 tiles', mod: { knock: 0.6 } },
    ],
  },
  sobe: {
    id: 'sobe', name: 'Sobe', sub: 'Phoenix Roost', mochi: 'isobe-yaki', el: 'fire', tg: 'both',
    cost: 120, dmg: 31, rate: 1.0, range: 3.45, proj: 10, multi: 3, multiRad: 1.6, burn: 0.3, color: '#f0803c',
    desc: 'Land and air. Fire jumps to 2 more enemies and burns.',
    branches: [
      { name: 'Ember Chain', desc: 'jumps to 4 more enemies', mod: { multi: 5 } },
      { name: 'Scorch', desc: 'burn is twice as strong', mod: { burn: 0.6 } },
    ],
  },
  yuki: {
    id: 'yuki', name: 'Yuki', sub: 'Tide Totem', mochi: 'yukimi', el: 'water', tg: 'air',
    cost: 100, dmg: 15.4, rate: 0.8, range: 2.55, pulse: true, slow: 1.5, color: '#cfe9ff',
    desc: 'Air only. Pulse that hits and slows every flier in range.',
    branches: [
      { name: 'Freeze', desc: 'pulse also freezes for 0.5 s', mod: { stun: 0.5 } },
      { name: 'Deep Tide', desc: '+1 range', mod: { rangeAdd: 1 } },
    ],
  },
  yomo: {
    id: 'yomo', name: 'Yomo', sub: 'Spirit Grove', mochi: 'yomogi', el: 'wood', tg: 'both',
    cost: 95, dmg: 12, rate: 1.0, range: 2.6, proj: 8, poison: 4, aura: [1.5, 1.5, 1.5], buff: [0.10, 0.10, 0.10], auraDmgOnly: true, color: '#5fa86a',
    desc: 'Guardians touching it deal +10%. Light poison. Does not stack.',
    branches: [
      { name: 'Bloom', desc: 'ring radius 2, Wood allies +20% instead', mod: { auraRad: 2, auraWood: 0.10 } },
      { name: 'Canopy', desc: 'guardians touching it also get +0.4 range', mod: { auraRange: 0.4 } },
    ],
  },
  // Special mochi: bought with Special Tokens. Side-grades, not upgrades: same cost bands and caps as the rest.
  saku: {
    id: 'saku', name: 'Saku', sub: 'Petal Storm', mochi: 'sakura', el: 'wood', tg: 'both',
    cost: 120, dmg: 16, rate: 1.4, range: 3.0, proj: 9, multi: 2, poison: 6, color: '#ffb7d0',
    desc: 'Special. Petals hit 2 targets, Air or Land, and poison.',
    branches: [
      { name: 'Full Bloom', desc: 'petals hit 4 targets', mod: { multi: 4 } },
      { name: 'Thorn', desc: '+50% dmg and crits', mod: { dmgMul: 1.5, crit: 0.15 } },
    ],
  },
  kina: {
    id: 'kina', name: 'Kina', sub: 'Thunder Drum', mochi: 'kinako', el: 'earth', tg: 'ground',
    cost: 130, dmg: 34, rate: 0.6, range: 2.2, pulse: true, stun: 0.4, knock: 0.3, color: '#e0b56a',
    desc: 'Special. Drum beat hits all Land in range, stuns and pushes back.',
    branches: [
      { name: 'Rumble', desc: 'stun 0.8 s', mod: { stun: 0.8 } },
      { name: 'Avalanche', desc: '+0.8 range, +30% dmg', mod: { rangeAdd: 0.8, dmgMul: 1.3 } },
    ],
  },
};

/** The whole cast, in the brief's unlock order. */
export const LOADOUT: TowerId[] = ['pip', 'taro', 'ichi', 'mimi', 'macchi', 'goma', 'kuri', 'sobe', 'yuki', 'yomo', 'wabi', 'mitsu'];
/** Special mochi: not owned until bought with Special Tokens. */
export const SPECIAL: TowerId[] = ['saku', 'kina'];
/** Everyone, free cast first. */
export const ALL_MOCHI: TowerId[] = [...LOADOUT, ...SPECIAL];
/** What a new player brings into a level (BRIEF §3.1: pick 6). */
export const DEFAULT_LOADOUT: TowerId[] = ['pip', 'taro', 'ichi', 'mimi', 'goma', 'wabi'];
