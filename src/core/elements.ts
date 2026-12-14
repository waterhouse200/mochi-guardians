import { MATRIX, MULT_CLAMP, TRAIT_MULT, type Element, type Resist } from '../data/elements';

export type { Element };

/** Trait that changes damage taken from one element. */
export interface DamageTrait {
  kind: string;
  el?: Element;
}

/** Element matrix: attacker vs defender. */
export function elMult(att: Element, def: Element): number {
  return MATRIX[att][def];
}

/** Trait multiplier T for a hit of element `att`. Non-damage traits return 1. */
export function traitMult(att: Element, trait?: DamageTrait): number {
  if (!trait || trait.el !== att) return 1;
  const m = (TRAIT_MULT as Record<string, number>)[trait.kind];
  return m ?? 1;
}

/** E × T, clamped to [floor, 2.0]. `resist` (the difficulty's numbers) replaces the not-effective and effective hits and the floor. */
export function totalMult(att: Element, def: Element, trait?: DamageTrait, resist?: Resist): number {
  const e = elMult(att, def);
  const m = (resist && e < 1 ? resist.weak : resist?.strong && e > 1 ? resist.strong : e) * traitMult(att, trait);
  return Math.min(MULT_CLAMP[1], Math.max(resist?.floor ?? MULT_CLAMP[0], m));
}
