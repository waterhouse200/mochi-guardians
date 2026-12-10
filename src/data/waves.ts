// BRIEF.md §3.5. Level 1 waves, ported from prototypes/td.html.
import type { EnemyId } from './enemies';

export type WaveDef = [EnemyId, number][];

export const WAVES: WaveDef[] = [
  [['crumb', 8]],
  [['crumb', 8], ['rush', 3]],
  [['crumb', 6], ['leafbun', 6]],
  [['leafbun', 6], ['dumpling', 2], ['bat', 3], ['bunny', 1]],
  [['crumb', 8], ['rush', 4], ['rockcake', 2], ['puff', 1]],
  [['crumb', 10], ['leafbun', 8], ['dumpling', 3], ['bat', 4]],
  [['bat', 10], ['ghost', 6]],
  [['crumb', 8], ['rush', 4], ['leafbun', 6], ['dumpling', 3], ['rockcake', 2], ['bat', 4], ['bunny', 1]],
  [['crumb', 10], ['leafbun', 8], ['dumpling', 4], ['rockcake', 3], ['ghost', 6], ['rush', 6], ['puff', 1]],
  [['glutton', 1], ['crumb', 10], ['dumpling', 2], ['bat', 4]],
];

/** Label shown in the expanded preview for special waves (1-based wave number). */
export const WAVE_LABEL: Record<number, string> = { 7: 'air raid' };
