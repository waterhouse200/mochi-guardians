import { dist } from '../core/dmath';
import { RULES } from '../data/rules';
import { TOWERS, type Branch, type Targets, type TowerId } from '../data/towers';
import type { Element } from '../data/elements';

export interface Buff {
  /** Damage bonus (0.1 = +10%). */
  d: number;
  /** Rate bonus. */
  r: number;
  /** Range bonus in tiles. */
  range?: number;
}

export type Owner = 0 | 1 | 2;
export type BranchKey = 'a' | 'b' | 'c';
export const BRANCH_KEYS: BranchKey[] = ['a', 'b', 'c'];

export interface TowerInst {
  type: TowerId;
  /** Tile coords. */
  x: number;
  y: number;
  /** 0 = Lv1, 1 = Lv2, 2 = Lv3 (the split), 3 = Lv4, 4 = Lv5. */
  lvl: number;
  branch: BranchKey | null;
  cd: number;
  /** Total Sugar spent on this guardian (sell refunds all of it). */
  spent: number;
  angle: number;
  squash: number;
  buff: Buff | null;
  /** Co-op: 0 = Player 1, 1 = Player 2, 2 = shared (centre, paid half each). Always 0 outside co-op. */
  owner: Owner;
  /** Seconds left knocked out by a boss. */
  off?: number;
}

export interface Stats {
  dmg: number;
  rate: number;
  range: number;
  splash: number;
  multi: number;
  stun: number;
  crit: number;
  burn: number;
  frost: boolean;
  mist: boolean;
  /** Seconds per Sugar tick (0 = not a mill). */
  gen: number;
  genAmt: number;
  tip: number;
  multiRad: number;
  root: number;
  poison: number;
  poisonSplash: number;
  knock: number;
}

export function branchOf(t: TowerInst): Branch | null {
  return t.lvl >= 2 && t.branch ? TOWERS[t.type].branches[BRANCH_KEYS.indexOf(t.branch)] ?? null : null;
}

/** Cost of the next upgrade (0 at max). */
export function upCost(t: TowerInst): number {
  const c = TOWERS[t.type].cost;
  const mul = (TOWERS[t.type].upMul ?? [RULES.lv2.costMul, RULES.lv3.costMul, RULES.lv4.costMul, RULES.lv5.costMul])[t.lvl];
  return mul ? Math.round(c * mul) : 0;
}

export function auraOf(t: TowerInst): (Buff & { rad: number; wood: number }) | null {
  const b = TOWERS[t.type];
  const m = branchOf(t)?.mod, li = Math.min(t.lvl, 2);
  let d: number, r: number, rad: number;
  if (b.aura && b.buff) { d = b.buff[li]; r = b.auraDmgOnly ? 0 : b.buff[li]; rad = m?.auraRad ?? b.aura[li]; }
  else if (m?.aura && m.auraRad) { d = r = 0; rad = m.auraRad; } // a branch that turns the guardian into a buffer
  else return null;
  if (m?.aura) [d, r] = m.aura;
  const extra = (t.lvl >= 3 ? RULES.lv4.auraAdd : 0) + (t.lvl >= 4 ? RULES.lv5.auraAdd : 0);
  d += extra; if (r > 0) r += extra;
  return { d, r, rad, wood: m?.auraWood ?? 0, range: m?.auraRange ?? 0 };
}

export function stats(t: TowerInst): Stats {
  const b = TOWERS[t.type];
  const s: Stats = {
    dmg: b.dmg ?? 0, rate: b.rate ?? 0, range: b.range, splash: b.splash ?? 0, multi: 1, stun: b.stun ?? 0,
    crit: 0, burn: b.burn ?? 0, frost: false, mist: false, gen: b.gen ?? 0, genAmt: b.genAmt ?? 1, tip: 0,
    root: b.root ?? 0, poison: b.poison ?? 0, poisonSplash: 0, knock: b.knock ?? 0, multiRad: 0,
  };
  if (b.multi) s.multi = b.multi;
  if (t.lvl >= 1) {
    s.dmg *= RULES.lv2.dmgMul; s.poison *= RULES.lv2.dmgMul; s.rate *= RULES.lv2.rateMul; s.range += RULES.lv2.rangeAdd;
    if (s.gen) s.genAmt += RULES.lv2.genAdd;
  }
  const m = branchOf(t)?.mod;
  if (m) {
    s.range += m.rangeAdd ?? 0;
    s.dmg *= m.dmgMul ?? 1;
    s.rate *= m.rateMul ?? 1;
    s.splash *= m.splashMul ?? 1;
    if (m.multi) s.multi = m.multi;
    if (m.stun !== undefined) s.stun = m.stun;
    s.crit = m.crit ?? 0;
    s.burn = m.burn ?? s.burn;
    if (m.root !== undefined) s.root = m.root;
    if (m.knock !== undefined) s.knock = m.knock;
    s.poisonSplash = m.poisonSplash ?? 0;
    s.frost = !!m.frost;
    s.mist = !!m.mist;
    if (m.genAmt) s.genAmt = m.genAmt;
    s.tip = m.tip ?? 0;
  }
  for (const L of [t.lvl >= 3 ? RULES.lv4 : null, t.lvl >= 4 ? RULES.lv5 : null]) {
    if (!L) continue;
    s.dmg *= L.dmgMul; s.poison *= L.dmgMul; s.range += L.rangeAdd;
    if (s.gen) s.genAmt += L.genAdd;
  }
  s.multiRad = b.multiRad ?? RULES.multiRadius[s.multi] ?? 0;
  if (t.buff) { s.dmg *= 1 + t.buff.d; s.poison *= 1 + t.buff.d; s.rate *= 1 + t.buff.r; s.range += t.buff.range ?? 0; }
  return s;
}

/** The guardian's element; a Lv3 branch may change it (Goma). */
export function towerEl(t: TowerInst): Element {
  return branchOf(t)?.mod.el ?? TOWERS[t.type].el;
}

/** What the guardian can hit; a branch may narrow it. */
export function targetsOf(t: TowerInst): Targets {
  return branchOf(t)?.mod.tg ?? TOWERS[t.type].tg;
}

export function canTarget(t: TowerInst, e: { air: boolean }): boolean {
  const tg = targetsOf(t);
  if (tg === 'none') return false;
  return tg === 'both' || (tg === 'air') === e.air;
}

/** Auras do not stack: each guardian takes only the strongest aura covering it. Aura guardians are never buffed. */
export function applyAuras(towers: TowerInst[]): void {
  const lanterns = towers.filter((t) => auraOf(t));
  for (const t of towers) {
    t.buff = null;
    if (auraOf(t)) continue;
    let best = 0;
    for (const l of lanterns) {
      const a = auraOf(l)!;
      const d = a.d + (towerEl(t) === 'wood' ? a.wood : 0);
      if (dist(l.x - t.x, l.y - t.y) <= a.rad && d + a.r > best) {
        best = d + a.r;
        t.buff = a.range ? { d, r: a.r, range: a.range } : { d, r: a.r };
      }
    }
  }
}
