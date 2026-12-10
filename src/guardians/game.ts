// Guardians simulation. No DOM, no canvas: the UI reads this state and calls its actions.
import { elMult, totalMult } from '../core/elements';
import { makeRng, type Rng } from '../core/rng';
import { ENEMIES, type Enemy, type EnemyId } from '../data/enemies';
import { COLS, MAPS, ROWS, type MapId } from '../data/maps';
import { RULES, type Tier } from '../data/rules';
import { TOWERS, type TowerId } from '../data/towers';
import { loadMap, type LoadedMap } from './map';
import { applyAuras, branchOf, canTarget, stats, upCost, type Stats, type TowerInst } from './towers';
import { buildQueue, heavyLane, type QueueItem } from './waves';

export interface EnemyInst extends Enemy {
  type: EnemyId;
  lane: number;
  maxHp: number;
  x: number;
  y: number;
  /** Index of the next waypoint. */
  wp: number;
  /** Distance travelled (targeting picks the furthest along). */
  dist: number;
  slow: number;
  slowAmt: number;
  stun: number;
  mist: number;
  burnT: number;
  burnDps: number;
  frost: number;
  dead: boolean;
  flash: number;
  bubble: number;
  bob: number;
  smokeT: number;
}

export interface Proj { x: number; y: number; tgt: EnemyInst; sp: number; t: TowerInst; done?: boolean }
export interface Float { x: number; y: number; text?: string; color: string; t: number; life: number; big?: boolean; ring?: boolean; r?: number }
export interface Coin { x: number; y: number; vx: number; vy: number; t: number; life: number }
export interface Smoke { x: number; y: number; t: number; life: number; r: number }
export type Sel = { tower: TowerInst } | { x: number; y: number } | null;

interface HitOpts { splash?: boolean; crit?: number; burn?: number; frost?: boolean; slow?: number }

export class Game {
  mapKey: MapId;
  map!: LoadedMap;
  level = 1;
  tier: Tier = 'easy';

  gold = 0;
  jars: number = RULES.jars;
  wave = 0;
  phase: 'build' | 'wave' = 'build';
  /** Seconds until auto-start; -1 before wave 1 (no timer until the player starts). */
  countdown = -1;
  enemies: EnemyInst[] = [];
  towers: TowerInst[] = [];
  proj: Proj[] = [];
  floats: Float[] = [];
  coins: Coin[] = [];
  smoke: Smoke[] = [];
  queue: QueueItem[] = [];
  /** What the current wave has spawned so far, by enemy id. */
  spawned: Partial<Record<EnemyId, number>> = {};
  spawnT = 0;
  hpMul = 1;
  gap = 0.8;
  sel: Sel = null;
  speed = 1;
  over = false;
  won = false;
  stars = 0;
  bubbleCd = 0;
  heavy = 0;
  clock = 0;

  rng: Rng;
  onToast: (msg: string) => void = () => {};
  /** Called when the panel / preview need a full re-render. */
  onChange: () => void = () => {};

  constructor(mapKey: MapId = 'meadow', seed: number = Date.now()) {
    this.mapKey = mapKey;
    this.rng = makeRng(seed);
    this.reset(mapKey);
  }

  reset(mapKey: MapId = this.mapKey): void {
    this.mapKey = mapKey;
    this.map = loadMap(MAPS[mapKey]);
    this.gold = this.map.def.gold;
    this.jars = RULES.jars;
    this.wave = 0; this.phase = 'build'; this.countdown = -1;
    this.enemies = []; this.towers = []; this.proj = []; this.floats = []; this.coins = []; this.smoke = []; this.queue = [];
    this.spawned = {};
    this.spawnT = 0; this.hpMul = 1; this.gap = 0.8; this.sel = null; this.speed = 1;
    this.over = false; this.won = false; this.stars = 0; this.bubbleCd = 0; this.heavy = 0;
    this.onChange();
  }

  // ---------- actions ----------

  startWave(): void {
    if (this.phase !== 'build' || this.over) return;
    this.countdown = -1;
    this.wave++;
    this.queue = buildQueue(this.wave, this.map.lanes.length, this.rng);
    this.heavy = heavyLane(this.wave, this.map.lanes.length);
    this.spawned = {};
    this.gap = Math.max(RULES.spawnGap.min, RULES.spawnGap.base - this.wave * RULES.spawnGap.perWave);
    this.hpMul = Math.pow(RULES.hpPerWave, this.wave - 1) * Math.pow(RULES.hpPerLevel, this.level - 1) * RULES.tierHp[this.tier];
    this.spawnT = 0;
    this.phase = 'wave';
    this.onChange();
  }

  towerAt(x: number, y: number): TowerInst | undefined {
    return this.towers.find((t) => t.x === x && t.y === y);
  }

  build(x: number, y: number, type: TowerId): TowerInst | null {
    const b = TOWERS[type];
    if (this.over || this.gold < b.cost || !this.map.buildable(x, y) || this.towerAt(x, y)) return null;
    const t: TowerInst = { type, x, y, lvl: 0, branch: null, cd: 0, spent: b.cost, angle: 0, squash: 0, buff: null };
    this.gold -= b.cost;
    this.towers.push(t);
    this.sel = { tower: t };
    this.addFloat(x + 0.5, y, 'placed!', '#f3eee4', 0.6);
    this.onChange();
    return t;
  }

  upgrade(t: TowerInst): boolean {
    if (t.lvl !== 0) return false;
    const c = upCost(t);
    if (this.gold < c) return false;
    this.gold -= c; t.spent += c; t.lvl = 1;
    this.addFloat(t.x + 0.5, t.y, 'Lv2 ✨', '#ffd27a', 0.8);
    this.onChange();
    return true;
  }

  chooseBranch(t: TowerInst, branch: 'a' | 'b'): boolean {
    if (t.lvl !== 1) return false;
    const c = upCost(t);
    if (this.gold < c) return false;
    this.gold -= c; t.spent += c; t.lvl = 2; t.branch = branch;
    this.addFloat(t.x + 0.5, t.y, branchOf(t)!.name + ' ✨', '#ffd27a', 0.8);
    this.onChange();
    return true;
  }

  /** Sell refunds 100% of everything spent on the guardian. */
  sell(t: TowerInst): void {
    if (!this.towers.includes(t)) return;
    this.gold += Math.round(t.spent * RULES.sellRefund);
    this.towers = this.towers.filter((x) => x !== t);
    this.sel = null;
    this.onChange();
  }

  /** Tap on the board at tile coords (fractional). */
  tap(px: number, py: number): void {
    const x = Math.floor(px), y = Math.floor(py);
    const puff = this.enemies.find((e) => e.homeGold && !e.dead && Math.hypot(e.x - px, e.y - py) < RULES.puff.tapRadius);
    if (puff) {
      if (this.bubbleCd <= 0) {
        puff.bubble = RULES.puff.shield; this.bubbleCd = RULES.puff.cooldown;
        this.addFloat(puff.x, puff.y - 0.6, 'safe ♥', '#b4e6ff', 0.8);
      } else this.onToast('Shield recharging (' + Math.ceil(this.bubbleCd) + 's)');
      return;
    }
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return;
    const t = this.towerAt(x, y);
    if (t) this.sel = { tower: t };
    else if (this.map.buildable(x, y)) this.sel = { x, y };
    else {
      this.sel = null;
      const k = this.map.tileKind(x, y);
      if (k === 'tree') this.onToast('A tree is in the way');
      else if (k === 'rock') this.onToast('Solid rock — no pad here');
    }
    this.onChange();
  }

  // ---------- simulation ----------

  private addFloat(x: number, y: number, text: string, color: string, life: number, big?: boolean): void {
    this.floats.push({ x, y, text, color, t: life, life, big });
  }

  private spawn(q: QueueItem): void {
    const b = ENEMIES[q.type];
    const hp = Math.round(b.hp * this.hpMul);
    const rw = Math.round(b.rw * Math.pow(RULES.rewardPerLevel, this.level - 1));
    const wps = this.map.lanes[q.lane].wp;
    this.spawned[q.type] = (this.spawned[q.type] || 0) + 1;
    this.enemies.push({
      ...b, type: q.type, lane: q.lane, hp, maxHp: hp, rw, x: wps[0][0], y: wps[0][1], wp: 1, dist: 0,
      slow: 0, slowAmt: RULES.slowFactor, stun: 0, mist: 0, burnT: 0, burnDps: 0, frost: 0, dead: false, flash: 0, bubble: 0,
      bob: this.rng.next() * 6, smokeT: this.rng.next() * 0.3,
    });
  }

  update(dt: number): void {
    if (this.over) return;
    this.clock += dt;
    this.bubbleCd = Math.max(0, this.bubbleCd - dt);

    if (this.phase === 'build' && this.countdown > 0) {
      this.countdown -= dt;
      if (this.countdown <= 0) { this.countdown = 0; this.startWave(); }
    }
    if (this.phase === 'wave') {
      if (this.queue.length) {
        this.spawnT -= dt;
        if (this.spawnT <= 0) { this.spawn(this.queue.shift()!); this.spawnT = this.gap; }
      } else if (!this.enemies.length) {
        // Level ends on the last kill; otherwise the next build phase starts.
        this.phase = 'build';
        const bonus = RULES.waveBonusBase + this.wave * RULES.waveBonusPerWave;
        this.gold += bonus;
        this.addFloat(COLS / 2, ROWS / 2, '+' + bonus + ' wave bonus', '#ffd27a', 1.6, true);
        if (this.wave >= RULES.wavesPerLevel) this.endGame(true);
        else this.countdown = RULES.autoStart;
        this.onChange();
      }
    }

    applyAuras(this.towers);

    for (const e of this.enemies) {
      e.slow = Math.max(0, e.slow - dt); e.mist = Math.max(0, e.mist - dt); e.frost = Math.max(0, e.frost - dt);
      e.flash = Math.max(0, e.flash - dt); e.bubble = Math.max(0, e.bubble - dt);
      if (e.burnT > 0) {
        e.burnT -= dt; e.hp -= e.burnDps * dt;
        if (e.hp <= 0 && !e.dead) {
          e.dead = true;
          if (e.rw) { this.gold += e.rw; this.coins.push({ x: e.x, y: e.y, vx: 0, vy: -1, t: 0.7, life: 0.8 }); }
          continue;
        }
      }
      if (!e.cute) {
        e.smokeT -= dt;
        if (e.smokeT <= 0) {
          this.smoke.push({ x: e.x + (this.rng.next() - 0.5) * 0.2, y: e.y + (this.rng.next() - 0.5) * 0.2, t: 0.7, life: 0.7, r: e.size * 0.5 });
          e.smokeT = 0.25;
        }
      }
      if (e.stun > 0) { e.stun -= dt; continue; }
      const wps = this.map.lanes[e.lane].wp;
      let rem = e.sp * Math.min(e.slow > 0 ? e.slowAmt : 1, e.mist > 0 ? RULES.mistFactor : 1) * dt;
      while (rem > 0 && e.wp < wps.length) {
        const [tx, ty] = wps[e.wp], dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy);
        if (d <= rem) { e.x = tx; e.y = ty; rem -= d; e.dist += d; e.wp++; }
        else { e.x += (dx / d) * rem; e.y += (dy / d) * rem; e.dist += rem; rem = 0; }
      }
      if (e.wp >= wps.length && !e.dead) {
        e.dead = true;
        const ex = this.map.exits[e.lane];
        if (e.homeGold) {
          this.gold += e.homeGold;
          this.addFloat(ex[0] + 0.5, ex[1] + 0.5, '+' + e.homeGold + ' went home ♥', '#ffb6c9', 1.5, true);
        } else if (!e.noLeak) {
          const lost = e.jars || 1;
          this.jars -= lost;
          this.addFloat(ex[0] + 0.5, ex[1] + 0.5, '-' + lost + ' jar', '#ff8c9a', 1.2, true);
          if (this.jars <= 0) { this.jars = 0; this.endGame(false); }
        }
      }
    }
    this.enemies = this.enemies.filter((e) => !e.dead);

    for (const t of this.towers) {
      t.squash = Math.max(0, t.squash - dt * 3);
      const b = TOWERS[t.type], st = stats(t);
      const cx = t.x + 0.5, cy = t.y + 0.5;
      if (b.gen) {
        // Sugar Mill produces only while a wave runs.
        if (this.phase === 'wave') {
          t.cd -= dt;
          if (t.cd <= 0) {
            t.cd = st.gen; this.gold += st.genAmt; t.squash = 0.6;
            this.coins.push({ x: cx, y: cy - 0.3, vx: 0, vy: -1, t: 0.6, life: 0.8 });
          }
        }
        continue;
      }
      if (st.mist) {
        for (const e of this.enemies)
          if (!e.bubble && canTarget(t, e) && Math.hypot(e.x - cx, e.y - cy) <= st.range) e.mist = RULES.mistLinger;
        t.squash = 0.2 * (0.5 + 0.5 * Math.sin(this.clock * 4));
        continue;
      }
      t.cd -= dt;
      if (t.cd > 0) continue;
      if (b.pulse) {
        const hits = this.enemies.filter((e) => !e.bubble && canTarget(t, e) && Math.hypot(e.x - cx, e.y - cy) <= st.range);
        if (hits.length) {
          t.cd = 1 / st.rate; t.squash = 0.8;
          for (const e of hits) {
            this.hit(e, st.dmg, t, { splash: true });
            if (!e.dead) e.stun = Math.max(e.stun, e.boss ? st.stun * RULES.bossStunMul : st.stun);
          }
          this.floats.push({ x: cx, y: cy, ring: true, r: st.range, t: 0.35, life: 0.35, color: b.color });
        }
        continue;
      }
      let best: EnemyInst | null = null;
      for (const e of this.enemies)
        if (!e.bubble && canTarget(t, e) && Math.hypot(e.x - cx, e.y - cy) <= st.range && (!best || e.dist > best.dist)) best = e;
      if (best) {
        t.cd = 1 / st.rate; t.angle = Math.atan2(best.y - cy, best.x - cx); t.squash = 0.5;
        this.proj.push({ x: cx, y: cy, tgt: best, sp: b.proj!, t });
      }
    }

    for (const p of this.proj) {
      const e = p.tgt, sp = stats(p.t);
      if (e.dead && !sp.splash) { p.done = true; continue; }
      const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy), step = p.sp * dt;
      if (d <= step || d < 0.1) { p.done = true; this.impact(p, sp); }
      else { p.x += (dx / d) * step; p.y += (dy / d) * step; }
    }
    this.proj = this.proj.filter((p) => !p.done);

    for (const f of this.floats) f.t -= dt;
    this.floats = this.floats.filter((f) => f.t > 0);
    for (const c of this.coins) c.t -= dt;
    this.coins = this.coins.filter((c) => c.t > 0);
    for (const s of this.smoke) s.t -= dt;
    this.smoke = this.smoke.filter((s) => s.t > 0);
  }

  private impact(p: Proj, sp: Stats): void {
    const t = p.t, b = TOWERS[t.type];
    if (sp.splash) {
      for (const e of this.enemies)
        if (!e.dead && !e.bubble && canTarget(t, e) && Math.hypot(e.x - p.x, e.y - p.y) <= sp.splash)
          this.hit(e, sp.dmg, t, { splash: true, burn: sp.burn });
      this.floats.push({ x: p.x, y: p.y, ring: true, r: sp.splash, t: 0.3, life: 0.3, color: b.color });
    } else {
      const prim = p.tgt;
      if (prim.dead) return;
      const o: HitOpts = { crit: sp.crit, burn: sp.burn, frost: sp.frost, slow: b.slow };
      this.hit(prim, sp.dmg, t, o);
      if (sp.multi > 1) {
        let n = 1;
        const rad = RULES.multiRadius[sp.multi];
        for (const e of this.enemies) {
          if (n >= sp.multi) break;
          if (e !== prim && !e.dead && !e.bubble && canTarget(t, e) && Math.hypot(e.x - prim.x, e.y - prim.y) <= rad) {
            this.hit(e, sp.dmg, t, o);
            n++;
          }
        }
      }
    }
  }

  private hit(e: EnemyInst, dmg: number, tower: TowerInst, o: HitOpts): void {
    if (e.bubble > 0) return;
    const el = TOWERS[tower.type].el;
    if (e.trait?.kind === 'evasive' && !o.splash && this.rng.next() < RULES.evasiveDodge) {
      this.addFloat(e.x, e.y - 0.4, 'miss', '#8d8a99', 0.5);
      return;
    }
    let d = dmg * totalMult(el, e.el, e.trait);
    const isCrit = !!o.crit && this.rng.next() < o.crit;
    if (isCrit) d *= RULES.critMul;
    if (e.frost > 0 && e.slow > 0) d *= RULES.frostbiteMul;
    e.hp -= d; e.flash = 0.08;
    if (o.slow) { e.slow = o.slow; if (o.frost) e.frost = o.slow; }
    if (o.burn) { e.burnT = RULES.burnDuration; e.burnDps = (d * o.burn) / RULES.burnDuration; }
    const base = elMult(el, e.el);
    this.addFloat(
      e.x + (this.rng.next() - 0.5) * 0.3, e.y - 0.4,
      (isCrit ? '!' : '') + (base > 1 ? '▲' : base < 1 ? '▼' : '') + Math.round(d),
      isCrit ? '#ffd27a' : base > 1 ? '#7fd68a' : base < 1 ? '#8d8a99' : '#f3eee4', 0.7, isCrit,
    );
    if (e.hp <= 0 && !e.dead) {
      e.dead = true;
      if (e.rw) {
        this.gold += e.rw;
        const n = e.cute ? 8 : Math.min(5, 2 + Math.floor(e.rw / 5));
        for (let i = 0; i < n; i++)
          this.coins.push({ x: e.x, y: e.y, vx: (this.rng.next() - 0.5) * 2, vy: -1 - this.rng.next(), t: 0.6 + this.rng.next() * 0.2, life: 0.8 });
        for (const t of this.towers) {
          const tip = stats(t).tip;
          if (tip && Math.hypot(e.x - t.x - 0.5, e.y - t.y - 0.5) <= RULES.tipRadius) {
            this.gold += tip;
            this.addFloat(t.x + 0.5, t.y, '+' + tip, '#f6c86a', 0.6);
          }
        }
      }
      if (e.homeGold) this.addFloat(e.x, e.y - 0.6, 'oh no…', '#ffb6c9', 1.2, true);
    }
  }

  private endGame(won: boolean): void {
    this.over = true;
    this.won = won;
    this.stars = won ? (this.jars >= RULES.stars.three ? 3 : this.jars >= RULES.stars.two ? 2 : 1) : 0;
    this.onChange();
  }

  /** Star Candy a first clear would pay (meta arrives in phase 3). */
  get starCandy(): number {
    return RULES.starCandy.base + RULES.starCandy.perStar * this.stars;
  }
}
