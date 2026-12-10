// Local save. localStorage for now; BRIEF §10 P3 moves this to IndexedDB and then cloud save.
import { SPECIAL } from '../data/towers';
import { cleanLoadout, newMeta, type MetaState } from './meta';

const KEY = 'mochi-guardians-save-v1';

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
    return {
      ...base, ...data,
      frags: { ...base.frags, ...data.frags },
      tier: data.tier === 'hard' || data.tier === 'abyss' ? data.tier : 'easy',
      stagesHard: { ...data.stagesHard },
      stagesHell: { ...data.stagesHell },
      owned: Array.isArray(data.owned) ? data.owned.filter((k) => SPECIAL.includes(k)) : [],
      stars: { ...base.stars, ...data.stars },
      cal: { ...base.cal, ...data.cal },
      quests: { ...base.quests, ...data.quests },
      streak: { ...base.streak, ...data.streak },
      loadout: cleanLoadout(data.loadout).filter((k) => !SPECIAL.includes(k) || (Array.isArray(data.owned) && data.owned.includes(k))),
      special: typeof data.special === 'number' && data.special > 0 ? Math.floor(data.special) : 0,
      stages: Array.isArray(data.stages) ? data.stages.filter((n) => typeof n === 'number') : [],
    };
  } catch {
    return base;
  }
}

export function saveMeta(store: Store, s: MetaState): void {
  try {
    store.setItem(KEY, JSON.stringify(s));
  } catch {
    // Storage full or blocked: the game still runs, progress just is not kept.
  }
}
