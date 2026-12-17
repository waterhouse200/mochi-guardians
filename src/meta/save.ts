import { META } from '../data/meta';
import { BLOCK_MAX, nameBlocked } from '../data/names';
// Local save. localStorage for now; BRIEF §10 P3 moves this to IndexedDB and then cloud save.
import { SPECIAL } from '../data/towers';
import { RANK_TOP, cleanLoadout, evolveLook, initTeams, newMeta, type MetaState } from './meta';

export const SAVE_KEY = 'mochi-guardians-save-v1';
const KEY = SAVE_KEY;

export interface Store {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

export function loadMeta(store: Store): MetaState {
  const base = newMeta();
  try {
    const raw = store.getItem(KEY);
    if (!raw) return base;
    const data = JSON.parse(raw) as Partial<MetaState>;
    if (data.v !== 1) return base;
    // Merge over defaults so saves from older builds pick up new fields and new characters.
    const mine = (l: unknown) => cleanLoadout(l).filter((k) => !SPECIAL.includes(k) || (Array.isArray(data.owned) && data.owned.includes(k)));
    const out: MetaState = {
      ...base, ...data,
      frags: { ...base.frags, ...data.frags },
      tier: data.tier === 'hard' || data.tier === 'abyss' ? data.tier : 'easy',
      stagesHard: { ...data.stagesHard },
      stagesHell: { ...data.stagesHell },
      owned: Array.isArray(data.owned) ? data.owned.filter((k) => SPECIAL.includes(k)) : [],
      // Saves from before 0★ existed: each mochi moves up one star, so nobody loses a look, levels or power.
      stars: Object.fromEntries(Object.keys(base.stars).map((k) => { const v = Math.max(0, Math.floor(Number(data.stars?.[k as keyof typeof base.stars]) || 0)); return [k, Math.min(META.star.need.length, data.starsV === 2 ? v : v + 1)]; })) as typeof base.stars,
      starsV: 2,
      skins: { ...base.skins },
      looksOwned: {},
      // Saves from before levels were per mochi had one shared `rank`: every mochi keeps at least that level.
      ranks: Object.fromEntries(Object.keys(base.ranks).map((k) => [k, Math.max(0, Math.min(RANK_TOP, Math.floor(Math.max(Number(data.ranks?.[k as keyof typeof base.ranks]) || 0, Number((data as { rank?: number }).rank) || 0))))])) as typeof base.ranks,
      cal: { ...base.cal, ...data.cal },
      quests: { ...base.quests, ...data.quests },
      weekly: { ...base.weekly, ...data.weekly },
      streak: { ...base.streak, ...data.streak },
      loadout: mine(data.loadout),
      special: typeof data.special === 'number' && data.special > 0 ? Math.floor(data.special) : 0,
      stages: Array.isArray(data.stages) ? data.stages.filter((n) => typeof n === 'number') : [],
      // Saves from before energy existed start with the full opening amount.
      energy: typeof data.energy === 'number' && data.energy >= 0 ? Math.floor(data.energy) : META.energy.start,
      energyAt: typeof data.energyAt === 'number' && data.energyAt > 0 ? data.energyAt : 0,
      // A name the filter now refuses is dropped; a fresh made-up one replaces it.
      name: typeof data.name === 'string' && !nameBlocked(data.name) ? data.name.slice(0, 16) : '',
      ...(Array.isArray(data.blocked) ? { blocked: data.blocked.filter((n): n is string => typeof n === 'string').slice(-BLOCK_MAX).map((n) => n.slice(0, 16)) } : {}),
      account: data.account && (data.account.kind === 'guest' || data.account.kind === 'gamecenter')
        ? { kind: data.account.kind, ...(typeof data.account.gcName === 'string' ? { gcName: data.account.gcName.slice(0, 40) } : {}), ...(typeof data.account.gcId === 'string' ? { gcId: data.account.gcId.slice(0, 80) } : {}) }
        : null,
      // Saves from before the tour existed see it once too.
      tourDone: data.tourDone === true,
      ...(data.coachDone === true ? { coachDone: true } : {}),
      ads: data.ads && typeof data.ads.day === 'string'
        ? { day: data.ads.day, energy: Number(data.ads.energy) || 0, double: Number(data.ads.double) || 0, sugar: Number(data.ads.sugar) || 0, plays: Number(data.ads.plays) || 0 }
        : { day: '', energy: 0, double: 0, sugar: 0, plays: 0 },
      pro: data.pro === true,
      proPlan: data.proPlan && typeof data.proPlan.until === 'number' ? { until: data.proPlan.until, nextGems: Number(data.proPlan.nextGems) || data.proPlan.until, monthly: Number(data.proPlan.monthly) || 0 } : null,
      proSkinGiven: data.proSkinGiven === true,
      lookVouchers: typeof data.lookVouchers === 'number' && data.lookVouchers > 0 ? Math.floor(data.lookVouchers) : 0,
      adFree: data.adFree && typeof data.adFree.day === 'string' ? { day: data.adFree.day, streak: Number(data.adFree.streak) || 0 } : { day: '', streak: 0 },
    };
    // Looks: older saves wear the newest evolution they have; never one that is not unlocked.
    for (const k of Object.keys(base.stars) as (keyof typeof base.stars)[]) { const v = data.skins?.[k]; const own = Array.isArray(data.looksOwned?.[k]) ? data.looksOwned![k]!.filter((n) => META.special.looks.some((l) => l.id === n)) : []; if (own.length) out.looksOwned[k] = own; out.skins[k] = typeof v === 'number' && Number.isInteger(v) && v >= 0 && (v <= evolveLook(out.stars[k]) || own.includes(v)) ? v : evolveLook(out.stars[k]); }
    delete (out as { rank?: number }).rank; // the old shared rank now lives in `ranks`
    // Saves from before team sets: the one line-up becomes Set 1 and the other sets start as copies of it.
    initTeams(out, Array.isArray(data.teams) ? data.teams.slice(0, META.teamSets).map(mine) : [out.loadout], typeof data.team === 'number' ? data.team : 0);
    return out;
  } catch {
    return base;
  }
}

/** The save as text, exactly as kept on the phone (and copied to the cloud). */
export function saveText(s: MetaState): string {
  return JSON.stringify(s);
}

export function saveMeta(store: Store, s: MetaState): void {
  try {
    store.setItem(KEY, saveText(s));
  } catch {
    // Storage full or blocked: the game still runs, progress just is not kept.
  }
}
