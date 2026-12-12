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
