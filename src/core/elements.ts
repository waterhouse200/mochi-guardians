import { MATRIX, MULT_CLAMP, TRAIT_MULT, type Element } from '../data/elements';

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

/** E × T, clamped to [0.4, 2.0]. */
export function totalMult(att: Element, def: Element, trait?: DamageTrait): number {
  const m = elMult(att, def) * traitMult(att, trait);
  return Math.min(MULT_CLAMP[1], Math.max(MULT_CLAMP[0], m));
}
