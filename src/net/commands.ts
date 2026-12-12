// Everything a player can do to the simulation, as plain data. Online, both phones apply the same commands on the
// same tick; a command that is not allowed (wrong side, no Sugar) does nothing on both.
import type { TowerId } from '../data/towers';
import type { Game } from '../guardians/game';

export type Cmd =
  | { a: 'build'; p: 0 | 1; x: number; y: number; t: TowerId }
  | { a: 'up'; p: 0 | 1; x: number; y: number }
  | { a: 'branch'; p: 0 | 1; x: number; y: number; b: 'a' | 'b' | 'c' }
  | { a: 'sell'; p: 0 | 1; x: number; y: number }
  | { a: 'forge'; p: 0 | 1 }
  | { a: 'next'; p: 0 | 1 }
  | { a: 'perk'; p: 0 | 1; i: number }
  | { a: 'meteor'; p: 0 | 1; x: number; y: number }
  | { a: 'puff'; p: 0 | 1; x: number; y: number }
  | { a: 'clear'; p: 0 | 1; x: number; y: number }
  | { a: 'quit'; p: 0 | 1 };

/** Apply one command. The local selection and aiming are the viewer's own and are left as they were. */
export function applyCmd(g: Game, c: Cmd): void {
  const sel = g.sel, aiming = g.aiming, mine = (x: number, y: number) => { const z = g.zone(x, y); return !g.coop || g.help || z === c.p || z === 2; };
  const own = (x: number, y: number) => { const t = g.towerAt(x, y); return t && (!g.coop || t.owner === c.p || t.owner === 2) ? t : null; };
  switch (c.a) {
    case 'build': if (mine(c.x, c.y)) g.build(c.x, c.y, c.t, c.p); break;
    case 'up': { const t = own(c.x, c.y); if (t) g.upgrade(t); break; }
    case 'branch': { const t = own(c.x, c.y); if (t) g.chooseBranch(t, c.b); break; }
    case 'sell': { const t = own(c.x, c.y); if (t) g.sell(t); break; }
    case 'clear': if (mine(c.x, c.y)) g.clearTile(c.x, c.y, c.p); break;
    case 'forge': g.forge(c.p); break;
    case 'next': g.startWave(); break;
    case 'perk': g.pickPerk(c.i); break;
    case 'meteor': g.meteor(c.x, c.y); break;
    case 'puff': g.aiming = false; if (g.enemies.some((e) => e.homeGold && !e.dead)) g.tap(c.x, c.y); break;
    case 'quit': g.quit(); break;
  }
  // Keep what this viewer had selected, unless that guardian is gone.
  g.sel = sel && 'tower' in sel && !g.towers.includes(sel.tower) ? null : sel;
  g.aiming = aiming;
}

/** Cheap checksum of everything that decides the outcome. Two phones in step always agree on it. */
export function stateHash(g: Game): number {
  let h = 2166136261 >>> 0;
  const mix = (v: number) => { h ^= Math.round(v * 1000) | 0; h = Math.imul(h, 16777619) >>> 0; };
  mix(g.gold); mix(g.gold2); mix(g.jars); mix(g.wave); mix(g.kills); mix(g.clock); mix(g.queue.length); mix(g.over ? 1 : 0);
  mix(g.forgeLvls[0]); mix(g.forgeLvls[1]);
  for (const t of g.towers) { mix(t.x); mix(t.y); mix(t.lvl); mix(t.spent); mix(t.cd); }
  for (const e of g.enemies) { mix(e.x); mix(e.y); mix(e.hp); }
  return h;
}
