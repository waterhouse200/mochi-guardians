// Co-op rankings, kept by the room server. Pure functions over a plain object so they can be tested and saved as JSON.
//
// One ranking per co-op map and difficulty (2 maps × Easy/Hard/Hell = 6). A player shows on a map only at the
// hardest difficulty they have scored on there: after a Hell game they leave that map's Easy and Hard lists.
// The overall ranking adds up each player's best on every map, with harder difficulties worth more per wave.
// Players with the same score share a place, and the next place skips: 1, 1, 3.

export const TIERS = ['easy', 'hard', 'abyss'];
/** Overall points per wave cleared, by difficulty. Owner decision 2026-12-12: Hard weighs more than Easy. */
export const WEIGHT = { easy: 1, hard: 2, abyss: 3 };
/** Places shown on each ranking. */
export const TOP = 10;

/** board: { [name]: { [map]: { tier, wave } } }. Returns true if the board changed. */
export function record(board, name, map, tier, wave) {
  if (!name || !TIERS.includes(tier) || !(wave > 0)) return false;
  const me = (board[name] ??= {}), cur = me[map];
  const up = !cur || TIERS.indexOf(tier) > TIERS.indexOf(cur.tier) || (tier === cur.tier && wave > cur.wave);
  if (up) me[map] = { tier, wave };
  return up;
}

/** Rows with places (1, 1, 3…), highest score first; only places up to TOP. */
function places(list) {
  list.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const pos = i > 0 && list[i].score === list[i - 1].score ? out[i - 1].pos : i + 1;
    if (pos > TOP) break;
    out.push({ pos, name: list[i].name, score: list[i].score });
  }
  return out;
}

/** One map at one difficulty; score is the waves cleared. */
export function mapBoard(board, map, tier) {
  const list = [];
  for (const [name, maps] of Object.entries(board)) if (maps[map]?.tier === tier) list.push({ name, score: maps[map].wave });
  return places(list);
}

/** Everyone, every map: score is the sum of waves × difficulty weight. */
export function overallBoard(board) {
  return places(Object.entries(board).map(([name, maps]) => ({ name, score: Object.values(maps).reduce((a, r) => a + r.wave * WEIGHT[r.tier], 0) })));
}

/** All 7 rankings for the given maps, as sent to the phones. */
export function allBoards(board, maps) {
  const out = { maps: {}, overall: overallBoard(board), weight: WEIGHT };
  for (const m of maps) for (const t of TIERS) out.maps[`${m}|${t}`] = mapBoard(board, m, t);
  return out;
}
