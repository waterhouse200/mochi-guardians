// Out-of-level progression. Pure logic: every function takes the state (and time / rng) and mutates it.
import type { Rng } from '../core/rng';
import type { MapId } from '../data/maps';
import { ADS } from '../data/cloud';
import { META, OWNER_GC_IDS } from '../data/meta';
import { BLOCK_MAX, nameBlocked } from '../data/names';
import { RULES } from '../data/rules';
import { ALL_MOCHI, DEFAULT_LOADOUT, LOADOUT, SPECIAL, TOWERS, type TowerId } from '../data/towers';
import type { Tier } from '../data/rules';

export interface Reward {
  candy: number;
  frags: Partial<Record<TowerId, number>>;
}

export interface RunEntry {
  wave: number;
  map: MapId;
  /** Day key, e.g. 2026-12-10. */
  day: string;
  used: TowerId[];
  kills: number;
  coop?: boolean;
  /** Difficulty of the run; absent on Easy and on runs from before the Challenge had difficulties. */
  tier?: Tier;
}

export interface RunResult {
  mode: 'solo' | 'challenge';
  map: MapId;
  /** Waves fully cleared. */
  wave: number;
  won: boolean;
  stars: number;
  kills: number;
  used: TowerId[];
  coop?: boolean;
  /** Journey stage played (solo). */
  stage?: number;
  tier?: Tier;
  /** Online: this player helped on someone else's stage. Loot, but no stage progress. */
  helper?: boolean;
  /** Owner test builds: every Easy stage is open, so pay its rewards even if it is ahead of the player's progress. */
  anyStage?: boolean;
}

export interface MetaState {
  v: 1;
  candy: number;
  /** Special Tokens. Only `grantPack` adds to this. */
  special: number;
  /** Level of each mochi, 0..10. Each level adds damage to that mochi only. */
  ranks: Record<TowerId, number>;
  frags: Record<TowerId, number>;
  /** 2 once stars count from 0★ (owner 2026-12-17). */
  starsV?: 2;
  /** Stars per character, 0..5 (owner 2026-12-17; saves from before then are moved up by one when loaded). */
  stars: Record<TowerId, number>;
  /** The look each mochi wears (0 = Classic; evolution looks up to evolveLook(stars)). */
  skins: Record<TowerId, number>;
  /** Time (ms) the Daily Surprise is next ready. */
  chestAt: number;
  cal: { claimed: number; lastDay: string };
  quests: { day: string; waves: number; kills: number; reach: number; claimed: string[] };
  /** Weekly quests; `week` is the Monday's day key. */
  weekly: { week: string; coop: number; solo: number; claimed: string[] };
  /** Best Solo stars per map. */
  solo: Partial<Record<MapId, number>>;
  bestWave: number;
  /** Milestone waves already claimed. */
  milestones: number[];
  /** Best Challenge runs, highest wave first. */
  runs: RunEntry[];
  streak: { count: number; lastDay: string };
  /** Guardians brought into a level (RULES.loadoutSize of them). */
  loadout: TowerId[];
  /** Saved line-ups (META.teamSets of them). `loadout` is always `teams[team]`, the one in use. */
  teams: TowerId[][];
  team: number;
  /** The last run played, so Home can offer to pick it up again. */
  last: { mode: 'solo' | 'challenge'; map: MapId; coop: boolean; wave: number; won: boolean; stars: number } | null;
  /** Journey: best stars per cleared stage, in order. The next stage to play is `stages.length + 1`. */
  stages: number[];
  /** Best stars per stage on Hard and Hell, keyed by stage number. */
  stagesHard: Record<number, number>;
  stagesHell: Record<number, number>;
  /** Special mochi bought. */
  owned: TowerId[];
  /** Special looks bought with tokens, per mochi (look ids from META.special.looks). */
  looksOwned: Partial<Record<TowerId, number[]>>;
  /** Journey difficulty the player last chose. */
  tier: Tier;
  /** Energy in hand, and the time (ms) the regen clock last ticked. */
  energy: number;
  energyAt: number;
  /** Name shown to other players online. Made up on first use; never the player's real name. */
  name: string;
  /** Player names this player reported: hidden on their rankings and never matched with them online. */
  blocked?: string[];
  /** How the player signed in on the welcome screen; null until they choose. */
  account: Account | null;
  /** The first-launch tour has been shown (finished or skipped). */
  tourDone: boolean;
  /** The guided Level 1 has been played (finished or skipped). Older saves: undefined. */
  coachDone?: boolean;
  /** Rewarded videos watched today per placement, and runs started today. */
  ads: { day: string; energy: number; double: number; sugar: number; plays: number };
  /** Mochi Pro (paid): no ads, 3× speed always. Set only after the store confirms the purchase. */
  pro: boolean;
  /**
   * Owner test builds only: Easy stars for stages played ahead of progress (all 100 are open there), by stage number.
   * Kept apart from `stages` so the cleared list never has gaps; moved into it as progress catches up.
   */
  aheadStars?: Record<number, number>;
  /** The running Pro plan: when it ends, when the next monthly gems come, and how many. Null when not on Pro. */
  proPlan: { until: number; nextGems: number; monthly: number } | null;
  /** The first-ever Pro subscription gives one special look free; this remembers it was given. */
  proSkinGiven: boolean;
  /** Free special looks in hand (from Pro). `buyLook` spends one before asking for tokens. */
  lookVouchers: number;
  /** Day-7 streak gift: `day` is the ad-free day, `streak` the streak count it was claimed at. */
  adFree: { day: string; streak: number };
}

const perChar = (v: number) => Object.fromEntries(ALL_MOCHI.map((k) => [k, v])) as Record<TowerId, number>;

export function newMeta(): MetaState {
  const s: MetaState = {
    v: 1, starsV: 2, candy: 0, special: 0, ranks: perChar(0), frags: perChar(0), stars: perChar(0), skins: perChar(0), chestAt: 0,
    cal: { claimed: 0, lastDay: '' },
    quests: { day: '', waves: 0, kills: 0, reach: 0, claimed: [] },
    weekly: { week: '', coop: 0, solo: 0, claimed: [] },
    solo: {}, bestWave: 0, milestones: [], runs: [], streak: { count: 0, lastDay: '' }, loadout: [...DEFAULT_LOADOUT], teams: [], team: 0, last: null, looksOwned: {}, stages: [], stagesHard: {}, stagesHell: {}, owned: [], energy: META.energy.start, energyAt: 0, name: '', tier: 'easy', account: null, tourDone: false, ads: { day: '', energy: 0, double: 0, sugar: 0, plays: 0 }, pro: false, proPlan: null, proSkinGiven: false, lookVouchers: 0, adFree: { day: '', streak: 0 },
  };
  initTeams(s);
  return s;
}

/** Day key of the Monday that starts this week. */
export function weekKey(now: number): string {
  const d = new Date(now);
  return dayKey(now - ((d.getDay() + 6) % 7) * 86400000);
}

export function dayKey(now: number): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const emptyReward = (): Reward => ({ candy: 0, frags: {} });

function give(s: MetaState, r: Reward): Reward {
  s.candy += r.candy;
  for (const k of Object.keys(r.frags) as TowerId[]) s.frags[k] += r.frags[k]!;
  return r;
}

function addFrags(r: Reward, n: number, pool: TowerId[], rng: Rng): void {
  if (!pool.length) pool = LOADOUT;
  // One random character gets the whole bundle, so a drop is felt.
  const k = pool[rng.int(pool.length)];
  r.frags[k] = (r.frags[k] ?? 0) + n;
}

export function mergeRewards(a: Reward, b: Reward): Reward {
  a.candy += b.candy;
  for (const k of Object.keys(b.frags) as TowerId[]) a.frags[k] = (a.frags[k] ?? 0) + b.frags[k]!;
  return a;
}

// ---------- team ----------

/** The free cast is always owned; special mochi must be bought. */
export function owns(s: MetaState, id: TowerId): boolean {
  return !SPECIAL.includes(id) || s.owned.includes(id);
}

/** Everyone the player can field, in cast order. */
export function roster(s: MetaState): TowerId[] {
  return ALL_MOCHI.filter((k) => owns(s, k));
}

export interface Account {
  kind: 'guest' | 'gamecenter';
  /** Game Center display name and player id, when signed in that way. */
  gcName?: string;
  gcId?: string;
}

export type AdKind = 'energy' | 'double' | 'sugar';

/** Rewarded videos left today for a placement. */
export function adsLeft(s: MetaState, kind: AdKind, now: number): number {
  const today = dayKey(now), used = s.ads.day === today ? s.ads[kind] : 0;
  return Math.max(0, (kind === 'energy' ? ADS.energyPerDay : kind === 'sugar' ? ADS.sugarPerDay : ADS.doublePerDay) - used);
}

/** Today's ad record, started fresh on the first call of a new day. */
function adsToday(s: MetaState, now: number) {
  const today = dayKey(now);
  if (s.ads.day !== today) s.ads = { day: today, energy: 0, double: 0, sugar: 0, plays: 0 };
  return s.ads;
}

/** Count one finished video. Returns false when today's limit is already reached. */
export function useAd(s: MetaState, kind: AdKind, now: number): boolean {
  if (!adsLeft(s, kind, now)) return false;
  adsToday(s, now)[kind]++;
  return true;
}

/** Count a run that is starting; returns its number for today (1 = first run of the day). */
export function startPlay(s: MetaState, now: number): number {
  return ++adsToday(s, now).plays;
}

/** Whether today's run number `play` is past the free runs (see ADS). Mochi Pro and an ad-free day skip all ads. */
export function adsForPlay(s: MetaState, play: number, now: number): boolean {
  return !s.pro && !adFreeToday(s, now) && play > ADS.freePlaysPerDay;
}

/** A full-screen ad before this run: from the first ad run on, every `ADS.preGameEvery`-th run (every other one). */
export function preGameAd(s: MetaState, play: number, now: number): boolean {
  return ADS.preGame && adsForPlay(s, play, now) && (play - ADS.freePlaysPerDay - 1) % ADS.preGameEvery === 0;
}

/** A full-screen ad after this run, unless the player chose the ×2 bonus video instead (`bonusWatched`). */
export function postGameAd(s: MetaState, play: number, now: number, bonusWatched: boolean): boolean {
  return ADS.postGame && !bonusWatched && adsForPlay(s, play, now);
}

// ---------- day-7 streak gift: one day without ads ----------

export function adFreeToday(s: MetaState, now: number): boolean {
  return s.adFree.day === dayKey(now);
}

/** Claimable on every 7th streak day (META.adFreeStreak), once per such day, by players who see ads at all. */
export function adFreeReady(s: MetaState, now: number): boolean {
  const n = s.streak.count;
  return !s.pro && n > 0 && n % META.adFreeStreak === 0 && s.adFree.streak !== n && !adFreeToday(s, now);
}

export function claimAdFree(s: MetaState, now: number): boolean {
  if (!adFreeReady(s, now)) return false;
  s.adFree = { day: dayKey(now), streak: s.streak.count };
  return true;
}

/**
 * The fastest speed this player may use right now: 3× for Pro, or for this one run after a video (`fastRun`);
 * never in co-op.
 */
export function maxSpeed(s: MetaState, coop: boolean, fastRun = false): number {
  if (coop) return ADS.freeSpeed;
  return s.pro || fastRun ? ADS.maxSpeed : ADS.freeSpeed;
}

export type ProPlanId = (typeof META.pro.plans)[number]['id'];

/**
 * Start (or extend) Mochi Pro for a plan. Call this only after the store has confirmed a real purchase.
 * The first month's gems come at once; later months arrive through `tickPro`. The very first subscription also gives
 * one free special look.
 */
export function grantPro(s: MetaState, plan: ProPlanId, now: number): boolean {
  const p = META.pro.plans.find((x) => x.id === plan);
  if (!p) return false;
  const month = META.pro.monthDays * 86400000;
  const from = s.proPlan && s.proPlan.until > now ? s.proPlan.until : now;
  s.pro = true;
  s.proPlan = { until: from + p.months * month, nextGems: (s.proPlan && s.proPlan.until > now ? s.proPlan.nextGems : now + month), monthly: p.gems };
  s.special += p.gems;
  if (!s.proSkinGiven) { s.proSkinGiven = true; s.lookVouchers++; }
  return true;
}

/** Pay out monthly Pro gems that have come due, and end Pro when the plan runs out. Called from `touchDay`. */
export function tickPro(s: MetaState, now: number): void {
  const p = s.proPlan;
  if (!p) return;
  const month = META.pro.monthDays * 86400000;
  while (p.nextGems <= now && p.nextGems < p.until) { s.special += p.monthly; p.nextGems += month; }
  if (now >= p.until) { s.pro = false; s.proPlan = null; }
}

// ---------- skipping a stage with tokens ----------

/** Price of the next star on a stage by paying tokens (META.skip), or null when the stage is closed or at 3 stars. */
export function skipCost(s: MetaState, stage: number, tier: Tier): number | null {
  if (!tierOpen(s, stage, tier)) return null;
  const cur = stageStars(s, stage, tier) ?? 0;
  return cur >= 3 ? null : META.skip[cur];
}

/** Buy the next star on a stage with tokens. The stage counts as cleared, so the next one opens. */
export function skipStage(s: MetaState, stage: number, tier: Tier): boolean {
  const cost = skipCost(s, stage, tier);
  if (cost === null || s.special < cost) return false;
  s.special -= cost;
  const stars = (stageStars(s, stage, tier) ?? 0) + 1;
  if (tier === 'easy') s.stages[stage - 1] = stars;
  else (tier === 'hard' ? s.stagesHard : s.stagesHell)[stage] = stars;
  return true;
}

/** Switch to another saved line-up. */
export function useTeam(s: MetaState, i: number): boolean {
  if (!Number.isInteger(i) || i < 0 || i >= s.teams.length) return false;
  s.team = i;
  s.loadout = s.teams[i];
  return true;
}

/** Give a state its saved line-ups: the one in use plus copies of it for the sets never touched. */
export function initTeams(s: MetaState, teams?: TowerId[][], team = 0): void {
  s.teams = Array.from({ length: META.teamSets }, (_, i) => (teams?.[i] ? [...teams[i]] : [...s.loadout]));
  useTeam(s, team) || useTeam(s, 0);
}

/** Add or remove a guardian from the team. Returns false if the team is full. */
export function toggleLoadout(s: MetaState, id: TowerId): boolean {
  const i = s.loadout.indexOf(id);
  if (i >= 0) { s.loadout.splice(i, 1); return true; }
  if (s.loadout.length >= RULES.loadoutSize || !owns(s, id)) return false;
  s.loadout.push(id);
  // Keep the bar in cast order so a guardian is always in the same place.
  s.loadout.sort((a, b) => ALL_MOCHI.indexOf(a) - ALL_MOCHI.indexOf(b));
  return true;
}

/** Drop unknown ids and extras from a loaded team; fall back to the default if nothing is left. */
export function cleanLoadout(list: unknown): TowerId[] {
  const ok = Array.isArray(list) ? [...new Set(list)].filter((k): k is TowerId => typeof k === 'string' && k in TOWERS).slice(0, RULES.loadoutSize) : [];
  return ok.length ? ok : [...DEFAULT_LOADOUT];
}

// ---------- daily bookkeeping ----------

/** Call on every app open and before reading quests. Resets daily quests and tracks the login streak. */
export function touchDay(s: MetaState, now: number): void {
  if (s.account?.gcId && OWNER_GC_IDS.includes(s.account.gcId)) s.pro = true; // the owner's own player
  const today = dayKey(now);
  if (s.quests.day !== today) s.quests = { day: today, waves: 0, kills: 0, reach: 0, claimed: [] };
  const week = weekKey(now);
  if (s.weekly.week !== week) s.weekly = { week, coop: 0, solo: 0, claimed: [] };
  if (s.streak.lastDay !== today) {
    const yesterday = dayKey(now - 86400000);
    s.streak = { count: s.streak.lastDay === yesterday ? s.streak.count + 1 : 1, lastDay: today };
  }
  tickPro(s, now);
}

// ---------- upgrades ----------

/** Star Candy cost of a mochi's next level, or null at the cap. */
/** Highest level a mochi can reach now: rank.max, plus more levels for every evolution (star) it has. */
export function rankCap(s: MetaState, id: TowerId): number {
  return META.rank.max + META.evolveLevels.levelsPerStar * s.stars[id];
}

/** Highest level any mochi can reach (all stars). */
export const RANK_TOP = META.rank.max + META.evolveLevels.levelsPerStar * (META.star.need.length);

/** Total damage bonus at level `lv` (0 = none), from the owner's level table. */
export function levelDmg(lv: number): number {
  const d = META.levels.dmg;
  return lv <= 0 ? 0 : d[Math.min(lv, d.length) - 1];
}

/** Star Candy for the level after `lv` (0-based count of levels owned), ignoring the cap. */
export function levelCost(lv: number): number {
  const c = META.levels.cost;
  return c[Math.min(lv, c.length - 1)];
}

/** Price of the next level, or null at this mochi's cap (evolve it, or it is at the top). */
export function rankCost(s: MetaState, id: TowerId): number | null {
  if (s.ranks[id] >= rankCap(s, id)) return null;
  return levelCost(s.ranks[id]);
}

/** True when the mochi is at its cap but an evolution would unlock more levels. */
export function needsEvolve(s: MetaState, id: TowerId): boolean {
  return s.ranks[id] >= rankCap(s, id) && rankCap(s, id) < RANK_TOP;
}

export function buyRank(s: MetaState, id: TowerId): boolean {
  const c = rankCost(s, id);
  if (c === null || s.candy < c || !owns(s, id)) return false;
  s.candy -= c;
  s.ranks[id]++;
  return true;
}

/** Special Token price of a mochi's next level, or null at the cap. */
export function rankTokenCost(s: MetaState, id: TowerId): number | null {
  const c = rankCost(s, id);
  return c === null ? null : Math.ceil(c / META.special.candyPerToken);
}

/** Total damage bonus of one mochi: its level and its stars multiplied. */
export function power(s: MetaState, id: TowerId): number {
  return (1 + levelDmg(s.ranks[id])) * (1 + charBonus(s, id)) - 1;
}

/** Fragments needed for a character's next star, or null at 5 stars. */
export function fragNeed(s: MetaState, id: TowerId): number | null {
  return META.star.need[s.stars[id]] ?? null;
}

export function charBonus(s: MetaState, id: TowerId): number {
  return META.star.bonus[s.stars[id]];
}

export function upgradeChar(s: MetaState, id: TowerId): boolean {
  const need = fragNeed(s, id);
  if (need === null || s.frags[id] < need) return false;
  s.frags[id] -= need;
  s.stars[id]++;
  if (s.stars[id] >= 2) s.skins[id] = evolveLook(s.stars[id]); // a new evolution look is worn straight away; the player can switch back
  return true;
}

/** The newest evolution look a mochi has at `stars` (0★ and 1★ both have Classic). */
export function evolveLook(stars: number): number {
  return Math.max(0, Math.min(META.looks.length - 1, stars - 1));
}

/** Stars a mochi needs for evolution look `look`. */
export function lookStars(look: number): number {
  return look === 0 ? 0 : look + 1;
}

/** A look can be worn if its star is reached (evolutions) or it was bought (special looks). */
export function canWear(s: MetaState, id: TowerId, look: number): boolean {
  if (!Number.isInteger(look) || look < 0) return false;
  return look < META.looks.length ? look <= evolveLook(s.stars[id]) : !!s.looksOwned[id]?.includes(look);
}

/** Buy a special look for one mochi with Special Tokens, and wear it. */
export function buyLook(s: MetaState, id: TowerId, look: number): boolean {
  const def = META.special.looks.find((l) => l.id === look);
  if (!def || !owns(s, id) || s.looksOwned[id]?.includes(look)) return false;
  if (s.lookVouchers > 0) s.lookVouchers--; // a free look from Mochi Pro
  else if (s.special < def.cost) return false;
  else s.special -= def.cost;
  (s.looksOwned[id] ??= []).push(look);
  s.skins[id] = look;
  return true;
}

/** Wear an unlocked look. */
export function setSkin(s: MetaState, id: TowerId, look: number): boolean {
  if (!canWear(s, id, look)) return false;
  s.skins[id] = look;
  return true;
}

/** Special Tokens for fragments of one chosen mochi. Not sold once that mochi has every star. */
export function specialFragsFor(s: MetaState, id: TowerId): boolean {
  if (!owns(s, id) || fragNeed(s, id) === null || s.special < META.special.fragOneCost) return false;
  s.special -= META.special.fragOneCost;
  s.frags[id] += META.special.fragOne;
  return true;
}

export function metaBonus(s: MetaState): { rank: number; heroRank: number; char: Record<TowerId, number>; skin: Record<TowerId, number> } {
  // The hero fights at the average level of the line-up, rounded down.
  // Evolve levels past rank.max do not raise Chef Momo: the hero stays on the normal 10-level scale.
  const heroRank = s.loadout.length ? Math.floor(s.loadout.reduce((a, k) => a + Math.min(s.ranks[k], META.rank.max), 0) / s.loadout.length) : 0;
  return { rank: 0, heroRank, char: Object.fromEntries(ALL_MOCHI.map((k) => [k, power(s, k)])) as Record<TowerId, number>, skin: { ...s.skins } };
}

// ---------- daily surprise ----------

export function chestReady(s: MetaState, now: number): boolean {
  return now >= s.chestAt;
}

export function openChest(s: MetaState, now: number, rng: Rng): Reward | null {
  if (!chestReady(s, now)) return null;
  const [c0, c1] = META.chest.candy, [f0, f1] = META.chest.frags;
  const r: Reward = { candy: c0 + rng.int(c1 - c0 + 1), frags: {} };
  addFrags(r, f0 + rng.int(f1 - f0 + 1), LOADOUT, rng);
  s.chestAt = now + META.chest.hours * 3600000;
  return give(s, r);
}

// ---------- journey difficulty ----------

/** Best stars for a stage on a difficulty, or undefined if not cleared there. */
export function stageStars(s: MetaState, stage: number, tier: Tier): number | undefined {
  return tier === 'easy' ? s.stages[stage - 1] ?? s.aheadStars?.[stage] : (tier === 'hard' ? s.stagesHard : s.stagesHell)[stage];
}

/** Easy: the next stage in order. Hard opens once the stage is cleared on Easy; Hell once it is cleared on Hard. */
export function tierOpen(s: MetaState, stage: number, tier: Tier): boolean {
  if (tier === 'easy') return stage <= s.stages.length + 1;
  return stageStars(s, stage, tier === 'hard' ? 'easy' : 'hard') !== undefined;
}

/** The guardian a stage box feeds: of those used, the one closest to its next star. */
function boxTarget(s: MetaState, used: TowerId[]): TowerId | null {
  const gap = (k: TowerId) => { const n = fragNeed(s, k); return n === null ? Infinity : Math.max(0, n - s.frags[k]); };
  const pick = (list: TowerId[]) => list.filter((k) => owns(s, k) && gap(k) !== Infinity).sort((a, b) => gap(a) - gap(b))[0];
  return pick(used) ?? pick(ALL_MOCHI) ?? null;
}

// ---------- special tokens (paid) ----------

export type PackId = (typeof META.special.packs)[number]['id'];

/** Credit a token pack. Call this only after the store has confirmed a real purchase. */
export function grantPack(s: MetaState, id: PackId): boolean {
  const pack = META.special.packs.find((p) => p.id === id);
  if (!pack) return false;
  s.special += pack.tokens;
  return true;
}

/** Spend tokens on one extra Daily Surprise. The free daily one keeps its own timer. */
export function specialChest(s: MetaState, rng: Rng): Reward | null {
  if (s.special < META.special.chestCost) return null;
  s.special -= META.special.chestCost;
  const [c0, c1] = META.chest.candy, [f0, f1] = META.chest.frags;
  const r: Reward = { candy: c0 + rng.int(c1 - c0 + 1), frags: {} };
  addFrags(r, f0 + rng.int(f1 - f0 + 1), LOADOUT, rng);
  return give(s, r);
}

/** Pay for a mochi's next level with tokens instead of Star Candy. */
export function specialRank(s: MetaState, id: TowerId): boolean {
  const c = rankTokenCost(s, id);
  if (c === null || s.special < c || !owns(s, id)) return false;
  s.special -= c;
  s.ranks[id]++;
  return true;
}

/** Buy a special mochi. */
export function buyMochi(s: MetaState, id: TowerId): boolean {
  const cost = META.special.mochi[id];
  if (cost === undefined || owns(s, id) || s.special < cost) return false;
  s.special -= cost;
  s.owned.push(id);
  return true;
}

/** Spend tokens on fragments for every guardian on the team. */
export function specialFrags(s: MetaState): Reward | null {
  if (s.special < META.special.fragCost || !s.loadout.length) return null;
  s.special -= META.special.fragCost;
  const r: Reward = { candy: 0, frags: {} };
  for (const k of s.loadout) r.frags[k] = META.special.fragEach;
  return give(s, r);
}

// ---------- login calendar ----------

export function calendarReady(s: MetaState, now: number): boolean {
  return s.cal.lastDay !== dayKey(now);
}

export function claimCalendar(s: MetaState, now: number, rng: Rng): Reward | null {
  if (!calendarReady(s, now)) return null;
  if (s.cal.claimed >= META.calendar.length) s.cal.claimed = 0; // rolling week
  const def = META.calendar[s.cal.claimed];
  const r: Reward = { candy: def.candy ?? 0, frags: {} };
  if (def.frags) addFrags(r, def.frags, LOADOUT, rng);
  s.cal.claimed++;
  s.cal.lastDay = dayKey(now);
  return give(s, r);
}

// ---------- quests and milestones ----------

export function questProgress(s: MetaState, id: 'waves' | 'kills' | 'reach'): number {
  return s.quests[id];
}

export function questReady(s: MetaState, id: 'waves' | 'kills' | 'reach'): boolean {
  const q = META.quests.find((x) => x.id === id)!;
  return s.quests[id] >= q.target && !s.quests.claimed.includes(id);
}

export function claimQuest(s: MetaState, id: 'waves' | 'kills' | 'reach', rng: Rng): Reward | null {
  if (!questReady(s, id)) return null;
  const q = META.quests.find((x) => x.id === id)!;
  const r: Reward = { candy: q.candy, frags: {} };
  if (q.frags) addFrags(r, q.frags, LOADOUT, rng);
  s.quests.claimed.push(id);
  return give(s, r);
}

export function weeklyReady(s: MetaState, id: 'coop' | 'solo'): boolean {
  const q = META.weekly.find((x) => x.id === id)!;
  return s.weekly[id] >= q.target && !s.weekly.claimed.includes(id);
}

export function claimWeekly(s: MetaState, id: 'coop' | 'solo', rng: Rng): Reward | null {
  if (!weeklyReady(s, id)) return null;
  const q = META.weekly.find((x) => x.id === id)!;
  const r: Reward = { candy: q.candy, frags: {} };
  if (q.frags) addFrags(r, q.frags, LOADOUT, rng);
  s.weekly.claimed.push(id);
  return give(s, r);
}

export function milestoneReady(s: MetaState, wave: number): boolean {
  return s.bestWave >= wave && !s.milestones.includes(wave);
}

export function claimMilestone(s: MetaState, wave: number, rng: Rng): Reward | null {
  const m = META.milestones.find((x) => x.wave === wave);
  if (!m || !milestoneReady(s, wave)) return null;
  const r: Reward = { candy: m.candy, frags: {} };
  if (m.frags) addFrags(r, m.frags, LOADOUT, rng);
  s.milestones.push(wave);
  return give(s, r);
}

/** How many things can be claimed right now on the Rewards tab. */
export function claimableCount(s: MetaState, now: number): number {
  let n = calendarReady(s, now) ? 1 : 0;
  if (adFreeReady(s, now)) n++;
  for (const q of META.quests) if (questReady(s, q.id)) n++;
  for (const q of META.weekly) if (weeklyReady(s, q.id)) n++;
  for (const m of META.milestones) if (milestoneReady(s, m.wave)) n++;
  return n;
}

export function claimAll(s: MetaState, now: number, rng: Rng): Reward {
  const total = emptyReward();
  const add = (r: Reward | null) => { if (r) mergeRewards(total, r); };
  add(claimCalendar(s, now, rng));
  claimAdFree(s, now);
  for (const q of META.quests) add(claimQuest(s, q.id, rng));
  for (const q of META.weekly) add(claimWeekly(s, q.id, rng));
  for (const m of META.milestones) add(claimMilestone(s, m.wave, rng));
  return total;
}

// ---------- end of run ----------

export interface RunSummary {
  reward: Reward;
  newBest: boolean;
  /** 1-based position on the chart, or 0 if the run did not place. */
  place: number;
  firstClear: boolean;
  /** The run opened a stage treasure box. */
  box?: boolean;
}

const rankKey = (r: RunEntry) => `${r.map}|${r.coop ? 'c' : 's'}|${r.tier ?? 'easy'}`;

/** One ranking: the best Challenge runs on a maze at a difficulty, highest wave first. */
export function mazeRuns(s: MetaState, map: MapId, coop: boolean, tier: Tier): RunEntry[] {
  return s.runs.filter((r) => r.map === map && !!r.coop === coop && (r.tier ?? 'easy') === tier);
}

export function recordRun(s: MetaState, run: RunResult, now: number, rng: Rng): RunSummary {
  touchDay(s, now);
  s.last = { mode: run.mode, map: run.map, coop: !!run.coop, wave: run.wave, won: run.won, stars: run.stars };
  const reward = emptyReward();
  let newBest = false, place = 0, firstClear = false, box = false;

  s.quests.waves += run.wave;
  s.quests.kills += run.kills;
  if (run.coop && !run.helper && run.wave > 0) s.weekly.coop++;
  else if (run.won && run.stage && !run.coop) s.weekly.solo++;

  if (run.mode === 'solo') {
    if (run.won && run.stage && run.helper) {
      // Helping pays like replaying a cleared stage, whatever the helper's own progress.
      const B = META.stageBox, mul = B.tierMul[run.tier ?? 'easy'];
      reward.candy += Math.round((META.solo.base + META.solo.perStar * run.stars) * mul * META.solo.replay);
      const to = boxTarget(s, run.used);
      if (to) reward.frags[to] = B.replayFrags;
    } else if (run.won && run.stage && !run.coop) {
      const tier = run.tier ?? 'easy';
      if (run.anyStage || tierOpen(s, run.stage, tier)) {
        const prev = stageStars(s, run.stage, tier), B = META.stageBox, mul = B.tierMul[tier];
        firstClear = prev === undefined;
        const full = (META.solo.base + META.solo.perStar * run.stars) * mul;
        reward.candy += Math.round(firstClear ? full : full * META.solo.replay);
        const to = boxTarget(s, run.used);
        if (to) reward.frags[to] = Math.round(firstClear ? (run.stage % 10 === 0 ? B.bossFrags : B.frags) * mul : B.replayFrags);
        box = firstClear;
        if (prev === undefined || run.stars > prev) {
          if (tier === 'easy') {
            // A stage played ahead of progress (test builds) keeps its stars on the side, so the cleared list has no gaps.
            if (run.stage <= s.stages.length + 1) s.stages[run.stage - 1] = run.stars;
            else (s.aheadStars ??= {})[run.stage] = run.stars;
            // Progress caught up with stages already cleared ahead: move them into the list.
            while (s.aheadStars?.[s.stages.length + 1] !== undefined) { const n = s.stages.length + 1; s.stages.push(s.aheadStars[n]); delete s.aheadStars[n]; }
          }
          else (tier === 'hard' ? s.stagesHard : s.stagesHell)[run.stage] = run.stars;
          newBest = !firstClear;
        }
      }
    } else if (run.coop && !run.helper) {
      // Endless co-op: paid on waves cleared, every game, more on Hard and Hell.
      const C = META.coop, mul = META.stageBox.tierMul[run.tier ?? 'easy'];
      reward.candy += Math.round(run.wave * C.candyPerWave * C.candyMul * mul);
      addFrags(reward, Math.round(Math.floor(run.wave / C.fragsEvery) * mul), run.used, rng);
    } else if (run.won) {
      const prev = s.solo[run.map];
      firstClear = prev === undefined;
      const full = META.solo.base + META.solo.perStar * run.stars;
      reward.candy += firstClear ? full : Math.round(full * META.solo.replay);
      if (prev === undefined || run.stars > prev) { s.solo[run.map] = run.stars; newBest = !firstClear; }
    }
  } else {
    const blocks = Math.floor(run.wave / 5);
    // Harder Challenge difficulties pay more Star Candy for the same depth (solo only; co-op is always Easy).
    const cTier = run.coop ? 'easy' : run.tier ?? 'easy';
    reward.candy += Math.round(blocks * META.challenge.candyPer5 * META.stageBox.tierMul[cTier]);
    for (let i = 0; i < blocks * META.challenge.fragsPer5; i++) addFrags(reward, 1, run.used, rng);
    s.quests.reach = Math.max(s.quests.reach, run.wave);
    if (run.wave > s.bestWave) { s.bestWave = run.wave; newBest = true; }
    if (run.wave > 0) {
      const entry: RunEntry = { wave: run.wave, map: run.map, day: dayKey(now), used: run.used, kills: run.kills, ...(run.coop ? { coop: true } : {}), ...(cTier !== 'easy' ? { tier: cTier } : {}) };
      s.runs.push(entry);
      s.runs.sort((a, b) => b.wave - a.wave);
      // Each maze has its own ranking (per difficulty; solo and co-op apart): keep the best few of each.
      const seen: Record<string, number> = {};
      s.runs = s.runs.filter((r) => (seen[rankKey(r)] = (seen[rankKey(r)] || 0) + 1) <= META.chartSize);
      place = mazeRuns(s, entry.map, !!entry.coop, entry.tier ?? 'easy').indexOf(entry) + 1;
    }
  }
  give(s, reward);
  return { reward, newBest, place, firstClear, box };
}

// ---------- energy ----------

const ENERGY_MS = META.energy.regenMin * 60000;

/** Bring the regen clock up to `now`: +1 per interval while below the cap. Returns the energy in hand. */
export function tickEnergy(s: MetaState, now: number): number {
  const E = META.energy;
  if (s.energy >= E.max || !s.energyAt || now < s.energyAt) { s.energyAt = now; return s.energy; }
  const n = Math.floor((now - s.energyAt) / ENERGY_MS);
  if (n > 0) {
    s.energy = Math.min(E.max, s.energy + n);
    s.energyAt = s.energy >= E.max ? now : s.energyAt + n * ENERGY_MS;
  }
  return s.energy;
}

/** Milliseconds until the next point of energy, or 0 when at or above the cap. */
export function energyNextIn(s: MetaState, now: number): number {
  tickEnergy(s, now);
  return s.energy >= META.energy.max ? 0 : Math.max(0, s.energyAt + ENERGY_MS - now);
}

/** Pay for one game. False (and nothing spent) when there is not enough. */
export function spendEnergy(s: MetaState, now: number, cost: number = META.energy.cost): boolean {
  if (tickEnergy(s, now) < cost) return false;
  s.energy -= cost;
  return true;
}

/** Bonus energy (video, gifts). May go above the cap. */
export function addEnergy(s: MetaState, n: number, now: number): void {
  tickEnergy(s, now);
  s.energy += Math.max(0, Math.floor(n));
}

/** Spend Special Tokens on energy. False when there are not enough tokens. */
export function buyEnergy(s: MetaState, now: number): boolean {
  const E = META.energy;
  if (s.special < E.tokenCost) return false;
  s.special -= E.tokenCost;
  addEnergy(s, E.tokenGain, now);
  return true;
}

// ---------- online ----------

/** Every stage star earned, Easy + Hard + Hell (900 in all). Other players see this as a measure of experience. */
export function totalStars(s: MetaState): number {
  const sum = (a: number[]) => a.reduce((x, y) => x + (y || 0), 0);
  return sum(s.stages) + sum(Object.values(s.aheadStars ?? {})) + sum(Object.values(s.stagesHard)) + sum(Object.values(s.stagesHell));
}

const NAME_A = ['Squishy', 'Sleepy', 'Brave', 'Sweet', 'Bouncy', 'Toasty', 'Sunny', 'Lucky', 'Fluffy', 'Mighty'];
const NAME_B = ['Daifuku', 'Dango', 'Sakura', 'Matcha', 'Kinako', 'Yomogi', 'Warabi', 'Ichigo', 'Kuri', 'Goma'];
/** A fresh made-up player name, e.g. "BouncyDango42". */
/** The player types a name: 3 to 16 letters, numbers or spaces. Returns why it was refused, or null when set. */
export function setName(s: MetaState, raw: string): string | null {
  const name = raw.replace(/\s+/g, ' ').trim();
  if (name.length < 3) return 'Use at least 3 letters.';
  if (name.length > 16) return 'Use 16 letters or fewer.';
  if (!/^[\p{L}\p{N} ]+$/u.test(name)) return 'Use only letters, numbers and spaces.';
  if (nameBlocked(name)) return 'Please pick a kinder name.';
  s.name = name;
  return null;
}

/** Report another player's name: it is blocked for this player from now on. Returns false if already blocked. */
export function blockName(s: MetaState, name: string): boolean {
  const list = (s.blocked ??= []);
  if (!name || list.includes(name)) return false;
  list.push(name);
  if (list.length > BLOCK_MAX) list.splice(0, list.length - BLOCK_MAX);
  return true;
}
export const isBlocked = (s: MetaState, name: string): boolean => !!s.blocked?.includes(name);

export function rollName(s: MetaState, rng: Rng): string {
  s.name = NAME_A[rng.int(NAME_A.length)] + NAME_B[rng.int(NAME_B.length)] + (10 + rng.int(90));
  return s.name;
}
