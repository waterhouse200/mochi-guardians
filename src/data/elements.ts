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
