# Playtest log

Format: date · what changed · why. Balance changes without a playtest reason are reverted (CLAUDE.md).

## 2026-12-10 — Phase 1 port (Guardians core)

No balance numbers changed. `prototypes/td.html` was ported to TypeScript with every number moved into `src/data`.

Changed on purpose (not balance):
- Guardians renamed to BRIEF.md §3.2: Chilli Puff → Ichi, Bluebelle → Mimi, Sesame → Goma, Glow → Wabi, Dollop → Mitsu.
- `Math.random` replaced by a seeded RNG (`src/core/rng.ts`) so a level replays identically from a seed.
- Stats line said "3 targets" for Goma's Twin Kites (it hits 2). Now shows the real count.

Scripted-player check (`tests/clearable.test.ts`, 3 seeds per map, no Lost Puff shielding, branch A only):

| Map | Jars left | Stars |
|---|---|---|
| Meadow | 20, 20, 20 | 3, 3, 3 |
| Twin Bridges | 15, 14, 13 | 2, 2, 2 |
| Crossroads | 14, 14, 15 | 2, 2, 2 |
| Canyon | 14, 15, 19 | 2, 2, 2 |

Observations to test with a human before touching numbers:
- Meadow is 3-starred by a player that never reacts. Start Sugar 200 plus the long path may be too generous.
- Tip Jar (+3 per kill within 2 tiles) has no no-stack rule; several Mitsu near a choke multiply kill income.
- Taro Tots Tremor stuns 0.4 s roughly every 0.9 s; two overlapping can hold ground units almost permanently.
- Burn kills pay the bounty but not the Tip Jar bonus (prototype behaviour, kept).

## 2026-12-10 — Full-screen board, drawn markers, no zoom on tap

No balance numbers changed.
- The canvas now fills the whole play area; the 9×13 board scales to fit and grass continues into the margins.
- Entrance marker is a drawn mochi mallet, exit marker a drawn smiling Snack Jar (were 🚪 and 🏠 emoji).
- The bottom panel has a fixed height and the wave detail overlays the board. Why: owner reported the board zooming in and out when tapping a pad, caused by the panel changing height.

## 2026-12-10 — Branches told apart by shape, stars for level

No balance numbers changed. Owner request: each Lv3 branch must look different, no branch name on the board, stars under the guardian for level.
- Removed the branch name label and the square level pips; one to three gold stars sit under each guardian.
- Every branch now has its own prop: Pip longbow / three arrows, Taro stone mallets / fourth stomper, Ichi muzzle flame / fat barrel, Mimi ice crystal / cloud puffs, Goma tall red kite / two kites, Wabi blue lantern with sparks / big red lantern with flame, Mitsu big jam jar / jar with hopping coin.
