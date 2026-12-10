// BRIEF.md §3.4. Grid 9×13, four launch maps.
export const COLS = 9;
export const ROWS = 13;

export type MapId = 'meadow' | 'twin' | 'cross' | 'canyon' | 'lanes';
export type Pt = [number, number];

export interface MapDef {
  id: MapId;
  name: string;
  /** Starting Sugar. */
  gold: number;
  /** Each lane is a list of corner tiles from entrance to exit. */
  lanes: Pt[][];
  trees?: Pt[];
  rocks?: Pt[];
  /** If set, only these tiles are buildable. */
  pads?: Pt[];
  /**
   * Co-op layout: lane 0 and everything left of centre is Player 1's, lane 1 and the right is Player 2's.
   * Tiles in `sharedCols`, and every row from `sharedFromRow` down (where the lanes have merged), are shared.
   */
  coop?: { sharedCols: number[]; sharedFromRow: number };
}

export const MAPS: Record<MapId, MapDef> = {
  meadow: {
    id: 'meadow', name: 'Meadow', gold: 200,
    lanes: [[[0, 1], [7, 1], [7, 4], [1, 4], [1, 7], [7, 7], [7, 10], [0, 10]]],
    trees: [[3, 0], [5, 12], [8, 12], [0, 12], [4, 5], [8, 6]],
    rocks: [[3, 9]],
  },
  twin: {
    id: 'twin', name: 'Twin Bridges', gold: 220,
    lanes: [
      [[0, 1], [3, 1], [3, 9], [4, 9], [4, 12]],
      [[8, 1], [5, 1], [5, 9], [4, 9], [4, 12]],
    ],
    trees: [[0, 12], [8, 12], [0, 6], [8, 6], [4, 0]],
    rocks: [[4, 3], [4, 6]],
    coop: { sharedCols: [4], sharedFromRow: 10 },
  },
  cross: {
    id: 'cross', name: 'Crossroads', gold: 220,
    lanes: [
      [[0, 2], [6, 2], [6, 12]],
      [[8, 6], [2, 6], [2, 12]],
    ],
    trees: [[0, 0], [8, 0], [0, 12], [8, 12], [4, 9], [8, 9]],
    rocks: [[4, 4], [0, 8]],
  },
  canyon: {
    id: 'canyon', name: 'Canyon', gold: 260,
    lanes: [[[0, 3], [7, 3], [7, 9], [0, 9]]],
    pads: [[2, 2], [5, 2], [8, 4], [8, 8], [3, 5], [5, 5], [3, 7], [5, 7], [2, 10], [5, 10]],
  },
  // Co-op: one winding lane each, a shared centre strip between them, merging for the last stretch.
  lanes: {
    id: 'lanes', name: 'Twin Lanes', gold: 240,
    lanes: [
      [[0, 1], [3, 1], [3, 3], [1, 3], [1, 6], [3, 6], [3, 9], [4, 9], [4, 12]],
      [[8, 1], [5, 1], [5, 3], [7, 3], [7, 6], [5, 6], [5, 9], [4, 9], [4, 12]],
    ],
    trees: [[0, 12], [8, 12], [0, 8], [8, 8]],
    rocks: [[4, 0]],
    coop: { sharedCols: [4], sharedFromRow: 10 },
  },
};

export const MAP_ORDER: MapId[] = ['meadow', 'twin', 'cross', 'canyon'];
/** Maps playable in co-op: two lanes that merge in the centre. */
export const COOP_MAPS: MapId[] = ['lanes', 'twin'];
