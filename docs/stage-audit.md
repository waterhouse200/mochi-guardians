# Stage Sugar audit, Easy, no mochi levels or stars

Made by `npx vite-node scripts/audit-stages.ts` (new rules) and `... audit-stages.ts old`. Real game, no screen, one seed.
The bot uses Kuri, Ichi, Sobe, Mimi, Macchi and Pip. It builds on every spot that reaches 4+ lane tiles once the others are Lv2, then upgrades the lowest. It never clears trees or rocks.
"Least Sugar needed" is found by letting the bot spend only up to a limit and lowering the limit until it loses. Headroom = Sugar it gathered with no limit ÷ least Sugar needed: about 1.3 is tense, 2+ is relaxed.

A bot that takes each guardian to Lv5 before building the next lost every stage, even stage 1: one strong guardian cannot cover the lane.

| Stage | Map | Start Sugar old → new | Sugar gathered old → new | Clears old → new | Least Sugar needed (new) | Headroom old → new | Least build that clears (new) |
|---|---|---|---|---|---|---|---|
| 1 | meadow | 200 → 200 | 1,483 → 1,483 | yes → yes | 580 | 2.56 → 2.56 | Kuri Lv2, Ichi Lv2, Sobe Lv1 |
| 10 | meadow | 254 → 200 | 1,456 → 1,520 | yes → yes | 930 | 1.57 → 1.63 | Kuri Lv2, Ichi Lv2, Sobe Lv2, Mimi Lv2, Macchi Lv1 |
| 20 | hook | 334 → 270 | 1,614 → 1,738 | yes → yes | 700 | 2.31 → 2.48 | Kuri Lv2, Ichi Lv2, Sobe Lv2 |
| 30 | canyon | 434 → 360 | 1,055 → 1,266 | no → no | – | – → – | – |
| 40 | hook | 454 → 370 | 1,469 → 1,887 | yes → yes | 1060 | 1.73 → 1.78 | Kuri Lv2, Ichi Lv2, Sobe Lv2, Mimi Lv2, Macchi Lv2, Pip Lv1 |
| 50 | canyon | 554 → 460 | 1,643 → 2,010 | yes → yes | 930 | 1.77 → 2.16 | Kuri Lv2, Ichi Lv2, Sobe Lv2, Mimi Lv2, Macchi Lv1 |
| 60 | hook | 574 → 470 | 1,711 → 2,241 | yes → yes | 1060 | 1.61 → 2.11 | Kuri Lv2, Ichi Lv2, Sobe Lv2, Mimi Lv2, Macchi Lv2, Pip Lv1 |
| 70 | canyon | 674 → 560 | 1,802 → 2,266 | yes → yes | 930 | 1.62 → 2.44 | Kuri Lv2, Ichi Lv2, Sobe Lv2, Mimi Lv2, Macchi Lv1 |
| 80 | hook | 694 → 570 | 1,560 → 2,714 | no → yes | 1390 | – → 1.95 | 2×Kuri Lv2, Ichi Lv2, Sobe Lv2, Mimi Lv2, Macchi Lv2, Pip Lv2 |
| 90 | canyon | 794 → 660 | 1,699 → 2,033 | no → no | – | – → – | – |
| 100 | hook | 814 → 670 | 1,841 → 3,022 | no → yes | 1690 | – → 1.79 | 2×Kuri Lv2, 2×Ichi Lv2, Sobe Lv2, Mimi Lv2, Macchi Lv2, Pip Lv2, Sobe Lv1 |

## Damage per Sugar: which buys are best

Damage per second for every 100 Sugar spent on that guardian so far (no mochi levels). Splash, stun and slow are not counted, so Kuri, Ichi, Taro, Mimi and Kina do more than this shows against groups.

| Mochi | Hits | Lv1 | Lv2 | Best Lv3 | Best Lv5 | Sugar to Lv5 |
|---|---|---|---|---|---|---|
| Sobe | air | 70 | 61.6 | 60.4 (Ember Chain) | 36.1 (Ember Chain) | 1,152 |
| Goma | air | 43.6 | 38.4 | 45.2 (Twin Kites) | 27 (Twin Kites) | 1,056 |
| Saku | air + land | 42.3 | 36.9 | 41 (Full Bloom) | 24.5 (Full Bloom) | 1,152 |
| Pip | air + land | 40 | 35.2 | 124.2 (Sky Watch) | 74.4 (Sky Watch) | 480 |
| Ichi | land | 23.3 | 20.5 | 12.1 (Inferno) | 7.2 (Inferno) | 864 |
| Macchi | land | 22.5 | 18.8 | 11.1 (Deep Roots) | 6.6 (Deep Roots) | 768 |
| Mimi | air + land | 22.4 | 19.7 | 11.6 (Frostbite) | 6.9 (Frostbite) | 720 |
| Kuri | land | 20 | 17.6 | 10.4 (Boulder) | 6.2 (Boulder) | 1,344 |
| Yomo | air + land | 16.8 | 14.5 | 8.5 (Bloom) | 5.1 (Bloom) | 912 |
| Kina | land | 15.7 | 13.8 | 10.6 (Avalanche) | 6.3 (Avalanche) | 1,248 |
| Yuki | air | 11.2 | 9.9 | 5.8 (Freeze) | 3.5 (Freeze) | 960 |
| Taro Tots | land | 7.1 | 6.3 | 7.4 (Tremor) | 4.4 (Tremor) | 672 |
| Wabi | air + land | 6 | 5.3 | 3.1 (Tempo) | 1.9 (Tempo) | 768 |

## Sugar per kill on each stage (Easy)

Kill Sugar = the enemy's base Sugar × the stage multiplier. "Sugar in hand" adds start Sugar, every kill and every end-of-wave bonus, if nothing is spent.

| Stage | Map | Kill × | Small enemy | Big enemy | Bounty (Bunny/Bee) | Boss | Start | After wave 1 | After wave 3 | After wave 5 | After wave 10 | Enemy HP all 10 waves | HP per Sugar |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | meadow | 1 | 5–6 | 10–12 | 40 | 120 | 200 | 263 | 436 | 643 | 1,533 | 16,737 | 10.9 |
| 5 | ribbon | 1.05 | 5–6 | 10–13 | 42 | 126 | 220 | 288 | 458 | 692 | 1,499 | 14,753 | 9.8 |
| 10 | meadow | 1.11 | 6–7 | 11–13 | 44 | 133 | 200 | 282 | 512 | 797 | 1,739 | 16,244 | 9.3 |
| 20 | hook | 1.23 | 6–7 | 12–15 | 49 | 147 | 270 | 352 | 563 | 871 | 1,834 | 20,715 | 11.3 |
| 30 | canyon | 1.35 | 7–8 | 13–16 | 54 | 162 | 360 | 464 | 666 | 955 | 1,981 | 19,247 | 9.7 |
| 40 | hook | 1.47 | 7–9 | 15–18 | 59 | 176 | 370 | 475 | 683 | 1,007 | 2,157 | 22,345 | 10.4 |
| 50 | canyon | 1.59 | 8–10 | 16–19 | 64 | 191 | 460 | 560 | 791 | 1,093 | 2,253 | 29,408 | 13.1 |
| 60 | hook | 1.71 | 9–10 | 17–20 | 68 | 205 | 470 | 573 | 826 | 1,201 | 2,558 | 27,487 | 10.7 |
| 70 | canyon | 1.83 | 9–11 | 18–22 | 73 | 219 | 560 | 691 | 996 | 1,378 | 2,705 | 28,500 | 10.5 |
| 80 | hook | 1.95 | 10–12 | 19–23 | 78 | 234 | 570 | 703 | 998 | 1,457 | 2,933 | 30,015 | 10.2 |
| 90 | canyon | 2.07 | 10–12 | 21–25 | 83 | 248 | 660 | 794 | 1,093 | 1,549 | 3,155 | 32,110 | 10.2 |
| 100 | hook | 2.19 | 11–13 | 22–26 | 88 | 263 | 670 | 797 | 1,186 | 1,627 | 3,285 | 41,723 | 12.7 |

_HP per Sugar_ = all enemy HP in the stage ÷ Sugar in hand after wave 10. It stays about 9–13 from stage 1 to 100, so Sugar keeps pace with HP. Made by `npx vite-node scripts/sugar-report.ts`.
