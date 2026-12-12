import { describe, expect, it } from 'vitest';
import { makeRng } from '../src/core/rng';
import { BLOCK_MAX } from '../src/data/names';
import { blockName, isBlocked, newMeta, rollName, setName } from '../src/meta/meta';
import { loadMeta, saveMeta } from '../src/meta/save';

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

describe('name filter', () => {
  it('lets ordinary names through, including real words that hide a rude stem', async () => {
    const { nameBlocked } = await import('../server/names.mjs');
    for (const ok of ['Kinako', 'Mochi Fan 7', 'Grape Jelly', 'Cucumber', 'Dickson', 'Peacock', 'Sussex', 'Raccoon', 'Sassy', 'Bobby', 'Class', 'Shiitake', 'Analyst', 'Passion', 'Matcha Latte'])
      expect(nameBlocked(ok), ok).toBe(false);
  });
  it('catches rude names even when stretched, spaced, glued together or written with digits', async () => {
    const { nameBlocked } = await import('../server/names.mjs');
    for (const bad of ['fuuuck', 'F u c k', 'BigAss', 'ass69', 'sh1t', 'Nazi Boy', 'b00bs', 'kys', 'Admin', 'Official Mochi'])
      expect(nameBlocked(bad), bad).toBe(true);
  });
  it('lets every mochi, hero and enemy name through', async () => {
    const { nameBlocked } = await import('../server/names.mjs');
    const { TOWERS } = await import('../src/data/towers');
    const { HEROES } = await import('../src/data/heroes');
    const { ENEMIES } = await import('../src/data/enemies');
    for (const t of [...Object.values(TOWERS), ...Object.values(HEROES), ...Object.values(ENEMIES)] as { name: string }[])
      for (const w of [t.name, t.name.replace(/\s+/g, '')]) expect(nameBlocked(w), w).toBe(false);
  });
  it('never refuses a made-up name from the dice', () => {
    const s = newMeta();
    for (let i = 0; i < 300; i++) expect(setName(s, rollName(s, makeRng(i)))).toBeNull();
  });
  it('refuses a rude typed name and keeps the old one', () => {
    const s = newMeta();
    setName(s, 'Kinako');
    expect(setName(s, 'Big Ass')).toMatch(/kinder/);
    expect(s.name).toBe('Kinako');
  });
  it('tidies names the server receives', async () => {
    const { cleanName } = await import('../server/names.mjs');
    expect(cleanName('  <b>Hi</b>  there!!  ')).toBe('bHib there');
    expect(cleanName('x'.repeat(30))).toHaveLength(16);
  });
});

describe('reporting a player', () => {
  it('blocks the name once, keeps at most BLOCK_MAX, and survives a save', () => {
    const s = newMeta();
    expect(blockName(s, 'Rude1')).toBe(true);
    expect(blockName(s, 'Rude1')).toBe(false);
    expect(isBlocked(s, 'Rude1')).toBe(true);
    for (let i = 0; i < BLOCK_MAX + 5; i++) blockName(s, 'P' + i);
    expect(s.blocked).toHaveLength(BLOCK_MAX);
    const mem = new Map<string, string>();
    const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    saveMeta(store, s);
    expect(loadMeta(store).blocked).toEqual(s.blocked);
  });
  it('drops a saved name the filter now refuses', () => {
    const s = newMeta(); s.name = 'BigAss';
    const mem = new Map<string, string>();
    const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    saveMeta(store, s);
    expect(loadMeta(store).name).toBe('');
  });
});
