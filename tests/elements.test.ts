import { describe, expect, it } from 'vitest';
import { damage } from '../src/core/combat';
import { elMult, totalMult } from '../src/core/elements';
import { ELEMENTS, type Element } from '../src/data/elements';

describe('element matrix', () => {
  // BRIEF.md §2 table, attacker rows × defender columns (earth, water, fire, wood, neutral).
  const expected: Record<Element, number[]> = {
    earth: [1.0, 1.5, 1.0, 0.5, 1.0],
    water: [0.5, 1.0, 1.5, 1.0, 1.0],
    fire: [1.0, 0.5, 1.0, 1.5, 1.0],
    wood: [1.5, 1.0, 0.5, 1.0, 1.0],
    neutral: [1.0, 1.0, 1.0, 1.0, 1.0],
  };
  for (const att of ELEMENTS)
    it(`${att} attacking`, () => {
      expect(ELEMENTS.map((def) => elMult(att, def))).toEqual(expected[att]);
    });

  it('cycle: Earth > Water > Fire > Wood > Earth', () => {
    const cycle: Element[] = ['earth', 'water', 'fire', 'wood', 'earth'];
    for (let i = 0; i < 4; i++) {
      expect(elMult(cycle[i], cycle[i + 1])).toBe(1.5);
      expect(elMult(cycle[i + 1], cycle[i])).toBe(0.5);
    }
  });

  it('neutral is ×1 both ways', () => {
    for (const e of ELEMENTS) {
      expect(elMult('neutral', e)).toBe(1);
      expect(elMult(e, 'neutral')).toBe(1);
    }
  });
});

describe('traits and clamp', () => {
  it('Brittle adds 25% from its element only', () => {
    expect(totalMult('fire', 'wood', { kind: 'brittle', el: 'fire' })).toBeCloseTo(1.875);
    expect(totalMult('neutral', 'wood', { kind: 'brittle', el: 'fire' })).toBe(1);
  });
  it('Soaked / Armoured remove 25% from their element only', () => {
    expect(totalMult('fire', 'water', { kind: 'soaked', el: 'fire' })).toBeCloseTo(0.4); // 0.5 × 0.75 = 0.375 → clamped up
    expect(totalMult('neutral', 'earth', { kind: 'armoured', el: 'neutral' })).toBeCloseTo(0.75);
    expect(totalMult('wood', 'earth', { kind: 'armoured', el: 'neutral' })).toBe(1.5);
  });
  it('total is clamped to [0.4, 2.0]', () => {
    // Synthetic stacks beyond the clamp on both sides.
    expect(totalMult('fire', 'water', { kind: 'soaked', el: 'fire' })).toBe(0.4);
    for (const a of ELEMENTS)
      for (const d of ELEMENTS)
        for (const kind of ['brittle', 'soaked', 'armoured'])
          for (const el of ELEMENTS) {
            const m = totalMult(a, d, { kind, el });
            expect(m).toBeGreaterThanOrEqual(0.4);
            expect(m).toBeLessThanOrEqual(2.0);
          }
  });
  it('non-damage traits do nothing to the multiplier', () => {
    expect(totalMult('neutral', 'neutral', { kind: 'evasive' })).toBe(1);
  });
  it('damage = base × (1 + 0.04·rank) × E × T', () => {
    expect(damage(30, 0, 'fire', 'wood')).toBeCloseTo(45);
    expect(damage(30, 10, 'fire', 'wood')).toBeCloseTo(63);
    expect(damage(100, 0, 'fire', 'water', { kind: 'soaked', el: 'fire' })).toBeCloseTo(40);
  });
});
