import { RULES } from '../data/rules';
import { TOWERS, type Branch, type TowerId } from '../data/towers';

export interface Buff {
  /** Damage bonus (0.1 = +10%). */
  d: number;
  /** Rate bonus. */
  r: number;
  /** Range bonus in tiles. */
  range?: number;
}

export type Owner = 0 | 1 | 2;

export interface TowerInst {
  type: TowerId;
  /** Tile coords. */
  x: number;
  y: number;
  /** 0 = Lv1, 1 = Lv2, 2 = Lv3 (branched). */
  lvl: 0 | 1 | 2;
  branch: 'a' | 'b' | null;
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
  return t.lvl === 2 && t.branch ? TOWERS[t.type].branches[t.branch === 'a' ? 0 : 1] : null;
}

/** Cost of the next upgrade (0 at max). */
export function upCost(t: TowerInst): number {
  const c = TOWERS[t.type].cost;
  return t.lvl === 0 ? Math.round(c * RULES.lv2.costMul) : t.lvl === 1 ? Math.round(c * RULES.lv3.costMul) : 0;
}

export function auraOf(t: TowerInst): (Buff & { rad: number; wood: number }) | null {
  const b = TOWERS[t.type];
  if (!b.aura || !b.buff) return null;
  let d = b.buff[t.lvl], r = b.auraDmgOnly ? 0 : b.buff[t.lvl];
  const m = branchOf(t)?.mod;
  if (m?.aura) [d, r] = m.aura;
  return { d, r, rad: m?.auraRad ?? b.aura[t.lvl], wood: m?.auraWood ?? 0, range: m?.auraRange ?? 0 };
}

export function stats(t: TowerInst): Stats {
  const b = TOWERS[t.type];
  const s: Stats = {
    dmg: b.dmg ?? 0, rate: b.rate ?? 0, range: b.range, splash: b.splash ?? 0, multi: 1, stun: b.stun ?? 0,
    crit: 0, burn: b.burn ?? 0, frost: false, mist: false, gen: b.gen ?? 0, genAmt: 1, tip: 0,
    root: b.root ?? 0, poison: b.poison ?? 0, poisonSplash: 0, knock: b.knock ?? 0, multiRad: 0,
  };
  if (b.multi) s.multi = b.multi;
  if (t.lvl >= 1) {
    s.dmg *= RULES.lv2.dmgMul; s.poison *= RULES.lv2.dmgMul; s.rate *= RULES.lv2.rateMul; s.range += RULES.lv2.rangeAdd;
    if (s.gen) s.gen = RULES.lv2.genInterval;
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
  s.multiRad = b.multiRad ?? RULES.multiRadius[s.multi] ?? 0;
  if (t.buff) { s.dmg *= 1 + t.buff.d; s.poison *= 1 + t.buff.d; s.rate *= 1 + t.buff.r; s.range += t.buff.range ?? 0; }
  return s;
}

export function canTarget(t: TowerInst, e: { air: boolean }): boolean {
  const tg = TOWERS[t.type].tg;
  if (tg === 'none') return false;
  return tg === 'both' || (tg === 'air') === e.air;
}

/** Auras do not stack: each guardian takes only the strongest aura covering it. Aura guardians are never buffed. */
export function applyAuras(towers: TowerInst[]): void {
  const lanterns = towers.filter((t) => TOWERS[t.type].aura);
  for (const t of towers) {
    t.buff = null;
    if (TOWERS[t.type].aura) continue;
    let best = 0;
    for (const l of lanterns) {
      const a = auraOf(l)!;
      const d = a.d + (TOWERS[t.type].el === 'wood' ? a.wood : 0);
      if (Math.hypot(l.x - t.x, l.y - t.y) <= a.rad && d + a.r > best) {
        best = d + a.r;
        t.buff = a.range ? { d, r: a.r, range: a.range } : { d, r: a.r };
      }
    }
  }
}
