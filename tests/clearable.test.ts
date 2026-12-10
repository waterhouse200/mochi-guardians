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
