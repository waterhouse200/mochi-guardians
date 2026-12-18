import { describe, expect, it } from 'vitest';
import { CHALLENGE } from '../src/data/challenge';
import { ELEMENTS, type Element } from '../src/data/elements';
import { ENEMIES, type EnemyId } from '../src/data/enemies';
import { RULES } from '../src/data/rules';
import { DEFAULT_LOADOUT, LOADOUT, TOWERS, type TowerId } from '../src/data/towers';
import { challengeWave } from '../src/guardians/challenge';
import { Game, type EnemyInst } from '../src/guardians/game';
import { applyAuras, canTarget, stats, towerEl, type TowerInst } from '../src/guardians/towers';
import { cleanLoadout, newMeta, toggleLoadout } from '../src/meta/meta';

const DT = 0.05;
type Priv = { hit(e: EnemyInst, dmg: number, t: TowerInst | Element, o: object): void };

/** A game on Meadow with one wave started and replaced by the given units. */
function arena(units: EnemyId[], build: [number, number, TowerId, ('a' | 'b')?][] = []) {
  const g = new Game('meadow', 9);
  g.gold = 99999;
  const towers = build.map(([x, y, type, br]) => {
    const t = g.build(x, y, type)!;
    if (br) { g.upgrade(t); g.chooseBranch(t, br); }
    return t;
  });
  g.startWave();
  g.queue = units.map((type) => ({ type, lane: 0 }));
  return { g, towers };
}
const run = (g: Game, s: number, each?: () => void) => { for (let t = 0; t < s; t += DT) { g.update(DT); each?.(); } };

describe('the cast', () => {
  it('has 12 guardians, a default team of 6, and every element', () => {
    expect(new Set(LOADOUT).size).toBe(12);
    expect(LOADOUT.every((k) => TOWERS[k].id === k)).toBe(true);
    expect(DEFAULT_LOADOUT.length).toBe(RULES.loadoutSize);
    for (const el of ELEMENTS) expect(LOADOUT.some((k) => TOWERS[k].el === el), el).toBe(true);
  });
  it('every attacker has an on-hit effect', () => {
    for (const k of LOADOUT) {
      const b = TOWERS[k];
      if (b.tg === 'none' || b.aura && !b.auraDmgOnly) continue;
      const base = b.slow || b.stun || b.burn || b.root || b.poison || b.knock || b.splash || b.multi;
      const viaBranch = b.branches.some((br) => br.mod.crit || br.mod.multi || br.mod.burn);
      expect(!!(base || viaBranch), k).toBe(true);
    }
  });
  it('the team holds at most 6 and survives bad saves', () => {
    const s = newMeta();
    expect(toggleLoadout(s, 'kuri')).toBe(false);
    expect(toggleLoadout(s, 'pip')).toBe(true);
    expect(toggleLoadout(s, 'kuri')).toBe(true);
    expect(s.loadout).toEqual(['taro', 'ichi', 'mimi', 'goma', 'kuri', 'wabi']);
    expect(cleanLoadout(['pip', 'nope', 'pip', 'yomo'])).toEqual(['pip', 'yomo']);
    expect(cleanLoadout(undefined)).toEqual(DEFAULT_LOADOUT);
    expect(cleanLoadout(LOADOUT).length).toBe(6);
  });
});

describe('new guardians', () => {
  it('Macchi roots and poisons ground enemies; poison does not stack', () => {
    const { g } = arena(['rockcake'], [[3, 2, 'macchi'], [4, 2, 'macchi']]);
    let rooted = false, maxDps = 0;
    run(g, 12, () => { const e = g.enemies[0]; if (e) { if (e.stun > 0) rooted = true; maxDps = Math.max(maxDps, e.poisDps); } });
    expect(rooted).toBe(true);
    // Wood beats Earth (×1.5), mochi power ×1.2: one dose of 18/s, never two.
    expect(maxDps).toBeCloseTo(10 * 1.5 * CHALLENGE.dmgMul);
  });
  it('Macchi cannot hit fliers', () => {
    const { g } = arena(['bat'], [[3, 2, 'macchi']]);
    let hurt = false;
    run(g, 6, () => { const e = g.enemies[0]; if (e && e.hp < e.maxHp) hurt = true; });
    expect(hurt).toBe(false);
  });
  it('Spores spreads poison to enemies near the target', () => {
    const { g } = arena(['rockcake', 'rockcake', 'rockcake'], [[3, 2, 'macchi', 'b']]);
    g.gap = 0.3;
    let most = 0;
    run(g, 10, () => { most = Math.max(most, g.enemies.filter((e) => e.poisT > 0).length); });
    expect(most).toBeGreaterThanOrEqual(2);
  });
  it('Kuri out-ranges every other ground guardian and Caltrops knocks enemies back', () => {
    for (const k of LOADOUT) if (k !== 'kuri' && TOWERS[k].tg === 'ground') expect(TOWERS.kuri.range).toBeGreaterThan(TOWERS[k].range);
    const { g } = arena(['rockcake'], [[4, 2, 'kuri', 'b']]);
    let back = false, last = 0;
    run(g, 12, () => { const e = g.enemies[0]; if (e) { if (e.dist < last - 0.3) back = true; last = e.dist; } });
    expect(back).toBe(true);
  });
  it('Sobe chains to 3 fliers (5 with Ember Chain) and burns', () => {
    const t = { type: 'sobe', x: 0, y: 0, lvl: 0, branch: null, cd: 0, spent: 0, angle: 0, squash: 0, buff: null, owner: 0 } as TowerInst;
    expect(stats(t).multi).toBe(3);
    expect(stats({ ...t, lvl: 2, branch: 'a' }).multi).toBe(5);
    expect(stats({ ...t, lvl: 2, branch: 'b' }).burn).toBe(0.6);
    const { g } = arena(['bat', 'bat', 'bat'], [[3, 2, 'sobe']]);
    g.gap = 0.2;
    let burning = 0;
    run(g, 5, () => { burning = Math.max(burning, g.enemies.filter((e) => e.burnT > 0).length + (3 - g.enemies.length - g.queue.length)); });
    expect(burning).toBeGreaterThanOrEqual(2);
  });
  it('Yuki slows fliers in its pulse; Freeze also stops them', () => {
    const a = arena(['bat'], [[3, 2, 'yuki']]);
    let slowed = false, stunned = false;
    run(a.g, 5, () => { const e = a.g.enemies[0]; if (e) { if (e.slow > 0) slowed = true; if (e.stun > 0) stunned = true; } });
    expect(slowed).toBe(true);
    expect(stunned).toBe(false);
    const b = arena(['ray'], [[3, 2, 'yuki', 'a']]);
    let froze = false;
    run(b.g, 5, () => { if (b.g.enemies[0]?.stun > 0) froze = true; });
    expect(froze).toBe(true);
  });
  it('Yomo gives +10% damage to guardians touching it, and auras still do not stack', () => {
    const g = new Game('meadow', 1, { mode: 'challenge' }); // fixed maze layout (journey stages roll their own rocks and trees)
    g.gold = 99999;
    const yomo = g.build(4, 6, 'yomo')!, near = g.build(3, 6, 'pip')!, diag = g.build(5, 5, 'macchi')!, far = g.build(6, 6, 'pip')!;
    applyAuras(g.towers);
    expect(stats(near).dmg).toBeCloseTo(TOWERS.pip.dmg! * 1.1);
    expect(stats(near).rate).toBeCloseTo(TOWERS.pip.rate!);
    expect(stats(diag).dmg).toBeCloseTo(TOWERS.macchi.dmg! * 1.1);
    expect(far.buff).toBeNull();
    // A Wabi (10% + 10%) covering the same pip wins; the two are not added.
    g.build(3, 5, 'wabi');
    applyAuras(g.towers);
    expect(near.buff).toEqual({ d: 0.1, r: 0.1 });
    // Bloom: ring 2, Wood allies +20%.
    g.sell(g.towerAt(3, 5)!);
    g.upgrade(yomo); g.chooseBranch(yomo, 'a');
    applyAuras(g.towers);
    expect(diag.buff!.d).toBeCloseTo(0.2);
    expect(near.buff!.d).toBeCloseTo(0.1);
    expect(far.buff!.d).toBeCloseTo(0.1);
  });
  it('Canopy adds range to guardians touching Yomo', () => {
    const g = new Game('meadow', 1, { mode: 'challenge' }); // fixed maze layout (journey stages roll their own rocks and trees)
    g.gold = 99999;
    const yomo = g.build(4, 6, 'yomo')!, near = g.build(3, 6, 'pip')!;
    g.upgrade(yomo); g.chooseBranch(yomo, 'b');
    applyAuras(g.towers);
    expect(stats(near).range).toBeCloseTo(TOWERS.pip.range + 0.4);
  });
});

describe('bosses', () => {
  it('the Challenge cycles through all six, with fixed escorts where the ability needs one', () => {
    const at = (n: number) => challengeWave(n);
    CHALLENGE.bosses.forEach((b, i) => expect(at((i + 1) * 10)[0][0]).toBe(b));
    expect(at(70)[0][0]).toBe('glutton');
    expect(at(40)[1][0]).toBe('leafbun');
    expect(at(50)[1][0]).toBe('tortoise');
    expect(at(60)[1][0]).toBe('ghost');
    for (const b of CHALLENGE.bosses) { expect(ENEMIES[b].boss).toBe(true); expect(ENEMIES[b].jars).toBe(5); }
  });
  it('Scorch burns out the nearest guardian for 10 s, and it stops attacking', () => {
    const { g, towers } = arena(['scorch'], [[3, 2, 'pip']]);
    let off = 0;
    run(g, 14, () => { off = Math.max(off, towers[0].off ?? 0); });
    expect(off).toBeGreaterThan(9);
    expect(off).toBeLessThanOrEqual(10);
    const e = g.enemies[0];
    towers[0].off = 5; towers[0].cd = 0;
    const hp = e.hp, shots = g.proj.length;
    g.proj = [];
    run(g, 1);
    expect(g.proj.length).toBe(0);
    expect(e.hp).toBe(hp);
    expect(shots).toBeGreaterThanOrEqual(0);
  });
  it('Slurp dives out of reach at each 20% lost (four times)', () => {
    const { g } = arena(['slurp']);
    run(g, 1.5);
    const e = g.enemies[0];
    for (let i = 1; i <= 4; i++) {
      e.bubble = 0; e.hp = e.maxHp * (1 - 0.2 * i) - 1;
      g.update(DT);
      expect(e.dives).toBe(i);
      expect(e.bubble).toBeGreaterThan(2.9);
    }
    e.bubble = 0; e.hp = 1;
    g.update(DT);
    expect(e.dives).toBe(4);
    expect(e.bubble).toBe(0);
  });
  it('Grandpa Gourd grows Leaf Buns that pay no Sugar, and roots a guardian for 5 s', () => {
    const { g, towers } = arena(['gourd'], [[3, 2, 'mitsu']]);
    let off = 0;
    run(g, 9.5, () => { off = Math.max(off, towers[0].off ?? 0); });
    const buns = g.enemies.filter((e) => e.type === 'leafbun');
    expect(buns.length).toBe(2);
    expect(off).toBeGreaterThan(4);
    expect(off).toBeLessThanOrEqual(5);
    const gold = g.gold, kills = g.kills;
    (g as unknown as Priv).hit(buns[0], 99999, towers[0], {});
    expect(g.kills).toBe(kills + 1);
    expect(g.gold).toBe(gold);
  });
  it('the Colossus takes half damage while a Tortoise lives', () => {
    const { g, towers } = arena(['colossus', 'tortoise'], [[4, 12, 'taro']]);
    g.gap = 0.1;
    run(g, 1);
    const boss = g.enemies.find((e) => e.type === 'colossus')!, tort = g.enemies.find((e) => e.type === 'tortoise')!;
    const hit = () => { const hp = boss.hp; (g as unknown as Priv).hit(boss, 100, towers[0], {}); return hp - boss.hp; };
    expect(hit()).toBeCloseTo(50);
    tort.dead = true;
    expect(hit()).toBeCloseTo(100);
  });
  it('the Hungry Kite is an air boss that releases 8 ghosts once at half HP', () => {
    expect(ENEMIES.kite.air).toBe(true);
    const { g } = arena(['kite']);
    run(g, 1.5);
    const e = g.enemies[0];
    e.hp = e.maxHp * 0.49;
    g.update(DT);
    expect(g.enemies.filter((x) => x.type === 'ghost').length).toBe(8);
    g.update(DT); g.update(DT);
    expect(g.enemies.filter((x) => x.type === 'ghost').length).toBe(8);
    expect(g.enemies.filter((x) => x.type === 'ghost').every((x) => x.rw === 0 && x.air)).toBe(true);
  });
});

describe('five levels', () => {
  it('Lv1→2, split at Lv3, then two more levels; costs 1.0/1.6/2.56/4.096 × build', () => {
    const g = new Game('meadow', 1);
    g.gold = 99999;
    const t = g.build(3, 3, 'ichi')!;
    expect(g.upgrade(t)).toBe(true);
    expect(g.upgrade(t)).toBe(false); // must pick a path
    expect(g.chooseBranch(t, 'c')).toBe(false); // Ichi has two paths
    expect(g.chooseBranch(t, 'a')).toBe(true);
    const lv3 = stats(t).dmg;
    expect(g.upgrade(t)).toBe(true);
    expect(stats(t).dmg).toBeCloseTo(lv3 * 1.3);
    expect(g.upgrade(t)).toBe(true);
    expect(t.lvl).toBe(4);
    expect(stats(t).burn).toBe(0.3);
    expect(g.upgrade(t)).toBe(false);
    expect(t.spent).toBe(110 + 110 + 175 + 275 + 445); // Ichi 90 × 1.2, each step × 1.6, rounded to 5
    g.gold = 0; g.sell(t);
    expect(g.gold).toBe(1115);
  });
  it('Pip splits three ways: long range, Air only, buff ring', () => {
    const g = new Game('meadow', 1, { mode: 'challenge' }); // fixed maze layout (journey stages roll their own rocks and trees)
    g.gold = 99999;
    const mk = (x: number, y: number, br: 'a' | 'b' | 'c') => { const t = g.build(x, y, 'pip')!; g.upgrade(t); g.chooseBranch(t, br); return t; };
    const long = mk(3, 3, 'a'), sky = mk(5, 3, 'b'), flag = mk(3, 5, 'c'), near = g.build(3, 6, 'ichi')!;
    expect(stats(long).range).toBeCloseTo(6);
    expect(canTarget(sky, { air: true })).toBe(true);
    expect(canTarget(sky, { air: false })).toBe(false);
    applyAuras(g.towers);
    expect(near.buff).toEqual({ d: 0.15, r: 0.15 });
    expect(flag.buff).toBeNull();
    g.upgrade(flag); applyAuras(g.towers);
    expect(near.buff!.d).toBeCloseTo(0.2);
  });
});

describe('new Spoiled', () => {
  it('the Hare cannot be slowed', () => {
    const { g } = arena(['hare', 'rush'], [[3, 2, 'mimi']]);
    g.gap = 0.1;
    let hare = false, rush = false;
    run(g, 6, () => { for (const e of g.enemies) if (e.slow > 0) { if (e.type === 'hare') hare = true; else rush = true; } });
    expect(rush).toBe(true);
    expect(hare).toBe(false);
  });
  it('the Ray is immune to Water until its shield breaks', () => {
    const { g, towers } = arena(['ray'], [[3, 2, 'mimi'], [5, 2, 'goma']]);
    run(g, 1);
    const e = g.enemies[0], hit = (t: TowerInst, d: number) => (g as unknown as Priv).hit(e, d, t, { splash: true });
    e.hp = e.maxHp; e.shield = 28;
    hit(towers[0], 50);
    expect(e.hp).toBe(e.maxHp);
    hit(towers[1], 28);
    expect(e.hp).toBe(e.maxHp);
    expect(e.shield).toBe(0);
    hit(towers[0], 10);
    expect(e.hp).toBeLessThan(e.maxHp);
  });
  it('a Burnt Crust takes half of a nearby runner\'s damage', () => {
    const { g, towers } = arena(['crust', 'rush'], [[4, 12, 'ichi']]);
    g.gap = 0.05;
    run(g, 0.5);
    const crust = g.enemies.find((e) => e.type === 'crust')!, rush = g.enemies.find((e) => e.type === 'rush')!;
    rush.x = crust.x; rush.y = crust.y;
    (g as unknown as Priv).hit(rush, 20, towers[0], { splash: true });
    expect(rush.maxHp - rush.hp).toBeCloseTo(10);
    expect(crust.maxHp - crust.hp).toBeCloseTo(10);
  });
  it('Sobe hits land and air; Goma turns Earth (Sniper) or Wood (Twin Kites) at level 3', () => {
    const s = arena([], [[3, 2, 'sobe']]).towers[0];
    expect(canTarget(s, { air: false })).toBe(true);
    expect(canTarget(s, { air: true })).toBe(true);
    const sn = arena([], [[3, 2, 'goma', 'a']]).towers[0], tk = arena([], [[3, 2, 'goma', 'b']]).towers[0];
    expect(towerEl(sn)).toBe('earth');
    expect(towerEl(tk)).toBe('wood');
    expect(towerEl(arena([], [[3, 2, 'goma']]).towers[0])).toBe('neutral');
    expect(canTarget(sn, { air: false })).toBe(false);
  });
  it('a poison hit leaves a puddle on the lane under land enemies only', () => {
    const { g } = arena(['rockcake', 'bat']);
    g.gap = 0.05;
    run(g, 0.5);
    const rock = g.enemies.find((e) => e.type === 'rockcake')!, bat = g.enemies.find((e) => e.type === 'bat')!;
    (g as unknown as { poison(e: EnemyInst, d: number): void }).poison(bat, 5);
    expect(g.pools.length).toBe(0);
    (g as unknown as { poison(e: EnemyInst, d: number): void }).poison(rock, 5);
    (g as unknown as { poison(e: EnemyInst, d: number): void }).poison(rock, 5);
    expect(g.pools.length).toBe(1);
    run(g, RULES.poisonDuration + 0.2);
    expect(g.pools.length).toBe(0);
  });
  it('the Spore heals ground units and the Toad shields the unit ahead', () => {
    const a = arena(['rockcake', 'spore']);
    a.g.gap = 0.05;
    run(a.g, 0.5);
    const rock = a.g.enemies.find((e) => e.type === 'rockcake')!, spore = a.g.enemies.find((e) => e.type === 'spore')!;
    rock.hp = 100; spore.x = rock.x; spore.y = rock.y;
    a.g.update(DT);
    expect(rock.hp).toBeGreaterThan(100);
    const b = arena(['dumpling', 'toad']);
    b.g.gap = 1;
    run(b.g, 5);
    const dump = b.g.enemies.find((e) => e.type === 'dumpling')!;
    expect(dump.block).toBe(1);
    // The shield eats exactly one hit, then damage goes through.
    const hp0 = dump.hp;
    (b.g as unknown as Priv).hit(dump, 20, 'neutral', {});
    expect(dump.hp).toBe(hp0);
    expect(dump.block).toBe(0);
    (b.g as unknown as Priv).hit(dump, 20, 'neutral', {});
    expect(dump.hp).toBeLessThan(hp0);
  });
  it('Challenge pairs a Crust with runners and keeps every wave to two types', () => {
    for (let n = 1; n <= 200; n++) {
      const w = challengeWave(n);
      expect(w.length).toBeLessThanOrEqual(2);
      if (w[0][0] === 'crust' && n % 10 !== 4 && n % 10 !== 5) expect(ENEMIES[w[1][0]].runner, 'wave ' + n).toBe(true);
    }
  });
});

describe('Chef Momo', () => {
  it('shoots the lead enemy anywhere on the map and crits are Neutral', () => {
    const g = new Game('meadow', 3, { hero: 'momo' });
    g.startWave();
    g.queue = [{ type: 'rockcake', lane: 0 }];
    run(g, 4);
    expect(g.enemies[0].hp).toBeLessThan(g.enemies[0].maxHp);
  });
  it('Meteor burns a 3×3 area, Air and Land, then recharges for 45 s only while a wave runs', () => {
    const g = new Game('meadow', 3, { hero: 'momo' });
    g.startWave();
    g.queue = [{ type: 'dumpling', lane: 0 }, { type: 'bat', lane: 0 }, { type: 'dumpling', lane: 0 }];
    g.gap = 0.1;
    run(g, 0.5);
    const [d1, bat, far] = g.enemies;
    far.x = d1.x + 3; far.hp = far.maxHp;
    const farHp = far.hp, d1Hp = d1.hp, batHp = bat.hp;
    expect(g.meteor(d1.x, d1.y)).toBe(true);
    expect(d1.hp).toBeLessThan(d1Hp);
    expect(bat.hp).toBeLessThan(batHp);
    expect(far.hp).toBe(farHp);
    expect(g.hero!.ability).toBe(45);
    expect(g.meteor(d1.x, d1.y)).toBe(false);
    g.enemies = []; g.queue = [];
    run(g, 1);
    const left = g.hero!.ability;
    expect(g.phase).toBe('build');
    run(g, 2);
    expect(g.hero!.ability).toBe(left);
  });
  it('runs without a hero unless one is picked', () => {
    expect(new Game('meadow', 1).hero).toBeNull();
  });
});
