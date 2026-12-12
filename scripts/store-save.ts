// A showcase save for store screenshots: a player part-way through the journey. Run: npx vite-node scripts/store-save.ts > out.json
import { newMeta } from '../src/meta/meta';
import { saveText } from '../src/meta/save';
import { ALL_MOCHI } from '../src/data/towers';

const s = newMeta();
s.tourDone = true; s.name = 'Mochi'; s.account = { kind: 'guest' };
s.candy = 2480; s.special = 120; s.energy = 30; s.energyAt = Date.now();
s.stages = Array.from({ length: 16 }, (_, i) => (i % 7 === 3 ? 2 : 3));
s.bestWave = 48;
s.chestAt = Date.now() + 3 * 3600e3;
s.streak = { count: 7, lastDay: '' };
ALL_MOCHI.forEach((k, i) => { s.ranks[k] = (i * 7) % 6 + 1; s.stars[k] = (i * 3) % 4 + 1; s.frags[k] = (i * 5) % 9; });
console.log(saveText(s));
