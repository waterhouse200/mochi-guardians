import { RULES } from '../data/rules';
import { totalMult, type DamageTrait, type Element } from './elements';

/** damage = base × (1 + 0.04·rank) × clamp(E × T). BRIEF.md §2. */
export function damage(base: number, rank: number, att: Element, def: Element, trait?: DamageTrait): number {
  return base * (1 + RULES.rankDmg * rank) * totalMult(att, def, trait);
}
