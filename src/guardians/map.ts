import { dist } from '../core/dmath';
import { COLS as BASE_COLS, ROWS as BASE_ROWS, type MapDef, type Pt } from '../data/maps';

export interface Lane {
  /** Waypoints in tile coords (centres), starting and ending just off the board. */
  wp: Pt[];
  /** Every path tile in order. */
  cells: Pt[];
}

export type TileKind = 'path' | 'rock' | 'tree' | 'pad';

export interface LoadedMap {
  def: MapDef;
  /** Board size in tiles. */
  cols: number;
  rows: number;
  lanes: Lane[];
  entrances: Pt[];
  exits: Pt[];
  isPath(x: number, y: number): boolean;
  buildable(x: number, y: number): boolean;
  tileKind(x: number, y: number): TileKind;
  /** A tree or rock that can be cleared to make a pad (not the lane, and not the kept-clear tiles by an entrance). */
  clearable(x: number, y: number): boolean;
  /** Clear it for this run. */
  clear(x: number, y: number): boolean;
  /** Put a stone (never cleared) or a tree (clearable) on a build square for this run. */
  block(x: number, y: number, kind: 'rock' | 'tree'): void;
}

const key = (x: number, y: number) => x + ',' + y;

function edgeOut([x, y]: Pt, cols: number, rows: number): Pt {
  if (x === 0) return [-0.6, y + 0.5];
  if (x === cols - 1) return [cols + 0.6, y + 0.5];
  if (y === 0) return [x + 0.5, -0.6];
  return [x + 0.5, rows + 0.6];
}

export function loadMap(def: MapDef): LoadedMap {
  const COLS = def.cols ?? BASE_COLS, ROWS = def.rows ?? BASE_ROWS;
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
      wp: [edgeOut(pts[0], COLS, ROWS), ...pts.slice(1, -1).map(([x, y]): Pt => [x + 0.5, y + 0.5]), edgeOut(last, COLS, ROWS)],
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
  const kept = new Set(blocked); // tiles by an entrance stay blocked for good
  for (const [x, y] of def.trees || []) if (!pathSet.has(key(x, y))) blocked.add(key(x, y));
  for (const [x, y] of def.rocks || []) if (!pathSet.has(key(x, y))) blocked.add(key(x, y));
  const pads = def.pads ? new Set(def.pads.map(([x, y]) => key(x, y))) : null;
  const rocks = new Set((def.rocks || []).map(([x, y]) => key(x, y)));

  const clearable = (x: number, y: number) => {
    const k = key(x, y);
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS || pathSet.has(k) || kept.has(k)) return false;
    return blocked.has(k) || (!!pads && !pads.has(k));
  };
  return {
    cols: COLS, rows: ROWS,
    def, lanes, entrances, exits,
    clearable,
    clear(x, y) {
      if (!clearable(x, y)) return false;
      const k = key(x, y);
      blocked.delete(k); rocks.delete(k); pads?.add(k);
      return true;
    },
    block(x, y, kind) {
      const k = key(x, y);
      blocked.add(k);
      if (kind === 'rock') { rocks.add(k); kept.add(k); }
    },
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

/**
 * Pads from which a guardian of this range reaches the lane on two separate passes: the path tiles in range fall
 * into two or more stretches with at least `gap` tiles of walking between them.
 */
export function doubleCover(map: LoadedMap, range: number, gap = 4): Pt[] {
  const out: Pt[] = [];
  for (let y = 0; y < map.rows; y++)
    for (let x = 0; x < map.cols; x++) {
      if (!map.buildable(x, y)) continue;
      const twice = map.lanes.some((lane) => {
        let last = -1, passes = 0;
        lane.cells.forEach(([cx, cy], i) => {
          if (dist(cx - x, cy - y) > range) return;
          if (last < 0 || i - last > gap) passes++;
          last = i;
        });
        return passes >= 2;
      });
      if (twice) out.push([x, y]);
    }
  return out;
}
