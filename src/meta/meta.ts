// Out-of-level progression. Pure logic: every function takes the state (and time / rng) and mutates it.
import type { Rng } from '../core/rng';
import type { MapId } from '../data/maps';
import { META } from '../data/meta';
import { RULES } from '../data/rules';
import { DEFAULT_LOADOUT, LOADOUT, TOWERS, type TowerId } from '../data/towers';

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
}

export interface MetaState {
  v: 1;
  candy: number;
  /** Special Tokens. Only `grantPack` adds to this. */
  special: number;
  /** Base damage rank, 0..10. */
  rank: number;
  frags: Record<TowerId, number>;
  /** Star upgrades bought per character, 0..4 (shown as 1..5 stars). */
  stars: Record<TowerId, number>;
  /** Time (ms) the Daily Surprise is next ready. */
  chestAt: number;
  cal: { claimed: number; lastDay: string };
  quests: { day: string; waves: number; kills: number; reach: number; claimed: string[] };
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
  /** The last run played, so Home can offer to pick it up again. */
  last: { mode: 'solo' | 'challenge'; map: MapId; coop: boolean; wave: number; won: boolean; stars: number } | null;
  /** Journey: best stars per cleared stage, in order. The next stage to play is `stages.length + 1`. */
  stages: number[];
}

const perChar = (v: number) => Object.fromEntries(LOADOUT.map((k) => [k, v])) as Record<TowerId, number>;

export function newMeta(): MetaState {
  return {
    v: 1, candy: 0, special: 0, rank: 0, frags: perChar(0), stars: perChar(0), chestAt: 0,
    cal: { claimed: 0, lastDay: '' },
    quests: { day: '', waves: 0, kills: 0, reach: 0, claimed: [] },
    solo: {}, bestWave: 0, milestones: [], runs: [], streak: { count: 0, lastDay: '' }, loadout: [...DEFAULT_LOADOUT], last: null, stages: [],
  };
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

/** Add or remove a guardian from the team. Returns false if the team is full. */
export function toggleLoadout(s: MetaState, id: TowerId): boolean {
  const i = s.loadout.indexOf(id);
  if (i >= 0) { s.loadout.splice(i, 1); return true; }
  if (s.loadout.length >= RULES.loadoutSize) return false;
  s.loadout.push(id);
  // Keep the bar in cast order so a guardian is always in the same place.
  s.loadout.sort((a, b) => LOADOUT.indexOf(a) - LOADOUT.indexOf(b));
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
  const today = dayKey(now);
  if (s.quests.day !== today) s.quests = { day: today, waves: 0, kills: 0, reach: 0, claimed: [] };
  if (s.streak.lastDay !== today) {
    const yesterday = dayKey(now - 86400000);
    s.streak = { count: s.streak.lastDay === yesterday ? s.streak.count + 1 : 1, lastDay: today };
  }
}

// ---------- upgrades ----------

/** Star Candy cost of the next base damage rank, or null at the cap. */
export function rankCost(s: MetaState): number | null {
  if (s.rank >= META.rank.max) return null;
  return Math.round(META.rank.baseCost * Math.pow(META.rank.growth, s.rank));
}

export function buyRank(s: MetaState): boolean {
  const c = rankCost(s);
  if (c === null || s.candy < c) return false;
  s.candy -= c;
  s.rank++;
  return true;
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
  return true;
}

export function metaBonus(s: MetaState): { rank: number; char: Record<TowerId, number> } {
  return { rank: s.rank, char: Object.fromEntries(LOADOUT.map((k) => [k, charBonus(s, k)])) as Record<TowerId, number> };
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
  for (const q of META.quests) if (questReady(s, q.id)) n++;
  for (const m of META.milestones) if (milestoneReady(s, m.wave)) n++;
  return n;
}

export function claimAll(s: MetaState, now: number, rng: Rng): Reward {
  const total = emptyReward();
  const add = (r: Reward | null) => { if (r) mergeRewards(total, r); };
  add(claimCalendar(s, now, rng));
  for (const q of META.quests) add(claimQuest(s, q.id, rng));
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
}

export function recordRun(s: MetaState, run: RunResult, now: number, rng: Rng): RunSummary {
  touchDay(s, now);
  s.last = { mode: run.mode, map: run.map, coop: !!run.coop, wave: run.wave, won: run.won, stars: run.stars };
  const reward = emptyReward();
  let newBest = false, place = 0, firstClear = false;

  s.quests.waves += run.wave;
  s.quests.kills += run.kills;

  if (run.mode === 'solo') {
    if (run.won && run.stage && !run.coop) {
      if (run.stage <= s.stages.length + 1) {
        const prev = s.stages[run.stage - 1];
        firstClear = prev === undefined;
        const full = META.solo.base + META.solo.perStar * run.stars;
        reward.candy += firstClear ? full : Math.round(full * META.solo.replay);
        if (prev === undefined || run.stars > prev) { s.stages[run.stage - 1] = run.stars; newBest = !firstClear; }
      }
    } else if (run.won) {
      const prev = s.solo[run.map];
      firstClear = prev === undefined;
      const full = META.solo.base + META.solo.perStar * run.stars;
      reward.candy += firstClear ? full : Math.round(full * META.solo.replay);
      if (prev === undefined || run.stars > prev) { s.solo[run.map] = run.stars; newBest = !firstClear; }
    }
  } else {
    const blocks = Math.floor(run.wave / 5);
    reward.candy += blocks * META.challenge.candyPer5;
    for (let i = 0; i < blocks * META.challenge.fragsPer5; i++) addFrags(reward, 1, run.used, rng);
    s.quests.reach = Math.max(s.quests.reach, run.wave);
    if (run.wave > s.bestWave) { s.bestWave = run.wave; newBest = true; }
    if (run.wave > 0) {
      const entry: RunEntry = { wave: run.wave, map: run.map, day: dayKey(now), used: run.used, kills: run.kills, ...(run.coop ? { coop: true } : {}) };
      s.runs.push(entry);
      s.runs.sort((a, b) => b.wave - a.wave);
      s.runs = s.runs.slice(0, META.chartSize);
      place = s.runs.indexOf(entry) + 1;
    }
  }
  give(s, reward);
  return { reward, newBest, place, firstClear };
}
