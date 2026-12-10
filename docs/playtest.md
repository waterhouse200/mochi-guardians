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

## 2026-12-10 — Menu, 200-wave Challenge, rewards

**Changed**
- Wave rule (owner direction): a wave is one enemy type, or two at most. Level 1 waves rewritten in `src/data/waves.ts`; the strip, the banner and the pre-run sheet state element and Air/Land for each type.
- New mode: Challenge, 200 generated waves (`src/data/challenge.ts`), same for every player. Boss every 10, air raid on every 7th of ten, Sugar Bunny on the 4th, Lost Puff on the 5th.
- HP scaling for the Challenge is 1 + 0.16(n−1) + 0.004(n−1)², not the brief's ×1.10 per wave. Reason: ×1.10 compounds to about 190 million× by wave 200, which no build can meet.
- Perk pick (1 of 3) after every 5th cleared wave; the 20 s timer waits for the pick.
- Sugar Forge: spend Sugar for +5% damage per level (150, ×1.22 each). Reason: with every pad built and upgraded there was nothing left to spend on.
- Tip Jar no longer stacks: one kill pays one tip (the best Tip Jar in reach). Reason: several Tip Jars around one kill zone paid +3 each per kill and outran every cost.
- Stun immunity 0.8 s after a stun ends. Reason: two or more Taro Tremor/Quake held ground enemies still for the whole lane.
- Menu with five tabs (Mochi, Upgrades, Home, Chart, Rewards): Daily Surprise every 20 h, 7-day login calendar, three daily quests, Challenge milestones, base damage ranks (+4% × 10), fragments for character stars (+2% each, +8% cap, in place of Mastery).
- Save is localStorage for now.

**Measured (scripted player, branch A only, first perk always, no Lost Puff taps)**
- Challenge on Meadow: clears 57–59 waves, Forge level 13–14.
- Level 1 with the new waves: Meadow 3 stars; Twin Bridges 1–2; Crossroads 1–2; Canyon 2.

**Open**
- Chart is this device only; tier rows are targets, not players.
- Co-op is a "Coming soon" card: same-device or online is not decided.
- Not tested on a real Android phone.

## 2026-12-10 — Co-op, same device

**Changed** (owner direction: co-op is two players on one device)
- Co-op card on Home opens the same pre-run sheet, with Challenge or Level 1.
- The cast is split so the players need each other: Player 1 (pink) builds Pip, Taro Tots, Ichi; Player 2 (blue) builds Mimi, Goma, Wabi; both build Mitsu. Which slot is tapped says who is paying, so there is no turn switch.
- Each player has a purse and starts with 60% of the map's Sugar. Kill Sugar, wave bonuses, Lost Puff and perk Sugar are split evenly; a Sugar Mill and its tips pay the owner. Upgrades and sells use the owner's purse.
- Give button moves 25 Sugar to the partner. The Forge is paid half each.
- Guardians sit on a pink or blue mat to show the owner. Co-op runs are tagged on the Chart.

**Open**
- Not played by two people yet. Watch: whether Player 2 (no cheap all-rounder) feels starved early, and whether 60% start Sugar each is too generous.

## 2026-12-11 — Co-op: a lane each, merging in the centre

**Changed** (owner direction: both players fight their own lane, with a shared centre where the lanes merge; replaces the split-cast co-op of 2026-12-10)
- New co-op map Twin Lanes: Player 1's lane winds down the left, Player 2's down the right, they merge at row 9 and share one exit. Twin Bridges is also playable in co-op. Co-op is offered on these two maps only.
- Ground is zoned: left of centre is Player 1's (pink), right is Player 2's (blue), the centre column and the merged stretch are shared (violet). The pad tapped decides who pays; shared pads cost half each, and shared guardians refund and earn half each.
- Both players have the full cast again. Reason: each now has to answer Air and Land in their own lane alone.
- Enemy Sugar goes to the player whose lane the enemy came down. Wave bonus and perk Sugar stay split evenly.
- Co-op waves alternate lanes so each player gets half (the odd enemy and bosses take the heavy lane, which flips each wave). Reason: the 60/40 rule gave 6 of 8 to one player on wave 1.

**Open**
- Not played by two people yet. Watch whether the boss lane feels unfair to the player who gets it, and whether the shared centre gets used or ignored.
