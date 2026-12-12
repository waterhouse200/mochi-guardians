# Mochi Guardians: balance sheet

Made by `scripts/balance-table.ts` from the data files. Numbers are for one guardian with no perks, no Forge, no aura, no mochi level or stars (those multiply damage on top).

**How levels work.** Lv2: damage ×1.6, speed ×1.1, range +0.2. Lv3: pick a speciality. Lv4 and Lv5: damage ×1.3 each, range +0.2. Upgrade prices are the build price × 1 / 1.4 / 2.2 / 4.

DPS = damage × attacks per second × targets (plus poison per second). Splash and stun are not in DPS.

## Guardians, level by level

### Pip (neutral, air + land) · build 50 Sugar
Fast, hits ground and air. Splits three ways at level 3.

| Level | Damage | Speed /s | Range | DPS | Extra | Next price | Total spent | DPS per 100 Sugar |
|---|---|---|---|---|---|---|---|---|
| Lv1 | 8 | 2.5 | 2.6 | 20 | – | 50 | 50 | 40 |
| Lv2 | 12.8 | 2.75 | 2.8 | 35.2 | – | 70 | 100 | 35.2 |
| Lv3 Longshot | 20.5 | 1.38 | 6 | 28.2 | crit 20% | 110 | 170 | 16.6 |
| Lv4 Longshot | 26.6 | 1.38 | 6.2 | 36.6 | crit 20% | 200 | 280 | 13.1 |
| Lv5 Longshot | 34.6 | 1.38 | 6.4 | 47.6 | crit 20% | – | 480 | 9.9 |
| Lv3 Sky Watch | 25.6 | 2.75 | 2.8 | 211.2 | 3 targets | 110 | 170 | 124.2 |
| Lv4 Sky Watch | 33.3 | 2.75 | 3 | 274.6 | 3 targets | 200 | 280 | 98.1 |
| Lv5 Sky Watch | 43.3 | 2.75 | 3.2 | 356.9 | 3 targets | – | 480 | 74.4 |
| Lv3 Banner | 12.8 | 2.75 | 2.8 | 35.2 | – | 110 | 170 | 20.7 |
| Lv4 Banner | 16.6 | 2.75 | 3 | 45.8 | – | 200 | 280 | 16.3 |
| Lv5 Banner | 21.6 | 2.75 | 3.2 | 59.5 | – | – | 480 | 12.4 |

### Taro Tots (earth, ground only) · build 70 Sugar
Ground slam every 2 s: low Earth splash + 0.6 s stun.

| Level | Damage | Speed /s | Range | DPS | Extra | Next price | Total spent | DPS per 100 Sugar |
|---|---|---|---|---|---|---|---|---|
| Lv1 | 10 | 0.5 | 1.3 | 5 | stun 0.6s | 70 | 70 | 7.1 |
| Lv2 | 16 | 0.55 | 1.5 | 8.8 | stun 0.6s | 98 | 140 | 6.3 |
| Lv3 Quake | 16 | 0.55 | 1.5 | 8.8 | stun 1s | 154 | 238 | 3.7 |
| Lv4 Quake | 20.8 | 0.55 | 1.7 | 11.4 | stun 1s | 280 | 392 | 2.9 |
| Lv5 Quake | 27 | 0.55 | 1.9 | 14.9 | stun 1s | – | 672 | 2.2 |
| Lv3 Tremor | 16 | 1.1 | 1.5 | 17.6 | stun 0.4s | 154 | 238 | 7.4 |
| Lv4 Tremor | 20.8 | 1.1 | 1.7 | 22.9 | stun 0.4s | 280 | 392 | 5.8 |
| Lv5 Tremor | 27 | 1.1 | 1.9 | 29.7 | stun 0.4s | – | 672 | 4.4 |

### Ichi (fire, ground only) · build 90 Sugar
Slow splash. Burns Wood, fizzles on Water.

| Level | Damage | Speed /s | Range | DPS | Extra | Next price | Total spent | DPS per 100 Sugar |
|---|---|---|---|---|---|---|---|---|
| Lv1 | 30 | 0.7 | 2.4 | 21 | splash 0.9 | 90 | 90 | 23.3 |
| Lv2 | 48 | 0.77 | 2.6 | 37 | splash 0.9 | 126 | 180 | 20.5 |
| Lv3 Inferno | 48 | 0.77 | 2.6 | 37 | splash 0.9, burn +30% | 198 | 306 | 12.1 |
| Lv4 Inferno | 62.4 | 0.77 | 2.8 | 48 | splash 0.9, burn +30% | 360 | 504 | 9.5 |
| Lv5 Inferno | 81.1 | 0.77 | 3 | 62.5 | splash 0.9, burn +30% | – | 864 | 7.2 |
| Lv3 Big Boom | 48 | 0.62 | 2.6 | 29.6 | splash 1.4 | 198 | 306 | 9.7 |
| Lv4 Big Boom | 62.4 | 0.62 | 2.8 | 38.4 | splash 1.4 | 360 | 504 | 7.6 |
| Lv5 Big Boom | 81.1 | 0.62 | 3 | 50 | splash 1.4 | – | 864 | 5.8 |

### Mimi (water, air + land) · build 75 Sugar
Slows. Douses Fire, weak on Earth.

| Level | Damage | Speed /s | Range | DPS | Extra | Next price | Total spent | DPS per 100 Sugar |
|---|---|---|---|---|---|---|---|---|
| Lv1 | 14 | 1.2 | 2.8 | 16.8 | – | 75 | 75 | 22.4 |
| Lv2 | 22.4 | 1.32 | 3 | 29.6 | – | 105 | 150 | 19.7 |
| Lv3 Frostbite | 22.4 | 1.32 | 3 | 29.6 | frostbite | 165 | 255 | 11.6 |
| Lv4 Frostbite | 29.1 | 1.32 | 3.2 | 38.4 | frostbite | 300 | 420 | 9.2 |
| Lv5 Frostbite | 37.9 | 1.32 | 3.4 | 50 | frostbite | – | 720 | 6.9 |
| Lv3 Mist | 22.4 | 1.32 | 3 | 29.6 | mist slow | 165 | 255 | 11.6 |
| Lv4 Mist | 29.1 | 1.32 | 3.2 | 38.4 | mist slow | 300 | 420 | 9.2 |
| Lv5 Mist | 37.9 | 1.32 | 3.4 | 50 | mist slow | – | 720 | 6.9 |

### Goma (neutral, air only) · build 110 Sugar
Air only, very hard hits, long range.

| Level | Damage | Speed /s | Range | DPS | Extra | Next price | Total spent | DPS per 100 Sugar |
|---|---|---|---|---|---|---|---|---|
| Lv1 | 60 | 0.8 | 3.4 | 48 | – | 110 | 110 | 43.6 |
| Lv2 | 96 | 0.88 | 3.6 | 84.5 | – | 154 | 220 | 38.4 |
| Lv3 Sniper | 153.6 | 0.62 | 4.6 | 94.6 | – | 242 | 374 | 25.3 |
| Lv4 Sniper | 199.7 | 0.62 | 4.8 | 123 | – | 440 | 616 | 20 |
| Lv5 Sniper | 259.6 | 0.62 | 5 | 159.9 | – | – | 1056 | 15.1 |
| Lv3 Twin Kites | 96 | 0.88 | 3.6 | 169 | 2 targets | 242 | 374 | 45.2 |
| Lv4 Twin Kites | 124.8 | 0.88 | 3.8 | 219.6 | 2 targets | 440 | 616 | 35.7 |
| Lv5 Twin Kites | 162.2 | 0.88 | 4 | 285.5 | 2 targets | – | 1056 | 27 |

### Wabi (neutral, air + land) · build 80 Sugar
Buffs guardians in its ring. Does not stack.

| Level | Damage | Speed /s | Range | DPS | Extra | Next price | Total spent | DPS per 100 Sugar |
|---|---|---|---|---|---|---|---|---|
| Lv1 | 6 | 0.8 | 2 | 4.8 | – | 80 | 80 | 6 |
| Lv2 | 9.6 | 0.88 | 2.2 | 8.4 | – | 112 | 160 | 5.3 |
| Lv3 Tempo | 9.6 | 0.88 | 2.2 | 8.4 | – | 176 | 272 | 3.1 |
| Lv4 Tempo | 12.5 | 0.88 | 2.4 | 11 | – | 320 | 448 | 2.5 |
| Lv5 Tempo | 16.2 | 0.88 | 2.6 | 14.3 | – | – | 768 | 1.9 |
| Lv3 Might | 9.6 | 0.88 | 2.2 | 8.4 | – | 176 | 272 | 3.1 |
| Lv4 Might | 12.5 | 0.88 | 2.4 | 11 | – | 320 | 448 | 2.5 |
| Lv5 Might | 16.2 | 0.88 | 2.6 | 14.3 | – | – | 768 | 1.9 |

### Mitsu (neutral, no attack) · build 60 Sugar
No attack. +2 sugar every 10 s while a wave runs. Slow to pay back.

| Level | Sugar per tick | Every | Sugar per minute | Upgrade price | Total spent |
|---|---|---|---|---|---|
| Lv1 | 2 | 10s | 12 | 60 | 60 |
| Lv2 | 3 | 10s | 18 | 84 | 120 |
| Lv3 Jam Jar | 5 | 10s | 30 | 132 | 204 |
| Lv5 Jam Jar | 7 | 10s | 42 | – | 576 |
| Lv3 Tip Jar | 3 | 10s | 18 | 132 | 204 |
| Lv5 Tip Jar | 5 | 10s | 30 | – | 576 |

### Macchi (wood, ground only) · build 80 Sugar
Roots for 1 s and poisons. Strong on Earth.

| Level | Damage | Speed /s | Range | DPS | Extra | Next price | Total spent | DPS per 100 Sugar |
|---|---|---|---|---|---|---|---|---|
| Lv1 | 8 | 1 | 2.8 | 18 | root 1s, poison 10/s | 80 | 80 | 22.5 |
| Lv2 | 12.8 | 1.1 | 3 | 30.1 | root 1s, poison 16/s | 112 | 160 | 18.8 |
| Lv3 Deep Roots | 12.8 | 1.1 | 3 | 30.1 | root 2s, poison 16/s | 176 | 272 | 11.1 |
| Lv4 Deep Roots | 16.6 | 1.1 | 3.2 | 39.1 | root 2s, poison 20.8/s | 320 | 448 | 8.7 |
| Lv5 Deep Roots | 21.6 | 1.1 | 3.4 | 50.8 | root 2s, poison 27/s | – | 768 | 6.6 |
| Lv3 Spores | 12.8 | 1.1 | 3 | 30.1 | root 1s, poison 16/s | 176 | 272 | 11.1 |
| Lv4 Spores | 16.6 | 1.1 | 3.2 | 39.1 | root 1s, poison 20.8/s | 320 | 448 | 8.7 |
| Lv5 Spores | 21.6 | 1.1 | 3.4 | 50.8 | root 1s, poison 27/s | – | 768 | 6.6 |

### Kuri (earth, ground only) · build 140 Sugar
Siege. Huge splash, longest ground range, very slow.

| Level | Damage | Speed /s | Range | DPS | Extra | Next price | Total spent | DPS per 100 Sugar |
|---|---|---|---|---|---|---|---|---|
| Lv1 | 70 | 0.4 | 3.6 | 28 | splash 1.3, knock 0.2 | 140 | 140 | 20 |
| Lv2 | 112 | 0.44 | 3.8 | 49.3 | splash 1.3, knock 0.2 | 196 | 280 | 17.6 |
| Lv3 Boulder | 112 | 0.44 | 3.8 | 49.3 | splash 2, knock 0.2 | 308 | 476 | 10.4 |
| Lv4 Boulder | 145.6 | 0.44 | 4 | 64.1 | splash 2, knock 0.2 | 560 | 784 | 8.2 |
| Lv5 Boulder | 189.3 | 0.44 | 4.2 | 83.3 | splash 2, knock 0.2 | – | 1344 | 6.2 |
| Lv3 Caltrops | 112 | 0.44 | 3.8 | 49.3 | splash 1.3, knock 0.6 | 308 | 476 | 10.4 |
| Lv4 Caltrops | 145.6 | 0.44 | 4 | 64.1 | splash 1.3, knock 0.6 | 560 | 784 | 8.2 |
| Lv5 Caltrops | 189.3 | 0.44 | 4.2 | 83.3 | splash 1.3, knock 0.6 | – | 1344 | 6.2 |

### Sobe (fire, air only) · build 120 Sugar
Air only. Fire jumps to 2 more fliers and burns.

| Level | Damage | Speed /s | Range | DPS | Extra | Next price | Total spent | DPS per 100 Sugar |
|---|---|---|---|---|---|---|---|---|
| Lv1 | 28 | 1 | 3 | 84 | 3 targets, burn +30% | 120 | 120 | 70 |
| Lv2 | 44.8 | 1.1 | 3.2 | 147.8 | 3 targets, burn +30% | 168 | 240 | 61.6 |
| Lv3 Ember Chain | 44.8 | 1.1 | 3.2 | 246.4 | 5 targets, burn +30% | 264 | 408 | 60.4 |
| Lv4 Ember Chain | 58.2 | 1.1 | 3.4 | 320.3 | 5 targets, burn +30% | 480 | 672 | 47.7 |
| Lv5 Ember Chain | 75.7 | 1.1 | 3.6 | 416.4 | 5 targets, burn +30% | – | 1152 | 36.1 |
| Lv3 Scorch | 44.8 | 1.1 | 3.2 | 147.8 | 3 targets, burn +60% | 264 | 408 | 36.2 |
| Lv4 Scorch | 58.2 | 1.1 | 3.4 | 192.2 | 3 targets, burn +60% | 480 | 672 | 28.6 |
| Lv5 Scorch | 75.7 | 1.1 | 3.6 | 249.8 | 3 targets, burn +60% | – | 1152 | 21.7 |

### Yuki (water, air only) · build 100 Sugar
Air only. Pulse that hits and slows every flier in range.

| Level | Damage | Speed /s | Range | DPS | Extra | Next price | Total spent | DPS per 100 Sugar |
|---|---|---|---|---|---|---|---|---|
| Lv1 | 14 | 0.8 | 2.2 | 11.2 | – | 100 | 100 | 11.2 |
| Lv2 | 22.4 | 0.88 | 2.4 | 19.7 | – | 140 | 200 | 9.9 |
| Lv3 Freeze | 22.4 | 0.88 | 2.4 | 19.7 | stun 0.5s | 220 | 340 | 5.8 |
| Lv4 Freeze | 29.1 | 0.88 | 2.6 | 25.6 | stun 0.5s | 400 | 560 | 4.6 |
| Lv5 Freeze | 37.9 | 0.88 | 2.8 | 33.3 | stun 0.5s | – | 960 | 3.5 |
| Lv3 Deep Tide | 22.4 | 0.88 | 3.4 | 19.7 | – | 220 | 340 | 5.8 |
| Lv4 Deep Tide | 29.1 | 0.88 | 3.6 | 25.6 | – | 400 | 560 | 4.6 |
| Lv5 Deep Tide | 37.9 | 0.88 | 3.8 | 33.3 | – | – | 960 | 3.5 |

### Yomo (wood, air + land) · build 95 Sugar
Guardians touching it deal +10%. Light poison. Does not stack.

| Level | Damage | Speed /s | Range | DPS | Extra | Next price | Total spent | DPS per 100 Sugar |
|---|---|---|---|---|---|---|---|---|
| Lv1 | 12 | 1 | 2.6 | 16 | poison 4/s | 95 | 95 | 16.8 |
| Lv2 | 19.2 | 1.1 | 2.8 | 27.5 | poison 6.4/s | 133 | 190 | 14.5 |
| Lv3 Bloom | 19.2 | 1.1 | 2.8 | 27.5 | poison 6.4/s | 209 | 323 | 8.5 |
| Lv4 Bloom | 25 | 1.1 | 3 | 35.8 | poison 8.3/s | 380 | 532 | 6.7 |
| Lv5 Bloom | 32.4 | 1.1 | 3.2 | 46.5 | poison 10.8/s | – | 912 | 5.1 |
| Lv3 Canopy | 19.2 | 1.1 | 2.8 | 27.5 | poison 6.4/s | 209 | 323 | 8.5 |
| Lv4 Canopy | 25 | 1.1 | 3 | 35.8 | poison 8.3/s | 380 | 532 | 6.7 |
| Lv5 Canopy | 32.4 | 1.1 | 3.2 | 46.5 | poison 10.8/s | – | 912 | 5.1 |

### Saku (wood, air + land) · build 120 Sugar
Special. Petals hit 2 targets, Air or Land, and poison.

| Level | Damage | Speed /s | Range | DPS | Extra | Next price | Total spent | DPS per 100 Sugar |
|---|---|---|---|---|---|---|---|---|
| Lv1 | 16 | 1.4 | 3 | 50.8 | 2 targets, poison 6/s | 120 | 120 | 42.3 |
| Lv2 | 25.6 | 1.54 | 3.2 | 88.4 | 2 targets, poison 9.6/s | 168 | 240 | 36.9 |
| Lv3 Full Bloom | 25.6 | 1.54 | 3.2 | 167.3 | 4 targets, poison 9.6/s | 264 | 408 | 41 |
| Lv4 Full Bloom | 33.3 | 1.54 | 3.4 | 217.5 | 4 targets, poison 12.5/s | 480 | 672 | 32.4 |
| Lv5 Full Bloom | 43.3 | 1.54 | 3.6 | 282.7 | 4 targets, poison 16.2/s | – | 1152 | 24.5 |
| Lv3 Thorn | 38.4 | 1.54 | 3.2 | 127.9 | 2 targets, poison 9.6/s, crit 15% | 264 | 408 | 31.3 |
| Lv4 Thorn | 49.9 | 1.54 | 3.4 | 166.2 | 2 targets, poison 12.5/s, crit 15% | 480 | 672 | 24.7 |
| Lv5 Thorn | 64.9 | 1.54 | 3.6 | 216.1 | 2 targets, poison 16.2/s, crit 15% | – | 1152 | 18.8 |

### Kina (earth, ground only) · build 130 Sugar
Special. Drum beat hits all Land in range, stuns and pushes back.

| Level | Damage | Speed /s | Range | DPS | Extra | Next price | Total spent | DPS per 100 Sugar |
|---|---|---|---|---|---|---|---|---|
| Lv1 | 34 | 0.6 | 2.2 | 20.4 | stun 0.4s, knock 0.3 | 130 | 130 | 15.7 |
| Lv2 | 54.4 | 0.66 | 2.4 | 35.9 | stun 0.4s, knock 0.3 | 182 | 260 | 13.8 |
| Lv3 Rumble | 54.4 | 0.66 | 2.4 | 35.9 | stun 0.8s, knock 0.3 | 286 | 442 | 8.1 |
| Lv4 Rumble | 70.7 | 0.66 | 2.6 | 46.7 | stun 0.8s, knock 0.3 | 520 | 728 | 6.4 |
| Lv5 Rumble | 91.9 | 0.66 | 2.8 | 60.7 | stun 0.8s, knock 0.3 | – | 1248 | 4.9 |
| Lv3 Avalanche | 70.7 | 0.66 | 3.2 | 46.7 | stun 0.4s, knock 0.3 | 286 | 442 | 10.6 |
| Lv4 Avalanche | 91.9 | 0.66 | 3.4 | 60.7 | stun 0.4s, knock 0.3 | 520 | 728 | 8.3 |
| Lv5 Avalanche | 119.5 | 0.66 | 3.6 | 78.9 | stun 0.4s, knock 0.3 | – | 1248 | 6.3 |

## 200-Wave Challenge (solo, Easy): Sugar vs enemy HP

Start Sugar: 220 (Mochi Maze). Kill Sugar is the enemy's reward × 0.85. End-of-wave bonus: 20 + 3 for every 5 waves. Enemy HP × (1 + 0.16·(n−1) + 0.004·(n−1)²). Kill Sugar does **not** grow with HP.

"HP per Sugar" is the wave's total enemy HP divided by all Sugar earned so far. When it climbs, each Sugar you spend has to beat more HP. Sugar Mills are not counted.

| Wave | HP × | Wave HP | Kill Sugar | Wave bonus | Sugar so far | HP per Sugar | Lv1 Pips that Sugar buys | Lv5 Longshot DPS needed for 30 s |
|---|---|---|---|---|---|---|---|---|
| 1 | 1 | 320 | 32 | 20 | 272 | 1.18 | 5 | 0.2 Longshots |
| 2 | 1.16 | 402 | 39 | 20 | 331 | 1.21 | 6 | 0.3 Longshots |
| 3 | 1.34 | 541 | 36 | 20 | 387 | 1.4 | 7 | 0.4 Longshots |
| 4 | 1.52 | 705 | 70 | 20 | 477 | 1.48 | 9 | 0.5 Longshots |
| 5 | 1.7 | 630 | 50 | 23 | 550 | 1.15 | 11 | 0.4 Longshots |
| 6 | 1.9 | 1292 | 50 | 23 | 623 | 2.07 | 12 | 0.9 Longshots |
| 7 | 2.1 | 631 | 63 | 23 | 709 | 0.89 | 14 | 0.4 Longshots |
| 8 | 2.32 | 892 | 55 | 23 | 787 | 1.13 | 15 | 0.6 Longshots |
| 9 | 2.54 | 1027 | 55 | 23 | 865 | 1.19 | 17 | 0.7 Longshots |
| 10 | 2.76 | 3068 | 137 | 26 | 1028 | 2.98 | 20 | 2.1 Longshots |
| 15 | 4.02 | 2495 | 40 | 29 | 1448 | 1.72 | 28 | 1.7 Longshots |
| 20 | 5.48 | 8774 | 142 | 32 | 2012 | 4.36 | 40 | 6.1 Longshots |
| 25 | 7.14 | 5608 | 68 | 35 | 2534 | 2.21 | 50 | 3.9 Longshots |
| 30 | 9 | 12110 | 146 | 38 | 3154 | 3.84 | 63 | 8.5 Longshots |
| 40 | 13.32 | 18454 | 154 | 44 | 4470 | 4.13 | 89 | 12.9 Longshots |
| 50 | 18.44 | 45741 | 240 | 50 | 6261 | 7.31 | 125 | 32 Longshots |
| 60 | 24.36 | 40201 | 309 | 56 | 8286 | 4.85 | 165 | 28.2 Longshots |
| 70 | 31.08 | 86414 | 274 | 62 | 10237 | 8.44 | 204 | 60.5 Longshots |
| 80 | 38.6 | 92650 | 304 | 68 | 12558 | 7.38 | 251 | 64.9 Longshots |
| 90 | 46.92 | 110741 | 303 | 74 | 15227 | 7.27 | 304 | 77.6 Longshots |
| 100 | 56.04 | 189989 | 394 | 80 | 17943 | 10.59 | 358 | 133.1 Longshots |
| 110 | 65.96 | 237470 | 351 | 86 | 20657 | 11.5 | 413 | 166.3 Longshots |
| 120 | 76.68 | 179441 | 432 | 92 | 23496 | 7.64 | 469 | 125.7 Longshots |
| 130 | 88.2 | 293719 | 432 | 98 | 26390 | 11.13 | 527 | 205.7 Longshots |
| 140 | 100.52 | 339771 | 376 | 104 | 29419 | 11.55 | 588 | 238 Longshots |
| 150 | 113.64 | 522762 | 468 | 110 | 32505 | 16.08 | 650 | 366.2 Longshots |
| 160 | 127.56 | 534493 | 496 | 116 | 35585 | 15.02 | 711 | 374.4 Longshots |
| 170 | 142.28 | 654506 | 453 | 122 | 38797 | 16.87 | 775 | 458.4 Longshots |
| 180 | 157.8 | 463944 | 534 | 128 | 42102 | 11.02 | 842 | 325 Longshots |
| 190 | 174.12 | 720873 | 534 | 134 | 45592 | 15.81 | 911 | 504.9 Longshots |
| 200 | 191.24 | 885460 | 636 | 140 | 49102 | 18.03 | 982 | 620.2 Longshots |

## Journey stages (solo, Easy): Sugar vs enemy HP

Start Sugar is the map's Sugar (220 used here) + 6 per stage. Enemy HP grows 1.14× per wave inside a stage and +1.2% per stage. Kill Sugar is the same on every stage. Your mochi's own level and stars add at most +40% and +8% damage.

| Stage | Stage HP × | Start Sugar | Sugar from 10 waves | All 10 waves' HP | HP per Sugar | Wave 10 HP |
|---|---|---|---|---|---|---|
| 1 | 1 | 220 | 1333 | 16737 | 10.78 | 4488 |
| 2 | 1.01 | 226 | 1350 | 12480 | 7.92 | 3752 |
| 5 | 1.05 | 244 | 1259 | 14753 | 9.82 | 3885 |
| 10 | 1.11 | 274 | 1392 | 16244 | 9.75 | 5026 |
| 15 | 1.17 | 304 | 1383 | 17182 | 10.19 | 5299 |
| 20 | 1.23 | 334 | 1350 | 20715 | 12.3 | 6789 |
| 30 | 1.35 | 394 | 1294 | 19247 | 11.4 | 5830 |
| 40 | 1.47 | 454 | 1323 | 22345 | 12.57 | 5585 |
| 50 | 1.59 | 514 | 1253 | 29408 | 16.64 | 8263 |
| 60 | 1.71 | 574 | 1373 | 27487 | 14.12 | 8887 |
| 70 | 1.83 | 634 | 1337 | 28500 | 14.46 | 6925 |
| 80 | 1.95 | 694 | 1378 | 30015 | 14.49 | 9946 |
| 90 | 2.07 | 754 | 1396 | 32110 | 14.94 | 7868 |
| 100 | 2.19 | 814 | 1389 | 41723 | 18.94 | 10104 |
