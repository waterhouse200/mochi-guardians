// Online co-op: timing, the room filter choices and the player ranks. Tune here.
export const NET = {
  /** Room server: Cloud Run (project mochi-663da, asia-southeast1, service mochi-rooms). For a server on this Mac,
   *  build with VITE_ROOM_SERVER=ws://<this Mac's address>:8787. */
  url: ((import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_ROOM_SERVER) ?? 'wss://mochi-rooms-1029021958450.asia-southeast1.run.app',
  /** Game version for matching: phones only meet phones on the same one. 2 = 10 × 15 co-op boards (2026-12-16).
   *  3 = co-op follows the 200 waves (HP, mochi prices and damage, killer gets the Sugar), 2026-12-18. */
  ver: 3,
  /** The host seals one frame of commands this often (ms). */
  frameMs: 100,
  /** Simulation ticks per frame; tick length is frameMs / ticksPerFrame. */
  ticksPerFrame: 3,
  /** Both phones compare a state checksum every this many frames. */
  hashEvery: 20,
  /** "At least this many stars" choices for rooms and quick games. 300 = every Easy stage at three stars. */
  starFilters: [0, 50, 100, 300],
  /** Player ranks, by total stage stars (Easy + Hard + Hell, 900 in all). */
  ranks: [
    { stars: 0, name: 'Rookie' },
    { stars: 50, name: 'Bronze' },
    { stars: 100, name: 'Silver' },
    { stars: 300, name: 'Gold' },
    { stars: 600, name: 'Platinum' },
    { stars: 900, name: 'Legend' },
  ],
} as const;

export const TICK = NET.frameMs / NET.ticksPerFrame / 1000;

export function rankOf(stars: number): { stars: number; name: string } {
  let r: { stars: number; name: string } = NET.ranks[0];
  for (const k of NET.ranks) if (stars >= k.stars) r = k;
  return r;
}
