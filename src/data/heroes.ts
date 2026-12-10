// BRIEF.md §3.2: the hero has its own slot, reaches the whole map, deals about 30% of an
// equal-cost guardian's damage and has one active ability.
import type { Element } from './elements';

export type HeroId = 'momo';

export interface Hero {
  id: HeroId;
  name: string;
  mochi: string;
  el: Element;
  dmg: number;
  /** Attacks per second. */
  rate: number;
  crit: number;
  proj: number;
  color: string;
  ability: {
    name: string;
    el: Element;
    dmg: number;
    /** Side of the square in tiles (3 = 3×3). */
    size: number;
    /** Cooldown in seconds; runs only while a wave is on. */
    cd: number;
    burn: number;
    desc: string;
  };
}

export const HEROES: Record<HeroId, Hero> = {
  momo: {
    id: 'momo', name: 'Chef Momo', mochi: 'peach', el: 'neutral', dmg: 6, rate: 1, crit: 0.2, proj: 14, color: '#ffc4a3',
    ability: { name: 'Meteor', el: 'fire', dmg: 160, size: 3, cd: 45, burn: 0.3, desc: 'Fire on a 3×3 area, Air and Land, every 45 s' },
  },
};
