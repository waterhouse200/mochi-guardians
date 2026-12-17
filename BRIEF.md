# Mochi Guardians — build brief

Design as of 2026-12-10. Two modes, one cast, one economy. Numbers are first-pass; tune in data tables.

## 1. Pillars
1. Two counter axes only: targeting (ground / air / both) and element (Earth, Water, Fire, Wood, Neutral).
2. Information before commitment: the next wave / the opponent is always previewed.
3. A wrong pick hurts, a right pick wins, neither is absolute: multipliers ×0.5–×1.5, Neutral always a safe fallback.
4. Sugar is tactics (in-level), Star Candy is strategy (meta), Dust is gear. They never convert.
5. Skill beats grind: meta power caps (+40% ranks, +8% mastery, +15%/stat gear).

## 2. Elements
Cycle: Earth beats Water, Water beats Fire, Fire beats Wood, Wood beats Earth.

| Attacker ↓ / Defender → | Earth | Water | Fire | Wood | Neutral |
|---|---|---|---|---|---|
| Earth | 1.0 | 1.5 | 1.0 | 0.5 | 1.0 |
| Water | 0.5 | 1.0 | 1.5 | 1.0 | 1.0 |
| Fire | 1.0 | 0.5 | 1.0 | 1.5 | 1.0 |
| Wood | 1.5 | 1.0 | 0.5 | 1.0 | 1.0 |
| Neutral | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 |

Traits on top (one per unit max): Brittle (+25% from one element), Soaked/Armoured (−25% from one element), Rooted (slow-immune; bosses take slows at half), Bodyguard (absorbs 50% of damage dealt to runners within 1 tile), Shielded (immune to one element until 20% HP shield breaks), Evasive (dodges 20% of single-target shots; splash always hits).

`damage = base × (1 + 0.04·rank) × E(att, def) × T`, with E×T clamped to [0.4, 2.0].

Colours: Earth #c48a4a, Water #4aa3df, Fire #ef6b4a, Wood #6fc26b, Neutral #d9d2c5. Glyphs ▲ ● ✦ ✿ ○ always drawn beside the colour. Spoiled (enemy) palette: desaturated versions + purple-black smoke.

## 3. Mode A — Guardians (tower defence)

### 3.1 Level loop
Pre-level: map preview, enemy roster (elements, ground/air split, boss), pick 6 guardians + 1 hero. Build phase before each wave with exact wave preview; waves auto-start after 20 s; no bonus for sending early. Sell = 100% refund inside the level. Level ends on the last kill (no sell window). 10 waves; wave 7 special (air raid / lane rush / mini-boss at 40% HP paying +150 Sugar); wave 10 boss + 2 escort waves. Stars by jars left: 20 = 3, 11–19 = 2, 1–10 = 1. 20 jars; leak costs 1, boss 5.

### 3.2 Guardians (12 at launch; prototype has the first 7)
Lv2 = ×1.6 dmg, ×1.1 rate, +0.2 range, cost 1.0× build (owner decision 2026-12-12: an upgrade is never cheaper than the guardian; was 0.8×). Lv3 = branch, cost 1.4× build.

| Guardian | Mochi | Element | Targets | Cost | Base | Role | Lv3 A | Lv3 B |
|---|---|---|---|---|---|---|---|---|
| Pip | shiratama | Neutral | both | 50 | 8 dmg, 2.5/s, r2.6 | fast single | Ranger: +0.8 range, +25% dmg, 20% crit ×2 | Volley: 3 targets, −20% rate |
| Taro Tots | taro | Earth | ground | 70 | 10 dmg every 2 s in r1.3, 0.6 s stun (boss half) | stomp stun | Quake: 1.0 s stun | Tremor: 2× stomp rate, 0.4 s |
| Ichi (was Chilli Puff) | ichigo daifuku | Fire | ground | 90 | 30 dmg, 0.7/s, r2.4, splash 0.9 | heavy splash | Inferno: hits burn +30% over 3 s | Big Boom: +50% splash, −20% rate |
| Mimi (was Bluebelle) | mizu shingen | Water | both | 75 | 14 dmg, 1.2/s, r2.8, slow 40% 1.5 s | slow | Frostbite: slowed take +25% from all | Mist: no shots, 30% slow aura in range |
| Goma (was Sesame) | black sesame | Neutral | air | 110 | 60 dmg, 0.8/s, r3.4 | anti-air | Sniper: turns Earth, +1 range, +60% dmg, −30% rate | Twin Kites: turns Wood, 2 bolts |
| Wabi (was Glow) | warabi | Neutral | both (aura) | 80 | 6 dmg, 0.8/s; aura +10/15/20% dmg & rate, radius 1.5/1.5/2.0 | buff, no stack | Tempo: +30% rate, +10% dmg | Might: +30% dmg, +10% rate |
| Mitsu (was Dollop) | kuromitsu | Neutral | none | 60 | +1 Sugar / 3 s (Lv2: 2 s) only while a wave runs | economy | Jam Jar: 2 per tick | Tip Jar: +3 per kill within 2 tiles |
| Macchi (Thorn Grove) | matcha | Wood | ground | 80 | 18 dps incl. DoT, r2.8 | root 1 s + poison | Deep Roots: root 2 s | Spores: poison floor 3 tiles |
| Kuri (Earth Catapult) | chestnut | Earth | ground | 140 | huge splash, longest ground range, 0.4/s | siege | Boulder: +50% splash | Caltrops: leaves knock-back trap tiles |
| Sobe (Phoenix Roost) | isobe-yaki | Fire | both | 120 | chain-burn, hit jumps to 2 more enemies | chain | Ember Chain: 4 hops | Scorch: burn ×2 |
| Yuki (Tide Totem) | yukimi | Water | air | 100 | area slow pulse + moderate dmg to fliers | anti-air control | Freeze: 0.5 s freeze pulse | Deep Tide: +1 radius |
| Yomo (Spirit Grove) | yomogi | Wood | both | 95 | 12 dmg, 1.0/s, r2.6; doubles adjacency affinity (+10%) for guardians touching it | support | Bloom: +10% dmg to Wood allies in r2 | Canopy: guardians in r2 ignore fog |

Unlock order: Pip, Taro Tots at start; Ichi L2; Mimi L3; Macchi L4; Goma L5; Kuri L7; Sobe L8; Yuki L9; Yomo L11. Wabi and Mitsu: L2 and L3 via tokens.

Hero (separate slot): Neutral, both, map-wide range, ~30% of an equal-cost tower's DPS, active ability every 45 s. Chef Momo: Meteor (Fire 3×3). Later: Frost Nova hero, Quake hero. Hero ranks 1–5 with tokens.

### 3.3 Enemies (the Spoiled)
HP ×1.14 per wave inside a level, ×1.25 per level number, tier multiplier (Easy 1.0 / Hard 1.75 / Abyss 3.0). Speed never scales.

| Unit | Spoiled name | Element | Moves | Role | HP / speed (wave 1) | Trait | Reward |
|---|---|---|---|---|---|---|---|
| Grunt | Stale Crumb | Neutral | ground | swarm | 40 / 1.6 | — | 5 |
| Husk | Mouldy Leaf Bun | Wood | ground | swarm | 45 / 1.5 | Brittle to Fire | 5 |
| Clay Golem | Rock Cake Golem | Earth | ground | tank | 180 / 0.8 | Armoured vs Neutral | 12 |
| Tide Brute | Soggy Dumpling | Water | ground | tank | 150 / 0.9 | Soaked (−25% Fire) | 12 |
| Shell Guard | Burnt Crust | Earth | ground | escort tank | 200 / 1.4 | Bodyguard | 12 |
| Ember Runner | Chilli Spark | Fire | ground | runner | 30 / 2.6 | — | 6 |
| Sprinter | Sugar-Rush Crumb | Neutral | ground | runner | 35 / 2.4 | — | 6 |
| Frost Hare | Freezer-Burn Hare | Water | ground | runner | 40 / 2.4 | Rooted | 6 |
| Wisp | Flour Ghost | Neutral | air | flier swarm | 30 / 2.2 | Evasive | 8 |
| Cinder Bat | Charcoal Bat | Fire | air | flier swarm | 35 / 2.4 | — | 8 |
| Storm Ray | Spilled-Tea Ray | Water | air | flier tank | 140 / 1.2 | Shielded (Water) | 12 |
| Seed Drone | Mould Spore | Wood | air | support | 60 / 1.4 | heals ground below 2%/s | 10 |
| Shaman | Fungus Toad | Wood | ground | support | 70 / 1.0 | shields unit ahead (blocks 1 hit) | 10 |
| Rock Shell | Stale Macaron Tortoise | Earth | ground | support | 120 / 0.7 | Rooted; Colossus takes half while alive | 10 |
| Gold Beetle | Sugar Bunny (cute) | Neutral | ground | bounty | 60 / 2.4 | 8× bounty, no jar on leak | 40 |
| Honey Moth | Honey Bee (cute) | Neutral | air | bounty | 40 / 2.6 | Evasive; 8×, no jar | 40 |
| Lost Puff | (cute) | Neutral | ground | special | 20 / 1.0 | +40 Sugar if it reaches exit; tap to shield 3 s (20 s cd); killing pays 0 | 0 |

Fliers follow the path, fly over stuns/slams, cannot be blocked or stunned by ground effects.

Bosses (wave 10; mini-boss version at 40% HP on wave 5/7 of later levels): The Glutton (Neutral; 900 HP; half stun; 5 jars), Scorch the Chilli Dragon (Fire; burning tiles disable towers 10 s), Slurp the Jelly Leviathan (Water; submerges 3 s at each 20% lost), Grandpa Gourd (Wood; spawns 2 Husks / 8 s; roots a tower 5 s), Rock Cake Colossus (Earth; 50% DR while a Rock Shell lives), the Hungry Kite (Neutral air; Wisp swarm at 50%).

### 3.4 Maps
Grid 9×13; co-op boards are 10×15 (owner 2026-12-16): Player 1 rows 1–7, shared lane row 8, Player 2 rows 9–15. Hard and Hell add 1 / 2 random blocked squares next to a lane each run (stone or clearable tree; co-op: per side; `RULES.extraBlocks`, owner 2026-12-16). Online co-op (owner 2026-12-17) follows the 200-wave mode for HP, Hard/Hell minions and Sugar (full end-of-wave bonus to each player), each player has a Forge (`RULES.coop.forge`), and after wave 100 a growing share of enemies resist cold or stuns by 50% (`RULES.coop.resist`). Pads touching the first two path tiles of each entrance are always blocked. Trees/rocks per map.
- Meadow: single lane `[[0,1],[7,1],[7,4],[1,4],[1,7],[7,7],[7,10],[0,10]]`, start 200.
- Twin Bridges: two lanes merging 3 tiles before one exit; 60/40 split flips each wave; start 220.
- Crossroads: two lanes crossing once at centre, two exits; start 220.
- Canyon: short loop, 10 pads only; start 260.
Biome rules for launch: Volcanic Rift (lava tiles, ember disable 3 s on waves 5 and 9), Flooded Delta (fork), Deep Forest (fog −30% range zones), Stone Canyon (8 slots, one choke), Sky Isles (70% air).

### 3.5 Wave template
1–2 introduce · 3 new unit · 4–5 mix + first fliers + bounty · 6 double count · 7 special · 8–9 full mix + supports · 10 boss + escorts. Level 1 waves are in `prototypes/td.html` `WAVES`.

### 3.6 Economy (Guardians)
Sugar: start per map; kill rewards above (×1.05 per level number); wave clear 20 + 3×wave; mini-boss +150; Mitsu mills; sell 100%; carry-forward 90% of unspent, cap 300, none from replays, level ends on last kill.
Star Candy: first clear 40 + 10/star (×1 / ×1.6 / ×2.5 by tier); replay 25%; endless 15 per 5 waves; achievements; daily chest; calendars.
Sinks: tower unlocks 60→200; base-damage ranks 20×1.3^(r−1) for r=1..10 (+4% each, cap +40%); hero ranks 60/90/135/200/300; Bounty skill 40/60/90/135/200 (+5% kill Sugar/rank, golden drop 8×→13×).
Charms (6 loadout slots) and Relics (3 hero slots): Common +3%, Rare +6%, Epic +10% + minor rule, Legendary +10% + build rule; caps +15%/stat/guardian, +60%/loadout; fuse 3→1; Dust 5/15/50/200 on salvage, 100 Dust = reroll.

### 3.7 Difficulty
Easy ×1.0 HP; Hard ×1.75 + wave-7 special also on wave 4, mini-boss at 60%; Abyss ×3.0 + elite enemies (traits doubled, crowned), loadout 5, no carry-in. Payout ×1 / ×1.6 / ×2.5.

## 4. Mode B — Chess (auto-battler)

### 4.1 Loop
8 players (you + 7 bots), 100 jars each. Round = prep (30 s or Ready) → auto-fight on 7×8 board (4 rows each) → damage = 2 + ⌊round/3⌋ + sum of survivors' stars. Shop 5 cards; reroll 2; buy XP 4 (+4 XP, +2 free per round); board cap = level; XP to next: 2,4,6,10,16,24,36,50. Income: 5 + ⌊gold/10⌋ (max 5) + streak (≥2: +1, ≥4: +2). Odds by level and pool sizes: see `prototypes/chess.html`. Merge: 3 same unit same star → next star (×1.8 HP & atk). Fight ends when a side is dead or at 30 s (more survivors' HP% wins; tie = draw, both take base).

### 4.2 Roster: 5 elements × 5 classes, 30 units
Classes: Guard 8, Shooter 9, Mage 6, Sneak 4, Support 3. Support is scarce; its synergy has one tier (field one: allies gain mana 50% faster). Element synergies at 2/4: Fire burn on hit 3%/6% max HP over 3 s; Water slow attack speed 20%/40% for 2 s; Earth +15%/30% armour; Wood regen 1%/2% per s; Neutral +10%/20% attack. Class synergies 2/4: Guard +20/40% HP; Shooter +20/40% attack speed; Mage +25/50% ability damage; Sneak: first hit after a jump ×1.5/×2.

On-hit by element: Wood poison (stacks, cap 5), Water slow/freeze, Fire burn/explosive, Earth stun/knock-back, Neutral crit/pierce/bounce.

Stat budget: same DPS budget per cost (40 at 1-cost melee, ×1.35 per cost); −12% per tile of range beyond melee. Profiles: Bruiser (Guard, melee, heavy), Striker (Sneak, jumps, fast), Pepper (Shooter r3, fast light), Sniper (Shooter r4, very slow huge), Caster (Mage r3, ability-led), Anchor (Support r2, medium).

| Cost | Name | Mochi | Element | Class | On-hit | Ability (100 mana) | Pattern |
|---|---|---|---|---|---|---|---|
| 1 | Pip | shiratama | Neutral | Shooter | 15% crit | Volley 3 arrows | nuke/multi |
| 1 | Taro Tot | taro | Earth | Guard | 4th hit stuns 0.5 s | Stomp: adjacent + 1.5 s stun | area |
| 1 | Macchi | matcha | Wood | Support | poison tick | Heal lowest 30% | heal |
| 1 | Yuzu | yuzu | Fire | Mage | burn | Fireball + burn | nuke |
| 1 | Dango | skewer | Neutral | Guard | pierce to unit behind | Spare ball summon that taunts | summon |
| 1 | Kinako | kinako | Earth | Shooter | knock-back on 3rd | Dust mine trap (stun 1 s) | trap |
| 1 | Rami | ramune | Water | Shooter | slow 20% | Fizz chain, 4 hops at 80% | chain |
| 1 | Ume | plum | Fire | Sneak | small splash | Dash to back line, first hit ×2 | assassinate |
| 1 | Zun | zunda | Wood | Sneak | poison stack | Pea mine trap (poison burst) | trap |
| 2 | Mimi | mizu shingen | Water | Mage | slow | Frost nova r2 + slow | area |
| 2 | Ichi | ichigo | Fire | Shooter | splash 1 | Jam puddle floor (slow, explodes on exit) | floor |
| 2 | Kuri | chestnut | Earth | Guard | knock-back | Chestnut caltrops trap | trap |
| 2 | Mitsu | kuromitsu | Neutral | Support | bounce | Syrup chain heal + shield lowest | chain/shield |
| 2 | Yomo | yomogi | Wood | Guard | poison | Regen while < 50% HP | buff |
| 2 | Sobe | isobe-yaki | Fire | Guard | burns attackers | Toasted shell +armour 4 s | shield |
| 2 | Kiri | kirimochi | Neutral | Sneak | pierce armour | Slice back line ×3 | assassinate |
| 2 | Anpo | anko | Earth | Shooter | sticky stun on 3rd | Bean barrage 4 shots | multi |
| 3 | Goma | black sesame | Neutral | Shooter | 30% crit | Snipe weakest | nuke |
| 3 | Wabi | warabi | Water | Mage | freeze 0.5 s on cast | Empower allies +30% atk | buff |
| 3 | Yuki | yukimi | Water | Guard | freeze 0.3 s | Ice shell: self shield + freeze adjacent 1 s | shield/control |
| 3 | Hoji | hojicha | Earth | Shooter | stun 0.4 s on 3rd | Roast volley: row | area |
| 3 | Saku | sakura | Fire | Shooter | explosive petals | Petal chain: allies +40% atk speed | chain/buff |
| 3 | Kusa | kusa | Wood | Shooter | poison ×2 | Spore floor 3 tiles (poison) | floor |
| 3 | Bata | butter mochi | Fire | Guard | burn | Lava pool floor 4 s | floor |
| 4 | Chef Momo | peach | Neutral | Mage | crit | Meteor 3×3 | area |
| 4 | Nami | wave | Water | Mage | slow 40% | Tidal wave row + tide floor | area/floor |
| 4 | Ohgi | botamochi | Earth | Guard | knock-back + stun | Knock-up adjacent 2 s | control |
| 4 | Kashiwa | oak-leaf | Wood | Sneak | poison ×3 | Leaf blade sweep ×3 | assassinate |
| 5 | Daifu | daifuku | Neutral | Support | pierce | Revive one fallen ally once | summon |
| 5 | Kagami | kagami | Earth | Mage | stun 0.5 s | Mirror: allies' next ability casts twice | mirror |

Floors last 4 s and tick every 0.5 s; traps sit on the owner's half only and trigger on step; Sneaks hop over traps. Bots: pair-hunt, follow majority element, level at round ≥3 with ≥12 gold, place guards front / supports mid / others back (see prototype `botPrep`).

### 4.3 Visual identity
Three layers per unit, none shared: body = class silhouette + real flavour cue; weapon = unique prop (table in design doc; e.g. Pip tiny bow, Mimi glass wand, Goma kite launcher, Bata frying pan, Ohgi giant mallet, Kagami mirror); attack = projectile from element × tempo (10 shared), impact from on-hit effect (9 shared: poison drips, ice crackle, ember flicker, star ring, dust puff, white crit flash, pierce streak, bounce arc, orange explosive ring). Until sprites exist, draw everything via one `drawMochi(unit, state)`.

## 5. Shared meta
- Loadout of 6 guardians + hero (Guardians); shop-driven in Chess.
- Mastery per character 1–5: 10 fights / 25+5 wins / 50+15 / 100+40 → +2/4/6/8%, cosmetic trims, title at 5.
- Rankings: every mode except Solo has a ladder (Duel rating, Challenge weekly per biome, Chess placement points top 4 gain / bottom 4 lose).
- Daily: chest every 20 h; random charm drop on first clear (pity day 4); 7-login welcome calendar; second-week calendar ending in a chosen Legendary; rolling weekly; Stash holds 30 days, calendars advance per login.
- Modes: Solo (36 missions), Duel (vs AI first: send units to raise own income 10% of price/wave; 25-wave cap), Challenge (endless, ×1.10/wave, perk pick 1-of-3 every 5 waves, modifier every 10), Co-op later.

## 6. Monetisation
Rewarded ads (10 candy ×3/day, revive, 2× candy on clear), one "no ads + 2× candy" purchase, candy packs, cosmetics. No Sugar sales, no energy.

## 7. Screens (portrait)
Guardians: HUD (sugar, jars, wave, speed, help) · map strip (dev) · wave preview strip (tap to expand) · board · loadout row (6) + hero button + wave button. Chess: HUD (gold, hp, level/xp, round, phase) · players strip · synergy strip · board + bench · shop row + reroll/XP/ready + sell when selected.

## 8. Motion
Idle squash bob (random phase), fire squash-stretch, hit flash 80 ms + damage number in element colour with ▲/▼, death pops into coins arcing to HUD, build drop with dust ring, aura pulse + glow outline on buffed, air bob with ground shadow, boss shake + banner, slow = blue outline, stun = yellow star ring, burn = ember dot.

## 9. Data model (TypeScript)
```
type Element = 'earth'|'water'|'fire'|'wood'|'neutral'
type Targets = 'ground'|'air'|'both'|'none'
interface Tower { id; name; mochi; el: Element; tg: Targets; cost; dmg?; rate?; range; splash?; slow?; pulse?; stun?; aura?: number[]; buff?: number[]; gen?; branches: [Branch, Branch] }
interface Enemy { id; name; el; air: boolean; hp; sp; rw; size; trait?; boss?; jars?; cute?; noLeak?; homeGold? }
interface Unit { id; name; mochi; el; cls: 'guard'|'shooter'|'mage'|'sneak'|'support'; cost: 1|2|3|4|5; hp; atk; rng; spd; onHit: OnHit; ability: Ability; pattern: Pattern }
interface MapDef { id; name; gold; lanes: [number,number][][]; trees?; rocks?; pads? }
```
Battle sim must be deterministic given a seed (bots and replays depend on it).

## 10. Acceptance checks per phase
- P1 Guardians core: Level 1 on 4 maps clearable; element glyphs everywhere; wave preview exact; no-stack aura verified by test; 60 fps on target device.
- P2 Chess core: 16 then 30 units; seeded sim reproducible; 25-round bot-only sim ends between rounds 14–20 with no single comp winning > 40% of 200 runs.
- P3 Meta: tokens, unlocks, ranks, charms, mastery, daily/stash, local save (IndexedDB), cloud save (Firebase).
- P4 Modes: Duel vs AI (3 personalities), Challenge endless with perks, rankings local then Firebase.
- P5 Ship: Capacitor builds, AdMob + RevenueCat, store assets.

## 11. Open decisions (ask before building)
Art style (7 renders exist), engine stays web (decided), first market (Android SEA vs iOS US), whether Metal becomes a 5th element later.

## 12. Phase order
P1 → P2 → P3 → P4 → P5. Inside each phase: data tables → logic + tests → rendering → UI → playtest log.
