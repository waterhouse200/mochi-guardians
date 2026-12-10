import { COLS, ROWS, type MapDef, type Pt } from '../data/maps';

export interface Lane {
  /** Waypoints in tile coords (centres), starting and ending just off the board. */
  wp: Pt[];
  /** Every path tile in order. */
  cells: Pt[];
}

export type TileKind = 'path' | 'rock' | 'tree' | 'pad';

export interface LoadedMap {
  def: MapDef;
  lanes: Lane[];
  entrances: Pt[];
  exits: Pt[];
  isPath(x: number, y: number): boolean;
  buildable(x: number, y: number): boolean;
  tileKind(x: number, y: number): TileKind;
}

const key = (x: number, y: number) => x + ',' + y;

function edgeOut([x, y]: Pt): Pt {
  if (x === 0) return [-0.6, y + 0.5];
  if (x === COLS - 1) return [COLS + 0.6, y + 0.5];
  if (y === 0) return [x + 0.5, -0.6];
  return [x + 0.5, ROWS + 0.6];
}

export function loadMap(def: MapDef): LoadedMap {
  const pathSet = new Set<string>();
  const blocked = new Set<string>();
  const lanes: Lane[] = [];
  const entrances: Pt[] = [];
  const exits: Pt[] = [];

  for (const pts of def.lanes) {
    const cells: Pt[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      let [x, y] = pts[i];
      const [x2, y2] = pts[i + 1];
      const dx = Math.sign(x2 - x), dy = Math.sign(y2 - y);
      while (x !== x2 || y !== y2) {
        cells.push([x, y]);
        pathSet.add(key(x, y));
        x += dx; y += dy;
      }
    }
    const last = pts[pts.length - 1];
    cells.push(last);
    pathSet.add(key(last[0], last[1]));
    lanes.push({
      wp: [edgeOut(pts[0]), ...pts.slice(1, -1).map(([x, y]): Pt => [x + 0.5, y + 0.5]), edgeOut(last)],
      cells,
    });
    entrances.push(pts[0]);
    exits.push(last);
    // Pads touching the first two path tiles of each entrance are always blocked.
    // (As in the prototype, this is evaluated lane by lane, so a later lane's path tiles can be marked here; isPath wins.)
    for (const [cx, cy] of cells.slice(0, 2))
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = cx + dx, ny = cy + dy;
          if (!pathSet.has(key(nx, ny)) && nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS) blocked.add(key(nx, ny));
        }
  }
  for (const [x, y] of def.trees || []) if (!pathSet.has(key(x, y))) blocked.add(key(x, y));
  for (const [x, y] of def.rocks || []) if (!pathSet.has(key(x, y))) blocked.add(key(x, y));
  const pads = def.pads ? new Set(def.pads.map(([x, y]) => key(x, y))) : null;
  const rocks = new Set((def.rocks || []).map(([x, y]) => key(x, y)));

  return {
    def, lanes, entrances, exits,
    isPath: (x, y) => pathSet.has(key(x, y)),
    buildable(x, y) {
      const k = key(x, y);
      if (pathSet.has(k) || blocked.has(k)) return false;
      return pads ? pads.has(k) : true;
    },
    tileKind(x, y) {
      const k = key(x, y);
      if (pathSet.has(k)) return 'path';
      if (rocks.has(k)) return 'rock';
      if (pads && !pads.has(k)) return 'rock';
      if (blocked.has(k)) return 'tree';
      return 'pad';
    },
  };
}
