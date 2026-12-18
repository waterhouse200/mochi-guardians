import { describe, expect, it } from 'vitest';
import { makeRng } from '../src/core/rng';
import { CHALLENGE, PERKS } from '../src/data/challenge';
import { ENEMIES } from '../src/data/enemies';
import { RULES } from '../src/data/rules';
import { TOWERS } from '../src/data/towers';
import { MAX_TYPES_PER_WAVE, WAVES } from '../src/data/waves';
import { challengeHp, challengeWave, forgeCost, rollPerks } from '../src/guardians/challenge';
import { Game } from '../src/guardians/game';
import { wavePreview } from '../src/guardians/waves';
import { botPlay } from './bot';

const DT = 0.05;

describe('two-type rule', () => {
  it('every Solo wave has at most two enemy types', () => {
    for (const w of WAVES) expect(w.length).toBeLessThanOrEqual(MAX_TYPES_PER_WAVE);
  });
  it('all 200 Challenge waves have at most two types and at least 3 units', () => {
    for (let n = 1; n <= CHALLENGE.waves; n++) {
      const w = challengeWave(n);
      expect(w.length, `wave ${n}`).toBeGreaterThanOrEqual(1);
      expect(w.length, `wave ${n}`).toBeLessThanOrEqual(MAX_TYPES_PER_WAVE);
      expect(new Set(w.map(([k]) => k)).size).toBe(w.length);
      expect(w.reduce((s, [, c]) => s + c, 0), `wave ${n}`).toBeGreaterThanOrEqual(3);
    }
  });
  it('the Challenge is the same for everyone', () => {
    for (const n of [1, 17, 60, 133, 200]) expect(challengeWave(n)).toEqual(challengeWave(n));
  });
  it('a boss every 10 waves, an air raid on every 7th of ten', () => {
    for (let n = 10; n <= 200; n += 10) expect(challengeWave(n).some(([k]) => ENEMIES[k].boss)).toBe(true);
    for (let n = 7; n <= 200; n += 10) expect(wavePreview(challengeWave(n), n, 1).label).toBe('air raid');
    for (let n = 1; n <= 200; n++)
      if (n % 10) expect(challengeWave(n).some(([k]) => ENEMIES[k].boss), `wave ${n}`).toBe(false);
  });
  it('the preview states element and Air/Land for each type', () => {
    const pv = wavePreview(challengeWave(7), 7, 1);
    for (const e of pv.entries) {
      expect(e.el).toBe(ENEMIES[e.id].el);
      expect(e.air).toBe(ENEMIES[e.id].air);
    }
  });
  it('HP grows every wave', () => {
    for (let n = 2; n <= 200; n++) expect(challengeHp(n)).toBeGreaterThan(challengeHp(n - 1));
    expect(challengeHp(1)).toBe(1);
  });
});

describe('perks and forge', () => {
  it('offers three different perks', () => {
    const p = rollPerks(makeRng(5));
    expect(p.length).toBe(3);
    expect(new Set(p.map((x) => x.id)).size).toBe(3);
  });
  it('a perk pick is offered after every 5th wave and blocks the next wave until chosen', () => {
    const g = new Game('meadow', 7, { mode: 'challenge' });
    g.gold = 99999;
    for (const [x, y] of [[3, 2], [5, 2], [3, 3], [5, 3], [3, 5], [5, 5], [3, 6], [5, 6]]) { const t = g.build(x, y, 'pip')!; g.upgrade(t); }
    for (const [x, y] of [[4, 2], [4, 3], [6, 2]]) { const t = g.build(x, y, 'goma')!; g.upgrade(t); }
    let guard = 0;
    while (g.cleared < 5 && !g.over && guard++ < 400000) { if (g.phase === 'build' && !g.pendingPerks) g.startWave(); g.update(DT); }
    expect(g.over).toBe(false);
    expect(g.pendingPerks?.length).toBe(3);
    g.startWave();
    for (let i = 0; i < 600; i++) g.update(DT); // 30 s: the auto-start timer must not fire either
    expect(g.wave).toBe(5);
    expect(g.phase).toBe('build');
    g.pickPerk(0);
    expect(g.pendingPerks).toBeNull();
    expect(g.perksTaken.length).toBe(1);
    g.startWave();
    expect(g.wave).toBe(6);
  });
  it('perks change stats', () => {
    const g = new Game('meadow', 1, { mode: 'challenge' });
    g.gold = 999;
    const t = g.build(3, 3, 'ichi')!;
    const base = g.statsOf(t);
    g.pendingPerks = [PERKS.find((p) => p.id === 'sharp')!, PERKS.find((p) => p.id === 'surge-fire')!, PERKS.find((p) => p.id === 'reach')!];
    g.pickPerk(0);
    expect(g.statsOf(t).dmg).toBeCloseTo(base.dmg * 1.12);
    g.pendingPerks = [PERKS.find((p) => p.id === 'surge-fire')!];
    g.pickPerk(0);
    expect(g.statsOf(t).dmg).toBeCloseTo(base.dmg * 1.42);
  });
  it('Jar Patch is not offered at full jars and never exceeds 20', () => {
    const g = new Game('meadow', 1, { mode: 'challenge' });
    g.jars = 19;
    g.pendingPerks = [PERKS.find((p) => p.id === 'patch')!];
    g.pickPerk(0);
    expect(g.jars).toBe(20);
  });
  it('forge costs Sugar, grows 1.75x a level from 1,000 and follows the damage ladder to +20% at level 10', () => {
    const g = new Game('meadow', 1, { mode: 'challenge' });
    g.gold = 1000 + TOWERS.pip.cost;
    const t = g.build(3, 3, 'pip')!;
    const before = g.gold, base = g.statsOf(t).dmg;
    expect(g.forge()).toBe(true);
    expect(g.gold).toBe(before - forgeCost(0));
    expect(g.statsOf(t).dmg).toBeCloseTo(base * 1.01);
    expect(Array.from({ length: 10 }, (_, i) => forgeCost(i))).toEqual([500, 850, 1350, 2000, 2750, 3500, 4250, 5000, 6000, 7250]);
    g.gold = 1e9;
    for (let i = 1; i < 10; i++) expect(g.forge()).toBe(true);
    expect(g.statsOf(t).dmg).toBeCloseTo(base * 1.21);
    expect(g.forge()).toBe(false);
    const solo = new Game('meadow', 1);
    solo.gold = 249; // a solo stage has its own Forge, from 250 Sugar
    expect(solo.forge()).toBe(false);
  });
  it('meta rank and character stars raise damage', () => {
    const g = new Game('meadow', 1, { meta: { rank: 10, char: { pip: 0.08 } } });
    const t = g.build(3, 3, 'pip')!;
    expect(g.statsOf(t).dmg).toBeCloseTo(TOWERS.pip.dmg! * 1.4 * 1.08 * CHALLENGE.dmgMulEl.neutral!);
  });
});

describe('exploit fixes', () => {
  it('Tip Jars do not stack: one kill pays one tip', () => {
    const run = (jars: number) => {
      const g = new Game('meadow', 3);
      g.gold = 99999;
      for (const [x, y] of [[3, 2], [5, 2], [4, 2]]) g.build(x, y, 'pip'); // Lv1: mochi hit harder since stages took the 200-wave power
      const spots = [[4, 0], [5, 0], [6, 0]].slice(0, jars); // row 0, beside the path at y=1
      for (const [x, y] of spots) { const m = g.build(x, y, 'mitsu')!; g.upgrade(m); g.chooseBranch(m, 'b'); m.cd = 1e9; } // no mill ticks: tips only
      const start = g.gold;
      g.startWave();
      let guard = 0;
      while (g.phase === 'wave' && guard++ < 20000) g.update(DT);
      return { gain: g.gold - start, kills: g.kills };
    };
    const one = run(1), three = run(3);
    expect(one.kills).toBe(8);
    expect(three.kills).toBe(8);
    const noTips = 8 * ENEMIES.crumb.rw + RULES.waveBonus.easy; // 8 crumbs + wave 1 bonus
    expect(one.gain).toBeGreaterThan(noTips);
    // At most one +3 tip per kill, however many Tip Jars are in reach.
    expect(three.gain).toBeGreaterThan(noTips);
    expect(three.gain).toBeLessThanOrEqual(noTips + 8 * 3);
  });
  it('an enemy cannot be stunned again straight after a stun', () => {
    const g = new Game('meadow', 3);
    g.gold = 99999;
    for (const [x, y] of [[3, 2], [4, 2], [5, 2], [4, 0], [5, 0], [6, 0]]) { const t = g.build(x, y, 'taro')!; g.upgrade(t); g.chooseBranch(t, 'b'); }
    g.startWave();
    let stunned = 0, alive = 0;
    for (let i = 0; i < 400; i++) {
      g.update(DT);
      for (const e of g.enemies) { alive++; if (e.stun > 0) stunned++; }
    }
    expect(alive).toBeGreaterThan(0);
    expect(stunned / alive).toBeLessThan(0.5);
  });
});

describe('Challenge depth with a scripted player', () => {
  it('gets past wave 15 on Meadow and reports how far it goes', () => {
    const runs = [11, 22, 33].map((seed) => botPlay('meadow', seed, 'challenge'));
    console.log(`Challenge (scripted player, Meadow): waves cleared ${runs.map((g) => g.cleared).join(', ')} · forge ${runs.map((g) => g.forgeLvl).join(', ')}`);
    for (const g of runs) expect(g.cleared).toBeGreaterThanOrEqual(15);
  }, 120000);
});

describe('Challenge difficulty', () => {
  it('Hard sends 20% and Hell 50% more minions, never more bosses or cute units', async () => {
    const { ENEMIES } = await import('../src/data/enemies');
    for (const n of [1, 4, 5, 10, 50, 100, 137, 200]) {
      const easy = challengeWave(n), hard = challengeWave(n, 'hard'), hell = challengeWave(n, 'abyss');
      easy.forEach(([id, c], i) => {
        const fixed = ENEMIES[id].boss || ENEMIES[id].cute;
        expect(hard[i]).toEqual([id, fixed ? c : Math.round(c * 1.2)]);
        expect(hell[i]).toEqual([id, fixed ? c : Math.round(c * 1.5)]);
      });
    }
  });
});

describe('several bosses at once', () => {
  it('only the first boss of a wave takes 5 jars; extra bosses take 2 (wave 180: 4 Hungry Kites)', () => {
    const g = new Game('maze', 1, { mode: 'challenge' });
    g.tier = 'abyss'; g.reset('maze'); g.jars = 1e6; g.wave = 179;
    g.startWave();
    for (let i = 0; i < 20000 && g.phase === 'wave'; i++) g.update(0.05); // nothing on the board: everything gets through
    expect(g.spawned.kite).toBe(4);
    expect(1e6 - g.jars).toBe(5 + 3 * 2 + (g.spawned.ghost ?? 0));
  });
});

describe('wave-clear Sugar', () => {
  it('grows every 5 waves and pays for jars left every 10 waves', () => {
    const g = new Game('maze', 1, { mode: 'challenge' }), I = CHALLENGE.income;
    expect(g.waveBonus(1)).toBe(I.bonusBase);
    expect(g.waveBonus(100)).toBe(I.bonusBase + I.bonusStep * 20 + g.jars * I.livesSugar);
    expect(g.waveBonus(149)).toBe(I.bonusBase + I.bonusStep * 29);
    expect(g.waveBonus(150)).toBe(I.bonusBase + I.bonusStep * 30 + g.jars * I.livesSugar);
    g.jars = 7;
    expect(g.waveBonus(160)).toBe(I.bonusBase + I.bonusStep * 32 + 7 * I.livesSugar);
    expect(new Game('meadow', 1).waveBonus(150)).toBe(RULES.waveBonus.easy);
  });
});

describe('late Hell HP', () => {
  it('adds 1% HP per wave after 120 on Hell only', async () => {
    const { lateHpMul } = await import('../src/guardians/challenge');
    expect(lateHpMul('abyss', 120)).toBe(1);
    expect(lateHpMul('abyss', 200)).toBeCloseTo(1.8);
    expect(lateHpMul('hard', 200)).toBe(1);
    expect(lateHpMul('easy', 200)).toBe(1);
  });
});
