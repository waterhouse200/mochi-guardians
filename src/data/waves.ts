// BRIEF.md §3.5, changed 2026-12-10 by owner direction: a wave is one enemy type, or two at most.
import type { EnemyId } from './enemies';

export type WaveDef = [EnemyId, number][];

/** Solo Level 1. */
export const WAVES: WaveDef[] = [
  [['crumb', 8]],
  [['crumb', 8], ['rush', 3]],
  [['leafbun', 8], ['crumb', 4]],
  [['bat', 5], ['bunny', 1]],
  [['rush', 10], ['puff', 1]],
  [['leafbun', 14], ['rockcake', 3]],
  [['bat', 10], ['ghost', 6]],
  [['dumpling', 6], ['rush', 10]],
  [['rockcake', 5], ['ghost', 8]],
  [['glutton', 1], ['crumb', 12]],
];

/** Most enemy types one wave may contain. */
export const MAX_TYPES_PER_WAVE = 2;
