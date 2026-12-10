// BRIEF.md §3.4. Grid 9×13, four launch maps.
export const COLS = 9;
export const ROWS = 13;

export type MapId = 'meadow' | 'twin' | 'cross' | 'canyon';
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
};

export const MAP_ORDER: MapId[] = ['meadow', 'twin', 'cross', 'canyon'];
