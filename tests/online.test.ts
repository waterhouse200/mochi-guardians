import { describe, expect, it } from 'vitest';
import { makeRng } from '../src/core/rng';
import { NET, rankOf } from '../src/data/net';
import { TOWERS } from '../src/data/towers';
import { Game } from '../src/guardians/game';
import { applyCmd, stateHash, type Cmd } from '../src/net/commands';
import { Session, type Link } from '../src/net/session';
import { stageInfo } from '../src/data/stages';
import { newMeta, recordRun } from '../src/meta/meta';

const STAGE_MAP = stageInfo(15).map;

/** Two links joined back to back; messages arrive `delay` advance() calls later, as JSON, like a real wire. */
function pairLinks(delay: number) {
  const box: { at: number; to: Link; m: string }[] = [];
  let now = 0;
  const mk = (): Link => ({ send: () => {}, onMessage: () => {}, onPeerLeft: () => {}, close: () => {} });
  const a = mk(), b = mk();
  a.send = (m) => box.push({ at: now + delay, to: b, m: JSON.stringify(m) });
  b.send = (m) => box.push({ at: now + delay, to: a, m: JSON.stringify(m) });
  const pump = () => { now++; for (let i = 0; i < box.length;) if (box[i].at <= now) { const x = box.splice(i, 1)[0]; x.to.onMessage(JSON.parse(x.m)); } else i++; };
  return { a, b, pump };
}
const mkGame = (seed: number, mode: 'challenge' | 'solo' = 'challenge') => new Game('lanes', seed, { coop: true, mode, hero: 'momo' });

describe('online co-op', () => {
  it.each(['challenge', 'solo'] as const)('two phones fed the same frames stay identical (%s), with lag, uneven frame rates and both players acting', (mode) => {
    const g0 = mkGame(77, mode), g1 = mkGame(77, mode);
    g1.meta2 = g0.meta2 = { rank: 3, char: { pip: 0.04 } };
    const { a, b, pump } = pairLinks(3);
    const host = new Session(g0, a, 0), guest = new Session(g1, b, 1);
    let desync = false;
    host.onDesync = guest.onDesync = () => { desync = true; };
    const R = makeRng(5), rng = () => R.next(), types = ['pip', 'ichi', 'mimi', 'goma'] as const;
    for (let step = 0; step < 9000 && !g0.over; step++) {
      // Each player taps things on their own side now and then; some taps are not allowed and must fail on both.
      for (const [s, p] of [[host, 0], [guest, 1]] as const) {
        if (rng() < 0.03) {
          const x = Math.floor(rng() * 9), y = Math.floor(rng() * 13), k = rng();
          const c: Cmd = k < 0.5 ? { a: 'build', p, x, y, t: types[Math.floor(rng() * 4)] } : k < 0.7 ? { a: 'up', p, x, y } : k < 0.8 ? { a: 'branch', p, x, y, b: 'a' }
            : k < 0.85 ? { a: 'sell', p, x, y } : k < 0.9 ? { a: 'forge', p } : k < 0.93 ? { a: 'meteor', p, x: x + 0.5, y: y + 0.5 } : k < 0.98 ? { a: 'clear', p, x, y } : { a: 'next', p };
          s.act(c);
        }
        if (s.g.pendingPerks && rng() < 0.2) s.act({ a: 'perk', p, i: 0 });
      }
      host.act({ a: 'next', p: 0 });
      host.advance(0.016 + rng() * 0.02);
      pump();
      guest.advance(rng() < 0.1 ? 0.12 : 0.016);
    }
    // Let the guest play out what is still in flight.
    for (let i = 0; i < 400; i++) { pump(); guest.advance(0.05); host.advance(0); }
    // The host may still be playing its last sealed frame: let it catch up to the guest's clock before comparing.
    for (let i = 0; i < 2000 && g0.clock < g1.clock - 1e-9; i++) host.advance(0.002);
    expect(desync).toBe(false);
    expect(g0.wave).toBeGreaterThan(mode === 'solo' ? 1 : 3);
    expect(g0.towers.length).toBeGreaterThan(2);
    expect(g0.towers.some((t) => t.owner === 1)).toBe(true);
    expect([g1.clock, g1.wave, g1.gold, g1.gold2, g1.jars, g1.kills]).toEqual([g0.clock, g0.wave, g0.gold, g0.gold2, g0.jars, g0.kills]);
    expect(stateHash(g1)).toBe(stateHash(g0));
  });
  it('a player can only build, upgrade and sell on their own side', () => {
    const g = mkGame(1);
    applyCmd(g, { a: 'build', p: 1, x: 3, y: 2, t: 'pip' }); // Player 2 on Player 1's half
    expect(g.towers.length).toBe(0);
    applyCmd(g, { a: 'build', p: 0, x: 3, y: 2, t: 'pip' });
    expect(g.towers.length).toBe(1);
    const gold = g.gold;
    applyCmd(g, { a: 'up', p: 1, x: 3, y: 2 });
    applyCmd(g, { a: 'sell', p: 1, x: 3, y: 2 });
    expect([g.towers.length, g.towers[0].lvl, g.gold]).toEqual([1, 0, gold]);
    applyCmd(g, { a: 'sell', p: 0, x: 3, y: 2 });
    expect(g.gold).toBe(gold + g.buildCost('pip'));
  });
  it('each player\'s guardians use that player\'s own upgrades', () => {
    const g = mkGame(1);
    g.meta = { rank: 0, char: {} }; g.meta2 = { rank: 10, char: {} };
    const a = g.build(3, 2, 'pip')!, b = g.build(3, 10, 'pip')!;
    expect(g.statsOf(b).dmg).toBeCloseTo(g.statsOf(a).dmg * 1.4);
  });
  it('ranks follow total stars: 300 is Gold (every Easy stage at three stars)', () => {
    expect([0, 49, 50, 100, 299, 300, 600, 900].map((n) => rankOf(n).name)).toEqual(['Rookie', 'Rookie', 'Bronze', 'Silver', 'Silver', 'Gold', 'Platinum', 'Legend']);
    expect(NET.starFilters).toEqual([0, 50, 100, 300]);
  });
});

describe('helping on a stage online', () => {
  const mk = (seed: number) => { const g = new Game('meadow', seed, { coop: true, hero: 'momo' }); g.help = true; g.stage = 15; g.tier = 'hard'; g.reset(STAGE_MAP); return g; };
  it('plays the host\'s stage: its map, waves and difficulty, with no sides and a Forge each', () => {
    const g = mk(3), solo = new Game(STAGE_MAP, 3); solo.stage = 15; solo.tier = 'hard'; solo.reset(STAGE_MAP);
    expect(g.waveDef(4)).toEqual(solo.waveDef(4));
    expect(g.resist).toEqual(solo.resist);
    expect(g.hasForge).toBe(true);
    expect(g.gold).toBe(g.gold2);
    expect(g.gold + g.gold2).toBe(Math.round(solo.gold * 0.6) * 2);
    g.startWave(); solo.startWave();
    expect(g.hpMul).toBeCloseTo(solo.hpMul);
  });
  it('either player builds on any pad with their own Sugar and owns what they build', () => {
    const g = mk(3), pads: [number, number][] = [];
    for (let y = 0; y < 13 && pads.length < 2; y++) for (let x = 0; x < 9 && pads.length < 2; x++) if (g.map.buildable(x, y)) pads.push([x, y]);
    const [a, b] = pads, g1 = g.gold, g2 = g.gold2;
    applyCmd(g, { a: 'build', p: 1, x: a[0], y: a[1], t: 'pip' });
    applyCmd(g, { a: 'build', p: 0, x: b[0], y: b[1], t: 'pip' });
    expect(g.towers.map((t) => t.owner)).toEqual([1, 0]);
    expect([g.gold, g.gold2]).toEqual([g1 - g.buildCost('pip'), g2 - g.buildCost('pip')]);
    applyCmd(g, { a: 'up', p: 0, x: a[0], y: a[1] }); // not yours
    expect(g.towers[0].lvl).toBe(0);
    applyCmd(g, { a: 'up', p: 1, x: a[0], y: a[1] });
    expect(g.towers[0].lvl).toBe(1);
  });
  it('the host gets the stage clear; the helper gets loot but no progress', () => {
    const host = newMeta(), helper = newMeta();
    const run = { mode: 'solo' as const, map: STAGE_MAP, wave: 10, won: true, stars: 3, kills: 80, used: ['pip' as const], stage: 1, tier: 'easy' as const };
    const h = recordRun(host, { ...run, coop: false }, 1e12, makeRng(1));
    const p = recordRun(helper, { ...run, coop: true, helper: true }, 1e12, makeRng(1));
    expect(host.stages).toEqual([3]);
    expect(h.firstClear).toBe(true);
    expect(helper.stages).toEqual([]);
    expect(p.reward.candy).toBeGreaterThan(0);
    expect(p.reward.candy).toBeLessThan(h.reward.candy);
  });
});
