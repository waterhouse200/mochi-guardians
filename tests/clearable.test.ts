// P1 acceptance: Level 1 is clearable on all four maps by a simple scripted player.
import { describe, expect, it } from 'vitest';
import { MAPS, MAP_ORDER } from '../src/data/maps';
import { botPlay } from './bot';

describe('Level 1 is clearable', () => {
  for (const mapKey of MAP_ORDER)
    it(MAPS[mapKey].name, () => {
      const results = [11, 22, 33].map((seed) => botPlay(mapKey, seed));
      for (const g of results) {
        expect(g.over).toBe(true);
        expect(g.won, `${MAPS[mapKey].name}: lost at wave ${g.wave} with ${g.jars} jars`).toBe(true);
      }
      console.log(`${MAPS[mapKey].name}: jars left ${results.map((g) => g.jars).join(', ')} · stars ${results.map((g) => g.stars).join(', ')}`);
    });
});

// Journey: a simple scripted player with the base-damage rank a player would have by then (one rank per 8 stages)
// must be able to clear stages across the whole journey. The bot ignores elements, so a person has more room than this.
describe('later stages are beatable', () => {
  for (const n of [10, 20, 32, 40, 50, 60, 76, 88, 99, 100])
    it(`stage ${n}`, async () => {
      const { stageInfo } = await import('../src/data/stages');
      const g = botPlay(stageInfo(n).map, 11, 'solo', n, { rank: Math.min(10, Math.floor(n / 8)), char: {} });
      expect(g.won, `stage ${n}: lost at wave ${g.wave}`).toBe(true);
    });
});
