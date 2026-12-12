import type { Rng } from '../core/rng';
import type { Element } from '../data/elements';
import { ENEMIES, type EnemyId } from '../data/enemies';
import { RULES } from '../data/rules';
import { WAVES, type WaveDef } from '../data/waves';

export interface QueueItem {
  type: EnemyId;
  lane: number;
  /** Co-op: spawns together with the item before it (the same enemy on the other side). */
  pair?: boolean;
}

export interface WavePreview {
  /** 1-based wave number. */
  n: number;
  label?: string;
  entries: { id: EnemyId; count: number; el: Element; air: boolean; boss: boolean; cute: boolean }[];
  /** Lane index that gets the 60% share (always 0 on single-lane maps). */
  heavy: number;
}

export function soloWave(n: number): WaveDef {
  return WAVES[n - 1];
}

/** The heavy lane flips every wave on two-lane maps. */
export function heavyLane(n: number, laneCount: number): number {
  return n % 2 === 0 && laneCount > 1 ? 1 : 0;
}

function labelOf(def: WaveDef): string | undefined {
  if (def.some(([k]) => ENEMIES[k].boss)) return 'boss';
  const fighters = def.filter(([k]) => !ENEMIES[k].cute);
  if (fighters.length && fighters.every(([k]) => ENEMIES[k].air)) return 'air raid';
  return undefined;
}

/** Exactly what the wave will spawn. The UI shows this; buildQueue spawns it. */
export function wavePreview(def: WaveDef, n: number, laneCount: number): WavePreview {
  return {
    n,
    label: labelOf(def),
    entries: def.map(([id, count]) => {
      const b = ENEMIES[id];
      return { id, count, el: b.el, air: b.air, boss: !!b.boss, cute: !!b.cute };
    }),
    heavy: heavyLane(n, laneCount),
  };
}

/**
 * Spawn order: shuffled, specials at 40%, bosses first, 60/40 lane split.
 * `even` (co-op) alternates lanes instead, so each player gets the same share; the odd one and bosses take the heavy lane.
 */
export function buildQueue(def: WaveDef, n: number, laneCount: number, rng: Rng, even = false): QueueItem[] {
  const list: EnemyId[] = [];
  const specials: EnemyId[] = [];
  const bosses: EnemyId[] = [];
  for (const [k, c] of def)
    for (let i = 0; i < c; i++) {
      if (ENEMIES[k].boss) bosses.push(k);
      else if (ENEMIES[k].cute) specials.push(k);
      else list.push(k);
    }
  rng.shuffle(list);
  for (const s of specials) list.splice(Math.floor(list.length * RULES.specialInsertAt), 0, s);
  list.unshift(...bosses);
  const heavy = heavyLane(n, laneCount);
  const { cycle, heavy: heavyShare } = RULES.laneSplit;
  // Co-op: the whole wave goes down each side, so each player faces a full wave.
  if (even && laneCount > 1 && RULES.coop.fullWavePerLane) return list.flatMap((type) => [{ type, lane: 0 }, { type, lane: 1, pair: true }]);
  return list.map((type, i) => {
    let lane = 0;
    if (laneCount > 1) lane = (even ? i % 2 === 0 : i % cycle < heavyShare) ? heavy : 1 - heavy;
    if (ENEMIES[type].boss) lane = heavy;
    return { type, lane };
  });
}
