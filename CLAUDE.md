# Mochi Guardians — project instructions for Claude Code

Read BRIEF.md before any work. It is the source of truth for rules, numbers and names. If code and BRIEF.md disagree, BRIEF.md wins unless a playtest note in docs/playtest.md overrides it.

## What this is
A cute mobile strategy game with two modes sharing one cast of 30 "mochi" characters:
1. **Guardians** — lane tower defence (10-wave levels, 4-element counter system, ground/air).
2. **Chess** — 8-player auto-battler vs bots (shop, merge, synergies, auto-fights).

Theme: squishy mochi critters (named after real mochi flavours) defend the Snack Village from the Spoiled (snacks gone wrong). All numbers in BRIEF.md are first-pass values; tune in tables, never in scattered constants.

## Stack (decided — do not relitigate)
- TypeScript, Vite, HTML5 Canvas 2D. No game engine.
- One package, folder per mode, shared `core/` for elements, units, combat maths, rendering helpers.
- Capacitor for iOS/Android wrapper (phase 2). Firebase for save/auth/leaderboards (phase 2). Nothing networked in phase 1.
- Portrait phone first. Must run at 60 fps on a 2020 mid-range Android.
- Data lives in `src/data/*.ts` as typed tables (towers, enemies, units, waves, maps, synergies). Balance edits touch data files only.

## How to work
- Start from `prototypes/td.html` and `prototypes/chess.html`: they are playable references for feel and rules. Port their logic into TypeScript modules; do not keep them as-is.
- Work in the phase order in BRIEF.md §12. Finish a phase, run its acceptance checks, commit, then move on.
- Every unit, tower and enemy is drawn in code (blobs + props) until real sprites exist. Keep a single `drawMochi()` so sprites can replace it later in one place.
- Keep a `docs/playtest.md` log: date, what was changed, why. Balance changes without a playtest reason are reverted.
- Tests: pure logic (element multipliers, economy, merge, synergy counting, battle sim determinism with a seeded RNG) gets unit tests. Rendering does not.
- Commit messages: `mode: what changed` (e.g. `chess: add Sneak class and trap tiles`).

## Hard rules (from design; do not change without asking)
- Element matrix: Earth > Water > Fire > Wood > Earth; ×1.5 / ×0.5; Neutral ×1 both ways; total clamp 0.4–2.0. Owner decision 2026-12-14 (replaces 2026-12-11): hits depend on difficulty (`TIER_RESIST`): not-effective ×0.7 / ×0.6 / ×0.5 and effective ×1.5 / ×1.65 / ×1.85 on Easy / Hard / Hell; lower clamp 0.4 / 0.3 / 0.2; Neutral ×1. Co-op uses Easy's.
- Auras do not stack; strongest applies.
- No early-call gold. Waves auto-start after 20 s.
- Sugar Mill produces only while a wave runs.
- Support is scarce in Chess: 3 of 30, single-tier synergy.
- Every melee/shooter has an on-hit effect; effect follows element (Wood poison, Water slow/freeze, Fire burn/explosive, Earth stun/knock-back, Neutral crit/pierce/bounce).
- Gear/mastery caps: +8% mastery, +15% per stat gear, +60% per loadout. Owner decision 2026-12-14: mochi levels can go past 10 after evolving (5 per star, up to 30, +2% each; `META.evolveLevels`), so one mochi's level bonus tops out at +80% (+94% with stars). Owner decision 2026-12-17: mochi start at 0★ and evolve 5 times (15/45/85/135/175 fragments), so levels go up to 35; 1★ keeps the Classic look; star bonus per star is set by the owner in the sheet.
- Colour-blind glyphs on every element everywhere: ▲ ● ✦ ✿ ○.
