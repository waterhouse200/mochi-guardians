// BRIEF.md §2. Element matrix, colours, glyphs, trait multipliers.
export type Element = 'earth' | 'water' | 'fire' | 'wood' | 'neutral';

export const ELEMENTS: Element[] = ['earth', 'water', 'fire', 'wood', 'neutral'];

/** MATRIX[attacker][defender] */
export const MATRIX: Record<Element, Record<Element, number>> = {
  earth: { earth: 1.0, water: 1.5, fire: 1.0, wood: 0.5, neutral: 1.0 },
  water: { earth: 0.5, water: 1.0, fire: 1.5, wood: 1.0, neutral: 1.0 },
  fire: { earth: 1.0, water: 0.5, fire: 1.0, wood: 1.5, neutral: 1.0 },
  wood: { earth: 1.5, water: 1.0, fire: 0.5, wood: 1.0, neutral: 1.0 },
  neutral: { earth: 1.0, water: 1.0, fire: 1.0, wood: 1.0, neutral: 1.0 },
};

/** Which element beats this one (for "weak to" hints). */
export const BEATEN_BY: Partial<Record<Element, Element>> = {
  water: 'earth',
  fire: 'water',
  wood: 'fire',
  earth: 'wood',
};

/** Total element × trait multiplier is clamped to this range. */
export const MULT_CLAMP: [number, number] = [0.4, 2.0];

/**
 * Element hits by difficulty (owner 2026-12-14, replacing 2026-12-11's harsher Hard/Hell): `weak` replaces the ×0.5 of a
 * not-effective hit, `strong` the ×1.5 of an effective hit, and `floor` the lower clamp. Neutral stays ×1 everywhere.
 * Co-op plays on Easy's numbers.
 */
export const TIER_RESIST = {
  easy: { weak: 0.7, strong: 1.5, floor: 0.4 },
  hard: { weak: 0.6, strong: 1.65, floor: 0.3 },
  abyss: { weak: 0.5, strong: 1.85, floor: 0.2 },
} as const;
export type Resist = { weak: number; strong?: number; floor: number };

/** The element this one shrugs off (its ×0.5 attacker), for "not effective" hints. */
export const RESISTS: Partial<Record<Element, Element>> = { earth: 'water', water: 'fire', fire: 'wood', wood: 'earth' };

export const TRAIT_MULT = { brittle: 1.25, soaked: 0.75, armoured: 0.75 } as const;

export const EL_COLOR: Record<Element, string> = {
  earth: '#c48a4a',
  water: '#4aa3df',
  fire: '#ef6b4a',
  wood: '#6fc26b',
  neutral: '#d9d2c5',
};

/** Spoiled (enemy) palette: desaturated versions. */
export const SPOIL_COLOR: Record<Element, string> = {
  earth: '#8a6a4a',
  water: '#5a7f9a',
  fire: '#a85a48',
  wood: '#6f8f5a',
  neutral: '#b9b2a6',
};

/** Colour-blind glyphs, always drawn beside the colour. */
export const GLYPH: Record<Element, string> = {
  earth: '▲',
  water: '●',
  fire: '✦',
  wood: '✿',
  neutral: '○',
};
