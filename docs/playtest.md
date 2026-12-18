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

## 2026-12-11 — Full cast of 12 and six bosses

**Changed** (owner direction: add the 5 missing guardians and the bosses, BRIEF §3.2 and §3.3)
- Guardians added: Macchi (Wood, Land, root + poison), Kuri (Earth, Land, siege splash), Sobe (Fire, Air, chain burn), Yuki (Water, Air, slow pulse), Yomo (Wood, both, +10% to guardians touching it). Each has two Lv3 branches with their own art.
- You now bring 6 guardians into a level (BRIEF §3.1), picked on the pre-run sheet and saved. All 12 are unlocked from the start; level-gated unlocks are not built.
- Bosses added: Scorch, Slurp, Grandpa Gourd, Rock Cake Colossus, The Hungry Kite, plus the Stale Macaron Tortoise the Colossus needs. The Challenge cycles the six in order from wave 10. Level 1 keeps The Glutton.
- New perk: Wood Surge.

**First-pass numbers and stand-ins (not in the brief)**
- Macchi 8 dmg at 1.0/s + 10/s poison (brief: "18 dps incl. DoT"). Poison lasts 3 s, does not stack, uses the element matrix.
- Kuri 70 dmg, 0.4/s, range 3.6, splash 1.3. Base knock-back 0.2 tiles so it has an on-hit effect; Caltrops is knock-back 0.6 tiles, not trap tiles.
- Sobe 28 dmg, 1.0/s, range 3.0, jumps within 1.6 tiles. Yuki 14 dmg pulse, 0.8/s, range 2.2.
- Yomo: "adjacency affinity" does not exist yet, so it is a damage-only ring of radius 1.5 that follows the no-stack rule. Bloom is ring 2 with Wood allies at +20%. Canopy is +0.4 range, standing in for "ignore fog" until fog exists.
- Spores is poison spread within 1.5 tiles, standing in for a poison floor.
- Boss HP: Scorch 800, Slurp 850, Gourd 800, Colossus 1000, Kite 600. Abilities are first used at half their interval. Scorch and Gourd pick the nearest working guardian within 2.5 tiles every 8 s.
- Units a boss spawns pay no Sugar. Reason: Gourd's Leaf Buns would otherwise be an endless Sugar farm.
- Gourd, Colossus and Kite always bring Leaf Buns, Tortoises and Flour Ghosts as their escort, so a boss wave still shows two types.

**Measured (scripted player, old seven guardians only, Meadow)**
- Challenge: clears 43–58 waves (was 57–59 with Glutton only). The Kite on wave 60 and Scorch's 10 s burn-out are the likely walls.

**Open**
- The new guardians have not been played by a person, so their numbers are untested for feel.

## 2026-12-11 — Five levels with bars, three-way split, Chef Momo, seven more Spoiled

**Changed** (owner direction: split further, 2 more levels after the Lv3 split, max 5, bars not stars, specialities such as Air only / buff ring / half-map range; add Chef Momo and the missing enemies)
- Guardians now have 5 levels: Lv1, Lv2, the split at Lv3, then Lv4 and Lv5 on the chosen path. Five bars under each guardian replace the stars.
- Lv4 costs 1.8× build, Lv5 2.4×. Each gives ×1.3 damage and +0.2 range; aura guardians get +5% buff; the Sugar Mill +1 Sugar per tick. First-pass numbers.
- Pip now splits three ways: Longshot (range 6, +60% damage, half speed, crits), Sky Watch (Air only, double damage, 3 fliers), Banner (keeps shooting; allies within 1.5 tiles +15% damage and speed, inside the no-stack rule). Ranger and Volley are gone. The other 11 guardians keep their two paths.
- Hero: Chef Momo stands on the jars, shoots the lead enemy anywhere (6 dmg, 1/s, 20% crit, about 30% of a Pip) and has Meteor: 160 Fire on a 3×3 block, Air and Land, burn +30%, 45 s cooldown that only runs during a wave. Hero damage takes the menu rank, perks and forge. Hero ranks and relics are not built.
- Spoiled added (BRIEF §3.3): Burnt Crust (Bodyguard), Chilli Spark, Freezer-Burn Hare (cannot be slowed), Spilled-Tea Ray (Water-immune until a 20% HP shield breaks), Mould Spore (heals ground units 2%/s within 1.2 tiles), Fungus Toad (50-point shield to the unit ahead every 6 s), Honey Bee (air bounty). The Tortoise is now slow-proof too, as in the brief.
- Challenge: they unlock from wave 8 to 17. A Crust always comes with runners and a Spore with ground tanks. The bounty wave alternates Bunny and Bee. Level 1 waves are unchanged.

**Measured (scripted player, now levels to Lv5 and uses the hero; old guardians only)**
- Level 1: Meadow 3★, Twin Bridges 2★, Crossroads 2★, Canyon 2★.
- Challenge on Meadow: 59–67 waves (was 43–58). Lv4/Lv5 and the Meteor are the gain; the 200-wave curve has not been retuned for them.

**Open**
- "Bosses take slows at half" from the brief is still not built.
- Not played by a person.

## 2026-12-11 — Sugar Mill slowed down

**Changed** (owner direction: Sugar came too fast and too easily, people would spam mills; upgrades should add Sugar, never shorten the time)
- Mitsu: 2 Sugar every 10 s while a wave runs (was 1 every 3 s, 2 s at Lv2).
- Upgrades add Sugar only: Lv2 3 per tick, Jam Jar 5, then +1 at Lv4 and Lv5. The 10 s never changes.
- Tip Jar: +1 Sugar per kill within 2 tiles (was +3), and its mill gives 3 per tick.
- Menu stars no longer shorten Mitsu's timer, so Mitsu's stars currently give nothing.

**Measured**
- Waves lasted 7–27 s (mostly about 10 s) against a strong scripted defence, so a 60-Sugar mill made 2–6 Sugar a wave and paid back in roughly 10–25 waves. That is slower than the "3 rounds or more" floor and never pays back inside the 10-wave level.

## 2026-12-11 — Mochi redesign and in-game interface pass

**Changed** (owner direction: guardians all looked like the same blob with a different item, items were unclear, and the interface needed to catch up with other TD games)
- Each guardian now has its own body shape, dark outline, markings and expression: Pip round, Ichi strawberry, Mimi water drop, Goma rice-ball triangle, Wabi cube, Mitsu squat pot with syrup, Macchi leafy bush, Kuri chestnut, Sobe tall grilled block, Yuki snowman, Yomo low herb bun. Taro Tots stay a crew of three.
- Held items are drawn 30% larger.
- Build cards show the guardian itself, with its element badge, instead of a coloured dot.
- The selected-guardian panel shows a portrait and three stat chips (damage, speed, range) with one short effects line, instead of one long sentence.
- The Meteor button is round with a cooldown ring.
- A thin progress bar under the wave strip fills as the wave is spawned and killed.

**Not changed**
- Enemies still share one blob body with add-ons. The menu screens were not restyled. No numbers changed.

## 2026-12-11 — Enemy redraw and path shapes

**Changed** (owner direction: redraw the enemies; a Lv3 split must change the guardian's shape, not only its size)
- Every Spoiled has its own outlined silhouette, face and markings (crumb chunk, boulder, loaf, pleated dumpling, ragged ghost, bat with scalloped wings, chilli, and so on). Bosses: Glutton wide with a bib, Scorch flame-drop with horns, Slurp jelly dome, Gourd two-ball gourd, Colossus block, Kite diamond.
- Each Lv3 path now changes the guardian's body shape (for example Pip: pointed cap / diamond / loaf; Kuri: boulder / spiky chunk). Markings and face stay, so the guardian is still recognisable.
- Drawing only; no numbers changed.

## 2026-12-11 — Home screen as a scene

**Changed** (owner direction: home and menu should feel like a game lobby: menus at the sides, not tabs at the bottom, and the middle shows where the player left off)
- Bottom tab bar removed. Home is one scene: sky, hills, drifting clouds and the player's current team standing in the village. Tap the scene and the team hops and cheers.
- Side rails: Mochi and Upgrades on the left; Daily Surprise (with countdown), Rewards and Chart on the right. Each opens as a page with a Home back button. Red dots still mark things to claim.
- Middle card "Where you left off": last mode and map, how far the last run got, progress to the next tier, and one Continue button that reopens the pre-run sheet on that mode and map. New players see "Start here" (Level 1 on Meadow).
- Challenge, Solo and Co-op sit in a row at the bottom.
- The save now records the last run played (`last`). No balance numbers changed.

## 2026-12-11 — Inner pages restyled

**Changed** (owner direction: restyle Mochi, Upgrades, Chart and Rewards to match the new home)
- All four share a sky header with a chunky Home button, raised cards and short help text at the bottom.
- Mochi: one guardian on a stage (big portrait, element, stars, fragments, upgrade, add/remove from team) with the whole cast as tappable tiles underneath.
- Upgrades: rank ring, one buy button, a power bar per guardian.
- Chart: three stat tiles, gold/silver/bronze places, team portraits on each run.
- Rewards: calendar as tiles with a wide Day 7, quests, milestones as a track.
- No numbers changed.

## 2026-12-11 — Twin Bridges redrawn

**Changed** (owner direction: on a tall phone, split co-op players top and bottom instead of left and right; bend the lanes so guardians can hit both; make the merged lane longer)
- Player 1's lane runs across the top and Player 2's across the bottom. Each bends back toward the middle, they merge on the left, and the merged lane winds through the centre to the jars on the right.
- Zones: rows 0–3 Player 1, rows 9–12 Player 2, rows 4–8 shared. A guardian in row 4 or 8 reaches both a player's own lane and the merged lane.
- Each lane is now 29 tiles (was 15); the merged stretch is 11 tiles (was 3).
- Solo also uses this map, so Twin Bridges is easier there: enemies spend about twice as long under fire. HP and wave numbers were not retuned; needs a hand playtest.

## 2026-12-11 — Twin Bridges: straight middle lane as the border

**Changed** (owner direction: the merged lane should be a straight line; players must not build across the other player's side; a tree on the middle so nobody builds there)
- The merged lane is now one straight line along row 6 (8 tiles), from the left join to the jars.
- That lane is the border. Player 1 owns every row above it, Player 2 every row below. There is no shared ground on this map; the one free tile on the row holds a tree.
- Rows 4–5 (Player 1) and 7–8 (Player 2) still reach both the player's own lane and the merged lane.
- Each lane is 25 tiles. Not retuned; needs a hand playtest.

## 2026-12-11 — Journey of 100 stages, Twin Lanes split, home and style pass

**Changed** (owner direction: a level map of steps 1 to 100 where mazes repeat but the environment, theme and enemies change; Twin Lanes top and bottom like Twin Bridges; no level bars on the home screen; mochi walking about on the home screen; nicer top bar and backgrounds; clearer wording than "Need 10 more"; tidy the in-level build bar)
- Journey: 100 stages in 10 worlds of 10 (`src/data/stages.ts`). The four solo mazes rotate; each world has its own board colours, favoured elements and boss. Stage 1 is still the hand-made Level 1. Clearing a stage opens the next; stars are kept per stage. This replaces the old per-map Solo list.
- Stage waves are generated (`src/guardians/stages.ts`): two types at most, bounty on wave 4, Lost Puff on 5, air raid on 7, world boss on 10, 75% of waves from the world's elements.
- First-pass numbers, in the table: +2% enemy HP per stage, wave size +0.03 per stage (cap 30), +4 starting Sugar per stage.
- Scripted bot with no meta upgrades: 3 stars on stages 2, 5 and 10; 1 star on 35; loses on wave 10 at stage 20, wave 9 at 50, wave 6 at 75, wave 7 at 100. Needs hand playtesting; later stages are meant to need upgrades.
- Twin Lanes: Player 1 zigzags across the top, Player 2 across the bottom, meeting in one straight lane along the middle, which is the border. No map has shared ground now; the shared-guardian code is still there but unused.
- Home: the team strolls and jumps around the hill in the current world's colours, without level bars. The middle card is the journey: five steps around the current stage and one Play button. Challenge and Co-op sit below.
- New Stage Map page with all 100 steps. One top bar everywhere (game name on Home; Home button and page name on pages). Framed column and softer backdrop on wide screens.
- Mochi page: "Collect N more fragments to upgrade X to N★" instead of "Need N more".
- In-level panel is centred at phone width so build cards no longer stretch or clip on a wide screen.

## 2026-12-11 — Stage difficulty tuned so later stages are beatable

**Why:** the first-pass curve was too steep. The scripted bot (ignores elements, no reflexes) lost from about stage 20 with no upgrades, and lost 22 of 100 stages even with one base-damage rank per 8 stages.

**Changed** (all in `src/data/stages.ts`)
- Enemy HP per stage: +2% → +1.2% (stage 100 is ×2.19, was ×2.98).
- Starting Sugar per stage: +4 → +6.
- Boss wave escort: 60% → 45% of the wave's size.
- New `runnerCost: 1.4`: fast runners count 40% more toward a wave's size, so swarms of them are smaller. A boss plus 12 Chilli Sparks on Canyon was the one stage the bot could never clear.

**Result, bot on all 100 stages**
- With one base-damage rank per 8 stages (rank 10 from stage 80): clears all 100 on seeds 11, 22 and 33. Mostly 2–3 stars; 1 star is common on Canyon and Crossroads.
- With no upgrades at all: clears 96 of 100 (loses 32, 76, 99, 100, all on Canyon or the last world).
- Not hand-played. A person who matches elements should find it easier than the bot does; if late stages feel too easy, raise `hpPerStage` first.

## 2026-12-11 — Ranking on Challenge entry, co-op rewards shown, Special Tokens

**Changed** (owner direction: show the ranking when entering the 200-wave Challenge; co-op must give tokens too; add a special token that can only be bought)
- The Challenge pre-run sheet (solo and co-op) shows "Your ranking": the top three runs and the next tier.
- Co-op already paid Star Candy and fragments and went on the ranking; the co-op sheet now says so, and tests cover both co-op modes. One device has one save, so the reward goes to that save, not to each player separately.
- Special Tokens (`META.special`): a second currency that only `grantPack` can add. Nothing in play gives them (tested). Spend: 3 for an extra Daily Surprise (free timer untouched), 8 for 3 fragments per team guardian. Neither passes the 5★ / rank 10 caps.
- Shop page and a token counter in the top bar. Packs of 10, 30 and 80 are listed but cannot be bought: phase 1 has no store or payments. No prices are set.

## 2026-12-11 — Stage treasure box, Easy/Hard/Hell, special mochi, token uses, brighter home

**Why:** owner direction. Fragments should line up with the mochi they are for; each stage clear should open a treasure box that upgrades a mochi; tokens should raise attack and buy special mochi; players pick Easy, Hard or Hell; the 10-wave list should be summarised; home panels looked flat.

**Changed**
- Stage treasure box (`META.stageBox`): first clear gives 4 fragments (8 on boss stages), all to one guardian used in the run: the one closest to its next star. Replays give 1. Hard ×1.5, Hell ×2. Fragments are drawn on the guardian's portrait in every reward.
- Difficulty per stage: Hard opens once the stage is cleared on Easy, Hell once cleared on Hard. Journey HP: Hard ×1.3, Hell ×1.6 (`STAGES.tierHp`). The choice is remembered and shown on home, the Stage Map and the stage sheet.
- Special Tokens now also buy: attack rank +1 for 4 (same 10-rank cap) and two special mochi at 40 each: Saku (Wood, petals hit 2 targets, Air and Land, poison) and Kina (Earth, drum pulse, stun and knock-back). Side-grades inside the normal cost and power bands.
- Stage sheet: the 10 rows are now "What is coming" (totals by element and Air/Land, boss, what to bring), with the full list behind "See all 10 waves".
- Home and pages: coloured side buttons, paper journey board, candy pills in the top bar, patterned sky on inner pages.

**Bot (ignores elements, rank 10, no stars), all 100 stages, 2 seeds**
- Hard: clears 97–98. Hell: clears about 80; losses are mostly boss waves on Canyon and Crossroads. Intended to need element counters and stars. Not hand-played.
- Saku and Kina are not in the bot's build order, so their balance is untested.

## 2026-12-11 — Line-up on the Mochi page, bonus critters explained, candy theme on every page

**Why:** owner direction. The team should be set where upgrading happens, not on the stage sheet; "Sugar Bunny ×1" on the wave list was not understood; buttons, logo and inner pages looked flat and boring; stars under a level were too small.

**Changed** (no balance numbers touched)
- Stage sheet: the team is shown as six faces with "Change team or upgrade", which opens the Mochi page. The Mochi page has a "Your line-up" strip on top; add, take out and star upgrades all happen there.
- Bonus critters: chips read "Bonus: Sugar Bunny +40 Sugar", and "What is coming" says in a sentence what the Sugar Bunny / Honey Bee and the Lost Puff do.
- Look: glossy buttons with a shine on the main one, a drawn mochi logo, three large stars under every cleared level (earned ones gold), sparkles and sun rays on home, bobbing icons, and each inner page (Mochi, Upgrades, Shop, Rewards, Chart, Stage Map) in its own colour with paper cards and drifting dots. Motion is off when the device asks for reduced motion.
- Not restyled: the pre-run sheet, pop-ups and the in-level HUD stay dark.

## 2026-12-11 — Levels are per mochi, and cost more

**Why:** owner direction. One shared "base damage rank" raised every mochi at once; the level should belong to the mochi selected, and levelling should be hard enough that not everyone ends up at max.

**Changed**
- `META.rank` is now each mochi's own level (0–10, still +4% per level, still +40% at most). Buying a level raises that mochi only.
- Cost of the next level: 30 × 1.45^level Star Candy (was 20 × 1.3^rank, shared). One mochi to Lv 10 is about 2,670 Star Candy (the old shared rank was about 850 for the whole cast); a stage first clear pays about 60.
- Tokens can pay for a level instead: its Star Candy cost ÷ 25, rounded up (2 for the first level, 34 for the last). The flat "attack rank for 4 tokens" in the Shop is gone.
- Chef Momo uses the average level of the line-up, rounded down (the hero used the shared rank before).
- Old saves: the shared rank becomes that level on every mochi, so nothing already bought is lost.
- UI: level badge, pips and "Level up" on the selected mochi on the Mochi page; the Upgrades page lists each mochi with its own level and price.

**Not checked:** the stage curve was tuned with a bot holding a shared rank that grew by one every 8 stages. With per-mochi costs a player will have less power at the same stage, so late stages are harder than that sweep showed. Needs a re-sweep or a hand playtest before the numbers are trusted.

## 2026-12-11 — Re-check of the stage curve after per-mochi levels; worlds are 20 stages; home shows the world

**Why:** owner asked for the stages to be re-tuned against the new level costs, for the environment to change every 20 stages, and for the line-up on the home screen to stand on the ground of that environment instead of floating in the sky.

**Stage curve (bot, seeds 11 and 22, Easy).** The bot spends only stage first-clear Star Candy, spread evenly over six mochi (it builds four of them), with Chef Momo at the average level. It reaches about Lv 2–3 by stage 10, Lv 5 by stage 40, Lv 7–8 by stage 100. It clears all 100 stages on both seeds: mostly 2 stars, 1 star on about one stage in eight from stage 28 on. Spending on four mochi instead of six gives the same result with more 3-star clears. **No stage numbers were changed**: the curve already holds under the new costs. Nobody reaches Lv 10 from the journey alone. Not hand-played; Hard and Hell were not re-swept.

**Changed**
- `STAGES.perWorld` 10 → 20, and the journey uses five worlds: Snack Meadow, Sugar Shore, Ember Oven, Frosted Peak, Spoiled Core. The other five looks are kept in `SPARE_THEMES` for later. A world's Spoiled elements and boss now last 20 stages.
- Home screen: the sky, far scenery and ground are painted for the world of the stage you are on (trees and flowers, sea and palms, volcanoes and embers, snowy peaks and snowfall, dark spires and glowing wisps). The line-up walks on the ground band just above the journey card; nearer ones are lower and bigger.
- Stage map: a world card holds 20 stages in four rows.
- New test `tests/afford.test.ts` keeps "every Easy stage is clearable with the levels its rewards pay for".

## 2026-12-11 — The solo 200-Wave Challenge uses one-lane mazes only

**Why:** owner direction. The solo Challenge offered Twin Bridges and Crossroads, which are two-lane mazes and read as a paired game. Two lanes belong to co-op.

**Changed**
- New `SOLO_MAPS`: Meadow, Canyon and two new one-lane mazes, Ribbon Road (three long columns) and Honey Hook (two wide sweeps, top middle to bottom middle). Both start with 220 Sugar, first-pass.
- The solo Challenge sheet lists `SOLO_MAPS`; co-op still lists the co-op mazes. The journey still rotates Meadow, Twin Bridges, Crossroads and Canyon.
- The ranking on the sheet is split: solo runs on the solo sheet, co-op runs on the co-op sheet.

**Checked:** a bot gets past wave 10 on both new mazes (test). Not hand-played; how deep each maze lets a player go compared with Meadow is unknown.

## 2026-12-11 — The journey uses the one-lane mazes too

**Why:** owner direction: single-player modes should not use two-lane mazes.

**Changed:** `STAGES.mazes` is now `SOLO_MAPS` (Meadow, Canyon, Ribbon Road, Honey Hook, in rotation). Twin Bridges and Crossroads are co-op only (Crossroads is currently in no mode). No stage numbers changed.

**Checked (bot, seed 11, Easy, levels paid for by stage rewards only):** all 100 stages clear. Stars are 3 on most of stages 1–22, mostly 2 after that, with 1 star on seven stages from stage 55 on; the bot ends at Lv 7–8. That is close to the curve on the old mazes. Stars and best scores already saved for a stage number are kept even where that stage's maze changed. Not hand-played.

## 2026-12-11 — Hard and Hell re-checked on the one-lane mazes

**Why:** owner asked for Hard and Hell to be re-run after the journey moved to the one-lane mazes.

**How (bot, seeds 11 and 22):** one continuous save. The bot plays Easy 1–100, then Hard 1–100, then Hell 1–100, buying levels only with stage first-clear Star Candy (×1.5 on Hard, ×2 on Hell) spread over six mochi. Star upgrades from fragments are not counted, and the bot ignores elements.

**Result**
- Easy: 100 of 100 on both seeds. Bot ends at Lv 7–8.
- Hard: 98 and 99 of 100. Lost stage 50 and stage 98 (seed 11), stage 98 (seed 22). Bot reaches Lv 10 on most of the line-up by about stage 80.
- Hell: 89 and 91 of 100, all at Lv 10. Nothing lost before stage 42. Losses: 42, 50, 54, 62, 70, 74, 78, 86, 98, 99. Every one except stage 99 is a Canyon stage (10 fixed pads). Stars on Hell are mostly 1–2.

**Changed:** nothing. Hard is nearly all clearable by a bot that ignores elements, and Hell is the end-game tier where a player is expected to use counters and star upgrades. If Hell on Canyon proves a wall in hand play, the lever is Canyon's starting Sugar or pad count, not the tier HP.

## 2026-12-11 — Upgrades as square cards with real numbers; stars are evolutions with looks

**Why:** owner direction. The Upgrades list did not say what a level changes, or what kind of mochi each one is; the heading "Each mochi levels up on its own" read as if levels happen by themselves; and fragments should give long-term players something to show (a new look per evolution), with a paid shortcut.

**Changed**
- Upgrades page: two-column square cards. Each shows the picture, level, element with its glyph, Air/Land, damage per hit now → after the next level, the base damage, and the price. Mochi with no attack (Mitsu, helpers) say so and have no level button, because a level only raises damage.
- Heading is now "Level up your mochi".
- Each star is an evolution that unlocks a look: Classic, Sprinkle (2★), Ribbon (3★), Crown (4★), Radiant (5★). Looks only change the drawing. A new evolution is worn at once; the Mochi page has a picker to wear any unlocked look. The look shows on portraits, the home scene and in battle. Old saves wear the newest look they have.
- New token purchase on the Mochi page: 5 fragments for the selected mochi for 3 Special Tokens (`special.fragOneCost`, `special.fragOne`), first-pass. Not sold at 5★. Star power stays inside the +8% cap.

**Not checked:** the looks are small on the battle grid and were only looked at on the Mochi page at phone size. The token price is a guess with no store prices behind it.

## 2026-12-11 — Special looks that only tokens buy

**Why:** owner direction, following the advice to sell looks rather than power.

**Changed**
- Three special looks in `META.special.looks`: Sakura (blossom and falling petals), Stargazer (starry pointed hat), Snow Day (bobble hat and snow). 12 Special Tokens each, first-pass, bought per mochi on the Mochi page. Buying wears the look at once; the player can switch between any evolution look reached and any special look owned. No power.
- Fixed from the previous entry: the Evolutions row showed one look too many as unlocked, and named the wrong next look. A 1★ mochi now has only Classic; 2★ unlocks Sprinkle.

**Not checked:** price against real store prices (none exist yet). Looks were checked on the Mochi page at phone size, not on the battle grid.

## 2026-12-11 — Looks checked on the battle grid

**Checked (preview, phone size, Meadow):** Pip, Taro Tots, Ichi, Mimi, Yomo and Wabi placed wearing each look in turn. Ribbon, Crown, Radiant, Sakura, Stargazer and Snow Day all read at tile size, and the tower info card shows the look too. Sprinkle was too faint, so its sprinkles are now about 50% thicker and longer. On Taro Tots a look sits on the top stomper only.

## 2026-12-11 — Solo Challenge: switchback maze, Easy / Hard / Hell, two-pass spots

**Why:** owner direction. The solo Challenge lane should wind up, left and right and then down, so the player has to think about where to place guardians: heavy hitters early, and range that covers the lane twice as the Spoiled walk past and come back. It should also be playable on Easy, Hard or Hell.

**Changed**
- New maze Mochi Maze: in at the bottom, four left-right switchbacks two tiles apart, across the top, then straight down the right side. 220 Sugar, first-pass.
- `CHALLENGE_MAPS` = Mochi Maze, Meadow, Ribbon Road, Honey Hook. Canyon leaves the Challenge (a plain U with 10 pads) and stays on the journey.
- Solo Challenge difficulty: Easy, Hard (+30% enemy HP, Star Candy ×1.5), Hell (+60% HP, ×2), using the journey's `STAGES.tierHp` and `stageBox.tierMul`. All three are open from the start. Co-op Challenge stays on Easy.
- Runs are tagged with their difficulty; the sheet's ranking shows the chosen difficulty only. Milestones and "best wave" still count any difficulty.
- The sheet explains the double-back and shows, per maze, how many pads reach the lane on two separate passes at range 2 (`doubleCover`): Mochi Maze 25, Meadow 22, Ribbon Road 25, Honey Hook 13.

**Checked (bot, seeds 7 and 8, wave reached):**

| Maze | Easy | Hard | Hell |
|---|---|---|---|
| Mochi Maze | 69 / 80 | 60 / 50 | 48 / 45 |
| Meadow | 50 / 60 | 45 / 46 | 41 / 34 |
| Ribbon Road | 60 / 60 | 46 / 46 | 30 / 31 |
| Honey Hook | 60 / 66 | 33 / 40 | 30 / 31 |

Mochi Maze is the easiest maze (longest lane), about 10–20 waves deeper than Meadow for the bot. Not hand-played. Because one ranking mixes mazes, runs on Mochi Maze will tend to top it.

## 2026-12-11 — A ranking for each maze

**Why:** owner direction. One shared ranking let the easiest maze (Mochi Maze) fill the top.

**Changed:** rankings are per maze, per difficulty, with solo and co-op apart. `chartSize` 20 → 5 runs kept per ranking. The Challenge sheet shows the ranking for the maze and difficulty picked; the Chart page has a tab per maze; the end screen says the place on that maze's ranking. "Best wave" and the Bronze–Legend targets still count any maze. Old runs stay, filed under their maze.

## 2026-12-11 — Hard and Hell make the Spoiled resist the wrong element; wave strip says what to bring

**Why:** owner direction. Difficulty should be about the monsters, which become close to immune to the wrong element on Hell, so effective and not-effective matter more. The top strip should prepare the player for the next wave.

**Changed (this alters a hard rule, on the owner's instruction; CLAUDE.md updated)**
- `TIER_RESIST`: a not-effective hit is ×0.5 on Easy (unchanged), ×0.4 on Hard, ×0.25 on Hell; the lower clamp is 0.4 / 0.3 / 0.2. Effective stays ×1.5, Neutral ×1. Applies to the journey and the solo Challenge; co-op is unchanged.
- The Next/Now strip, which already showed each group's element and Air/Land, now adds "Use ✿ Wood · not ● Water ×0.25" for the wave's elements, with the multiplier of the current difficulty. The tap-open detail says the same per enemy.
- The Challenge sheet's difficulty line shows the wrong-element multiplier.

**Checked (bot, seed 11, levels from stage rewards; the bot ignores elements, so it is the worst case):**
- Journey: Easy 100/100, Hard 99/100 (was 98–99), Hell 88/100 (was 89–91). Hell's stars drop to mostly 1–2 from stage 30.
- Challenge wave reached, seeds 7/8: Mochi Maze Easy 69/80, Hard 45/68, Hell 45/68; Meadow Easy 50/60, Hard 46/36, Hell 46/30.
- The change is small for this bot because Pip (Neutral) carries it. A team built on the wrong element will feel it far more. Not hand-played.

## 2026-12-11 — The game states the element; it does not say what to use

**Why:** owner direction. Players should do their own thinking about counters.

**Removed:** the "Use ✿ Wood · not ● ×0.25" hint on the wave strip (added earlier today), the "weak to … / shrugs off …" text in the strip's tap-open detail, the "Bring: Earth beats Water / someone who hits Air" line on the stage sheet, and the placement advice in the Challenge maze tip. The strip and sheets still state each group's element, Air or Land, and count. The Hard/Hell wrong-element multiplier is still shown on the Challenge difficulty line, as a rule of the difficulty.

## 2026-12-11 — No wait option, stage Sugar Forge, clear a tree or rock, dearer level 4 and 5

**Why:** owner playtest at stage 90: every pad built and fully upgraded, Sugar piling up with nothing to spend it on, and the 20 s wait between waves felt slow.

- **No wait** (top bar, remembered): the next wave is sent 0.8 s after the last one ends instead of after 20 s. No Sugar is paid for it, so the "no early-call gold" rule stands. Off by default.
- **Sugar Forge on solo stages**: +1% damage for every guardian and the hero, this stage only, 10 levels at 1,000 / 2,000 / 3,000 / 4,000 / 6,000 / 8,000 / 10,000 / 12,500 / 15,000 / 20,000 Sugar (owner's numbers; 81,500 for +10%). The Challenge keeps its own +5% Forge. Co-op Level 1 has none.
- **Clear a tree or rock** for 2,000 Sugar (solo): tap it, pay, and it is a pad for the rest of the run. The tiles kept clear beside an entrance cannot be cleared.
- **In-stage level prices**: level 4 ×1.8 → ×2.2 of build cost, level 5 ×2.4 → ×4.0. Levels 2 and 3 unchanged, so early levels stay cheap and the last level is the big spend. Owner confirmed 2026-12-11 that this means the in-stage Sugar prices.

**Check:** scripted player, reward-funded levels: all 100 Easy stages still clear with the dearer levels. Hard and Hell not re-run. Not hand-played.

## 2026-12-11 — Hard and Hell re-run with the dearer level 4 and 5

**Why:** owner asked for a re-run after in-stage level 4 went to ×2.2 and level 5 to ×4.0.

**How:** same as before: scripted player, seeds 11 and 22, one continuous save (Easy, then Hard, then Hell), levels bought only with first-clear Star Candy, elements ignored, no star upgrades. The bot also uses the new stage Forge when everything is maxed; it never clears trees or rocks.

**Result**
- Easy: 100 of 100 on both seeds, ends at Lv 7–8.
- Hard: 99 and 98 of 100 (before: 99). Lost stage 98 (both) and stage 50 (seed 22), both Canyon.
- Hell: 88 and 88 of 100 (before: 88). 23 of the 24 losses are Canyon stages, from stage 34 on; the other is stage 88 (Honey Hook). Stars on Hell are mostly 1–2.

**Changed:** nothing. The dearer last levels did not move the clear rates. Canyon on Hell is still the wall for a player who ignores elements; clearing a rock for 2,000 Sugar is now a way to add a pad there. Not hand-played.

## 2026-12-11 — Critical hits read as critical; every shooter fires its own shot; Android project

**Why:** owner direction: a critical hit should be a big red number that looks exciting, and the guardians' weapons should look different from each other. Shots were all plain coloured dots.

- Critical hit number: red with a white edge, slams in at 10× a normal number and settles at 3× within 0.16 s (`RULES.critFloat`). Damage is unchanged (`critMul` 2).
- Shots: Pip arrow, Ichi bomb with a lit fuse, Mimi water drop, Goma kite, Wabi spark, Macchi thorn, Kuri tumbling chestnut, Sobe fireball, Yomo leaf, Saku petal. Taro, Yuki and Kina pulse and fire nothing. Drawing only; no numbers changed.
- Android project added with Capacitor (`android/`), next to the iOS one.

**Not changed:** attack power. The owner asked for "a bit" of adjustment without saying which guardians or which way; waiting on that. Not hand-played.

## 2026-12-11 — Trees that can be cleared are drawn dying

**Why:** owner direction: cutting a healthy green tree reads as deforestation. A tree the player can pay to clear is now a bare brown tree with a few last leaves. Trees that cannot be cleared (beside an entrance, and all trees in co-op) stay green. Drawing only.

## 2026-12-11 — The Sugar Forge is labelled and glows when everything is maxed

**Why:** owner playtest, solo Challenge: by wave 130 every guardian was at top level and Sugar piled up (18k at wave 159) with "nothing to do". An earlier screenshot at wave 96 showed the Forge still at level 0 with 6,109 Sugar in hand: the button was an unlabelled icon reading "+5% · 150", so the Sugar sink was there but not understood.

**Changed (UI only, no numbers):** the button now reads "Forge Lv N / all damage +5% / price". When six or more guardians are built and all are at top level and the Forge is affordable, it glows and a one-time note says to spend Sugar there.

**Open:** the Forge is one button, so the late Challenge still has few decisions. Candidates if the owner wants more: levels past 5 on single guardians, or buying back a jar.

## 2026-12-11 — Challenge Sugar income cut: bonus changes every 5 waves, kill bounties −15%

**Why:** owner playtest, solo Challenge: board finished by wave 132, 18k Sugar unspent at wave 159. Owner direction: reduce the bonus and the kills, the bonus growth "capped at changes in 5".

**Changed (`CHALLENGE.income`, Challenge only; stages untouched):**
- End-of-wave bonus: was 20 + 3 per wave; now 20 + 3 for every full 5 waves. Wave 159 pays 113 instead of 497.
- Kill bounties ×0.85 (my number; the owner did not give one).

**Income, total earned by wave (kills + bonus, no Mill or perks):** wave 50: 9,946 → 6,041. Wave 100: 32,255 → 17,723. Wave 130: 50,067 → 26,170. Wave 159: 69,747 → 34,753. Wave 200: 103,243 → 48,882.

**Scripted player, wave reached, seeds 7/8 (before → after):** Mochi Maze Easy 69/80 → 60/48, Hard 45/68 → 40/44, Hell 45/68 → 32/30. Meadow Easy 50/60 → 41/40, Hard 46/36 → 31/30, Hell 46/30 → 20/20. The Challenge is clearly harder for the bot; the owner plays far deeper than the bot. Not hand-played.

**Not done:** the owner's alternative (level prices +20% each) was not applied on top.

## 2026-12-11 — Perk icons, top bar fit, energy

**Why:** owner playtest on the iOS Simulator (Challenge, wave 190–197): every general perk showed the same bolt icon; the "?" button was pushed off the top bar by a 5-digit Sugar count and "No wait"; and the owner asked for an energy system.

- **Perks:** each general perk has its own icon (crossed sticks, paw, range rings, candy, coins, jar, net, hammer, goo, spiral). General perks all use the gold frame; only the element Surge perks keep an element-colour frame and glyph. Sky Net, Ground Pound, Sticky Floor and Dizzy Spell moved from element frames to gold.
- **Top bar (phone widths):** "Wave" is shortened to "W", gaps and button padding are tighter, so "?" stays on screen.
- **Energy (`META.energy`, owner's numbers):** every game costs 5, win or lose; +1 every 15 minutes up to 30; a new player (and any existing save) starts with 60. A loss costs the energy and gives no progress. `addEnergy` exists for the +10 video bonus, but there is no ad provider yet, so nothing in the game grants it.

**Noted, not changed:** the owner cleared waves 135–197 without touching anything, with 49k Sugar unspent and the Forge at level 4. That run was on the old income (before the cut logged above). If a full board still coasts to 200 on the new income, late enemy HP (`CHALLENGE.hp`) is the lever.

## 2026-12-11 — Energy shown against its limit; energy for tokens; video slot

**Why:** owner direction: show energy against its limit (60/30 on first install), let bought gems buy energy, and offer +10 for watching a video.

- Header pill reads "60/30"; tapping it opens the Shop, which has an Energy section with a bar, the rules and the time to the next point.
- 10 energy for 2 Special Tokens (`META.energy.tokenCost/tokenGain`, first-pass price, my number). Goes above the limit.
- "Watch a video: +10 energy" is listed but disabled ("Coming soon"): there is no ad provider yet. Token packs are also still "Coming soon", so tokens cannot be bought yet either.

## 2026-12-11 — Shorter Challenge sheet, one back button, top bar fit, energy colours, tokens ×10

**Why:** owner review on the iOS Simulator: the Challenge sheet was so long the Start button sat at the bottom edge; the back control was on the right in sheets and a squeezed "Home" button on pages; the energy pill overlapped the logo and page names; and the owner wants bigger token numbers ("people like large numbers").

- **Challenge sheet:** the "First waves" list is gone (the NEXT strip in the run shows each wave anyway). Stage sheets keep their wave summary.
- **Back:** one white arrow button, top left, on pages, sheets and in a run. No "Home" label.
- **Top bar:** nothing overlaps at 375–402 pt. On phones the gift button is hidden (Rewards is on Home), the token pill shows only on Home, Shop and Mochi, "Your Mochi" is titled "Mochi", and Star Candy shortens to "12.3k" from 10,000.
- **Home mochi:** each walks its own strip of ground on one of three rows, so they no longer stand on top of each other.
- **Energy number:** red under 5, green above 30. Above 30 it neither refills nor drains (test: 31 stays 31).
- **Logo mochi:** tap it and it jumps and laughs, and the whole team jumps.
- **Special Tokens ×10 (owner direction):** packs 100 / 300 / 800; every price ×10 (Daily Surprise 30, team fragments 80, one mochi's fragments 30, 10 energy for 20, a level = Star Candy ÷ 2.5).
- **Graded prices (my numbers, first pass):** special mochi Saku 400, Kina 600 (area stun and push-back is the stronger kit); looks Sakura 100, Stargazer 150, Snow Day 200.

## 2026-12-11 — Sugar gifting removed; Forge is per player on a new ladder

**Why:** owner direction after a co-op session: "remove the passing of sugar"; the Forge "should be on individual not both"; new damage ladder and prices.

- **Gifting removed** from co-op (buttons, `gift()`, `RULES.coop.gift`).
- **Forge ladder (`RULES.forge`, owner's numbers):** total damage bonus by level 1/2/3/4/6/8/11/14/17/20%. Each level costs 1.75× the one before, rounded down to 50.
  - Stages start at 300: 300, 500, 900, 1600, 2800.
  - Challenge starts at 1000: 1000, 1750, 3050, 5350, 9350, 16400, 28700, 50250, 87950, 153900.
- **Levels allowed (my reading of "max 5 times" next to a ten-step ladder):** 5 in a stage (`STAGES.forge.levels`, tops out at +6%), 10 in the Challenge (`CHALLENGE.forge.levels`, +20%). One number each if the owner meant otherwise.
- **Co-op:** each player has their own Forge, paid from their own Sugar, boosting only their own guardians. The shared hero uses the higher of the two.
- Replaces the Challenge's old endless +5%-a-level Forge (150 Sugar, ×1.22) and the stage's ten +1% levels (1,000–20,000). The Challenge is harder for it: +20% damage now costs 277,700 Sugar in total, where four old levels gave that for about 830.
- Scripted player, Challenge on Meadow, Easy: 45 / 44 / 45 waves with no Forge level bought (it only forges once every guardian is maxed).

## 2026-12-11 — Stage Forge: 7 levels

**Why:** owner playtest: "7 for solo. seems like enough sugar for that." `STAGES.forge.levels` 5 → 7: prices 300, 500, 900, 1600, 2800, 4900, 8600 (19,600 in all), topping out at +11% damage.

## 2026-12-11 — Online co-op, first version (owner direction: "start the online co-op with rooms")

**Why:** owner wants two players on two phones, with rooms, a quick game, and a star filter so experienced players are not matched with beginners. This starts networking ahead of the brief's phase order, on the owner's say.

- **How it runs:** lockstep. Both phones run the same simulation from the same seed in fixed 1/30 s ticks; the host seals a frame of commands every 100 ms (`NET`), and both compare a checksum every 2 s. Every action is a command (`src/net/commands.ts`), refused on both phones if it is on the partner's side.
- **Rooms:** `server/rooms.mjs` (`npm run rooms`) lists open rooms, pairs two players and then only passes messages. Development server on this Mac; no accounts, so a player's stars are whatever their phone reports.
- **Lobby (Co-op sheet → Online):** made-up player name, rank and star count; "at least" filter Anyone / 50★ / 100★ / 300★; Quick game; Create room; Join. The filter is the room's entry bar when creating, and the partner's minimum for a quick game.
- **Ranks (my numbers, from total stage stars out of 900):** Rookie 0, Bronze 50, Silver 100, Gold 300 (every Easy stage at three stars), Platinum 600, Legend 900.
- **In a run:** each player builds on their own side with their own Sugar, team, upgrades (`meta2`) and Forge. 1× speed, normal 20 s build time, no pause. If a player leaves or the phones disagree, the run ends and both keep their rewards. Each player pays 5 energy.
- **Checked:** unit test (two sessions over a delayed link, random actions from both players, identical state); live: browser as host with a Node client as guest for 70 s, same wave/Sugar/kills/jars on both, no checksum mismatch; a 40★ guest was refused by a 100★ room.
- **Not done:** hosted server and accounts (needed for real phones away from this Mac), rejoin after a drop, stages with a helper (online plays the co-op Challenge or Level 1 only), iPhone-vs-Android checksum test.

## 2026-12-11 — Helping on a stage online; saved team sets (owner: "add helping with a stage online", "save their team combination so maximum 3 sets")

**Why:** owner wants players to open a room when they are stuck on a stage so someone can help clear it, and to keep up to three line-ups instead of rebuilding one each time.

- **Helping on a stage:** stage sheet → "With a helper" → pick who may join (Anyone / 50★ / 100★ / 300★) → "Ask for a helper". The room shows in the Co-op → Online list as "Needs help: Stage N". The host picks the stage and difficulty; a helper can join a stage they have not reached.
- **Rules in a helped stage (`Game.help`):** the host's own stage: its map, waves, enemy HP and Hard/Hell resistances. No sides: either player builds on any free pad and owns (upgrades, sells) only what they built. The stage's starting Sugar is ×1.2 in total, 60% each (`RULES.coop.startShare`, the same share as co-op). Kill and wave Sugar is split evenly. A Forge each. Enemy HP is **not** raised for the second player: a helped stage is meant to be easier. Watch whether it is too easy.
- **Rewards:** the host gets the clear, stars and treasure box exactly as if alone. The helper gets the replay pay for that stage (Star Candy at the replay rate, replay fragments) and no stage progress. 5 energy each.
- **Team sets:** `META.teamSets` = 3. "Set 1 / Set 2 / Set 3" on the Mochi page and above the team on every start sheet; tap to use, edits change only the set in use. Old saves: the one line-up becomes Set 1 and the others start as copies.
- **Checked:** unit tests (stage rules match solo, build-anywhere with own Sugar, own-guardian-only upgrades, host/helper rewards, team sets and old-save load); live: browser host on stage 13 with a Node helper.
- **Not done:** helper cannot filter the room list to stages only; stage rooms still need the dev room server.

## 2026-12-11 — Canyon moved out of the first stages; rock tip (owner playtest: "level 2 is already quite tough for beginner … easy and slowly build up")

**Why:** stage 2 was Canyon: 9 pads between rock walls and the shortest lane (21 tiles, against 31–36 on the other mazes). The owner likes the map but found it too hard as a second stage, and nothing explained the rocks.

- **Maze order (`STAGES.intro`):** stages 1–10 rotate Meadow, Ribbon Road and Honey Hook only. From stage 11 the four-maze rotation runs as before, so the first Canyon is stage 14. Stage 2 is now Ribbon Road. Enemy numbers and HP are unchanged.
- **Rock tip (`STAGES.rockTip`):** stages 2 and 14 open with "Rocks and trees cannot be built on. Tap one to clear it for 2000 Sugar." for 8 s.
- **Not checked by a person yet:** whether stages 2–10 now feel like a gentle build-up. The scripted bot cleared stage 2 on every maze with all 20 jars, so it cannot tell easy from too easy.

## 2026-12-12 — Stage summary grouped by element; asking for a helper costs 10 energy (owner direction)

**Why:** owner found "What is coming" untidy because an element was listed twice (once for Land, once for Air), and wants a helped stage to cost the stage owner more.

- **What is coming:** one row per element with its Land and Air counts in fixed columns (was one chip per element-and-Land/Air pair). It still states only elements and Land/Air.
- **Helper price (`META.energy.helpCost`):** asking for a helper on your own stage costs 10 energy; the helper pays the normal 5. Charged when the run starts, not while waiting.
- **Bonus lines removed (owner: "too complex … they will figure out eventually"):** the stage sheet no longer explains the Sugar Bunny / Honey Bee and Lost Puff. "What is coming" is now the element rows and the boss only.

## 2026-12-12 — Clearing a rock or tree costs 200 Sugar on stages (owner: "cheaper for levels compared to Solo. maybe 10% of what solo is")

**Why:** 2,000 Sugar was out of reach on a journey stage, so the stage 2 tip described something a beginner could never do. Owner wants stages at about 10% of the solo Challenge price, and rock-heavy maps only later.

- `STAGES.clearCost` 2000 → 200. The solo Challenge keeps 2,000 (`CHALLENGE.clearCost`, new). Co-op and helped stages still cannot clear.
- Rock-heavy maps: unchanged from yesterday. Canyon (86 rock tiles) first appears at stage 14; stages 1–10 have 1–2 rocks and about 10 trees each.
- **Watch:** at 200, a late stage with spare Sugar can open many extra pads. Not measured.

## 2026-12-12 — Website (owner: "build me a fun and interactive website for mochi guardians")

Not a balance change. `site/` is a one-page website built with `npm run site` (dev, port 5174) / `npm run site:build` (→ `dist-site/`). It draws the cast with `drawMochi()` and reads names, elements and counts from `src/data`, so it follows the game. Store links live in `site/links.ts`; while they are empty the buttons say "Coming soon". Not hosted anywhere.

## 2026-12-12 — Backend ready (Firebase), sign-in, rewarded videos, first-launch tour, "Mochi" label (owner: "get all setup on backend … intro page … guest or sign in as apple gaming accounts … firebase ready … label is mochi")

**Why:** owner wants the app ready for accounts, cloud save and ads, and new players walked through the home screen.

- **Firebase (`src/data/cloud.ts`, `src/net/cloud.ts`):** every player gets a Firebase account (anonymous for guests); the save is copied to Firestore `players/{uid}` 4 s after the last change, and on launch a newer cloud copy replaces the phone's. Rules in `firestore.rules`: a player reads and writes only their own document. **Off until the keys are put in `.env.local`** (template `.env.example`); with no keys the game runs offline exactly as before.
- **Welcome screen:** "Play as guest" or "Sign in with Game Center" (iPhone app only). Game Center is a small native plugin in `ios/App/App/CapacitorView.swift` (GameKit). Apple only accepts it once the app is registered for Game Center in App Store Connect. Until then it shows Apple's error and the player can still go on as a guest. A guest can sign in later from Shop → Account. Game Center is not yet linked to the Firebase account, so a new phone does not get the save back through Game Center yet; that needs the Firebase iOS SDK and the real project.
- **Rewarded videos (BRIEF §6, AdMob):** Shop → "Watch a video: +10 energy" (5 a day) and, after a run that paid Star Candy, "Watch a video: +N more Star Candy" (3 a day). Google's public **test** ids are in use (they show "Test Ad" and never pay) until the real AdMob ids are set. Videos only play in the phone app. Revive is not built.
- **Tour:** after the welcome screen, a spotlight points at energy → Play stage → Mochi → Upgrades → Co-op → Daily Surprise (if ready) → Rewards → today's login gift, and the player claims it. Shown once per save (existing saves see it once too); Shop → Account → "Show again".
- **Label:** the home-screen name is "Mochi" on iPhone and Android.
- **Not done:** AdSense (for the website, not the app; the `site/` page is another chat's unfinished work and was not touched); Google Play Games sign-in on Android; hosting the room server; online rooms still trust the stars a phone reports.

## 2026-12-12 — Firebase tested on iPhone and Android with the local emulator (owner: "you should be doing firebase testing for android ios for me")

**Why:** test sign-in, cloud save and the security rules without waiting for the real Firebase project.

- `npm run emu` runs Google's Firebase emulator on this Mac (project `demo-mochi`, no account needed; ports in `src/data/cloud.ts` and `firebase.json`). `npm run ios:sync:emu` / `npm run android:sync:emu` build the app against it; normal builds are unchanged.
- **Bug found and fixed:** `firestore.rules` checked the save size on reads too, so every player would have been refused their own save. Reads and writes now have separate rules.
- `tests/firestore.rules.test.ts` (runs when the emulator is up): own save loads; another player's save can't be read or changed; saves over 200 KB refused; signed-out visitors refused. 4/4 pass.
- iPhone Simulator: signed in anonymously, uploaded the save; a newer cloud copy (7777 Star Candy) replaced the phone's on next launch.
- Android emulator: same, both ways (4242 Star Candy loaded). Welcome card shows only "Play as guest" there. The emulator build allows plain http to reach the Mac; `npx cap sync android` removes that again.

## 2026-12-12 — Delete my data; Game Center brings the save back
- **Shop → Account → Delete my data** (two taps). Erases the cloud save, the Game Center copy, the Firebase account and this phone's progress. If the server cannot be reached nothing is deleted and the player is told. Why: both stores require in-app deletion once accounts exist.
- **Save copy under the Game Center ID** (`gcSaves`). Signing in on a new phone or after a reinstall loads it when it has more progress (stars, then best wave, then time). Why: the anonymous Firebase ID is new on every install, so the save could never come back.
- **Bug found in testing:** launch stamped the save "now" before asking the cloud, so a fresh install always beat the cloud copy, then overwrote it with an empty save. Fixed: compare against the time read at launch, and write nothing to the cloud until it has been read.
- Not tested: real Game Center sign-in on a phone, a real Firebase project. Known limit: the Game Center copy is protected only by the ID being unguessable (see firestore.rules).

## 2026-12-12 — Ad consent and tracking prompt
- Before the first video (not at launch): Google's consent screen where the law needs it, then the iPhone "Allow tracking?" prompt, then the ad SDK starts. If consent is needed but cannot be asked, videos stay off and the player is told. Why: store data forms and EU/UK rules; asking at the first video tap keeps the first launch clean.
- Shop → Account → "Ad privacy choices" reopens Google's screen where one applies.
- Needs the owner's AdMob account: the consent screen only exists after a message is published under Privacy & messaging for the real app IDs.

## 2026-12-12 — Real Firebase project "mochi" (mochi-663da)
- Created on the publisher's Google account (organisation alarmpulse.io). Google Analytics and Gemini off. Free Spark plan.
- Guest (Anonymous) sign-in on. "Auto clean-up" left off. Why: it deletes guest accounts after 30 days, which would cut players off from their cloud saves.
- Firestore in asia-southeast1 (Singapore), the closest region to the owner (UTC+8). This cannot be changed later. Production mode; `firestore.rules` (players + gcSaves) published through the console.
- Web app "Mochi" registered; its config is in `.env.local` (not committed). Builds pick it up automatically.
- Checked against the real project: own save saves and loads; another player's save, oversized saves and listing Game Center copies are refused; a Game Center copy saves and loads.
- iPhone Simulator and Android emulator (fresh installs, Play as guest, tour skipped): each wrote its own `players/{uid}` document in Singapore.
- Not tested: real Game Center sign-in on a phone. Scheduled backups need the paid Blaze plan, so there are none.
- Rules are changed in the console (Firestore → Rules) until the Firebase CLI is signed in; keep it matching `firestore.rules`.

## 2026-12-12 — Smaller Android build; Firebase 13; audit
- Debug APK was 17.5 MB (35 MB unpacked): unminified Google Play services / Firebase / AdMob code, plus the AdMob plugin's native library packed four times (one per CPU type) with 2.8 MB of its documentation. Release build now shrinks resources, drops that documentation, and `assembleRelease -PabiSplit` makes one APK per CPU type: **5.1 MB** for a modern phone, 4.7 MB for older 32-bit ones. The Play Store bundle (`bundleRelease`, 8.7 MB) is split per device by Google.
- Firebase 12 → 13: `npm audit` had 4 high findings, all in Firebase's Node-only gRPC code. 0 findings now; rules and cloud tests pass on the emulator with the new SDK.
- Audit: 166 tests pass (6 need the Firebase emulator), types clean, Capacitor doctor clean, no secrets or private contact details in the repository, no "Claude"/"Anthropic" text in any shipped file. Capacitor 9.1 → 9.2 is available, not taken.
- The first release build crashed on launch: code shrinking removed WorkManager's database classes that Google's ads SDK needs. Added keep rules; release build opens fine on the Android emulator (5.2 MB).

## 2026-12-12 — Android check (partly blocked)
- A long press on Android selected text and opened the Copy/Share bar over the tour. Text selection is now off outside typing fields.
- Emulator notes: freezes with default graphics once the game opens; start it with `-gpu swiftshader_indirect`. The consent flow was not reached on Android: the Mac was overloaded and two sessions were sharing one emulator.

## 2026-12-12 — Test builds stay off the real database
- Every build read the real Firebase keys from `.env.local`, so each fresh test install (simulator, browser, other sessions) added an empty guest save to the live `players` list. The keys now live in `.env.release.local` and are read only by `npm run build:release` / `ios:sync:release` / `android:sync:release`. Everyday builds run offline with a local save; cloud save testing uses the emulator (`--mode emu`). Checked: a normal build has no project id in it, a release build does; the iOS and Android projects were re-copied with the offline build.
- Deleted the two test saves and two empty saves left by test installs. The `players` list is empty. The matching anonymous accounts are still in Authentication.

## 2026-12-12 — Website and database rules live on Firebase
- `firestore.rules` deployed to the real project "mochi" for the first time from the command line (compiled and released). `.firebaserc` sets the project as the default, so later deploys are `npx firebase deploy --only firestore:rules,hosting`.
- The marketing site (`npm run site:build` → `dist-site`) is on Firebase Hosting at https://mochi-663da.web.app with clean URLs (`/privacy`, `/terms`, `/support`) and basic security headers. Checked all four pages return 200 and the privacy page shows the publisher and support email. This gives the stores a privacy-policy URL; a custom domain can be attached in the console later.
- Shop → Account has a "Privacy and terms" row that opens the hosted privacy page in the phone's browser (both stores want the policy reachable from inside the app). The site addresses live in `SITE` in `src/data/cloud.ts`, so a custom domain is a one-line change.

## 2026-12-12 — Ad rules and 3× speed (owner decision)
- Ads only around a game, never on the menu. The first 2 runs each day are ad-free. From the 3rd run on, a full-screen ad plays before the run and another when the results screen opens. Online co-op skips the pre-game ad so both phones start together. Numbers in `ADS` (`freePlaysPerDay`, `preGame`, `postGame`).
- Mochi Pro (paid, one purchase; "Coming soon" in the Shop until store purchases exist): no ads, 3× speed always. The flag `pro` is in the save and is only ever set by `grantPro`.
- Speed: everyone has 1× and 2×. 3× is Pro, or a rewarded video unlocks it for the rest of the day (small sheet when tapping the speed button at 2×). Co-op is 1× or 2× for everyone, Pro included, so neither player is rushed.
- Interstitials never block play: no fill, no network or no consent means the run just starts. Google's test interstitial ids are in until the real ones go in `.env.release.local` (now four ad units: rewarded and interstitial per platform).
- Checked in the browser: the run counter ticks, the speed button cycles 1×→2×→1× without videos, the Shop shows the Pro row. Owner checked on the iPhone: the ad showed on the third game.

## 2026-12-12 — Real AdMob ids, gentler ad cadence, the gem economy (owner decisions)
- AdMob: apps "Mochi Guardians" (iOS, Android) and four ad units created in the publisher account that also holds Alarm Pulse. App ids are in Info.plist and AndroidManifest.xml; unit ids in `.env.release.local` only. Both apps show "Requires review / limited ad serving" until they are on a store, so fill may be low at first. Nobody may tap ads on their own phone: Google flags that as invalid traffic.
- Pre-game ads were every run from the 3rd: too much. Now every other run from the 3rd (3rd, 5th, 7th…). `ADS.preGameEvery`.
- Results screen: two buttons side by side, green "View Ads ×2 Bonus Rewards" (doubles the run's Star Candy and fragments; still 3 a day) and gold "Continue without Bonus". Watching the bonus video replaces the post-game ad; otherwise it plays on Continue or Play again, never on top of the results.
- Day-7 streak gift: a free player on streak day 7, 14, 21… can claim one day without ads from the Rewards tab (`META.adFreeStreak`). Pro players never see it.
- Mochi Pro is now a subscription: 1, 3 or 6 months (`META.pro.plans`, prices in the stores, buttons "Coming soon"). Every month 300 Special Tokens, the first month's at purchase; the very first plan also gives one special look free (`lookVouchers`). Monthly gems and the plan's end are settled on app open (`tickPro`).
- Skip a stage with tokens: 5 for ★, then 12 for ★★, then 20 for ★★★ on the same stage (`META.skip`). Clearing it this way opens the next stage like a real clear. Button sits under Start on the stage sheet.
- Token packs stay "Coming soon": the owner wants to watch the gem economy before selling gems.
- Checked in the browser: skip buys one star at a time, stage 16 opens, the results buttons lay out green/gold, the Pro plans show, the day-7 claim turns ads off for the day. Ads themselves only play on the phone.
- Owner, from the phone: the fragment icon should read as a puzzle piece (it was a crystal), and the reward tiles on the results screen were tall squares that sat oddly above the wide buttons. The icon is now a jigsaw piece everywhere fragments show; the tiles lost about a fifth of their height (smaller icon and portrait, tighter padding, wider minimum) so they read as landscape cards.

## 2026-12-12 — 3× per run; upgrades never cheaper than the guardian (owner decisions)
- The 3× video now unlocks 3× for that one run, not the whole day. Nothing about it is saved any more; each run starts at 1× with 3× locked again (Pro excepted).
- Level 2 cost 0.8× the build price, so a 95-Sugar mochi upgraded for 76. Owner: an upgrade should cost at least as much as the mochi. `RULES.lv2.costMul` 0.8 → 1.0; Lv3–Lv5 (1.4 / 2.2 / 4.0) were already above it. BRIEF §5 updated. Sell still refunds everything spent, so a full-level Ichi now sells for 864 instead of 846.

## 2026-12-12 — Android ad consent check (done on the emulator)
- **How it ran:** `aloudme_test`, headless (`-no-window -gpu swiftshader_indirect`), screen shrunk with `wm size 540x1200` / `wm density 210` while testing and reset afterwards. It only stays up when the Mac is otherwise quiet.
- **Result:** Shop → Watch asks Google for the consent state first (`requestConsentInfo` → NOT_REQUIRED here, so no form), then a Google test video plays, "Reward granted" shows, and energy goes 60 → 70 with "4 left today". No tracking prompt on Android, as intended (that step is iPhone only). Long press on the tour no longer selects text.
- **Bug fixed:** "Ad privacy choices" answers with a long sentence when there is nothing to choose, and the pop-up message was one unbroken line cut off at both edges. Pop-up messages now wrap inside the screen and stay up longer the longer they are (55 ms per character, 1.6 s minimum).
- **Not checked:** the European consent form itself (needs a message published in AdMob), and a real Android phone. The software-drawn emulator showed torn, repeated strips of the page at times; treat that as an emulator artefact until a real phone says otherwise.

## 2026-12-12 — Intro gift box and pop-up colours (owner playtest on iPhone)
- Tapping the Daily Surprise in the intro opened the reward pop-up, but the intro moved on at once and covered it: no "Nice!" button, only Skip. The intro now steps aside while a reward pop-up is open and carries on once it is closed. Checked the whole intro on the iPhone simulator, including the last login-gift step.
- The owner said the dark purple pop-ups did not match the game. All pop-ups (rewards, stage sheet, end of stage, perk choice, How it works) now use the same cream paper, gold trim and brown text as the pages. Element names on cream are darkened so Neutral stays readable; perk cards keep their element colour.

## 2026-12-12 — Maze choice and team editing (owner playtest)
- 200-Wave Challenge: the chosen maze was not visible on the cream sheet (gold border on cream). It now has a pink and blue light running round its edge. The chosen difficulty and team set are filled in, and the "lane doubles back" tip uses dark text.
- The owner found adding and removing mochi hard: it meant opening a mochi and scrolling to a button at the bottom. Now each line-up slot has a × to take it out, an empty slot jumps to the list, every mochi in the list has + (add) or − (take out), and the add/remove button sits at the top of a mochi's card. When the team is full the + buttons turn grey.

## 2026-12-12 — Screen stays on, Lv2 panel numbers, Gourd spawns, balance sheet (owner playtest)
- The phone locked itself during long solo runs; in co-op that would drop the game. The screen now stays on while the game is open (iOS auto-lock off, Android keep-screen-on).
- At Lv2 the panel hid the guardian's damage and speed while showing the three specialities. Today's numbers now stay, and each speciality shows its damage and speed after the upgrade (green up, red down).
- Grandpa Gourd grew Leaf Buns too fast: every 8 s → every 12 s (50% slower).
- Added `docs/balance.md` (made by `scripts/balance-table.ts`): every guardian's numbers and prices at each level, and Sugar vs enemy HP per wave and per stage. Owner found the 200-wave Easy too hard solo; the sheet shows why (see the summary there). No balance numbers changed yet.

## 2026-12-12 — Home tap and line-up planning (owner playtest)
- Tapping the home scene made the whole team hop in place, often behind the side buttons. Now a random mochi from the line-up (a different one each tap) runs out to the open middle, grows a little, jumps twice with its line above it, and walks back.
- Owner wants to plan line-ups before a run. Each mochi's page now has "In a run": damage and hits per second at Lv1 and Lv2 (with that mochi's own level and stars), every level 3 speciality with its Lv3, Lv4 and Lv5 numbers, and the Sugar price of each step.
- Same day: the level grid was too much. "In a run" is now a few short lines (Lv1 → Lv2, each speciality Lv3 → Lv5, Sugar prices). The energy bolt on Start and the co-op buttons is twice as big.

## 2026-12-12 — Challenge simulation; 3× in test builds
- Owner asked whether solo Easy can be cleared without mochi levels. `scripts/challenge-sim.ts` runs the real game with a bot; results in `docs/challenge-sim.md`. 1 of 11 bot runs cleared 200; the rest fell at wave 50 (2 Colossi) or wave 60 (2 Hungry Kites, air). A full board of 57 Lv5 guardians costs 51,312 Sugar and still loses waves 191–200 without perks. No balance numbers changed.
- Owner test builds (not `--mode release`) always allow 3× in solo, so the owner can test without watching a video. Release builds are unchanged.
- Stages 91–100 (Easy, no mochi levels): `scripts/stage-sim.ts`, results in `docs/stage-sim.md`. A stage gives at most about 2,150 Sugar; a full Lv5 board costs about 69,000 (96,000 on Canyon with clearing). The bot cleared 8 of 10 with about 10 guardians.

## 2026-12-12 — Stage Sugar: start every 10 stages, kill Sugar grows with the stage (owner decision)
- Owner wants to control Sugar so stages stay tense, not too easy. Start Sugar is now the map's Sugar + 50 for every 10 stages (was +6 a stage). Kill Sugar on a stage is × (1 + 0.012 × (stage − 1)), the same growth as enemy HP (was flat). Knobs: `STAGES.start` and `STAGES.killPerStage`.
- Audit (`scripts/audit-stages.ts`, `docs/stage-audit.md`, bot, Easy, no mochi levels): clears 9 of 11 sampled stages (was 7); stages 30 and 90 on Canyon still fail for a bot that never clears rocks. Headroom 1.6–2.6 (Sugar gathered ÷ least Sugar that clears).
- Added damage-per-Sugar and Sugar-per-kill tables to `docs/stage-audit.md` (`scripts/sugar-report.ts`). No numbers changed.
- Owner test builds open every Easy stage (1–100) for solo play. Energy price on Start: bolt 2× and number 1.5× the original size.
- Stages opened by the test unlock paid no rewards (so no ×2 video button). They now pay like normal stages without leaving gaps in progress. Results: ×2 video and Continue are two tall buttons side by side.
- Stars on stages played ahead of progress (test builds) were not saved. They are now kept apart (`aheadStars`) and moved into the cleared list when progress reaches them. Release builds cannot play ahead, so this is not a loophole there.
- 2026-12-12 owner playtest: Flour Ghost (neutral flier) waves too hard on Easy solo. Ghost HP 30 → 24 (−20%) and the gap after each ghost enters ×1.5 (50% slower spawning); applies in every mode, and to the ghosts the Kite releases. Air-only mochi +10% damage, +15% range: Goma 60 → 66 dmg, 3.4 → 3.9 range; Sobe 28 → 31, 3.0 → 3.45; Yuki 14 → 15.4, 2.2 → 2.55.

## 2026-12-12 — iPhone privacy manifest and Game Center entitlement (store readiness)
- **Why:** Apple requires an app-level privacy manifest, and Game Center sign-in does not work in a signed build without the Game Center entitlement.
- `ios/App/App/PrivacyInfo.xcprivacy`: declares what the game's own code collects: a player ID (anonymous Firebase ID, Game Center ID if signed in) and gameplay content (the cloud save), both linked to that ID, for app functionality only, no tracking. Ads and tracking are declared by the Google Mobile Ads SDK's own manifest, which ships inside the app. The answers in App Store Connect's privacy labels must match this and also cover the ads.
- `ios/App/App/App.entitlements`: `com.apple.developer.game-center`, wired in with `CODE_SIGN_ENTITLEMENTS` for Debug and Release.
- **Checked:** Simulator build succeeds; the manifest is in the app next to the Capacitor, AdMob and Google ones; the build's entitlements list Game Center.
- **Not checked:** a signed device or store build (needs the Apple team and Game Center switched on for the app in App Store Connect).

## 2026-12-12 — Android release signing (store readiness)
- **Why:** Google Play only accepts a signed bundle, and the project had no upload key.
- **Upload key:** `~/keystores/mochi-guardians/mochi-upload.jks` (alias `mochi-upload`, RSA 2048, valid to 2054, owner "Vertex Vault LLP"), outside the repo. Its random password is in `keystore.properties` beside it, with a working copy at `android/keystore.properties`. Both names are git-ignored. **Back the folder up**: losing it means asking Google to reset the upload key.
- **Build:** `android/app/build.gradle` signs release builds when `android/keystore.properties` exists and leaves them unsigned when it does not. `npm run android:bundle` makes the store file at `android/app/build/outputs/bundle/release/app-release.aab` (needs `JAVA_HOME` on Java 21).
- **Checked:** the bundle builds (8.9 MB) and `jarsigner -verify` reports it signed by the upload key. Afterwards the Android project was re-synced with the offline test build.
- **Not checked:** an upload to Play Console. SHA-1 of the upload key, for Firebase or Google sign-in settings if ever needed: `10:AA:25:13:72:89:E5:6D:C3:80:0D:F7:78:F7:8E:45:A9:79:7D:AA`.
- Start sheet fits one screen: element chips instead of a table, team sets + Edit on one row, hero as one chip, Start and Skip side by side. Help rewritten as pictures (steps, element wheel, faces by Air/Land, short tips): owner playtest said long text turns players off.
- Wave banner and stage pop-up show 30% shorter (2.2 → 1.54 s, 2 → 1.4 s) and 20% smaller: they hid pads the owner wanted to build on. How to play closes with a back button only.

## 2026-12-12 — guided Stage 1
- New players get a free guided Stage 1 (no energy, no ad) right after the welcome card: glowing ring + one short line per step: build on a pad → pick a mochi → start wave → level up → pick a Lv3 path → clear a tree (first clear free) → hero Meteor (game pauses until used) → How to play sheet. Wave timer holds while a step waits. Then the menu tour. Owner: "level 1 is guided build ... show them that some trees and stones can be removed", and How to play should be part of the intro.
- Settings › How to play › Show again replays the guided stage.
- Meteor now rains for 3 s: 12 fire drops share the same total damage (first lands at once), drawn as round fireballs with tails over a soft round glow, each with a burst and embers. Owner: no visible meteor, wanted a 3-second rain that is not square. The tutorial's done flag now saves.
- 2026-12-12 Out of jars now offers a revive: 5 jars back for 5 Special gems (1 gem a jar) or one free video per run; Give up shows a short lost card (wave and defeats chips, one tip, no 'no rewards' line). Not offered online or after quitting. Owner: the old lost card was ugly; wanted gem or video revive.
- 2026-12-12 Co-op is online only: Quick match (anyone, optional star filter) or Private room (4-letter code to share; friend taps Join with code). Same phone and the public room list are gone; private rooms are never listed or quick-matched. iOS allows local-network connections for same-Wi-Fi testing. Owner: co-op should be matching or a private invite, never same phone.
- 2026-12-12 Co-op energy: the lobby says energy is only used when the game starts (opening, cancelling or leaving a room is free; that was already how it worked). If the partner leaves before wave 1 is cleared, the energy comes back. Owner: did not want a 5-energy charge before the game starts.
- 2026-12-12 Co-op is the 10-wave level only (Challenge removed from co-op), with Easy / Hard / Hell (HP ×1 / ×1.75 / ×3; no extra element resist, that stays solo-only). Each side now gets the full wave, spawned in pairs (double the enemies). Co-op wins pay Star Candy ×1.5 every time (no replay cut) ×1/×1.5/×2 by tier, plus 3 fragments ×tier. Quick match pairs players on the same tier. New weekly quests (reset Monday): Win 1 co-op game (80 candy + 5 frags), Clear 1 stage (50 candy). Owner: co-op should give more rewards, offer the three tiers and double the enemies; weekly quest for 1 co-op and 1 solo.
- 2026-12-12 Online co-op fell out of step after wave 1 between an iOS 26 simulator and an iOS 27 iPhone. Game rules now use exact maths only (dist = sqrt of squares, powi = repeated multiply) instead of Math.hypot / Math.pow, which may round differently between JS engines; both phones now use the upgrade profiles they exchanged, not a fresh copy. Clearing a tile is a shared command. An online run that ends early says why (partner left / out of step). No balance change intended.
- 2026-12-12 Owner request: online co-op is endless (no wave 10 end; the 10 level waves, then the Challenge wave list; HP keeps growing ×1.14 a wave × difficulty) and ends when the jars run out. Rewards move from a win payout to waves cleared: META.coop candyPerWave 7 × candyMul 1.5 × difficulty, 1 fragment per 3 waves × difficulty, so 10 waves on Easy pays the same as the old co-op win (105 Star Candy, 3 fragments). Weekly co-op quest is now 'Play 1 co-op game' (at least 1 wave cleared), since an endless game cannot be won. Lost card shows only the wave. Co-op rankings on the room server: one per map × difficulty (6), a player shows only at their hardest difficulty on that map, ties share a place (1, 1, 3), top 10; overall ranking = best waves per map × 1 Easy / 2 Hard / 3 Hell (owner: Hard weighs more).
- 2026-12-12 Owner request: new audio, all made in code (src/core/audio.ts, levels in src/data/audio.ts). Fun 16-bar C-major loop at 116 bpm (music max 0.22 so effects stay clear). Element hit pop per element (vol 0.16, at most one every 55 ms). Enemy defeated: low soft 'pof' at 0.13 (owner: not too loud). New stage: two soft mochi taps at 0.2. Player Music and Sound sliders on the new Menu screen. No balance change.
- 2026-12-12 Website now at https://mochiguardians.com (Namecheap DNS → Firebase Hosting, free Google SSL; www redirects to it). Privacy, terms and support links in the game point there.
- 2026-12-12 Start sheet tidied. Removed the enemy count chips and the boss chip (the stage card and 'All 10 waves' already say what is coming) and the Hero row; the map thumbnail is smaller and sits level with the difficulty buttons; 'With a helper' is now 'Help needed'. Owner: too many things on the sheet, wanted it cleaner and neater.
- 2026-12-12 'Help needed' on the stage sheet is replaced by a Double Sugar start: Normal / Double Sugar ×2. Double costs 10 energy for the start instead of 5 (META.energy.doubleCost, doubleMul; first-pass values) and doubles the start Sugar on solo stages only; Play again after the run is a normal start. Stage helper requests (and their 'Anyone / stars' row) are gone from the sheet; co-op is unchanged. Owner: does not want helpers on stages, asked for ×2 Sugar at the start instead.
- 2026-12-12 Double Sugar price: the first one each day is paid with a video (plus the normal 5 energy to start); later ones that day cost 10 energy (ADS.sugarPerDay 1, own daily count, separate from the energy and ×2 reward videos). Where videos cannot play (browser), it is always 10 energy. Owner: first of the day by video, then 10 energy. Video path not yet tried on a phone.
- 2026-12-12 Double Sugar now offers both prices side by side: Start for 10 energy, or Video for 5 energy (video once a day, ADS.sugarPerDay; when it is used up or videos cannot play, only the 10-energy Start shows). A run started with the Double Sugar video skips the full-screen ad before the game, so nobody sees two ads in a row. Owner: wanted the choice of energy or an ad, and pointed out the third game of the day would have shown a second ad at the start. Video path not yet tried on a phone.
- 2026-12-12 Double Sugar layout: three bars at the bottom of the stage sheet: Normal / Double Sugar, then 'Watch a video: start for 5', then Start (10). Watching the video does not start the game; it drops Start from 10 to 5 and the player taps Start. Today's video is counted when that start is used, so a video watched and not used is not lost while the app stays open. Owner: wanted a video bar and a 10-energy Start, with Start turning to 5 by itself after the video. Video path not yet tried on a phone.
- 2026-12-12 Double Sugar video tried on the iPhone 17 Pro Simulator. With the app's real AdMob id every video fails at Google's consent check: 'no form(s) configured for the input app ID' (the iPhone app has no consent message in AdMob yet; owner action). With Google's test app id (temporary, not committed) the flow works: consent screen, test video, 'Reward granted', then the sheet shows 'Video watched: start for 5' and Start drops from 10 to 5. A failed consent check now says 'Videos are not available right now. Please try again later.' instead of the plugin's raw 'Request consent info failed'.
- 2026-12-13 Co-op room server online: Cloud Run mochi-rooms (project mochi-663da, asia-southeast1, 1 always-on instance, 60 min connection cap), rankings in Firestore doc server/coopRanking. The game uses it by default (src/data/net.ts); VITE_ROOM_SERVER still points a build at a server on this Mac. Billing: Blaze on 'Firebase Payment', 25 SGD/month budget alert.
- 2026-12-14 Owner request: after a mochi evolves it can level up again, and those levels cost more. Each evolution (star) unlocks 5 more levels past 10 (META.evolveLevels: 2★ → Lv 15 … 5★ → Lv 30). Levels 11+ give +2% damage each (half of the normal +4%) and cost level 10's 850 × 1.5 × 1.12 per level after (1,275 for Lv 11, about 11,000 for Lv 30). Top bonus goes from +51% (Lv 10, 5★) to +94% (Lv 30, 5★). Chef Momo still counts at most Lv 10 per mochi. Owner approved these numbers from the balance sheet; Hard and Hell are not re-tuned for the higher top yet.
- 2026-12-14 Owner request: the in-run back button asks 'Do you want to quit? Yes / No' (the game pauses while asked) instead of tap-twice, so a stray tap cannot end a run. Results: collecting makes the rewards fly into Star Candy and fragment counters that run up; the ×2 video counts each reward up to double. No balance change.

## 2026-12-14 — Challenge (200 waves): Hard and Hell harder
- Change: in the solo 200-wave Challenge, Hard sends 20% more minions per wave and Hell 50% more (bosses, Bunny, Bee and Puff unchanged). Enemy HP vs Easy: Hard ×1.3 → ×1.4, Hell ×1.6 → ×1.8. New `CHALLENGE.tier`; Journey stages still use `STAGES.tierHp`.
- Why: owner playtest. Hard and Hell sent the same number of enemies as Easy and could be cleared without clearing any trees.

## 2026-12-14 — Owner tables from the balance sheet
- Change: mochi level costs and damage now come from the owner's table (`META.levels`): Lv 1 costs 30, Lv 10 525, Lv 30 2,750; damage +3% at Lv 1, +18% at Lv 10, +55% at Lv 30 (was +40% / +80%). Fragments to evolve 75/150/300/500 (was 10/20/40/80). Journey start Sugar 200, +20 every 5 stages to 500 at stage 80, then +25 every 5 stages to 600; same on every maze (was maze Sugar + 50 every 10 stages).
- Why: owner played the game and set these numbers in the balance sheet.
- Note: with both lower damage and lower start Sugar, the test bot (a weak scripted player, Star Candy from first clears only) loses stage 50 (Canyon) on Easy at wave 10. Either change alone still clears it.

## 2026-12-14 — Obstacles capped at 50%
- Change: Canyon opened from 9 pads to 48 of its 96 non-path tiles (the ones nearest the path); the rest stay rock walls. New test: no map may have more than 50% of its non-path tiles blocked by rocks and trees.
- Why: owner rule. Nobody fills 99% of a map with obstacles; 50% is the most. Canyon was 91% blocked; other maps are 14–21%.
- Effect: the test bot clears stage 50 (a Canyon stage) on Easy again with the new level and start-Sugar tables.

## 2026-12-14 — Random rocks and trees by difficulty (journey stages)
- Change: journey stages no longer use each maze's fixed rocks, trees and pads. Each stage rolls its own spread inside a range, seeded by stage and difficulty so a stage always looks the same. Ranges (share of non-path tiles): Easy 6–10% for stages 1–10 sliding evenly to 10–19% at stage 100; Hard 10–15% → 20–28%; Hell 10–15% → 30–46%. About 3 in 10 are rocks. Tiles by an entrance count. Values in `STAGES.obstacles`. The 200-wave Challenge and Co-op keep the mazes' own fixed layouts.
- Measured over stages 1–100: Easy 6–19%, Hard 10–27%, Hell 11–43%.
- Why: owner rule. Harder modes get more obstacles, random from stage to stage, never outside the range. Canyon's 9-pad layout is gone from journey stages as a result.

## 2026-12-14 — Meteor stronger; Canyon path longer
- Meteor: 160 → 320 damage (owner: x2, "too little damage"). On Hard x1.5 (480) and Hell x2 (640): owner asked for even higher on Hard and Hell; the 1.5 / 2 steps are Claude's pick. `HEROES.momo.ability.tierMul`.
- Canyon path: 21 tiles → the owner's own drawing from the path editor, 25 tiles: [0,1] → [7,1] → [7,11] → [0,11] (owner: the old one was too short). A 36-tile snake was tried first and replaced at the owner's choice. The old fixed pads are gone; journey stages roll rocks and trees as on every maze.

## 2026-12-14 — Sugar per kill raised (owner table)
- Change (base Sugar per kill, before the stage bonus): small 5–6 → 6–7 (Crumb, Leaf Bun 6; runners Rush, Spark, Hare 7 — the 6/7 split is Claude's pick inside the owner's "6–7"); flyers Bat, Ghost 8 → 10; medium Toad, Spore, Tortoise 10 → 14; big Dumpling, Rock Cake, Crust, Ray 12 → 15; cute Sugar Bunny, Honey Bee 40 → 50. Bosses stay 120. Lives in the enemy table, so it applies to stages, the Challenge and Co-op alike.
- Why: owner. Kills paid too little to build with during a stage. Bosses die at the end of the last wave, so their Sugar cannot be spent; it is left as it is until the owner decides.

## 2026-12-14 — Mini boss on wave 5
- Change: from stage 2, wave 5 of every journey stage brings a mini boss: the world's boss at 40% HP, 75% size, no abilities, paying 150 Sugar × the stage bonus (150 on stage 2, about 240 on stage 50, 330 on stage 100). Values in `STAGES.miniBoss`. The mini boss takes the Lost Puff's place in wave 5 (two enemy types per wave at most). Stage 1 is unchanged.
- Why: owner idea. Sugar never carries to the next stage and the wave-10 boss dies at the end, so its Sugar cannot be spent. A mid-stage boss gives a good player a big Sugar boost to spend in the same stage. 40% HP, 75% size and 150 Sugar are Claude's first-pass numbers.

## 2026-12-14 — Element hits: kinder on the wrong element, bigger on the right one
- Change: wrong-element (not effective) hit ×0.7 Easy, ×0.6 Hard, ×0.5 Hell (was ×0.5 / ×0.4 / ×0.25). Right-element (effective) hit ×1.5 Easy, ×1.65 Hard, ×1.85 Hell (was ×1.5 everywhere). Neutral ×1. Floors 0.4 / 0.3 / 0.2 and the 2.0 cap unchanged. Co-op uses Easy's numbers (it used the old base ×0.5). The in-game help shows the numbers for the difficulty being played.
- Why: owner. The 2026-12-11 Hard/Hell penalty was too brutal with no upside; harder modes now also reward picking the right element.

## 2026-12-14 — Owner's stage maps and round-end Sugar by difficulty
- Change: journey stages now use the 8 mazes the owner drew in the stage map planner (`STAGE_MAPS`, `STAGES.plan`): Meadow 41 tiles, Canyon 43 (was 25), Ribbon Road 42, Honey Hook 41 (owner redrew it after the first run; 37 before), Mochi Maze 48, plus new Long Drive 49, Pathy Newy 39 and U Turn 40. The stage list keeps the old order (stages 1–10 Meadow / Ribbon / Hook, then Meadow / Canyon / Ribbon / Hook); Mochi Maze, Long Drive, Pathy Newy and U Turn are not on any stage yet. The Challenge and Co-op keep their own mazes.
- Change: Sugar at the end of every stage wave is flat by difficulty: Easy 45, Hard 60, Hell 75 (was 20 + 3 x wave on all, 315 usable per stage; now 405 / 540 / 675). Co-op pays Easy's.
- Why: owner found Canyon too short (stage 50 failing) and Hard/Hell short of Sugar since enemies have more HP but paid the same.
- Test player (starts at level 0, earns its levels, picks counter elements), 3★ stages before -> after: Easy 72 -> 98, Hard 47 -> 91, Hell 22 -> 75; Hell losses 2 -> 0 (1★: 15 -> 2). At max level (Lv 30, 4 evolutions): Easy 100, Hard 98, Hell 97.
- Follow-up same day: owner redrew Canyon (43 tiles) and Ribbon Road (42, a wiggle on the right). Test player 3★ with earned levels: Easy 100, Hard 98, Hell 86, no 1★ or losses; at max level Easy 100, Hard 100, Hell 99 (only stage 22 at 2★).
- Tried: journey enemy HP on Hard x1.25 and Hell x1.5; owner went back to x1.3 / x1.6 after seeing the test player was only at Lv 10 with no evolutions (at Hard Lv 15 / Hell max level it was all 3 stars either way).
- Change: journey start Sugar on Hard is Easy's +10% and on Hell +20%, rounded up to the next 10 (stage 1: 200 / 220 / 240; stage 100: 600 / 660 / 720). Why: owner decision (tried +15% / +30%, went back to +10% / +20%).
- Follow-up: owner redrew Canyon (back to 41 tiles), Ribbon Road (41) and Honey Hook (43, four even switchbacks). With enemy HP x1.3 / x1.6: Hard with every mochi at Lv 15 (1 evolution): 99 stages 3★, stage 22 at 2★; Hell at Lv 25 (3 evolutions): all 100 at 3★. Nothing lost.
- Follow-up: owner redrew Honey Hook (39 tiles, three wide sweeps, in and out on the right edge). HP x1.3 / x1.6. Hard with every mochi at Lv 16 (2 evolutions, +34%): 98 at 3★ (22, 24 at 2★). Hell at Lv 20 (2 evolutions, +42%): 94 at 3★ (24, 53, 75, 86, 88, 95 at 2★). Nothing lost.

## 2026-12-16 — Fungus Toad shield blocks one hit
- Change: the Toad's shield on the unit ahead now blocks that unit's next hit (any size), then breaks. Was a 50 × wave-HP shield that soaked damage. Still every 6 s, unit ahead within 2 tiles, never on a unit that already has a shield. The Ray's Water shield is unchanged.
- Why: owner. In a packed group the Toad kept handing out 50-point shields, so the front units looked permanently shielded, like a bug.

## 2026-12-16 — Sobe hits land and air; Goma picks an element at level 3
- Change: Sobe (Phoenix Roost, Fire) now hits land and air (was air only). Damage, chain (2 more enemies, 4 with Ember Chain) and burn unchanged.
- Change: Goma (Sky Ballista) stays air only and Neutral at Lv1–2. At level 3 the Sniper path turns it Earth and the Twin Kites path turns it Wood (`BranchMod.el`). Its numbers are unchanged.
- Why: owner. Too many mochi were air only (Goma, Sobe, Yuki); Goma also had no element to counter fliers with.
- Stage sim (`scripts/stage-sim.ts 1 100`, Easy, no levels, team incl. Sobe), together with the Toad change: bot clears 100/100 before and after; jars kept 1868 -> 1877 of 2000.

## 2026-12-16 — Challenge uses the stage mazes and Pathy Newy
- Change: the 200-Wave Challenge mazes are Mochi Maze, the stage versions of Meadow (41 tiles), Ribbon Road (41) and Honey Hook (39), and Pathy Newy (39). Were Mochi Maze plus the old Meadow (36), Ribbon Road (35) and Honey Hook (31). Old-maze records stay in the save and show in Chart as "(old)".
- Why: owner.
- Challenge sim (`scripts/challenge-sim.ts`, Easy, no levels, 3 bot runs each): old Meadow 1 of 3 reached wave 200, old Ribbon 1/3, old Hook 0/3; new Meadow 3/3, new Ribbon 3/3, new Hook 2/3, Pathy Newy 1/3, Mochi Maze 2/3.

## 2026-12-16 — Co-op boards 10 × 15
- Change: co-op maps are now 10 wide × 15 tall: Player 1 builds on rows 1–7 (10 × 7), row 8 is the shared lane, Player 2 rows 9–15. New map ids `coopLanes` and `coopBridges` (Twin Lanes / Twin Bridges stretched to fit as a first version; the old 9 × 13 `lanes`/`twin` stay for older phones). Each map can now set its own size (`MapDef.cols/rows`).
- Room server: phones send a game version (`NET.ver` = 2) and only meet phones on the same version; rankings take both old and new map ids.
- Your side in online co-op: only the build squares light up, so your own lane stays visible.
- Why: owner wanted more room to build in co-op.

## 2026-12-16 — Random stones and trees on Hard and Hell
- Change: each run on Hard adds 1, on Hell 2, random blocked squares on build squares next to a lane, on top of tougher enemies. Each is a stone (can never be cleared) or a tree (clear it for Sugar where clearing exists). Stages, the 200-Wave Challenge and co-op (co-op: that many on each player's side). Easy unchanged. `RULES.extraBlocks`.
- They come from the run's seeded random numbers, so they move every run and both co-op phones see the same ones.
- Why: owner wanted Hard and Hell to differ by more than enemy toughness.

## 2026-12-16 — Six co-op maps
- Change: co-op has 6 maps on the 10 × 15 board, all drawn by the owner in the co-op planner with Mirror on: Twin Lanes, Twin Bridges (redrawn), L Shoes, Insider Attack, Tough Stands, Key Points. Each has its own ranking (room server `COOP_MAPS`).
- The co-op sheet shows them 4 a page with arrows; the Ranking tab's co-op map buttons sit 4 a row.
- Why: owner.

## 2026-12-17 — Mochi Pro for the owner's own player
- Change: Mochi Pro (3× speed, no ads) is always on for the owner's Game Center ID (`OWNER_GC_IDS` in src/data/meta.ts). Nobody else is affected.
- Why: owner wants 3× while testing; Pro is not on sale yet.

## 2026-12-17 — Online co-op as hard as the 200-wave mode
- Change: online co-op (endless) now uses the 200-wave HP curve and Hard/Hell extras (×1.4 / ×1.8 HP, +20% / +50% minions) after Level 1's ten waves. Was ×1.14 HP every wave, compounding (×45 at wave 30, ×540 at 50), so nobody could reach wave 100.
- Sugar: kill Sugar ×0.85 and the 200-wave end-of-wave bonus (20, +3 every 5 waves), the full bonus to each player (was half of a flat 45 each).
- Each player gets their own Forge: `RULES.coop.forge` (first-pass 1,000 Sugar, 10 levels, same +1…+20% ladder as the 200-wave mode; owner will set prices and %).
- After wave 100 some enemies resist cold (slows and mist half as strong) or stuns (stun, root and knock-back half). Share grows from none at wave 100 to all at wave 200 (`RULES.coop.resist`).
- Why: owner — co-op should be unlimited and at least as hard as the 200-wave mode, with immunity growing after wave 100.

## 2026-12-17 — Co-op kill Sugar goes to the killer
- Changed: in co-op, an enemy's kill Sugar goes to the player whose guardian landed the last hit (also for poison/burn finishing it), not to the lane's player. Shared guardians split it; if no guardian hit it, the lane's player gets it. The wave-clear bonus stays the full amount for each player.
- Why: owner request — Sugar must not be shared; if your partner kills an enemy in your lane, they get the reward, and you only get the round-clear reward.

## 2026-12-17 — Stars start at 0★ (five evolutions)
- Changed (owner): a mochi starts at 0★ and evolves 5 times; fragments 15 / 45 / 85 / 135 / 175 per star (455 in all, was 1,025). Each star unlocks 5 more levels, so 5★ = Lv 35. 1★ keeps the Classic look; Sprinkle, Ribbon, Crown and Radiant unlock at 2★–5★.
- Placeholders (Claude's, until the owner sets them in the sheet): star damage bonus 0 / 0 / 2 / 4 / 6 / 8% at 0★–5★ (keeps the +8% cap and the old values for each look); Lv 31–35 cost 2,950 / 3,150 / 3,400 / 3,650 / 3,950 Star Candy and +56.5 / 58 / 59.5 / 61 / 64% damage.
- Saves from before this move every mochi up one star when loaded, so no player loses a look, levels or power.
- Why: owner wants cheaper, more frequent evolutions starting from zero.

## 2026-12-18 — Owner's sheet: Forge prices, co-op start Sugar, mochi level prices
- Forge (owner): price per level is now a list per mode instead of ×1.75 a level. Stage 250 / 500 / 800 / 1,200 / 1,500 / 1,900 / 2,250 (8,400 for all 7, was 19,600). 200 waves and co-op (each player) 500 / 850 / 1,350 / 2,000 / 2,750 / 3,500 / 4,250 / 5,000 / 6,000 / 7,250 (33,450 for all 10, was 357,700). Damage bonus in total for every mode 1 / 2 / 3 / 5 / 7 / 9 / 12 / 15 / 18 / 21% (was 1 / 2 / 3 / 4 / 6 / 8 / 11 / 14 / 17 / 20%).
- Co-op maps (owner): Map Sugar 240 on all six (five were 220), so each player starts with 144 Sugar.
- Mochi levels (owner): Star Candy per level 30 / 50 / 70 / 90 / 125 / 165 / 205 / 250 / 300 / 350 / 410 / 475 / 540 / 600 / 660 / 725 / 790 / 860 / 935 / 1,015 / 1,095 / 1,180 / 1,265 / 1,350 / 1,435 / 1,525 / 1,600 / 1,685 / 1,770 / 1,860 / 1,975 / 2,060 / 2,150 / 2,250 / 2,400 (Lv 1–35; 34,245 in all, was 48,185). Damage per level unchanged, so Lv 31–35 damage stays at Claude's placeholder (+56.5 / 58 / 59.5 / 61 / 64%).
- Why: owner's balance pass in the sheet; Forge and levels were too dear to reach.

## 2026-12-18 — 200 waves: dearer mochi, tougher late waves
- Changed (owner asked; amounts are Claude's, picked with the bot): in the 200 waves and online co-op, building and upgrading a mochi costs ×1.25 (rounded to 5), so Lv 1→5 is 12× the base price instead of 9.6×. Stages keep normal prices. Enemy HP growth `quad` 0.004 → 0.007: ×3.0 at wave 10 (was 2.8), ×25 at 50 (18), ×85 at 100 (56), ×310 at 200 (191). Online co-op uses the same HP curve.
- Why: a bot with level-0 mochi cleared all 200 waves on Easy in 11 of 15 runs and filled every pad by wave ~80; the owner maxed everything too early.
- Bot check after (5 maps × 3 runs, level-0 mochi, `scripts/challenge-sim.ts`): Easy ends wave 38–60, Hard 32–52, Hell 16–32; no run reaches wave 200 and no board fills up. Was: Easy 11/15 cleared, Hard 2/15, Hell all ~37.

## 2026-12-18 — 200 waves retune (previous change too tough)
- Changed (owner: "too tough, 20% more is okay; mochi cost slightly more, Neutral most, and more power to make up for it"; amounts are Claude's): enemy HP `quad` 0.007 → 0.005, about 20% above the original curve (×2.9 at wave 10, ×21 at 50, ×67 at 100, ×230 at 200). In the 200 waves and online co-op mochi cost ×1.15 (Neutral ×1.3), rounded to 5, and deal ×1.15 damage. Stages unchanged.
- Bot check (5 maps × 3 runs, level-0 mochi): Easy ends wave 60–200 (5 of 15 clear), Hard 38–120, Hell 27–38. When the bot survives, half its mochi reach Lv 5 around wave 140–175 and all of them around 167–190 (owner fills the whole map at about wave 150).

## 2026-12-18 — Extra bosses take 2 jars, not 5
- Owner report: on Hell the wave-180 boss wave (4 Hungry Kites + Flour Ghosts) took 18 of 20 jars while the waves around it were normal.
- Cause: from wave 50 the 200 waves send 1 extra boss per 50 waves (4 at waves 150–199) and every boss took 5 jars, so 4 bosses could take all 20.
- Changed (Claude's fix): in the 200 waves and online co-op only the first boss of a wave (per lane) takes 5 jars; each extra boss takes 2 (`CHALLENGE.extraBossJars`). Four bosses now take at most 11. Boss HP and numbers unchanged.

## 2026-12-18 — 200 waves: mochi cost ×1.3 (Neutral ×1.45)
- Owner report: after wave 150 every mochi was Lv5 and only the Forge was left to buy, so nothing to do.
- Changed (owner picked Claude's suggestion): `CHALLENGE.costMul` 1.15 → 1.3, `costMulEl.neutral` 1.3 → 1.45. Also applies to online co-op. Damage ×1.15 unchanged.
- Sim (Mochi Maze, Easy, level-0 mochi, 3 seeds): 30 maxed mochi at waves 140/154/144 before, 158/142/161 after; maxed at wave 150 went from 39/26/36 to 23/38/17. About 8–10 waves later on average.

## 2026-12-18 — 200 waves: price and power by the same ratio; Neutral ×1.5, others ×1.2
- Owner feedback on ×1.3 / ×1.45: Neutral still too cheap, the rest too steep; price and power should rise by the same ratio; don't make it too hard, enemy HP may go up a bit; Forge should reach at least level 7.
- Changed: mochi damage now uses the same multiplier as their price (`dmgMul` removed). `costMul` 1.3 → 1.2, Neutral 1.45 → 1.5. Enemy HP quad 0.005 → 0.0055 (+9% at wave 200). Claude's pick to keep the run survivable: wave-clear bonus step 3 → 5 (wave 100 = 120, wave 200 = 220).
- Sim (Easy, level-0 mochi, 3 seeds; Mochi Maze / Ribbon Road): 30 Lv5 mochi at waves 155/156/150 and 177/159/154; Forge reached 5/0/7 and 0/3/5; one Maze run died at wave 180. Same prices and HP without the bigger bonus died at 180/180/120 on Maze.
- Not met yet: Forge 7 is reached in only 1 of 6 sim runs. Bigger bonus all game (step 6) gets Forge 6–10 but fills the board by wave 131–164 again.

## 2026-12-18 — 200 waves: +300 Sugar per wave from wave 150
- Owner: not enough Sugar to reach Forge 7 ("try to play with the parameter").
- Changed (Claude's pick from the sim): `CHALLENGE.income.lateAdd` 300 from `lateFrom` 150, added to every wave-clear bonus (wave 150 = 470, wave 200 = 520). About +15,000 Sugar over waves 150–200. Also online co-op.
- Sim (Easy, level-0 mochi, 3 seeds, Forge reached): late +200: Maze 7/3*/8, Ribbon 1/7/7. +300: Maze 8/4*/9, Ribbon 4/7/8. +400: Maze 9/5*/10, Ribbon 5/8/9. +250 from wave 130: Maze 9/6*/9, Ribbon 6/8/8 but board full earlier (144–159). (* that run lost at wave 180.)
- Board still fills (30 Lv5 mochi) around waves 150–166; the late bonus doesn't change that.

## 2026-12-18 — 200 waves: per-mochi prices, lives bonus, bigger late waves
- Owner: Neutral ×1.5 price / ×1.3 power; on the value table Pip +20% price, Saku/Sobe/Kina/Kuri/Yomo/Yuki/Macchi 5–10% cheaper; no big free Sugar (it must be earned); every 10 waves Sugar for lives left (20 jars = 20); from wave 150 slowly more enemies so more Sugar can be farmed.
- Changed: `dmgMul` 1.2 / `dmgMulEl.neutral` 1.3 back as their own numbers; `priceAdj` pip 1.2, kina/kuri/yuki/yomo/macchi 0.9, saku/sobe 0.95 (Claude split the 5–10% by value per Sugar). Removed +300 from wave 150. `income.livesEvery` 10 / `livesSugar` 1. `lateCrowd` from 150, +1% minions a wave (Claude's pick; wave 200 ×1.5).
- Sim (Easy, level-0 mochi, 3 seeds). Maze: Forge 8/9*/7, 30 Lv5 mochi at 146/128/143. Ribbon: Forge 2/0*/0*, died at 180 and 60 (dearer Pip is the bot's only air answer for the wave-60 kites). Crowd +2%: Maze Forge 8/9*/8, Ribbon 4/2/0*; +3%: Maze 9/9*/9, Ribbon 5/0*/0*. (* lost)

## 2026-12-18 — 200 waves: Pip +20% → +10%
- Owner: Pip at ×1.8 (Neutral ×1.5 then +20%) was too hard to play; asked for +10% instead.
- Changed: `priceAdj.pip` 1.2 → 1.1 (Pip ×1.65 price, ×1.3 power).
- Sim (level-0 mochi, 3 seeds per map). Easy: 12 of 15 cleared (was 9), Forge 0–9, 30 Lv5 mochi at waves 133–169. Hard: 2 of 15 cleared (same as before), most end at waves 38–60.

## 2026-12-18 — Upgrade prices grow ×1.6 a step (every mode); Pip keeps old prices, max +10%
- Owner: upgrade prices Lv1→2→3→4→5 should be exponential, not linear; every mode. Then: Pip's cost must not go up, at most 10% over its original price.
- Changed: `RULES.lv3/lv4/lv5.costMul` 1.4 / 2.2 / 4.0 → 1.6 / 2.56 / 4.096 (Lv2 stays 1.0). A mochi now costs 10.3× its build price to reach Lv5 (was 9.6×), e.g. Ichi 864 → 923. Pip keeps 1.0 / 1.4 / 2.2 / 4.0 (`TOWERS.pip.upMul`). In 200 waves and co-op Pip costs ×1.1 (`CHALLENGE.priceSet`, in place of Neutral ×1.5); power stays Neutral ×1.3.
- Sim: stages 1–40 and 91–100 on Easy, bot results the same as before. 200 waves Easy (3 seeds): 10 of 15 cleared, Forge 0–10, 30 Lv5 mochi at waves 130–170.

## 2026-12-18 — 200 waves: Pip starts at 80
- Owner: Pip (×1.8 = 90 in the build on the phone) should start at 80. "At most 10%" meant on top of Neutral ×1.5, not on Pip's normal price (Claude had set ×1.1 = 55).
- Changed: `CHALLENGE.priceSet.pip` 1.1 → 1.6. Pip in 200 waves and co-op: 80 / 80 / 110 / 175 / 320 (normal upgrade curve kept for Pip). Power stays ×1.3.

## 2026-12-18 — Pip on the ×1.6 upgrade curve too
- Owner: Pip should be exponential like the rest.
- Changed: removed `TOWERS.pip.upMul`. Pip in 200 waves / co-op: 80 / 80 / 130 / 205 / 330 (was 80 / 80 / 110 / 175 / 320). Stages: 50 / 50 / 80 / 128 / 205 (was 50 / 50 / 70 / 110 / 200). Start price stays 80.

## 2026-12-18 — 200 waves: Ray waves easier on Hard and Hell
- What: Spilled-Tea Rays on Hard and Hell now come in Easy's number (no ×1.2 / ×1.5) and with Easy's HP (no ×1.4 / ×1.8). Other enemies keep the tier's numbers. Tables `CHALLENGE.tierUnits` and `CHALLENGE.tierHp`.
- Why: owner request. Sim (level-0 bot, 5 maps × 3 seeds) had Hard and Hell runs ending at waves 32–52 on ray-only waves.
- Sim after: Hard 3/15 wins (was 2), no run ends before wave 60. Hell 1/15 wins (was 0), runs now end at wave 60–180 instead of 32–39. Ray waves cost 3–6 lives at most; the wave-60/120/180 Kite + ghost waves are now the walls.

## 2026-12-18 — 200 waves: Kite waves easier on Hard and Hell
- What: on Hard and Hell, the Hungry Kite waves (60/120/180) send Easy's number of ghosts, and the Kites and their ghosts have Easy's HP. A boss listed in `CHALLENGE.tierUnits` / `tierHp` now sets the numbers for its whole wave.
- Why: owner request after the ray change. Kite waves took 7–20 lives and ended most Hard/Hell runs at wave 60, 120 or 180.
- Sim after (level-0 bot, 5 maps × 3 seeds): Hard 12/15 wins (was 3), Hell 8/15 (was 1). Easy is unchanged (12/15). Pathy Newy is still the hardest map: game overs at wave 60.

## 2026-12-18 — 200 waves: Kite waves half-way on Hard and Hell
- What: Kite-wave ghosts ×1.1 on Hard and ×1.25 on Hell (wave 60: 17 / 19 ghosts; Easy 15). Kite and ghost HP ×1.2 on Hard and ×1.4 on Hell. `CHALLENGE.tierUnits.kite` / `tierHp.kite`.
- Why: owner picked half-way after Easy-strength Kite waves made Hard win as often as Easy (12/15).
- Sim after (level-0 bot, 5 maps × 3 seeds): Easy 12/15, Hard 7/15, Hell 2/15. Losses now come on Kite waves 60/120/180; Pathy Newy is hardest.

## 2026-12-18 — 200 waves: Hungry Kite HP −25%
- What: Kite HP ×0.75 in 200 waves and online co-op, every difficulty (`CHALLENGE.hpAdj.kite`). Stage Kites unchanged. The 8 ghosts it drops keep their HP.
- Why: owner request. Leak count on Kite waves showed the Kite and its 8 dropped ghosts caused every life lost there; the arrival ghosts never leaked.
- Sim after (level-0 bot, 5 maps × 3 seeds): Easy 12/15, Hard 10/15 (was 7), Hell 3/15 (was 2). Pathy Newy still loses at wave 60 on Hard and Hell.

## 2026-12-19 — 200 waves: Hell enemy HP rises after wave 120
- What: on Hell (solo 200 waves and online co-op on Hell), enemy HP × (1 + 1% per wave past 120), so wave 200 has ×1.8 on top of Hell's ×1.8. `CHALLENGE.lateHp.abyss`. Easy and Hard unchanged.
- Why: owner playtest. Owner clears Hell to wave 200 with mochi at Lv 4–10, 1★, nothing maxed; waves 140–200 felt easy.
- Sim (level-0 bot, 5 maps × 3 seeds, Hell): 0/15 wins (was 3/15). Runs that used to win now end at wave 180; early losses (wave 60) unchanged. The bot can't play the owner's team well, so the owner's playtest decides.

## 2026-12-19 — Stages use the 200-wave mochi prices (and power)
- What: mochi prices in stages now match the 200 waves (×1.2, Neutral ×1.5, Pip 80, per-mochi `priceAdj`, upgrades ×1.6 a step). The ×1.2 / Neutral ×1.3 power that goes with those prices applies in stages too (Claude's call, so stages do not get harder from price alone). `Game.hard200` is now true in every mode.
- Why: owner request ("Match 200 waves") after seeing different mochi prices in stages.
- Stage sim (bot): stages 1–40 and 91–100 all won; lowest jars left 12 (was 13) and 17 (was 19).
