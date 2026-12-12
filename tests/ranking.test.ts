import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JS module of the room server
import { allBoards, mapBoard, overallBoard, record, TOP, WEIGHT } from '../server/ranking.mjs';

describe('co-op rankings', () => {
  it('partners share a place and the next place skips (1, 1, 3)', () => {
    const b = {};
    record(b, 'Ann', 'lanes', 'easy', 12); record(b, 'Bo', 'lanes', 'easy', 12);
    record(b, 'Cy', 'lanes', 'easy', 7); record(b, 'Di', 'lanes', 'easy', 7);
    expect(mapBoard(b, 'lanes', 'easy').map((r: { pos: number }) => r.pos)).toEqual([1, 1, 3, 3]);
  });
  it('keeps each player\'s best, and a harder difficulty moves them off the easier list on that map only', () => {
    const b = {};
    record(b, 'Ann', 'lanes', 'easy', 20);
    record(b, 'Ann', 'lanes', 'easy', 9); // worse: ignored
    record(b, 'Ann', 'twin', 'easy', 5);
    expect(mapBoard(b, 'lanes', 'easy')[0].score).toBe(20);
    record(b, 'Ann', 'lanes', 'abyss', 3);
    expect(mapBoard(b, 'lanes', 'easy')).toEqual([]);
    expect(mapBoard(b, 'lanes', 'hard')).toEqual([]);
    expect(mapBoard(b, 'lanes', 'abyss')[0]).toEqual({ pos: 1, name: 'Ann', score: 3 });
    record(b, 'Ann', 'lanes', 'easy', 50); // easier again: no change
    expect(mapBoard(b, 'lanes', 'abyss')[0].score).toBe(3);
    expect(mapBoard(b, 'twin', 'easy')[0].score).toBe(5);
  });
  it('overall adds every map, harder difficulties worth more per wave', () => {
    const b = {};
    record(b, 'Ann', 'lanes', 'hard', 10); record(b, 'Ann', 'twin', 'easy', 4);
    record(b, 'Bo', 'lanes', 'easy', 20);
    const o = overallBoard(b);
    expect(WEIGHT.hard).toBeGreaterThan(WEIGHT.easy);
    expect(o[0]).toEqual({ pos: 1, name: 'Ann', score: 10 * WEIGHT.hard + 4 * WEIGHT.easy });
    expect(o[1].name).toBe('Bo');
  });
  it('shows places up to the top 10 only, and 6 map rankings in all', () => {
    const b = {};
    for (let i = 0; i < 14; i++) record(b, 'P' + i, 'lanes', 'easy', 100 - i);
    expect(mapBoard(b, 'lanes', 'easy').length).toBe(TOP);
    expect(Object.keys(allBoards(b, ['lanes', 'twin']).maps).length).toBe(6);
  });
  it('gives each player their own place even below the top 10', () => {
    const b = {};
    for (let i = 0; i < 14; i++) record(b, 'P' + i, 'lanes', 'easy', 100 - i);
    const all = allBoards(b, ['lanes', 'twin'], 'P12');
    expect(all.me.maps['lanes|easy']).toEqual({ pos: 13, name: 'P12', score: 88 });
    expect(all.me.overall.pos).toBe(13);
    expect(all.me.maps['twin|easy']).toBeNull();
  });
});
