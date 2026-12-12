import { describe, expect, it } from 'vitest';
import { newMeta, setName } from '../src/meta/meta';

describe('typed player name', () => {
  it('accepts 3–16 letters, numbers and spaces, tidying spaces', () => {
    const s = newMeta();
    expect(setName(s, '  Mochi   Fan 7 ')).toBeNull();
    expect(s.name).toBe('Mochi Fan 7');
    expect(setName(s, 'Ana')).toBeNull();
  });
  it('refuses names that are too short, too long or have symbols, and keeps the old one', () => {
    const s = newMeta();
    setName(s, 'Kinako');
    for (const bad of ['ab', 'x'.repeat(17), '<b>hi</b>', 'a@b.com']) expect(setName(s, bad)).not.toBeNull();
    expect(s.name).toBe('Kinako');
  });
});
