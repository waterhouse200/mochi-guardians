// Guardians simulation. No DOM, no canvas: the UI reads this state and calls its actions.
import { dist, powi } from '../core/dmath';
import { elMult, totalMult } from '../core/elements';
import { TIER_RESIST, type Resist } from '../data/elements';
import { makeRng, type Rng } from '../core/rng';
import { CHALLENGE, type PerkDef } from '../data/challenge';
import type { Element } from '../data/elements';
import { ENEMIES, type Enemy, type EnemyId } from '../data/enemies';
import { HEROES, type HeroId } from '../data/heroes';
import { MAPS, type MapId } from '../data/maps';
import { RULES, type Tier } from '../data/rules';
import { LOADOUT, TOWERS, type TowerId } from '../data/towers';
import { loadMap, type LoadedMap } from './map';
import { applyAuras, branchOf, canTarget, stats, towerEl, upCost, type BranchKey, type Stats, type TowerInst, type Owner } from './towers';
import type { WaveDef } from '../data/waves';
import { challengeHp, challengeWave, forgeCost, lateHpMul, rollPerks } from './challenge';
import { stageHp, stageKillMul, stageMapDef, stageStartSugar, stageWave } from './stages';
import { STAGES, THEMES, stageInfo, type Theme } from '../data/stages';
import { buildQueue, heavyLane, soloWave, type QueueItem } from './waves';

export interface EnemyInst extends Enemy {
  type: EnemyId;
  /** Co-op after wave 100: half as much from slows and mist ('cold') or from stuns, roots and knock-back ('stun'). */
  res?: 'cold' | 'stun';
  /** Co-op: owner of the last guardian that hit it; that player gets its kill Sugar. */
  by?: Owner;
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
  /** Seconds left before it can be stunned again. */
  stunImm: number;
  mist: number;
  burnT: number;
  burnDps: number;
  frost: number;
  dead: boolean;
  flash: number;
  bubble: number;
  bob: number;
  smokeT: number;
  poisT: number;
  poisDps: number;
  /** One countdown per ability. */
  timers: number[];
  /** Submerge steps already used. */
  dives: number;
  swarmed: boolean;
  /** Damage the shield still soaks. While `shieldEl` is set, hits of that element do nothing. */
  shield: number;
  shieldEl?: Element;
  /** Hits still blocked by a Toad's shield (each blocked hit does nothing). */
  block: number;
}

export interface HeroInst { id: HeroId; x: number; y: number; cd: number; ability: number; squash: number }
/** `t` is missing on the hero's shots. */
export interface Proj { x: number; y: number; tgt: EnemyInst; sp: number; t?: TowerInst; done?: boolean }
export interface Float { x: number; y: number; text?: string; color: string; t: number; life: number; big?: boolean; crit?: boolean; ring?: boolean; r?: number; box?: number }
/** A Meteor shower: fire drops on a square for a few seconds. `n` counts drops landed. */
export interface Rain { x: number; y: number; half: number; t: number; life: number; n: number; drops: number; dmg: number; el: Element; burn: number }
export interface Coin { x: number; y: number; vx: number; vy: number; t: number; life: number }
export interface Smoke { x: number; y: number; t: number; life: number; r: number }
/** Poison puddle left on the lane where a poison hit lands (looks only). */
export interface Pool { x: number; y: number; t: number; life: number }
export type Sel = { tower: TowerInst } | { x: number; y: number; clear?: boolean } | null;

export type Mode = 'solo' | 'challenge';

/** Permanent bonuses brought in from the menu. */
export interface MetaBonus {
  /** Base damage rank (0..10). */
  rank: number;
  /** Rank the hero uses, when it differs from `rank`. */
  heroRank?: number;
  /** Per-character bonus (0.02 = +2%). */
  char: Partial<Record<TowerId, number>>;
  /** Look worn by each mochi (drawing only). */
  skin?: Partial<Record<TowerId, number>>;
}

/** Run-only bonuses from perks. All additive. */
export interface Mods {
  dmg: number;
  rate: number;
  range: number;
  reward: number;
  air: number;
  ground: number;
  stun: number;
  enemySpeed: number;
  el: Record<Element, number>;
}

const freshMods = (): Mods => ({
  dmg: 0, rate: 0, range: 0, reward: 0, air: 0, ground: 0, stun: 0, enemySpeed: 0,
  el: { earth: 0, water: 0, fire: 0, wood: 0, neutral: 0 },
});

interface HitOpts { splash?: boolean; crit?: number; burn?: number; frost?: boolean; slow?: number; root?: number; poison?: number; knock?: number }

const slowProof = (e: EnemyInst) => e.trait?.kind === 'rooted';
/** Co-op after wave 100: how much of a slow, stun, root or knock-back this enemy still takes. */
const resCut = (e: EnemyInst, kind: 'cold' | 'stun') => (e.res === kind ? RULES.coop.resist.cut : 1);

export class Game {
  mapKey: MapId;
  map!: LoadedMap;
  mode: Mode;
  meta: MetaBonus;
  /** Online co-op: Player 2's own upgrades. Their guardians use these; everything else uses `meta`. */
  meta2: MetaBonus | null = null;
  level = 1;
  /** Journey stage (1..100). Solo only; picks the waves, the world's look and the extra HP. */
  stage = 1;
  tier: Tier = 'easy';
  /** Player option: send the next wave almost at once instead of after the 20 s build time. */
  noWait = false;
  mods: Mods = freshMods();
  /** Sugar Forge level (Challenge only). */
  /** Forge level per player; solo uses the first. */
  forgeLvls: [number, number] = [0, 0];
  get forgeLvl(): number { return this.forgeLvls[0]; }
  /** Perk choices waiting for the player; the next wave cannot start until one is picked. */
  pendingPerks: PerkDef[] | null = null;
  perksTaken: PerkDef[] = [];
  kills = 0;
  /** Guardian types built at any point in this run. */
  used = new Set<TowerId>();
  /** Screen-shake timer for the renderer. */
  shake = 0;

  /** Sugar. In co-op this is player 1's purse and `gold2` is player 2's. */
  gold = 0;
  /** Start Sugar multiplier for this run (Double Sugar start). Solo stages only. */
  startMul = 1;
  gold2 = 0;
  /** Guardians offered in the build bar for this run. */
  loadout: TowerId[] = LOADOUT;
  /** The hero, standing by the jars. Null in runs without one. */
  hero: HeroInst | null = null;
  private heroId: HeroId | null;
  /** The next board tap drops the hero's ability there. */
  aiming = false;
  /** Two players on one device, each with their own purse and half of the cast. */
  coop = false;
  /** Online: a second player helps on a journey stage. Stage rules and map; no sides, each player owns what they build. */
  help = false;
  /** Online co-op: which player this phone is, for drawing only (your side bright, your partner's dim). Never changes the game. */
  viewer: 0 | 1 | null = null;
  private oddTo: 0 | 1 = 0;
  jars: number = RULES.jars;
  wave = 0;
  phase: 'build' | 'wave' = 'build';
  /** Seconds until auto-start; -1 before wave 1 (no timer until the player starts). */
  countdown = -1;
  enemies: EnemyInst[] = [];
  towers: TowerInst[] = [];
  proj: Proj[] = [];
  floats: Float[] = [];
  rains: Rain[] = [];
  coins: Coin[] = [];
  smoke: Smoke[] = [];
  pools: Pool[] = [];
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
  /** The player quit from the menu (no revive offer). */
  gaveUp = false;
  stars = 0;
  bubbleCd = 0;
  heavy = 0;
  clock = 0;

  rng: Rng;
  onToast: (msg: string) => void = () => {};
  /** Sound cues for the screen only (a hit lands, an enemy is defeated). Must not change the game. */
  onSfx: (kind: 'hit' | 'kill', el?: Element) => void = () => {};
  /** Called when the panel / preview need a full re-render. */
  onChange: () => void = () => {};

  constructor(mapKey: MapId = 'meadow', seed: number = Date.now(), opts: { mode?: Mode; meta?: MetaBonus; coop?: boolean; hero?: HeroId | null } = {}) {
    this.coop = opts.coop ?? false;
    this.heroId = opts.hero ?? null;
    this.mapKey = mapKey;
    this.mode = opts.mode ?? 'solo';
    this.meta = opts.meta ?? { rank: 0, char: {} };
    this.rng = makeRng(seed);
    this.reset(mapKey);
  }

  reset(mapKey: MapId = this.mapKey): void {
    this.mapKey = mapKey;
    // Journey stages (solo, or a helper on someone's stage) get their own random rocks and trees for the difficulty.
    this.map = loadMap(this.mode === 'solo' && (!this.coop || this.help) ? stageMapDef(MAPS[mapKey], this.stage, this.tier) : MAPS[mapKey]);
    this.addBlocks();
    this.gold = this.map.def.gold; this.gold2 = 0; this.oddTo = 0;
    if (this.mode === 'solo' && !this.coop) this.gold = Math.round(stageStartSugar(this.stage, this.tier) * this.startMul);
    if (this.coop) this.gold = this.gold2 = Math.round((this.help ? stageStartSugar(this.stage, this.tier) : this.map.def.gold) * RULES.coop.startShare);
    this.jars = RULES.jars;
    this.wave = 0; this.phase = 'build'; this.countdown = -1;
    this.enemies = []; this.towers = []; this.proj = []; this.floats = []; this.rains = []; this.coins = []; this.smoke = []; this.pools = []; this.queue = [];
    this.spawned = {};
    this.spawnT = 0; this.hpMul = 1; this.gap = 0.8; this.sel = null; this.speed = 1;
    this.over = false; this.won = false; this.gaveUp = false; this.stars = 0; this.bubbleCd = 0; this.heavy = 0;
    this.mods = freshMods(); this.forgeLvls = [0, 0]; this.pendingPerks = null; this.perksTaken = [];
    this.kills = 0; this.used = new Set(); this.shake = 0;
    const ex = this.map.exits[0];
    this.hero = this.heroId ? { id: this.heroId, x: ex[0] + 0.5, y: ex[1] + 0.1, cd: 0, ability: 0, squash: 0 } : null;
    this.aiming = false;
    this.onChange();
  }

  /**
   * Hard and Hell: RULES.extraBlocks random stones or trees on build squares next to a lane, new every run.
   * Co-op gets that many on each player's side. Uses the game's seeded random numbers, so both phones agree.
   */
  private addBlocks(): void {
    const n = RULES.extraBlocks[this.tier];
    if (!n) return;
    const m = this.map, zones: (0 | 1 | 2)[] = this.coop ? [0, 1] : [0];
    const nearLane = (x: number, y: number) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (m.isPath(x + dx, y + dy)) return true; return false; };
    for (const z of zones) {
      const spots: [number, number][] = [];
      for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++)
        if (m.buildable(x, y) && nearLane(x, y) && (!this.coop || this.zone(x, y) === z)) spots.push([x, y]);
      for (const [x, y] of this.rng.shuffle(spots).slice(0, n)) m.block(x, y, this.rng.next() < 0.5 ? 'rock' : 'tree');
    }
  }

  /** Online co-op (not stage help) has no last wave: it runs until the jars are gone. */
  get endless(): boolean {
    return this.coop && !this.help && this.mode === 'solo';
  }

  get maxWaves(): number {
    return this.endless ? Infinity : this.mode === 'challenge' ? CHALLENGE.waves : RULES.wavesPerLevel;
  }

  /** Waves fully cleared so far. */
  get cleared(): number {
    return this.phase === 'wave' ? this.wave - 1 : this.wave;
  }

  waveDef(n: number): WaveDef {
    // Endless co-op: the ten level waves first, then the Challenge wave list (bosses every 10, air raids, bounties).
    return this.mode === 'challenge' ? challengeWave(n, this.coop ? 'easy' : this.tier) : this.endless ? (n <= RULES.wavesPerLevel ? soloWave(n) : challengeWave(n, this.tier)) : stageWave(this.stage, n);
  }

  /** Tower stats with every bonus applied: aura, meta rank, character stars, perks, forge. */
  statsOf(t: TowerInst): Stats {
    const mt = t.owner === 1 && this.meta2 ? this.meta2 : this.meta;
    const s = stats(t), el = towerEl(t), cb = mt.char[t.type] ?? 0, m = this.mods;
    const f = (1 + RULES.rankDmg * mt.rank) * (1 + cb) * (1 + m.dmg + m.el[el]) * (1 + this.forgeBonus(t.owner === 1 ? 1 : 0)) * this.powerMul(t.type);
    s.dmg *= f; s.poison *= f;
    s.rate *= 1 + m.rate;
    s.range += m.range;
    s.stun *= 1 + m.stun; s.root *= 1 + m.stun;
    return s;
  }

  purse(p: 0 | 1): number {
    return p === 1 && this.coop ? this.gold2 : this.gold;
  }

  /** The world the board is drawn in. */
  get theme(): Theme {
    return this.mode === 'solo' && (!this.coop || this.help) ? stageInfo(this.stage).theme : THEMES[0];
  }

  /** Co-op: whose ground a tile is. Player 1 has the left (or top), Player 2 the right (or bottom); the centre and the merged stretch are shared. */
  zone(x: number, y: number): Owner {
    if (!this.coop) return 0;
    const z = this.map.def.coop;
    if (!z) return 2;
    if (z.split === 'rows') return z.sharedRows.includes(y) ? 2 : y < this.map.rows / 2 ? 0 : 1;
    if (z.sharedCols.includes(x) || y >= z.sharedFromRow) return 2;
    return x < this.map.cols / 2 ? 0 : 1;
  }

  /** Shared guardians are paid half each. */
  canPay(o: Owner, c: number): boolean {
    if (!this.coop) return this.gold >= c;
    if (o === 2) return this.gold >= c - Math.floor(c / 2) && this.gold2 >= Math.floor(c / 2);
    return this.purse(o) >= c;
  }

  private pay(o: Owner, c: number): boolean {
    if (!this.canPay(o, c)) return false;
    if (!this.coop || o === 0) this.gold -= c;
    else if (o === 1) this.gold2 -= c;
    else { this.gold -= c - Math.floor(c / 2); this.gold2 -= Math.floor(c / 2); }
    return true;
  }

  private earnTo(o: Owner, n: number): void {
    if (!this.coop || o === 0) this.gold += n;
    else if (o === 1) this.gold2 += n;
    else this.earn(n);
  }

  /** Shared income (wave bonus, perks, shared guardians). Co-op splits it evenly; an odd Sugar alternates. */
  private earn(n: number): void {
    if (!this.coop) { this.gold += n; return; }
    const half = Math.floor(n / 2);
    this.gold += half; this.gold2 += half;
    if (n % 2) { if (this.oddTo) this.gold2++; else this.gold++; this.oddTo = this.oddTo ? 0 : 1; }
  }

  /** Co-op: Sugar from an enemy goes to the player whose lane it came down. */
  private earnLane(lane: number, n: number): void {
    if (this.coop && !this.help && this.map.lanes.length === 2) this.earnTo(lane as 0 | 1, n);
    else this.earn(n);
  }

  /** Co-op: kill Sugar goes to the player whose guardian landed the last hit (shared guardians split it); no hit known, the lane's player. */
  private earnKill(e: EnemyInst, n: number): void {
    if (this.coop && !this.help && this.map.lanes.length === 2 && e.by !== undefined) this.earnTo(e.by, n);
    else this.earnLane(e.lane, n);
  }

  /** Every mode has a Forge. In co-op each player has their own. */
  get hasForge(): boolean {
    return true;
  }

  private get forgeDef(): { prices: readonly number[] } {
    return this.endless ? RULES.coop.forge : this.mode === 'challenge' ? CHALLENGE.forge : STAGES.forge;
  }

  /** Total damage bonus by Forge level. */
  private get forgeLadder(): readonly number[] {
    return this.endless ? RULES.coop.forge.bonus : RULES.forge.bonus;
  }

  /** Total damage bonus this player's Forge gives their guardians. */
  forgeBonus(o: 0 | 1 = 0): number {
    const n = this.forgeLvls[this.coop ? o : 0];
    return n ? this.forgeLadder[n - 1] : 0;
  }

  /** What the bonus would be after this player's next Forge level. */
  forgeNext(o: 0 | 1 = 0): number {
    return this.forgeLadder[Math.min(this.forgeLvls[o], this.forgeLadder.length - 1)];
  }

  forgeMaxedFor(o: 0 | 1 = 0): boolean {
    return this.forgeLvls[o] >= Math.min(this.forgeDef.prices.length, this.forgeLadder.length);
  }

  forgeCostFor(o: 0 | 1 = 0): number {
    return forgeCost(this.forgeLvls[o], this.forgeDef.prices);
  }

  canForgeFor(o: 0 | 1 = 0): boolean {
    return this.hasForge && !this.over && !this.forgeMaxedFor(o) && this.canPay(o, this.forgeCostFor(o));
  }

  get forgeMaxed(): boolean { return this.forgeMaxedFor(0); }
  get forgeCost(): number { return this.forgeCostFor(0); }
  get canForge(): boolean { return this.canForgeFor(0); }

  /** Sugar to clear the tree or rock on this tile, or 0 if it cannot be cleared. Solo only. */
  clearCost(x: number, y: number): number {
    return !this.coop && this.map.clearable(x, y) ? (this.mode === 'challenge' ? CHALLENGE.clearCost : STAGES.clearCost) : 0;
  }

  /** Clear a rock or tree. In co-op the player `o` pays from their own Sugar. */
  clearTile(x: number, y: number, o: 0 | 1 = 0): boolean {
    const c = this.clearCost(x, y);
    if (!c || this.over || !this.pay(o, c)) return false;
    this.map.clear(x, y);
    this.sel = { x, y };
    this.addFloat(x + 0.5, y + 0.3, 'cleared', '#ffd27a', 1, true);
    this.onChange();
    return true;
  }

  /** Sugar Forge: the late-game Sugar sink. More damage for this player's guardians, for this run. */
  forge(o: 0 | 1 = 0): boolean {
    if (!this.coop) o = 0;
    if (!this.canForgeFor(o) || !this.pay(o, this.forgeCostFor(o))) return false;
    this.forgeLvls[o]++;
    this.addFloat(this.map.cols / 2, this.map.rows / 2, (this.coop ? `P${o + 1} ` : '') + 'Forge +' + Math.round(this.forgeBonus(o) * 100) + '% damage', '#ffd27a', 1.2, true);
    this.onChange();
    return true;
  }

  pickPerk(i: number): void {
    const p = this.pendingPerks?.[i];
    if (!p) return;
    const m = p.mod;
    this.mods.dmg += m.dmg ?? 0; this.mods.rate += m.rate ?? 0; this.mods.range += m.range ?? 0;
    this.mods.reward += m.reward ?? 0; this.mods.air += m.air ?? 0; this.mods.ground += m.ground ?? 0;
    this.mods.stun += m.stun ?? 0; this.mods.enemySpeed += m.enemySpeed ?? 0;
    if (m.el) this.mods.el[m.el.el] += m.el.v;
    if (m.jars) this.jars = Math.min(RULES.jars, this.jars + m.jars);
    if (m.sugar) this.earn(m.sugar);
    this.perksTaken.push(p);
    this.pendingPerks = null;
    this.countdown = this.noWait ? RULES.noWaitStart : RULES.autoStart;
    this.addFloat(this.map.cols / 2, this.map.rows / 2, p.name + '!', '#ffd27a', 1.4, true);
    this.onChange();
  }

  // ---------- actions ----------

  startWave(): void {
    if (this.phase !== 'build' || this.over || this.pendingPerks || this.wave >= this.maxWaves) return;
    this.countdown = -1;
    this.wave++;
    this.queue = buildQueue(this.waveDef(this.wave), this.wave, this.map.lanes.length, this.rng, this.coop && !this.help);
    this.heavy = heavyLane(this.wave, this.map.lanes.length);
    this.spawned = {}; this.bossN = [];
    this.gap = Math.max(RULES.spawnGap.min, RULES.spawnGap.base - this.wave * RULES.spawnGap.perWave);
    this.hpMul = this.mode === 'challenge'
      ? challengeHp(this.wave) * (this.coop ? 1 : CHALLENGE.tier[this.tier].hp * lateHpMul(this.tier, this.wave)) // solo Challenge can be played on Hard or Hell
      : this.endless ? challengeHp(this.wave) * CHALLENGE.tier[this.tier].hp * lateHpMul(this.tier, this.wave) // online co-op follows the 200-wave curve
      : powi(RULES.hpPerWave, this.wave - 1) * powi(RULES.hpPerLevel, this.level - 1) * (this.coop && !this.help ? RULES.tierHp[this.tier] : STAGES.tierHp[this.tier] * stageHp(this.stage));
    this.spawnT = 0;
    this.phase = 'wave';
    this.onChange();
  }

  /**
   * Mochi cost more and hit harder (CHALLENGE.costMul / dmgMul / priceAdj). Was 200 waves and online co-op only;
   * owner 2026-12-19: stages use the same prices (and the power that goes with them).
   */
  private get hard200(): boolean {
    return true;
  }

  private costMul(type: TowerId): number {
    if (!this.hard200) return 1;
    const set = CHALLENGE.priceSet[type];
    if (set) return set;
    return (CHALLENGE.costMulEl[TOWERS[type].el] ?? CHALLENGE.costMul) * (CHALLENGE.priceAdj[type] ?? 1);
  }

  private powerMul(type: TowerId): number {
    return this.hard200 ? CHALLENGE.dmgMulEl[TOWERS[type].el] ?? CHALLENGE.dmgMul : 1;
  }

  /** Sugar to place a mochi of this type in this game. */
  buildCost(type: TowerId): number {
    const m = this.costMul(type), c = TOWERS[type].cost;
    return m === 1 ? c : Math.round((c * m) / 5) * 5;
  }

  /** Sugar for this mochi's next upgrade in this game (0 at max). */
  upCostOf(t: TowerInst): number {
    const m = this.costMul(t.type), c = upCost(t);
    return m === 1 || !c ? c : Math.round((c * m) / 5) * 5;
  }

  towerAt(x: number, y: number): TowerInst | undefined {
    return this.towers.find((t) => t.x === x && t.y === y);
  }

  /** `by` is who builds; it only matters when helping on a stage, where there are no sides. */
  build(x: number, y: number, type: TowerId, by: 0 | 1 = 0): TowerInst | null {
    const cost = this.buildCost(type), player = this.help ? by : this.zone(x, y);
    if (this.over || !this.map.buildable(x, y) || this.towerAt(x, y) || !this.pay(player, cost)) return null;
    const t: TowerInst = { type, x, y, lvl: 0, branch: null, cd: 0, spent: cost, angle: 0, squash: 0, buff: null, owner: player };
    this.towers.push(t);
    this.used.add(type);
    this.sel = { tower: t };
    this.addFloat(x + 0.5, y, 'placed!', '#f3eee4', 0.6);
    this.onChange();
    return t;
  }

  /** Lv1→2, and Lv3→4→5 after the split. Lv2→3 goes through chooseBranch. */
  upgrade(t: TowerInst): boolean {
    if (t.lvl === 1 || t.lvl >= RULES.maxLvl) return false;
    const c = this.upCostOf(t);
    if (!this.pay(t.owner, c)) return false;
    t.spent += c; t.lvl++;
    this.addFloat(t.x + 0.5, t.y, 'Lv' + (t.lvl + 1) + ' ✨', '#ffd27a', 0.8);
    this.onChange();
    return true;
  }

  chooseBranch(t: TowerInst, branch: BranchKey): boolean {
    if (t.lvl !== 1 || !TOWERS[t.type].branches['abc'.indexOf(branch)]) return false;
    const c = this.upCostOf(t);
    if (!this.pay(t.owner, c)) return false;
    t.spent += c; t.lvl = 2; t.branch = branch;
    this.addFloat(t.x + 0.5, t.y, branchOf(t)!.name + ' ✨', '#ffd27a', 0.8);
    this.onChange();
    return true;
  }

  /** Sell refunds 100% of everything spent on the guardian. */
  sell(t: TowerInst): void {
    if (!this.towers.includes(t)) return;
    this.earnTo(t.owner, Math.round(t.spent * RULES.sellRefund));
    this.towers = this.towers.filter((x) => x !== t);
    this.sel = null;
    this.onChange();
  }

  /** Tap on the board at tile coords (fractional). */
  tap(px: number, py: number): void {
    const x = Math.floor(px), y = Math.floor(py);
    if (this.aiming) {
      if (x >= 0 && y >= 0 && x < this.map.cols && y < this.map.rows) this.meteor(px, py);
      this.aiming = false;
      this.onChange();
      return;
    }
    const puff = this.enemies.find((e) => e.homeGold && !e.dead && dist(e.x - px, e.y - py) < RULES.puff.tapRadius);
    if (puff) {
      if (this.bubbleCd <= 0) {
        puff.bubble = RULES.puff.shield; this.bubbleCd = RULES.puff.cooldown;
        this.addFloat(puff.x, puff.y - 0.6, 'safe ♥', '#b4e6ff', 0.8);
      } else this.onToast('Shield recharging (' + Math.ceil(this.bubbleCd) + 's)');
      return;
    }
    if (x < 0 || y < 0 || x >= this.map.cols || y >= this.map.rows) return;
    const t = this.towerAt(x, y);
    if (t) this.sel = { tower: t };
    else if (this.map.buildable(x, y)) this.sel = { x, y };
    else {
      const k = this.map.tileKind(x, y);
      // A tree or rock can be cleared for Sugar when playing alone; selecting it offers that.
      this.sel = this.clearCost(x, y) ? { x, y, clear: true } : null;
      if (!this.sel) { if (k === 'tree') this.onToast('A tree is in the way'); else if (k === 'rock') this.onToast('Solid rock — no pad here'); }
    }
    this.onChange();
  }

  // ---------- simulation ----------

  private addFloat(x: number, y: number, text: string, color: string, life: number, big?: boolean, crit?: boolean): void {
    this.floats.push({ x, y, text, color, t: life, life, big, crit });
  }

  /** Bosses spawned in each lane this wave. */
  private bossN: number[] = [];

  private spawn(q: QueueItem): void {
    const M = STAGES.miniBoss;
    // A boss in the mini-boss wave of a journey stage is the mini boss: smaller, weaker, no abilities, big Sugar.
    const mini = !!ENEMIES[q.type].boss && this.mode === 'solo' && !(this.coop && !this.help) && this.wave === M.at && this.stage >= M.from;
    const b = mini ? { ...ENEMIES[q.type], name: 'Mini ' + ENEMIES[q.type].name, hp: ENEMIES[q.type].hp * M.hp, rw: M.sugar, size: ENEMIES[q.type].size * M.size, abilities: undefined } : ENEMIES[q.type];
    const hp = Math.round(b.hp * this.hpMul * this.tierHpFix(q.type) * (this.mode === 'challenge' || this.endless ? CHALLENGE.hpAdj[q.type] ?? 1 : 1));
    const rw = Math.round(b.rw * powi(RULES.rewardPerLevel, this.level - 1) * (this.mode === 'solo' ? stageKillMul(this.stage) : 1));
    const wps = this.map.lanes[q.lane].wp;
    this.spawned[q.type] = (this.spawned[q.type] || 0) + 1;
    this.enemies.push({
      ...b, type: q.type, lane: q.lane, hp, maxHp: hp, rw, x: wps[0][0], y: wps[0][1], wp: 1, dist: 0,
      slow: 0, slowAmt: RULES.slowFactor, stun: 0, stunImm: 0, mist: 0, burnT: 0, burnDps: 0, frost: 0, dead: false, flash: 0, bubble: 0,
      bob: this.rng.next() * 6, smokeT: this.rng.next() * 0.3,
      shield: b.trait?.kind === 'shielded' ? hp * RULES.shieldedFrac : 0, shieldEl: b.trait?.kind === 'shielded' ? b.trait.el : undefined,
      poisT: 0, poisDps: 0, dives: 0, swarmed: false, block: 0,
      // A timed ability is first used at half its interval.
      timers: (b.abilities ?? []).map((a) => ('every' in a ? a.every / 2 : 0)),
    });
    const R = RULES.coop.resist;
    if (this.endless && this.wave > R.from && this.rng.next() < (this.wave - R.from) / (R.fullAt - R.from))
      this.enemies[this.enemies.length - 1].res = this.rng.next() < 0.5 ? 'cold' : 'stun';
    if (b.boss) {
      this.shake = 0.6;
      // 200 waves / online co-op: from wave 50 several bosses come at once; only the first one in a lane costs its full jars.
      const n = (this.bossN[q.lane] = (this.bossN[q.lane] ?? 0) + 1);
      if (n > 1 && (this.mode === 'challenge' || this.endless)) this.enemies[this.enemies.length - 1].jars = CHALLENGE.extraBossJars;
    }
    if (mini) this.addFloat(wps[0][0], wps[0][1], 'Mini boss! Big Sugar', '#ffd27a', 1.6, true);
  }

  /** 200 waves / online co-op on Hard or Hell: some enemies (CHALLENGE.tierHp) swap the tier's HP × for their own. */
  private tierHpFix(type: EnemyId): number {
    if (this.mode !== 'challenge' && !this.endless) return 1;
    if (this.mode === 'challenge' && this.coop) return 1;
    const boss = this.waveDef(this.wave).find(([id]) => ENEMIES[id].boss && CHALLENGE.tierHp[id]?.[this.tier] !== undefined)?.[0];
    const own = CHALLENGE.tierHp[boss ?? type]?.[this.tier];
    return own === undefined ? 1 : own / CHALLENGE.tier[this.tier].hp;
  }

  /** A unit spawned by a boss, at the boss's position. Pays no Sugar, so it cannot be farmed. */
  private spawnAdd(type: EnemyId, from: EnemyInst, back: number): EnemyInst {
    const b = ENEMIES[type], hp = Math.round(b.hp * this.hpMul);
    const e: EnemyInst = {
      ...b, type, lane: from.lane, hp, maxHp: hp, rw: 0, x: from.x, y: from.y, wp: from.wp, dist: from.dist,
      slow: 0, slowAmt: RULES.slowFactor, stun: 0, stunImm: 0, mist: 0, burnT: 0, burnDps: 0, frost: 0, dead: false, flash: 0, bubble: 0,
      bob: this.rng.next() * 6, smokeT: this.rng.next() * 0.3, poisT: 0, poisDps: 0, timers: [], dives: 0, swarmed: false, shield: 0, block: 0,
    };
    this.pushBack(e, back);
    return e;
  }

  /** Move an enemy backwards along its lane. */
  private pushBack(e: EnemyInst, d: number): void {
    const wps = this.map.lanes[e.lane].wp;
    while (d > 0 && e.wp >= 1) {
      const [px, py] = wps[e.wp - 1], dx = px - e.x, dy = py - e.y, len = dist(dx, dy);
      if (len <= d) {
        e.x = px; e.y = py; e.dist -= len; d -= len;
        if (e.wp === 1) break;
        e.wp--;
      } else { e.x += (dx / len) * d; e.y += (dy / len) * d; e.dist -= d; d = 0; }
    }
  }

  /** Boss abilities that run on a timer or an HP threshold. */
  private abilities(e: EnemyInst, dt: number, adds: EnemyInst[]): void {
    e.abilities!.forEach((a, i) => {
      if (a.kind === 'disable') {
        e.timers[i] -= dt;
        if (e.timers[i] > 0) return;
        let best: TowerInst | null = null, bd = a.radius;
        for (const t of this.towers) {
          const d = dist(t.x + 0.5 - e.x, t.y + 0.5 - e.y);
          if (!(t.off! > 0) && d <= bd) { bd = d; best = t; }
        }
        if (!best) return; // keeps trying until a guardian is in reach
        best.off = a.dur; e.timers[i] = a.every;
        this.addFloat(best.x + 0.5, best.y, a.word, '#ff8c9a', 1.2);
      } else if (a.kind === 'spawn') {
        e.timers[i] -= dt;
        if (e.timers[i] > 0) return;
        e.timers[i] = a.every;
        for (let k = 0; k < a.count; k++) adds.push(this.spawnAdd(a.id, e, 0.4 + k * 0.4));
      } else if (a.kind === 'submerge') {
        const steps = Math.round(1 / a.step) - 1;
        if (e.dives < steps && e.hp / e.maxHp <= 1 - a.step * (e.dives + 1)) {
          e.dives++; e.bubble = a.dur;
          this.addFloat(e.x, e.y - 0.7, 'dives!', '#b4e6ff', 1);
        }
      } else if (a.kind === 'heal') {
        for (const x of this.enemies)
          if (x !== e && !x.dead && !x.air && x.hp < x.maxHp && dist(x.x - e.x, x.y - e.y) <= a.radius)
            x.hp = Math.min(x.maxHp, x.hp + x.maxHp * a.pct * dt);
      } else if (a.kind === 'shield') {
        e.timers[i] -= dt;
        if (e.timers[i] > 0) return;
        let best: EnemyInst | null = null;
        for (const x of this.enemies)
          if (x !== e && !x.dead && x.lane === e.lane && x.shield <= 0 && x.block <= 0 && x.dist > e.dist && x.dist - e.dist <= a.radius && (!best || x.dist < best.dist)) best = x;
        if (!best) return; // keeps trying until someone walks ahead
        best.block = a.hits; e.timers[i] = a.every;
        this.addFloat(best.x, best.y - 0.5, 'shield', '#9fe0a0', 0.7);
      } else if (a.kind === 'swarm') {
        if (!e.swarmed && e.hp / e.maxHp <= a.at) {
          e.swarmed = true;
          for (let k = 0; k < a.count; k++) adds.push(this.spawnAdd(a.id, e, k * 0.25));
          this.addFloat(e.x, e.y - 0.7, 'swarm!', '#ff8c9a', 1.2, true);
        }
      }
    });
  }

  update(dt: number): void {
    if (this.over) return;
    this.clock += dt;
    this.bubbleCd = Math.max(0, this.bubbleCd - dt);
    this.shake = Math.max(0, this.shake - dt);

    if (this.phase === 'build' && this.countdown > 0) {
      this.countdown -= dt;
      if (this.countdown <= 0) { this.countdown = 0; this.startWave(); }
    }
    if (this.phase === 'wave') {
      if (this.queue.length) {
        this.spawnT -= dt;
        if (this.spawnT <= 0) { const q = this.queue.shift()!; this.spawn(q); while (this.queue[0]?.pair) this.spawn(this.queue.shift()!); this.spawnT = this.gap * (ENEMIES[q.type].gapMul ?? 1); }
      } else if (!this.enemies.length) {
        // Level ends on the last kill; otherwise the next build phase starts.
        this.phase = 'build';
        const bonus = this.waveBonus(this.wave);
        if (this.endless) { this.earnTo(0, bonus); this.earnTo(1, bonus); } // online co-op: the full bonus to each player
        else this.earn(bonus);
        this.addFloat(this.map.cols / 2, this.map.rows / 2, '+' + bonus + ' wave bonus', '#ffd27a', 1.6, true);
        if (this.wave >= this.maxWaves) this.endGame(true);
        else if (this.mode === 'challenge' && this.wave % CHALLENGE.perkEvery === 0) {
          // The countdown waits while the player chooses a perk.
          this.pendingPerks = rollPerks(this.rng, (p) => !(p.mod.jars && this.jars >= RULES.jars));
          this.countdown = -1;
        } else this.countdown = this.noWait ? RULES.noWaitStart : RULES.autoStart;
        this.onChange();
      }
    }

    applyAuras(this.towers);

    const adds: EnemyInst[] = [];
    for (const e of this.enemies) {
      e.slow = Math.max(0, e.slow - dt); e.mist = Math.max(0, e.mist - dt); e.frost = Math.max(0, e.frost - dt);
      e.flash = Math.max(0, e.flash - dt); e.bubble = Math.max(0, e.bubble - dt);
      if (e.stun <= 0) e.stunImm = Math.max(0, e.stunImm - dt);
      if (e.abilities && !e.dead) this.abilities(e, dt, adds);
      if (e.burnT > 0 || e.poisT > 0) {
        if (e.burnT > 0) { e.burnT -= dt; e.hp -= e.burnDps * dt; }
        if (e.poisT > 0) { e.poisT -= dt; e.hp -= e.poisDps * dt; if (e.poisT <= 0) e.poisDps = 0; }
        if (e.hp <= 0 && !e.dead) {
          e.dead = true;
          this.kills++;
          this.onSfx('kill');
          if (e.rw) { this.earnKill(e, this.bounty(e)); this.coins.push({ x: e.x, y: e.y, vx: 0, vy: -1, t: 0.7, life: 0.8 }); }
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
      let rem = e.sp * Math.max(CHALLENGE.minEnemySpeed, 1 + this.mods.enemySpeed) * (1 - (1 - Math.min(e.slow > 0 ? e.slowAmt : 1, e.mist > 0 ? RULES.mistFactor : 1)) * resCut(e, 'cold')) * dt;
      while (rem > 0 && e.wp < wps.length) {
        const [tx, ty] = wps[e.wp], dx = tx - e.x, dy = ty - e.y, d = dist(dx, dy);
        if (d <= rem) { e.x = tx; e.y = ty; rem -= d; e.dist += d; e.wp++; }
        else { e.x += (dx / d) * rem; e.y += (dy / d) * rem; e.dist += rem; rem = 0; }
      }
      if (e.wp >= wps.length && !e.dead) {
        e.dead = true;
        const ex = this.map.exits[e.lane];
        if (e.homeGold) {
          this.earnLane(e.lane, e.homeGold);
          this.addFloat(ex[0] + 0.5, ex[1] + 0.5, '+' + e.homeGold + ' went home ♥', '#ffb6c9', 1.5, true);
        } else if (!e.noLeak) {
          const lost = e.jars || 1;
          this.jars -= lost;
          this.shake = Math.max(this.shake, 0.3);
          this.addFloat(ex[0] + 0.5, ex[1] + 0.5, '-' + lost + ' jar', '#ff8c9a', 1.2, true);
          if (this.jars <= 0) { this.jars = 0; this.endGame(false); }
        }
      }
    }
    this.enemies = this.enemies.filter((e) => !e.dead);
    if (adds.length) this.enemies.push(...adds);

    for (const t of this.towers) {
      t.squash = Math.max(0, t.squash - dt * 3);
      if (t.off! > 0) { t.off! -= dt; continue; }
      const b = TOWERS[t.type], st = this.statsOf(t);
      const cx = t.x + 0.5, cy = t.y + 0.5;
      if (b.gen) {
        // Sugar Mill produces only while a wave runs.
        if (this.phase === 'wave') {
          t.cd -= dt;
          if (t.cd <= 0) {
            t.cd = st.gen; this.earnTo(t.owner, st.genAmt); t.squash = 0.6;
            this.coins.push({ x: cx, y: cy - 0.3, vx: 0, vy: -1, t: 0.6, life: 0.8 });
          }
        }
        continue;
      }
      if (st.mist) {
        for (const e of this.enemies)
          if (!e.bubble && !slowProof(e) && canTarget(t, e) && dist(e.x - cx, e.y - cy) <= st.range) e.mist = RULES.mistLinger;
        t.squash = 0.2 * (0.5 + 0.5 * Math.sin(this.clock * 4));
        continue;
      }
      t.cd -= dt;
      if (t.cd > 0) continue;
      if (b.pulse) {
        const hits = this.enemies.filter((e) => !e.bubble && canTarget(t, e) && dist(e.x - cx, e.y - cy) <= st.range);
        if (hits.length) {
          t.cd = 1 / st.rate; t.squash = 0.8;
          for (const e of hits) {
            this.hit(e, st.dmg, t, { splash: true });
            if (e.dead) continue;
            if (b.slow && !slowProof(e)) e.slow = b.slow;
            if (st.stun > 0 && e.stunImm <= 0) {
              e.stun = Math.max(e.stun, (e.boss ? st.stun * RULES.bossStunMul : st.stun) * resCut(e, 'stun'));
              e.stunImm = RULES.stunImmunity;
            }
          }
          this.floats.push({ x: cx, y: cy, ring: true, r: st.range, t: 0.35, life: 0.35, color: b.color });
        }
        continue;
      }
      let best: EnemyInst | null = null;
      for (const e of this.enemies)
        if (!e.bubble && canTarget(t, e) && dist(e.x - cx, e.y - cy) <= st.range && (!best || e.dist > best.dist)) best = e;
      if (best) {
        t.cd = 1 / st.rate; t.angle = Math.atan2(best.y - cy, best.x - cx); t.squash = 0.5;
        this.proj.push({ x: cx, y: cy, tgt: best, sp: b.proj!, t });
      }
    }

    const h = this.hero;
    if (h) {
      const H = HEROES[h.id];
      h.squash = Math.max(0, h.squash - dt * 3);
      if (this.phase === 'wave') h.ability = Math.max(0, h.ability - dt);
      h.cd -= dt;
      if (h.cd <= 0) {
        // Map-wide reach: always the enemy furthest along.
        let best: EnemyInst | null = null;
        for (const e of this.enemies) if (!e.bubble && !e.cute && (!best || e.dist > best.dist)) best = e;
        if (best) { h.cd = 1 / H.rate; h.squash = 0.4; this.proj.push({ x: h.x, y: h.y, tgt: best, sp: H.proj }); }
      }
    }

    for (const p of this.proj) {
      const e = p.tgt, sp = p.t ? this.statsOf(p.t) : null;
      if (e.dead && !sp?.splash) { p.done = true; continue; }
      const dx = e.x - p.x, dy = e.y - p.y, d = dist(dx, dy), step = p.sp * dt;
      if (d <= step || d < 0.1) {
        p.done = true;
        if (sp) this.impact(p, sp);
        else if (h) { const H = HEROES[h.id]; this.hit(e, this.heroDmg(H.el, H.dmg), H.el, { crit: H.crit }); }
      }
      else { p.x += (dx / d) * step; p.y += (dy / d) * step; }
    }
    this.proj = this.proj.filter((p) => !p.done);

    for (const r of this.rains) {
      r.t -= dt;
      // Drop k (0-based) lands at k/drops of the rain time.
      while (r.n < r.drops && r.life - r.t >= (r.n / r.drops) * r.life) this.rainDrop(r);
    }
    this.rains = this.rains.filter((r) => r.t > -0.5 || r.n < r.drops); // kept a moment so the last burst finishes
    for (const f of this.floats) f.t -= dt;
    this.floats = this.floats.filter((f) => f.t > 0);
    for (const c of this.coins) c.t -= dt;
    this.coins = this.coins.filter((c) => c.t > 0);
    for (const s of this.pools) s.t -= dt;
    if (this.pools.length) this.pools = this.pools.filter((s) => s.t > 0);
    for (const s of this.smoke) s.t -= dt;
    this.smoke = this.smoke.filter((s) => s.t > 0);
  }

  private impact(p: Proj, sp: Stats): void {
    const t = p.t!, b = TOWERS[t.type];
    if (sp.splash) {
      for (const e of this.enemies)
        if (!e.dead && !e.bubble && canTarget(t, e) && dist(e.x - p.x, e.y - p.y) <= sp.splash)
          this.hit(e, sp.dmg, t, { splash: true, burn: sp.burn, knock: sp.knock });
      this.floats.push({ x: p.x, y: p.y, ring: true, r: sp.splash, t: 0.3, life: 0.3, color: b.color });
    } else {
      const prim = p.tgt;
      if (prim.dead) return;
      const o: HitOpts = { crit: sp.crit, burn: sp.burn, frost: sp.frost, slow: b.slow, root: sp.root, poison: sp.poison, knock: sp.knock };
      this.hit(prim, sp.dmg, t, o);
      if (sp.poisonSplash) {
        for (const e of this.enemies)
          if (e !== prim && !e.dead && !e.bubble && canTarget(t, e) && dist(e.x - prim.x, e.y - prim.y) <= sp.poisonSplash)
            this.poison(e, sp.poison * totalMult(towerEl(t), e.el, e.trait, this.resist));
        this.floats.push({ x: prim.x, y: prim.y, ring: true, r: sp.poisonSplash, t: 0.3, life: 0.3, color: b.color });
      }
      if (sp.multi > 1) {
        let n = 1;
        const rad = sp.multiRad;
        for (const e of this.enemies) {
          if (n >= sp.multi) break;
          if (e !== prim && !e.dead && !e.bubble && canTarget(t, e) && dist(e.x - prim.x, e.y - prim.y) <= rad) {
            this.hit(e, sp.dmg, t, o);
            n++;
          }
        }
      }
    }
  }

  /** Hero damage gets the menu rank, perks and the forge, like guardians. */
  /** How strongly the Spoiled resist the wrong element on this difficulty. */
  get resist(): Resist {
    return TIER_RESIST[this.coop && !this.help ? 'easy' : this.tier];
  }

  private heroDmg(el: Element, base: number): number {
    return base * (1 + RULES.rankDmg * (this.meta.heroRank ?? this.meta.rank)) * (1 + this.mods.dmg + this.mods.el[el]) * (1 + Math.max(this.forgeBonus(0), this.forgeBonus(1)));
  }

  get heroReady(): boolean {
    return !!this.hero && this.hero.ability <= 0 && !this.over;
  }

  /** Drop the hero's ability on the 3×3 block of tiles around the tapped tile. Hits Air and Land. */
  meteor(px: number, py: number): boolean {
    const h = this.hero;
    if (!h || !this.heroReady) return false;
    const A = HEROES[h.id].ability, cx = Math.floor(px) + 0.5, cy = Math.floor(py) + 0.5, half = A.size / 2;
    h.ability = A.cd; h.squash = 1; this.aiming = false;
    // The damage is shared by the drops; the first lands at once, the rest over the rain time.
    const r: Rain = { x: cx, y: cy, half, t: A.rain, life: A.rain, n: 0, drops: A.drops, dmg: this.heroDmg(A.el, A.dmg * A.tierMul[this.tier]) / A.drops, el: A.el, burn: A.burn };
    this.rains.push(r);
    this.rainDrop(r);
    this.addFloat(cx, cy - 0.3, A.name + '!', '#ffd27a', 1, true);
    this.shake = Math.max(this.shake, 0.25);
    this.onChange();
    return true;
  }

  private rainDrop(r: Rain): void {
    r.n++;
    for (const e of [...this.enemies])
      if (!e.dead && !e.cute && Math.abs(e.x - r.x) <= r.half && Math.abs(e.y - r.y) <= r.half) this.hit(e, r.dmg, r.el, { splash: true, burn: r.burn });
    this.shake = Math.max(this.shake, 0.12);
  }

  private hit(e: EnemyInst, dmg: number, src: TowerInst | Element, o: HitOpts): void {
    if (e.bubble > 0) return;
    const el = typeof src === 'string' ? src : towerEl(src);
    if (e.trait?.kind === 'evasive' && !o.splash && this.rng.next() < RULES.evasiveDodge) {
      this.addFloat(e.x, e.y - 0.4, 'miss', '#8d8a99', 0.5);
      return;
    }
    if (e.block > 0) {
      e.block--;
      this.addFloat(e.x, e.y - 0.4, e.block > 0 ? 'blocked' : 'shield broken', '#9fe0a0', 0.6);
      return;
    }
    if (typeof src !== 'string') e.by = src.owner;
    const em = totalMult(el, e.el, e.trait, this.resist);
    let d = dmg * em * (1 + (e.air ? this.mods.air : this.mods.ground));
    for (const a of e.abilities ?? [])
      if (a.kind === 'guarded' && this.enemies.some((x) => x.type === a.by && !x.dead)) d *= a.mul;
    const isCrit = !!o.crit && this.rng.next() < o.crit;
    if (isCrit) d *= RULES.critMul;
    if (e.frost > 0 && e.slow > 0) d *= RULES.frostbiteMul;
    if (e.shield > 0) {
      if (e.shieldEl === el) { this.addFloat(e.x, e.y - 0.4, 'immune', '#8d8a99', 0.5); return; }
      const soak = Math.min(e.shield, d);
      e.shield -= soak; d -= soak;
      if (e.shield <= 0) { e.shieldEl = undefined; this.addFloat(e.x, e.y - 0.7, 'shield broken', '#b4e6ff', 0.8); }
    }
    if (e.runner) {
      // A Bodyguard nearby takes its share of the hit.
      const B = RULES.bodyguard;
      const guard = this.enemies.find((x) => !x.dead && x.trait?.kind === 'bodyguard' && dist(x.x - e.x, x.y - e.y) <= B.radius);
      if (guard) {
        guard.hp -= d * B.share; guard.flash = 0.08; d *= 1 - B.share;
        if (guard.hp <= 0) this.kill(guard);
      }
    }
    e.hp -= d; e.flash = 0.08;
    this.onSfx('hit', el);
    if (o.slow && !slowProof(e)) { e.slow = o.slow; if (o.frost) e.frost = o.slow; }
    if (o.burn) { e.burnT = RULES.burnDuration; e.burnDps = (d * o.burn) / RULES.burnDuration; }
    if (o.poison) this.poison(e, o.poison * em);
    if (!e.air && e.hp > 0) {
      if (o.root && e.stunImm <= 0) {
        e.stun = Math.max(e.stun, (e.boss ? o.root * RULES.bossStunMul : o.root) * resCut(e, 'stun'));
        e.stunImm = RULES.stunImmunity;
      }
      if (o.knock && !e.boss) this.pushBack(e, o.knock * resCut(e, 'stun'));
    }
    const base = elMult(el, e.el);
    this.addFloat(
      e.x + (this.rng.next() - 0.5) * 0.3, e.y - 0.4,
      (base > 1 ? '▲' : base < 1 ? '▼' : '') + Math.round(d) + (isCrit ? '!' : ''),
      isCrit ? RULES.critFloat.color : base > 1 ? '#7fd68a' : base < 1 ? '#8d8a99' : '#f3eee4', isCrit ? RULES.critFloat.life : 0.7, isCrit, isCrit,
    );
    if (e.hp <= 0) this.kill(e);
  }

  private kill(e: EnemyInst): void {
    if (!e.dead) {
      e.dead = true;
      this.kills++;
      this.onSfx('kill');
      if (e.rw) {
        this.earnKill(e, this.bounty(e));
        const n = e.cute ? 8 : Math.min(5, 2 + Math.floor(e.rw / 5));
        for (let i = 0; i < n; i++)
          this.coins.push({ x: e.x, y: e.y, vx: (this.rng.next() - 0.5) * 2, vy: -1 - this.rng.next(), t: 0.6 + this.rng.next() * 0.2, life: 0.8 });
        // Tip Jars do not stack: only the best one in reach pays.
        let tipper: TowerInst | null = null, tip = 0;
        for (const t of this.towers) {
          const v = stats(t).tip;
          if (v > tip && dist(e.x - t.x - 0.5, e.y - t.y - 0.5) <= RULES.tipRadius) { tip = v; tipper = t; }
        }
        if (tipper) {
          this.earnTo(tipper.owner, tip);
          this.addFloat(tipper.x + 0.5, tipper.y, '+' + tip, '#f6c86a', 0.6);
        }
      }
      if (e.homeGold) this.addFloat(e.x, e.y - 0.6, 'oh no…', '#ffb6c9', 1.2, true);
    }
  }

  /** Poison does not stack: a new dose refreshes the timer and keeps the stronger rate. */
  private poison(e: EnemyInst, dps: number): void {
    e.poisDps = e.poisT > 0 ? Math.max(e.poisDps, dps) : dps;
    e.poisT = RULES.poisonDuration;
    if (e.air) return;
    // A puddle on the lane under it; a fresh one close by is refreshed instead of stacking.
    const near = this.pools.find((p) => Math.abs(p.x - e.x) < 0.35 && Math.abs(p.y - e.y) < 0.35);
    if (near) near.t = near.life;
    else if (this.pools.length < 40) this.pools.push({ x: e.x, y: e.y + e.size * 0.6, t: RULES.poisonDuration, life: RULES.poisonDuration });
  }

  private bounty(e: EnemyInst): number {
    const k = this.mode === 'challenge' || this.endless ? CHALLENGE.income.killMul : 1;
    return Math.round(e.rw * k * (1 + this.mods.reward));
  }

  /** Sugar paid when wave `n` ends. Stages pay a flat amount by difficulty; the Challenge grows it once every few waves. */
  waveBonus(n: number): number {
    const I = CHALLENGE.income;
    return this.mode === 'challenge' || this.endless ? I.bonusBase + I.bonusStep * Math.floor(n / I.bonusEvery) + (n % I.livesEvery === 0 ? this.jars * I.livesSugar : 0) : RULES.waveBonus[this.coop && !this.help ? 'easy' : this.tier];
  }

  /** Give up the run (used by the menu's quit button). */
  quit(): void {
    if (!this.over) { this.gaveUp = true; this.endGame(false); }
  }

  /** Back from a loss with `jars` jars: the run carries on from where it stopped. */
  revive(jars: number): boolean {
    if (!this.over || this.won || this.gaveUp) return false;
    this.over = false;
    this.jars = jars;
    this.onChange();
    return true;
  }

  private endGame(won: boolean): void {
    this.over = true;
    this.won = won;
    this.stars = won && this.mode === 'solo' ? (this.jars >= RULES.stars.three ? 3 : this.jars >= RULES.stars.two ? 2 : 1) : 0;
    this.onChange();
  }

  /** Star Candy a first clear would pay (meta arrives in phase 3). */
  get starCandy(): number {
    return RULES.starCandy.base + RULES.starCandy.perStar * this.stars;
  }
}
