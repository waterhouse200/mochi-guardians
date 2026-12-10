// BRIEF.md §3.3. The Level 1 Spoiled, the Rock Shell support, and the six bosses.
import type { Element } from './elements';

export type EnemyId =
  | 'crumb' | 'rush' | 'leafbun' | 'dumpling' | 'rockcake'
  | 'bat' | 'ghost' | 'bunny' | 'puff' | 'tortoise'
  | 'glutton' | 'scorch' | 'slurp' | 'gourd' | 'colossus' | 'kite';

export type Trait =
  | { kind: 'brittle' | 'soaked' | 'armoured'; el: Element }
  | { kind: 'evasive' };

/** Boss abilities. Numbers are seconds, tiles or HP fractions. */
export type Ability =
  /** Knocks out the nearest working guardian within `radius` for `dur`, every `every`. */
  | { kind: 'disable'; every: number; radius: number; dur: number; word: string }
  /** Goes untargetable for `dur` each time it loses `step` of its HP. */
  | { kind: 'submerge'; step: number; dur: number }
  /** Spawns `count` of `id` every `every`. Spawned units pay no Sugar. */
  | { kind: 'spawn'; id: EnemyId; count: number; every: number }
  /** Takes `mul` damage while any `by` is alive. */
  | { kind: 'guarded'; by: EnemyId; mul: number }
  /** Once, at `at` HP: spawns `count` of `id`. Spawned units pay no Sugar. */
  | { kind: 'swarm'; id: EnemyId; count: number; at: number };

export interface Enemy {
  id: EnemyId;
  name: string;
  el: Element;
  air: boolean;
  /** Wave-1 HP. */
  hp: number;
  /** Tiles per second. Never scales. */
  sp: number;
  /** Sugar on kill. */
  rw: number;
  /** Radius in tiles. */
  size: number;
  trait?: Trait;
  tdesc?: string;
  boss?: boolean;
  /** Jars lost on leak (default 1). */
  jars?: number;
  cute?: boolean;
  /** Body colour for cute units (Spoiled use the element palette). */
  color?: string;
  noLeak?: boolean;
  /** Sugar paid if it reaches the exit. */
  homeGold?: number;
  abilities?: Ability[];
}

export const ENEMIES: Record<EnemyId, Enemy> = {
  crumb: { id: 'crumb', name: 'Stale Crumb', el: 'neutral', air: false, hp: 40, sp: 1.6, rw: 5, size: 0.26 },
  rush: { id: 'rush', name: 'Sugar-Rush Crumb', el: 'neutral', air: false, hp: 35, sp: 2.4, rw: 6, size: 0.22 },
  leafbun: {
    id: 'leafbun', name: 'Mouldy Leaf Bun', el: 'wood', air: false, hp: 45, sp: 1.5, rw: 5, size: 0.27,
    trait: { kind: 'brittle', el: 'fire' }, tdesc: 'Brittle: +25% from Fire',
  },
  dumpling: {
    id: 'dumpling', name: 'Soggy Dumpling', el: 'water', air: false, hp: 150, sp: 0.9, rw: 12, size: 0.36,
    trait: { kind: 'soaked', el: 'fire' }, tdesc: 'Soaked: −25% from Fire',
  },
  rockcake: {
    id: 'rockcake', name: 'Rock Cake Golem', el: 'earth', air: false, hp: 180, sp: 0.8, rw: 12, size: 0.38,
    trait: { kind: 'armoured', el: 'neutral' }, tdesc: 'Armoured: −25% from Neutral',
  },
  bat: { id: 'bat', name: 'Charcoal Bat', el: 'fire', air: true, hp: 35, sp: 2.4, rw: 8, size: 0.24 },
  ghost: {
    id: 'ghost', name: 'Flour Ghost', el: 'neutral', air: true, hp: 30, sp: 2.2, rw: 8, size: 0.24,
    trait: { kind: 'evasive' }, tdesc: 'Evasive: dodges 20% of single shots',
  },
  bunny: {
    id: 'bunny', name: 'Sugar Bunny', el: 'neutral', air: false, hp: 60, sp: 2.4, rw: 40, size: 0.24,
    cute: true, color: '#ffb6c9', noLeak: true, tdesc: 'Bounty 40, no jar if it escapes',
  },
  puff: {
    id: 'puff', name: 'Lost Puff', el: 'neutral', air: false, hp: 20, sp: 1.0, rw: 0, size: 0.2,
    cute: true, color: '#fff7ef', noLeak: true, homeGold: 40, tdesc: 'Let it reach home for +40; tap to shield',
  },
  glutton: {
    id: 'glutton', name: 'The Glutton', el: 'neutral', air: false, hp: 900, sp: 0.75, rw: 120, size: 0.5,
    boss: true, jars: 5, tdesc: 'Boss: half stun, 5 jars',
  },
  tortoise: {
    id: 'tortoise', name: 'Stale Macaron Tortoise', el: 'earth', air: false, hp: 120, sp: 0.7, rw: 10, size: 0.32,
    tdesc: 'While one lives, the Colossus takes half damage',
  },
  scorch: {
    id: 'scorch', name: 'Scorch the Chilli Dragon', el: 'fire', air: false, hp: 800, sp: 0.8, rw: 120, size: 0.5,
    boss: true, jars: 5, tdesc: 'Boss: burns out a nearby guardian for 10 s',
    abilities: [{ kind: 'disable', every: 8, radius: 2.5, dur: 10, word: 'burnt out!' }],
  },
  slurp: {
    id: 'slurp', name: 'Slurp the Jelly Leviathan', el: 'water', air: false, hp: 850, sp: 0.8, rw: 120, size: 0.5,
    boss: true, jars: 5, tdesc: 'Boss: dives out of reach for 3 s at every 20% HP lost',
    abilities: [{ kind: 'submerge', step: 0.2, dur: 3 }],
  },
  gourd: {
    id: 'gourd', name: 'Grandpa Gourd', el: 'wood', air: false, hp: 800, sp: 0.7, rw: 120, size: 0.5,
    boss: true, jars: 5, tdesc: 'Boss: grows 2 Leaf Buns every 8 s and roots a guardian for 5 s',
    abilities: [
      { kind: 'spawn', id: 'leafbun', count: 2, every: 8 },
      { kind: 'disable', every: 8, radius: 2.5, dur: 5, word: 'rooted!' },
    ],
  },
  colossus: {
    id: 'colossus', name: 'Rock Cake Colossus', el: 'earth', air: false, hp: 1000, sp: 0.6, rw: 120, size: 0.54,
    trait: { kind: 'armoured', el: 'neutral' },
    boss: true, jars: 5, tdesc: 'Boss: half damage while a Tortoise lives. Armoured: −25% from Neutral',
    abilities: [{ kind: 'guarded', by: 'tortoise', mul: 0.5 }],
  },
  kite: {
    id: 'kite', name: 'The Hungry Kite', el: 'neutral', air: true, hp: 600, sp: 1.1, rw: 120, size: 0.44,
    boss: true, jars: 5, tdesc: 'Air boss: releases 8 Flour Ghosts at half HP',
    abilities: [{ kind: 'swarm', id: 'ghost', count: 8, at: 0.5 }],
  },
};
