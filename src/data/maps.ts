// BRIEF.md §3.4. Grid 9×13 (co-op boards 10×15, see MapDef.cols/rows).
export const COLS = 9;
export const ROWS = 13;

export type MapId = 'meadow' | 'twin' | 'cross' | 'canyon' | 'lanes' | 'ribbon' | 'hook' | 'maze'
  | 'stMeadow' | 'stRibbon' | 'stHook' | 'longDrive' | 'pathyNewy' | 'uTurn' | 'coopLanes' | 'coopBridges'
  | 'coopLShoes' | 'coopInsider' | 'coopTough' | 'coopKeys';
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
   * Co-op layout. `split: 'cols'`: lane 0 and everything left of centre is Player 1's, lane 1 and the right is Player 2's;
   * tiles in `sharedCols`, and every row from `sharedFromRow` down (where the lanes have merged), are shared.
   * `split: 'rows'`: Player 1 has the top, Player 2 the bottom, and the rows in `sharedRows` (the merged lane) are shared.
   */
  coop?: { split: 'cols'; sharedCols: number[]; sharedFromRow: number } | { split: 'rows'; sharedRows: number[] };
  /** Board size when not the usual COLS × ROWS (co-op boards are 10 × 15, owner 2026-12-16). */
  cols?: number;
  rows?: number;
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
    // One lane across the top, one across the bottom. Each bends back toward the middle, then they merge into one
    // straight lane along row 6. That lane is the border: Player 1 builds above it, Player 2 below, and the one
    // free tile on it holds a tree, so nobody builds across. Rows 4-5 and 7-8 reach both a player's lane and the merged one.
    lanes: [
      [[0, 1], [7, 1], [7, 3], [1, 3], [1, 6], [8, 6]],
      [[0, 11], [7, 11], [7, 9], [1, 9], [1, 6], [8, 6]],
    ],
    trees: [[8, 0], [8, 12], [0, 6]],
    coop: { split: 'rows', sharedRows: [6] },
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
    // Owner 2026-12-14: drawn by the owner in the stage map planner (41 tiles; tried 43, before that 25, and 21 at first).
    lanes: [[[0, 1], [7, 1], [7, 5], [5, 5], [5, 3], [3, 3], [3, 9], [5, 9], [5, 7], [7, 7], [7, 11], [0, 11]]],
  },

  // Journey stage mazes drawn by the owner in the stage map planner (2026-12-14). Stages only: the Challenge and
  // Co-op keep their own Meadow, Ribbon Road and Honey Hook above. Rocks and trees come from the stage roll.
  stMeadow: { id: 'stMeadow', name: 'Meadow', gold: 220, lanes: [[[0, 1], [7, 1], [7, 4], [1, 4], [1, 7], [7, 7], [7, 9], [1, 9], [1, 11], [5, 11], [5, 12]]] },
  stRibbon: { id: 'stRibbon', name: 'Ribbon Road', gold: 220, lanes: [[[1, 0], [1, 11], [4, 11], [4, 1], [7, 1], [7, 4], [6, 4], [6, 8], [7, 8], [7, 12]]] },
  stHook: { id: 'stHook', name: 'Honey Hook', gold: 220, lanes: [[[8, 0], [7, 0], [7, 2], [1, 2], [1, 5], [7, 5], [7, 7], [1, 7], [1, 10], [7, 10], [7, 12], [8, 12]]] },
  longDrive: { id: 'longDrive', name: 'Long Drive', gold: 220, lanes: [[[0, 5], [1, 5], [1, 11], [3, 11], [3, 5], [5, 5], [5, 11], [7, 11], [7, 3], [1, 3], [1, 1], [8, 1]]] },
  pathyNewy: { id: 'pathyNewy', name: 'Pathy Newy', gold: 220, lanes: [[[0, 1], [1, 1], [1, 4], [4, 4], [4, 8], [1, 8], [1, 11], [7, 11], [7, 2], [3, 2], [3, 0]]] },
  uTurn: { id: 'uTurn', name: 'U Turn', gold: 220, lanes: [[[0, 5], [5, 5], [5, 7], [0, 7], [0, 10], [7, 10], [7, 2], [0, 2], [0, 4]]] },

  // Single-player Challenge mazes: one lane, one player.
  ribbon: {
    id: 'ribbon', name: 'Ribbon Road', gold: 220,
    // Three long columns joined top and bottom: guardians between two columns reach both.
    lanes: [[[1, 0], [1, 10], [4, 10], [4, 2], [7, 2], [7, 12]]],
    trees: [[0, 12], [8, 0], [3, 0], [5, 12]],
    rocks: [[2, 12], [6, 0]],
  },
  hook: {
    id: 'hook', name: 'Honey Hook', gold: 220,
    // In at the top middle, two wide sweeps, out at the bottom middle.
    lanes: [[[4, 0], [4, 2], [1, 2], [1, 5], [7, 5], [7, 8], [1, 8], [1, 11], [4, 11], [4, 12]]],
    trees: [[0, 0], [8, 0], [0, 12], [8, 12], [8, 3]],
    rocks: [[4, 6], [8, 10]],
  },
  maze: {
    id: 'maze', name: 'Mochi Maze', gold: 220,
    // In at the bottom, up through four left-right switchbacks two tiles apart, across the top, then straight
    // down the right side to the exit. A guardian between two switchbacks reaches both, so the lane passes it twice.
    lanes: [[[1, 12], [1, 10], [6, 10], [6, 8], [1, 8], [1, 6], [6, 6], [6, 4], [1, 4], [1, 2], [8, 2], [8, 12]]],
    trees: [[0, 0], [4, 0], [8, 0], [0, 7], [3, 12]],
    rocks: [[5, 12], [0, 3]],
  },
  // Co-op: Player 1 zigzags across the top, Player 2 across the bottom, and the two meet in one straight lane
  // along row 6. That lane is the border; nobody builds across it. Rows 5 and 7 reach both a player's lane and the merged one.
  lanes: {
    id: 'lanes', name: 'Twin Lanes', gold: 240,
    lanes: [
      [[8, 1], [6, 1], [6, 4], [4, 4], [4, 1], [2, 1], [2, 4], [0, 4], [0, 6], [8, 6]],
      [[8, 11], [6, 11], [6, 8], [4, 8], [4, 11], [2, 11], [2, 8], [0, 8], [0, 6], [8, 6]],
    ],
    trees: [[8, 3], [8, 9], [0, 0], [0, 12]],
    coop: { split: 'rows', sharedRows: [6] },
  },
  // Co-op boards, 10 × 15 (owner 2026-12-16): Player 1 has rows 0–6 (10 × 7), row 7 is the shared merged lane,
  // Player 2 has rows 8–14. Drawn by the owner in the co-op planner (2026-12-16), Player 2's lane mirrors Player 1's.
  coopLanes: {
    id: 'coopLanes', name: 'Twin Lanes', gold: 240, cols: 10, rows: 15,
    lanes: [
      [[9, 1], [8, 1], [8, 5], [6, 5], [6, 1], [4, 1], [4, 5], [2, 5], [2, 1], [0, 1], [0, 7], [9, 7]],
      [[9, 13], [8, 13], [8, 9], [6, 9], [6, 13], [4, 13], [4, 9], [2, 9], [2, 13], [0, 13], [0, 7], [9, 7]],
    ],
    trees: [[9, 3], [9, 11]],
    coop: { split: 'rows', sharedRows: [7] },
  },
  coopBridges: {
    id: 'coopBridges', name: 'Twin Bridges', gold: 220, cols: 10, rows: 15,
    lanes: [
      [[0, 0], [0, 2], [3, 2], [3, 0], [5, 0], [5, 2], [7, 2], [7, 0], [9, 0], [9, 6], [7, 6], [7, 4], [5, 4], [5, 5], [3, 5], [3, 4], [0, 4], [0, 7], [9, 7]],
      [[0, 14], [0, 12], [3, 12], [3, 14], [5, 14], [5, 12], [7, 12], [7, 14], [9, 14], [9, 8], [7, 8], [7, 10], [5, 10], [5, 9], [3, 9], [3, 10], [0, 10], [0, 7], [9, 7]],
    ],
    coop: { split: 'rows', sharedRows: [7] },
  },
  coopLShoes: {
    id: 'coopLShoes', name: 'L Shoes', gold: 220, cols: 10, rows: 15,
    lanes: [
      [[0, 0], [3, 0], [3, 2], [0, 2], [0, 4], [5, 4], [5, 0], [8, 0], [8, 6], [0, 6], [0, 7], [9, 7]],
      [[0, 14], [3, 14], [3, 12], [0, 12], [0, 10], [5, 10], [5, 14], [8, 14], [8, 8], [0, 8], [0, 7], [9, 7]],
    ],
    coop: { split: 'rows', sharedRows: [7] },
  },
  coopInsider: {
    id: 'coopInsider', name: 'Insider Attack', gold: 220, cols: 10, rows: 15,
    lanes: [
      [[9, 0], [9, 5], [3, 5], [3, 2], [5, 2], [5, 3], [7, 3], [7, 0], [0, 0], [0, 2], [1, 2], [1, 4], [0, 4], [0, 7], [9, 7]],
      [[9, 14], [9, 9], [3, 9], [3, 12], [5, 12], [5, 11], [7, 11], [7, 14], [0, 14], [0, 12], [1, 12], [1, 10], [0, 10], [0, 7], [9, 7]],
    ],
    coop: { split: 'rows', sharedRows: [7] },
  },
  coopTough: {
    id: 'coopTough', name: 'Tough Stands', gold: 220, cols: 10, rows: 15,
    lanes: [
      [[9, 0], [0, 0], [0, 2], [5, 2], [5, 4], [7, 4], [7, 2], [9, 2], [9, 6], [3, 6], [3, 4], [0, 4], [0, 7], [9, 7]],
      [[9, 14], [0, 14], [0, 12], [5, 12], [5, 10], [7, 10], [7, 12], [9, 12], [9, 8], [3, 8], [3, 10], [0, 10], [0, 7], [9, 7]],
    ],
    coop: { split: 'rows', sharedRows: [7] },
  },
  coopKeys: {
    id: 'coopKeys', name: 'Key Points', gold: 220, cols: 10, rows: 15,
    lanes: [
      [[0, 0], [0, 3], [3, 3], [3, 0], [5, 0], [5, 3], [7, 3], [7, 0], [9, 0], [9, 6], [7, 6], [7, 5], [0, 5], [0, 7], [9, 7]],
      [[0, 14], [0, 11], [3, 11], [3, 14], [5, 14], [5, 11], [7, 11], [7, 14], [9, 14], [9, 8], [7, 8], [7, 9], [0, 9], [0, 7], [9, 7]],
    ],
    coop: { split: 'rows', sharedRows: [7] },
  },
};

export const MAP_ORDER: MapId[] = ['meadow', 'twin', 'cross', 'canyon'];
/** Maps playable in co-op: two lanes that merge in the centre. 10 × 15 boards since 2026-12-16 ('lanes' and 'twin' were the 9 × 13 ones). */
export const COOP_MAPS: MapId[] = ['coopLanes', 'coopBridges', 'coopLShoes', 'coopInsider', 'coopTough', 'coopKeys'];
/** The journey's stage mazes (owner's stage map planner, 2026-12-14), in planner order. */
export const STAGE_MAPS: MapId[] = ['stMeadow', 'canyon', 'stRibbon', 'stHook', 'maze', 'longDrive', 'pathyNewy', 'uTurn'];
/** Mazes for the solo 200-Wave Challenge: winding lanes that pass the same guardians more than once.
 * Owner 2026-12-16: the stage versions of Meadow, Ribbon Road and Honey Hook, plus Pathy Newy (was the old meadow, ribbon, hook). */
export const CHALLENGE_MAPS: MapId[] = ['maze', 'stMeadow', 'stRibbon', 'stHook', 'pathyNewy'];
