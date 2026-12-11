import { expect, it } from 'vitest';
import { META } from '../src/data/meta';
import { stageInfo } from '../src/data/stages';
import { botPlay } from './bot';

// A player who only ever spends stage first-clear Star Candy, spread evenly over a line-up of six.
// The bot builds four of the six, so a third of that Star Candy is spent on mochi it never places.
const TEAM = ['pip', 'ichi', 'goma', 'mimi'] as const;

it('every stage on Easy can be cleared with the levels its own rewards pay for', () => {
  const cost = (lv: number) => Math.round(META.rank.baseCost * Math.pow(META.rank.growth, lv));
  let candy = 0;
  const lv = [0, 0, 0, 0, 0, 0], lost: number[] = [];
  for (let n = 1; n <= 100; n++) {
    for (;;) {
      const i = lv.indexOf(Math.min(...lv));
      if (lv[i] >= META.rank.max || candy < cost(lv[i])) break;
      candy -= cost(lv[i]); lv[i]++;
    }
    const char = Object.fromEntries(TEAM.map((k, i) => [k, lv[i] * META.rank.dmg]));
    const g = botPlay(stageInfo(n).map, 11, 'solo', n, { rank: 0, heroRank: Math.floor(lv.reduce((a, b) => a + b, 0) / lv.length), char });
    if (g.won) candy += META.solo.base + META.solo.perStar * g.stars; else lost.push(n);
  }
  expect(lost).toEqual([]);
  expect(Math.max(...lv)).toBeLessThan(META.rank.max); // the journey alone does not max anyone out
}, 600000);
