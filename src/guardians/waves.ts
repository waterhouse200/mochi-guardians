import type { Rng } from '../core/rng';
import { ENEMIES, type EnemyId } from '../data/enemies';
import { RULES } from '../data/rules';
import { WAVES, WAVE_LABEL } from '../data/waves';

export interface QueueItem {
  type: EnemyId;
  lane: number;
}

export interface WavePreview {
  /** 1-based wave number. */
  n: number;
  label?: string;
  entries: { id: EnemyId; count: number }[];
  /** Lane index that gets the 60% share (always 0 on single-lane maps). */
  heavy: number;
}

/** The heavy lane flips every wave on two-lane maps. */
export function heavyLane(n: number, laneCount: number): number {
  return n % 2 === 0 && laneCount > 1 ? 1 : 0;
}

/** Exactly what wave `n` will spawn. The UI shows this; buildQueue spawns it. */
export function wavePreview(n: number, laneCount: number): WavePreview {
  return {
    n,
    label: WAVE_LABEL[n],
    entries: WAVES[n - 1].map(([id, count]) => ({ id, count })),
    heavy: heavyLane(n, laneCount),
  };
}

/** Spawn order for wave `n`: shuffled, specials at 40%, boss first, 60/40 lane split. */
export function buildQueue(n: number, laneCount: number, rng: Rng): QueueItem[] {
  const list: EnemyId[] = [];
  const specials: EnemyId[] = [];
  let boss: EnemyId | null = null;
  for (const [k, c] of WAVES[n - 1])
    for (let i = 0; i < c; i++) {
      if (ENEMIES[k].boss) boss = k;
      else if (ENEMIES[k].cute) specials.push(k);
      else list.push(k);
    }
  rng.shuffle(list);
  for (const s of specials) list.splice(Math.floor(list.length * RULES.specialInsertAt), 0, s);
  if (boss) list.unshift(boss);
  const heavy = heavyLane(n, laneCount);
  const { cycle, heavy: heavyShare } = RULES.laneSplit;
  return list.map((type, i) => {
    let lane = 0;
    if (laneCount > 1) lane = i % cycle < heavyShare ? heavy : 1 - heavy;
    if (ENEMIES[type].boss) lane = heavy;
    return { type, lane };
  });
}
