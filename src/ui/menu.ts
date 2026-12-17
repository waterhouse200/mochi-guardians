// Menu: Mochi · Upgrades · Home · Chart · Rewards, plus the pre-run sheet and the reward pop-up.
import { adPrivacyChoices, adsAvailable, playRewarded } from '../net/ads';
import { ADS, firebaseReady, SITE } from '../data/cloud';
import type { Rng } from '../core/rng';
import { EL_COLOR, GLYPH } from '../data/elements';
import { ENEMIES } from '../data/enemies';
import { CHALLENGE_MAPS, COOP_MAPS, MAPS, type MapId } from '../data/maps';
import { META } from '../data/meta';
import { RULES, TIERS, TIER_NAME, type Tier } from '../data/rules';
import { STAGES, THEMES, stageInfo } from '../data/stages';
import { stats, upCost, type BranchKey, type TowerInst } from '../guardians/towers';
import { stageWave } from '../guardians/stages';
import { ALL_MOCHI, SPECIAL, TOWERS, type TowerId } from '../data/towers';
import { challengeWave } from '../guardians/challenge';
import type { Mode } from '../guardians/game';
import { soloWave, wavePreview, type WavePreview } from '../guardians/waves';
import {
  buyRank, calendarReady, charBonus, chestReady, claimAll, claimCalendar, claimMilestone, claimQuest, claimableCount,
  fragNeed, milestoneReady, specialChest, adFreeReady, adFreeToday, claimAdFree, skipCost, skipStage, specialFrags, specialFragsFor, setSkin, buyLook, mazeRuns, buyMochi, owns, roster, useTeam, adsLeft, useAd, addEnergy, specialRank, stageStars, tierOpen, openChest, power, questReady, weeklyReady, claimWeekly, rankCost, rankTokenCost, toggleLoadout, upgradeChar, type MetaState, type Reward, buyEnergy, energyNextIn, spendEnergy, tickEnergy, metaBonus, rollName, setName, totalStars, blockName, isBlocked, rankCap, levelDmg, needsEvolve, RANK_TOP, evolveLook, lookStars,
} from '../meta/meta';
import { IC } from './icons';
import { getLevels, setLevels } from '../core/audio';
import { NET, rankOf } from '../data/net';
import { Lobby, type RoomCfg, type StartInfo } from '../net/lobby';
import { paintMiniMap, paintPortraits, paintVillage, portraitHtml, setSkins, STAR_TIME } from './portrait';

type Tab = 'mochi' | 'upgrades' | 'home' | 'chart' | 'rewards' | 'stages' | 'shop';

export interface MenuDeps {
  state: MetaState;
  rng: Rng;
  now: () => number;
  save: () => void;
  onPlay: (mode: Mode, map: MapId, coop: boolean, stage: number, tier: Tier, double: boolean, watched: boolean) => void;
  /** Two players were paired online: start that run. */
  onOnline: (start: StartInfo) => void;
  /** Show the first-launch tour again. */
  onTour: () => void;
  /** Sign in with Game Center; true when it worked. */
  onGameCenter: () => Promise<boolean>;
  /** Erase the cloud save, the account and this phone's progress. False if the server could not be reached. */
  onDeleteData: () => Promise<boolean>;
  canGameCenter: boolean;
}

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const pct = (v: number) => Math.round(v * 100) + '%';

/** One wave as chips: element glyph, element name, Air or Land, count. Shared with the in-level strip. */
export function waveChips(pv: WavePreview): string {
  return pv.entries.map((e) => {
    const b = ENEMIES[e.id];
    if (e.cute) return `<span class="chip bonus" style="--c:${b.color}"><i>♥</i><b>${b.rw ? 'Bonus: ' : ''}${b.name}</b><small>${b.rw ? `+${b.rw} Sugar` : b.homeGold ? `+${b.homeGold} if it gets home` : '×' + e.count}</small></span>`;
    return `<span class="chip" style="--c:${EL_COLOR[e.el]}"><i>${GLYPH[e.el]}</i><b>${e.boss ? 'Boss' : e.el[0].toUpperCase() + e.el.slice(1)}</b>`
      + `<em class="${e.air ? 'air' : 'land'}">${e.air ? IC.air + 'Air' : IC.land + 'Land'}</em><small>×${e.count}</small></span>`;
  }).join('');
}

export function rewardHtml(r: Reward): string {
  const parts: string[] = [];
  if (r.candy) parts.push(`<span class="lootItem">${IC.candy}<b>+${r.candy}</b><small>Star Candy</small></span>`);
  for (const k of Object.keys(r.frags) as TowerId[])
    parts.push(`<span class="lootItem fragItem"><span class="fragOn">${portraitHtml(k, 44)}<i>${IC.frag}</i></span><b>+${r.frags[k]}</b><small>${TOWERS[k].name} fragments</small></span>`);
  return parts.join('') || '<span class="muted">No rewards this time.</span>';
}

export function createMenu(d: MenuDeps) {
  const s = d.state;
  let tab: Tab = 'home';
  let sheetMode: Mode = 'challenge', sheetMap: MapId = 'maze', sheetCoop = false, sheetStage = 1, sheetTier: Tier = 'easy', chalTier: Tier = 'easy', coopTier: Tier = 'easy', chartMap: MapId = 'maze';
  let clock = 0, raf = 0, last = 0, visible = false, lastSecond = -1;
  // Online co-op: the lobby connection lives only while the Online tab of the co-op sheet is open.
  let delArm = false;
  let sheetOnline = false, lobby: Lobby | null = null, starMin = 0, codeDraft = '';
  /** Co-op rankings view: 'all' is the overall ranking, otherwise a map at rankTier. */
  let rankMap: MapId | 'all' = 'all', rankTier: Tier = 'easy';
  /** Chart page: your own Challenge records, or the online co-op rankings (its own server connection). */
  let chartView: 'mine' | 'coop' = 'mine', rankLobby: Lobby | null = null;
  /** Ranking name waiting for the second tap of Report, or null. */
  let reportArm: string | null = null;
  /** Stage sheet: ask for a helper online instead of playing alone. */
  /** Double Sugar start picked on a stage sheet. */
  let sheetDouble = false;
  const netSheet = () => sheetCoop && sheetOnline;


  // ---------- pieces ----------
  function chestLeft(): string {
    const ms = Math.max(0, s.chestAt - d.now()), h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), sec = Math.floor((ms % 60000) / 1000);
    return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m ${String(sec).padStart(2, '0')}s`;
  }
  function upgradable(): number {
    return roster(s).filter((k) => { const n = fragNeed(s, k); return n !== null && s.frags[k] >= n; }).length;
  }

  const LINES = ["Let's go!", 'Snack time!', 'We got this!', 'One more run?', 'Guard the jars!', 'Squish them!', 'Wheee!', 'Tag, you are it!'];
  let hopAt = -9, bubbleUntil = 0, star: { i: number; at: number } | undefined;
  const LAUGHS = ['Hehehe!', 'Ahaha!', 'Tee-hee!', 'Boing!'];

  function railBtn(id: Tab, label: string, icon: string, dot: boolean): string {
    return `<button class="railBtn" data-tab="${id}">${icon}<span>${label}</span>${dot ? '<i class="ndot on"></i>' : ''}</button>`;
  }

  /** Owner test builds open every stage on every difficulty; otherwise the normal unlock rules. */
  const stageOpen = (m: MetaState, n: number, tier: Tier) => ADS.testerStages || tierOpen(m, n, tier);
  /** The stage to play next (the last one once everything is cleared). */
  const curStage = (tier: Tier = s.tier) => {
    if (tier === 'easy') return Math.min(STAGES.count, s.stages.length + 1);
    for (let n = 1; n <= STAGES.count; n++) if (stageOpen(s, n, tier) && stageStars(s, n, tier) === undefined) return n;
    for (let n = STAGES.count; n >= 1; n--) if (stageOpen(s, n, tier)) return n;
    return 1;
  };
  /** A difficulty can be picked once at least one stage is open on it. */
  const tierAny = (tier: Tier) => tier === 'easy' || stageOpen(s, 1, tier);
  const tierSeg = (attr: string, on: Tier) => `<div class="seg tiers">${TIERS.map((t) => `<button class="t-${t} ${t === on ? 'on' : ''}" ${attr}="${t}" ${tierAny(t) ? '' : 'disabled'}>${tierAny(t) ? '' : IC.lock}${TIER_NAME[t]}</button>`).join('')}</div>`;
  /** What beats each element. */
  const cap = (x: string) => x[0].toUpperCase() + x.slice(1);
  const elGlyphs = (els: readonly (keyof typeof GLYPH)[]) => els.map((e) => `<i style="color:${EL_COLOR[e]}">${GLYPH[e]}</i>`).join(' ');

  /** One step on the journey: a cleared stage shows its stars, the current one glows, later ones are locked. */
  function step(n: number): string {
    const cur = curStage(), stars = stageStars(s, n, s.tier), open = stageOpen(s, n, s.tier);
    const cls = stars !== undefined ? 'done' : open ? 'cur' : 'lock';
    return `<button class="step ${cls}${n === cur ? ' here' : ''}" data-act="stage" data-n="${n}" ${open ? '' : 'disabled'}>
      <b>${open ? n : IC.lock}</b>${stars !== undefined ? `<small class="st">${'★'.repeat(stars)}<i>${'★'.repeat(3 - stars)}</i></small>` : n % STAGES.perWorld === 0 ? '<small class="bossTag">Boss</small>' : ''}</button>`;
  }

  /** Home: the team playing in the current world, menus down both sides, and the journey in the middle. */
  function home(): string {
    const now = d.now(), ready = chestReady(s, now), claim = claimableCount(s, now);
    const cur = curStage(), info = stageInfo(cur), th = info.theme, doneAll = stageStars(s, cur, s.tier) !== undefined;
    const B = META.stageBox, boxN = Math.round((cur % 10 === 0 ? B.bossFrags : B.frags) * B.tierMul[s.tier]);
    const from = Math.max(1, Math.min(STAGES.count - 4, cur - 2));
    return `
      <div class="scene" data-act="hop" style="--s1:${th.sky[0]};--s2:${th.sky[1]};--g1:${th.grass[1]};--g2:${th.rim[0]}">
        <i class="sun"></i>${[1, 2, 3, 4, 5, 6].map((i) => `<i class="spark k${i}"></i>`).join('')}<i class="cloud c1"></i><i class="cloud c2"></i><i class="cloud c3"></i>
        <div class="rail left">
          ${railBtn('mochi', 'Mochi', IC.mochi, upgradable() > 0)}
          ${railBtn('upgrades', 'Upgrades', IC.up, s.loadout.some((k) => (rankCost(s, k) ?? Infinity) <= s.candy))}
          ${railBtn('shop', 'Shop', IC.gem, false)}
        </div>
        <div class="rail right">
          <button class="railBtn chest ${ready ? 'ready' : ''}" data-act="chest">${IC.chest}<span id="chestSub">${ready ? 'Open!' : chestLeft()}</span>${ready ? '<i class="ndot on"></i>' : ''}</button>
          ${railBtn('rewards', 'Rewards', IC.gift, claim > 0)}
          ${railBtn('chart', 'Ranking', IC.trophy, false)}
        </div>
        <div class="bubble" id="bubble"></div>
        <canvas id="crew"></canvas>
        <div class="journey">
          <div class="row between"><small class="tag gold">World ${info.world + 1} · ${th.name}</small><button class="linkBtn" data-tab="stages">All 100 stages ›</button></div>
          ${tierSeg('data-tier', s.tier)}
          <div class="steps">${Array.from({ length: 5 }, (_, i) => step(from + i)).join('<i class="link"></i>')}</div>
          <b>Stage ${cur} · ${MAPS[info.map].name}</b>
          <small>${doneAll ? `Every open stage cleared on ${TIER_NAME[s.tier]}. Replay for more stars${s.tier === 'abyss' ? '' : ', or switch difficulty'}.` : `10 waves · Spoiled here: ${elGlyphs(th.els)} · Boss: ${ENEMIES[th.boss].name}`}</small>
          ${doneAll ? '' : `<small class="boxLine">${IC.chest} Treasure box on first clear: ${IC.frag} ${boxN} fragments for one of your team</small>`}
          <button class="primary xl" data-act="stage" data-n="${cur}">Play stage ${cur}${s.tier === 'easy' ? '' : ' · ' + TIER_NAME[s.tier]}</button>
        </div>
        <div class="modes">
          <button data-act="play" data-mode="challenge"><b>200-Wave Challenge</b><small>Best wave ${s.bestWave}</small></button>
          <button data-act="play" data-mode="solo" data-coop="1"><b>Co-op</b><small>Play with a friend</small></button>
        </div>
      </div>`;
  }

  /** The whole journey: ten worlds of ten stages, each world in its own colours. */
  function stages(): string {
    return tierSeg('data-tier', s.tier) + THEMES.map((th, w) => {
      const first = w * STAGES.perWorld + 1;
      let got = 0, open = false;
      for (let n = first; n < first + STAGES.perWorld; n++) { got += stageStars(s, n, s.tier) ?? 0; open ||= stageOpen(s, n, s.tier); }
      return `${w ? '<i class="wLink" style="--p:' + th.path[1] + '"></i>' : ''}<section class="world ${open ? '' : 'shut'}${w ? ' next' : ''}" id="world-${w}" style="--s1:${th.sky[0]};--s2:${th.sky[1]};--g:${th.grass[0]};--p:${th.path[1]}">
        <div class="row between"><b>World ${w + 1} · ${th.name}</b><small>★ ${got}/${STAGES.perWorld * 3}</small></div>
        <small>Spoiled here: ${elGlyphs(th.els)} · Boss: ${ENEMIES[th.boss].name}</small>
        <div class="trail">${Array.from({ length: STAGES.perWorld }, (_, i) => step(first + i)).join('')}<i class="tl r1"></i><i class="tl r2"></i><i class="tl r3"></i>${w < THEMES.length - 1 ? '<i class="tl out"></i>' : ''}${w ? '<i class="tl in"></i>' : ''}</div>
      </section>`;
    }).join('') + '<p class="foot">Each stage is 10 waves. Mazes repeat; the world, the Spoiled and the boss change every 20 stages. Clear a stage to open the next. Hard opens for a stage once you clear it on Easy, and Hell once you clear it on Hard; each first clear opens a bigger treasure box.</p>';
  }

  /** Shop: Special Tokens. Bought only; the buy buttons stay off until a store is wired in. */
  function shop(): string {
    const S = META.special, [c0, c1] = META.chest.candy, [f0, f1] = META.chest.frags;
    const E = META.energy; tickEnergy(s, d.now());
    const row = (name: string, sub: string, act: string, cost: number, ok: boolean, label?: string) => `<div class="quest"><div class="grow"><span>${name}</span><small class="muted">${sub}</small></div>
      <button class="chunky ${ok ? 'primary' : ''}" data-act="${act}" ${ok ? '' : 'disabled'}>${label ?? `${IC.gem} ${cost}`}</button></div>`;
    return `
      <div class="rankHero"><span class="gemBig">${IC.gem}</span><div class="grow"><b>${s.special} Diamond${s.special === 1 ? '' : 's'}</b>
        <small>Bought only. Never earned from waves, quests or treasure boxes.</small></div></div>
      <div class="row between secHead"><b>Energy</b><small class="muted">${energyNextIn(s, d.now()) ? 'next +1 in ' + mmss(energyNextIn(s, d.now())) : s.energy > E.max ? 'above the limit: no refill until it drops below ' + E.max : 'full'}</small></div>
      <div class="panelCard">
        <div class="eBar ${s.energy < E.cost ? 'low' : s.energy > E.max ? 'over' : ''}"><i style="width:${Math.min(100, Math.round((s.energy / E.max) * 100))}%"></i><b>${IC.bolt} ${s.energy} / ${E.max}</b></div>
        <small class="muted">Every game costs ${E.cost} energy, win or lose. +1 every ${E.regenMin} minutes up to ${E.max}. Bought and bonus energy can go above ${E.max}.</small>
        ${row(`${E.tokenGain} energy`, 'Added right away, even above the limit.', 'spEnergy', E.tokenCost, s.special >= E.tokenCost)}
        <div class="quest"><div class="grow"><span>Watch a video: +${E.video} energy</span><small class="muted">${adsAvailable() ? `${adsLeft(s, 'energy', d.now())} left today` : 'In the phone app only.'}</small></div>
          <button class="chunky ${adsAvailable() && adsLeft(s, 'energy', d.now()) ? 'primary' : ''}" data-act="adEnergy" ${adsAvailable() && adsLeft(s, 'energy', d.now()) ? '' : 'disabled'}>${IC.play} Watch</button></div>
      </div>
      <div class="row between secHead"><b>Mochi Pro</b>${s.pro ? '<small class="muted">on</small>' : ''}</div>
      <div class="panelCard">
        <div class="quest"><div class="grow"><span>${s.pro ? 'Mochi Pro is on' : 'No ads · 3× speed · diamonds every month'}</span><small class="muted">${s.pro && s.proPlan ? `Until ${new Date(s.proPlan.until).toLocaleDateString()}. ${IC.gem} ${s.proPlan.monthly} more on ${new Date(s.proPlan.nextGems).toLocaleDateString()}.` : `${IC.gem} ${META.pro.plans[0].gems} Diamonds each month, and one special look free on your first plan. Without Pro, 3× costs one video per run. Co-op stays at 2× for everyone.`}</small></div></div>
        ${s.pro ? '' : `<div class="packs">${META.pro.plans.map((p) => `<div class="pack">${IC.gem}<b>${p.gems * p.months}</b><small>${p.name}</small><button class="chunky" disabled>Coming soon</button></div>`).join('')}</div>`}
      </div>
      <div class="row between secHead"><b>Diamond packs</b></div>
      <div class="packs">${S.packs.map((p) => `<div class="pack">${IC.gem}<b>${p.tokens}</b><small>diamonds</small><button class="chunky" disabled>Coming soon</button></div>`).join('')}</div>
      <div class="row between secHead"><b>Special mochi</b></div>
      <div class="specials">${SPECIAL.map((k) => { const b = TOWERS[k], has = owns(s, k), cost = S.mochi[k], ok = s.special >= cost;
        return `<div class="special" style="--e:${EL_COLOR[b.el]}">${portraitHtml(k, 64)}<div class="grow"><b>${b.name} <small style="color:${EL_COLOR[b.el]}">${GLYPH[b.el]} ${cap(b.el)}</small></b><small class="muted">${b.sub}. ${b.desc.replace('Special. ', '')}</small></div>
          ${has ? `<span class="tag gold">Owned</span>` : `<button class="chunky ${ok ? 'primary' : ''}" data-act="spMochi" data-id="${k}" ${ok ? '' : 'disabled'}>${IC.gem} ${cost}</button>`}</div>`; }).join('')}</div>
      <div class="row between secHead"><b>Power up</b></div>
      <div class="panelCard">
        ${row('Team fragments', `${S.fragEach} fragments for each of the ${s.loadout.length} guardians on your team.`, 'spFrags', S.fragCost, s.special >= S.fragCost && s.loadout.length > 0)}
        ${row('Extra Daily Surprise', `${c0}–${c1} Star Candy and ${f0}–${f1} fragments, right now. Your free daily one is not used up.`, 'spChest', S.chestCost, s.special >= S.chestCost)}
      </div>
      <p class="foot">Buying opens with the app store version of the game. Diamonds can also pay for a mochi's next level, its fragments, and special looks (Sakura, Stargazer, Snow Day): pick the mochi on the Mochi page. Diamonds save time; power is still capped at 5★ and level 10 for everyone.</p>`;
  }

  let selChar: TowerId = ALL_MOCHI[0];
  const tgText = (k: TowerId) => { const tg = TOWERS[k].tg; return tg === 'both' ? 'Air + Land' : tg === 'air' ? 'Air only' : tg === 'none' ? 'Economy' : 'Land only'; };
  const starRow = (n: number) => `<div class="starRow">${'★'.repeat(n)}<span>${'★'.repeat(5 - n)}</span></div>`;

  /**
   * What a mochi does in a run, for planning a line-up: numbers at each level (with this mochi's own level and stars),
   * the Sugar price of each step, and the specialities it can pick at level 3.
   */
  function battle(k: TowerId): string {
    const b = TOWERS[k], f = 1 + power(s, k);
    const at = (lvl: number, br: BranchKey | null = null) => stats({ type: k, x: 0, y: 0, lvl, branch: br, cd: 0, spent: 0, owner: 0, buff: null } as unknown as TowerInst);
    const price = (lvl: number, br: BranchKey | null = null) => lvl === 0 ? b.cost : upCost({ type: k, lvl: lvl - 1, branch: br } as unknown as TowerInst);
    const num = (v: number) => (Math.round(v * 10) / 10).toString();
    // One short line per level step: owner asked for a few stats, not a grid.
    const line = (lvl: number, br: BranchKey | null = null) => {
      const st = at(lvl, br);
      if (b.gen) return `+${st.genAmt} Sugar / ${st.gen}s`;
      if (st.mist) return '30% slow';
      return `${num(st.dmg * f)} dmg · ${num(st.rate)}/s${st.multi > 1 ? ` ×${st.multi}` : ''}`;
    };
    const prices = [0, 1, 2, 3, 4].map((L) => price(L));
    return `<div class="battle">
      <b>In a run</b>
      <small><b>Lv1</b> ${line(0)} → <b>Lv2</b> ${line(1)}</small>
      ${b.branches.map((B, i) => { const br = 'abc'[i] as BranchKey; return `<small><b>${B.name}</b> (${B.desc}): Lv3 ${line(2, br)} → Lv5 ${line(4, br)}</small>`; }).join('')}
      <small class="muted">Sugar: build ${prices[0]}, then ${prices.slice(1).join(' / ')} · Lv5 total ${prices.reduce((x, y) => x + y, 0)}</small>
    </div>`;
  }

  /** Mochi: one guardian on a stage, the whole cast as tiles underneath. */
  function mochi(): string {
    const k = selChar, b = TOWERS[k], need = fragNeed(s, k), have = s.frags[k], stars = s.stars[k], nextLook = stars + 1 >= 2 ? META.looks[evolveLook(stars + 1)] : null, can = need !== null && have >= need;
    const inTeam = s.loadout.includes(k), lv = s.ranks[k], lvCost = rankCost(s, k), lvTok = rankTokenCost(s, k);
    const slots = Array.from({ length: RULES.loadoutSize }, (_, i) => s.loadout[i]);
    return `
      <div class="lineup"><div class="row between"><b>Your line-up</b><small>${s.loadout.length}/${RULES.loadoutSize} · tap × to take one out, + below to add · tap a mochi for details</small></div>
        ${teamSets()}
        <div class="slots">${slots.map((id) => id
          ? `<div class="slotW"><button class="lslot ${id === k ? 'on' : ''}" data-act="pickChar" data-id="${id}" style="--e:${EL_COLOR[TOWERS[id].el]}">${portraitHtml(id, 40)}<small>Lv ${s.ranks[id]}</small></button><button class="slotX" data-act="team" data-id="${id}" aria-label="Take ${TOWERS[id].name} out">×</button></div>`
          : '<button class="lslot empty" data-act="addHint" aria-label="Add a mochi">+</button>').join('')}</div></div>
      <div class="row between secHead" id="allMochi"><b>All guardians</b><small class="muted">Team ${s.loadout.length}/${RULES.loadoutSize} · + adds, − takes out</small></div>
      <div class="tiles">` + ALL_MOCHI.map((id) => {
      const t = TOWERS[id], n = fragNeed(s, id), up = n !== null && s.frags[id] >= n;
      if (!owns(s, id)) return `<button class="tile shut" data-tab="shop" style="--e:${EL_COLOR[t.el]}">${portraitHtml(id, 50)}<b>${t.name}</b><small>${IC.gem} Shop</small></button>`;
      const inT = s.loadout.includes(id), full = s.loadout.length >= RULES.loadoutSize;
      return `<div class="tileW"><button class="tile ${id === k ? 'on' : ''} ${inT ? 'inTeam' : ''}" data-act="pickChar" data-id="${id}" style="--e:${EL_COLOR[t.el]}">
        ${portraitHtml(id, 50)}<b>${t.name}</b><small>Lv ${s.ranks[id]} · ${s.stars[id] ? '★'.repeat(s.stars[id]) : '0★'}</small>
        ${up ? '<i class="ndot on"></i>' : ''}</button>
        <button class="tileTeam ${inT ? 'out' : full ? 'full' : 'add'}" data-act="team" data-id="${id}" aria-label="${inT ? `Take ${t.name} out` : `Add ${t.name}`}">${inT ? '−' : '+'}</button></div>`;
    }).join('') + `</div>
      <div class="stage" id="charDetail" style="--e:${EL_COLOR[b.el]}">
        <div class="stagePic">${portraitHtml(k, 104)}</div>
        <div class="stageInfo">
          <b>${b.name}</b>
          <span class="elTag">${GLYPH[b.el]} ${b.el} · ${tgText(k)}</span>
          ${starRow(stars)}
          <small>${b.desc}</small>
        </div>
        <div class="stageFoot">
          <button class="chunky wide ${inTeam ? 'onTeam' : ''}" data-act="team" data-id="${k}">${inTeam ? IC.check + ' In your line-up · tap to take out' : s.loadout.length >= RULES.loadoutSize ? 'Line-up full: tap × on one above first' : '+ Add to your line-up'}</button>
          ${battle(k)}
          <div class="lvRow"><span class="lvBadge">Lv ${lv}/${rankCap(s, k)}</span><div class="grow"><div class="pips">${Array.from({ length: rankCap(s, k) }, (_, i) => `<i class="${i < lv ? 'on' : ''} ${i >= META.rank.max ? 'evo' : ''}"></i>`).join('')}</div>
            <small class="muted">${b.name} hits +${pct(levelDmg(lv))} harder${lvCost === null ? (needsEvolve(s, k) ? `. Evolve to ${stars + 1}★ to unlock levels up to ${rankCap(s, k) + META.evolveLevels.levelsPerStar}.` : '. Max level.') : `. Next level: +${pct(levelDmg(lv + 1) - levelDmg(lv))}.`}</small></div></div>
          ${lvCost === null ? '' : `<div class="row gap lvBtns"><button class="chunky ${s.candy >= lvCost ? 'primary' : ''}" data-act="rank" data-id="${k}" ${s.candy >= lvCost ? '' : 'disabled'}>Level up · ${IC.candy} ${lvCost}</button>
            <button class="chunky tok" data-act="spRank" data-id="${k}" ${s.special >= lvTok! ? '' : 'disabled'}>or ${IC.gem} ${lvTok}</button></div>
            ${s.candy >= lvCost ? '' : `<small class="muted">You need ${lvCost - s.candy} more Star Candy for ${b.name}'s next level.</small>`}`}
          <hr class="soft">
          ${need === null
            ? `<div class="bar full"><i style="width:100%"></i></div><small class="goldText">Max power +${pct(charBonus(s, k))}</small>`
            : `<div class="bar"><i style="width:${Math.min(100, (have / need) * 100)}%"></i></div>
               <div class="row between"><small>${IC.frag} ${have}/${need} fragments</small><small class="muted">stars +${pct(charBonus(s, k))}</small></div>`}
          ${need === null ? '' : can
            ? `<button class="chunky wide primary" data-act="star" data-id="${k}">Evolve to ${stars + 1}★ ·${nextLook ? ` ${nextLook} look ·` : ''} +${META.evolveLevels.levelsPerStar} levels</button>`
            : `<small class="muted">Collect ${need - have} more fragment${need - have === 1 ? '' : 's'} to evolve ${b.name} to ${stars + 1}★${nextLook ? `, unlock the ${nextLook} look` : ''} and ${META.evolveLevels.levelsPerStar} more levels.</small>`}
<div class="looks"><div class="row between"><b>Evolutions</b><small class="muted">a new look with every star</small></div>
            <div class="lookRow">${META.looks.map((nm, i) => i <= evolveLook(stars)
              ? `<button class="look ${s.skins[k] === i ? 'on' : ''}" data-act="skin" data-id="${k}" data-look="${i}">${portraitHtml(k, 46, i)}<small>${nm}</small></button>`
              : `<span class="look locked">${portraitHtml(k, 46, i)}<small>${lookStars(i)}★</small></span>`).join('')}</div>
<div class="row between"><b>Special looks</b><small class="muted">Diamonds only</small></div>
            <div class="lookRow sp">${META.special.looks.map((l) => s.looksOwned[k]?.includes(l.id)
              ? `<button class="look ${s.skins[k] === l.id ? 'on' : ''}" data-act="skin" data-id="${k}" data-look="${l.id}">${portraitHtml(k, 58, l.id)}<small>${l.name}</small></button>`
              : `<button class="look buy" data-act="buyLook" data-id="${k}" data-look="${l.id}" ${s.lookVouchers > 0 || s.special >= l.cost ? '' : 'disabled'}>${portraitHtml(k, 58, l.id)}<small>${l.name}</small><em>${s.lookVouchers > 0 ? 'Free (Pro)' : `${IC.gem} ${l.cost}`}</em></button>`).join('')}</div>
            <small class="muted">A special look is bought for ${b.name} only. It changes how ${b.name} looks, not how hard it hits.</small>
            ${need === null ? '' : `<button class="chunky tok wide" data-act="spFragOne" data-id="${k}" ${s.special >= META.special.fragOneCost ? '' : 'disabled'}>${META.special.fragOne} ${b.name} fragments · ${IC.gem} ${META.special.fragOneCost}</button>`}</div>
        </div>
      </div>
      <p class="foot">Fragments belong to one guardian each. They come from stage treasure boxes, quests and the Daily Surprise. Stars add up to +${pct(META.star.bonus[META.star.bonus.length - 1])} power. Levels are bought with Star Candy, one mochi at a time, and each costs more than the last. Every evolution also unlocks ${META.evolveLevels.levelsPerStar} more levels.</p>`;
  }

  /** Upgrades: every mochi you own with its own level. Line-up first. */
  function upgrades(): string {
    const list = [...s.loadout, ...roster(s).filter((k) => !s.loadout.includes(k))];
    const total = roster(s).reduce((a, k) => a + s.ranks[k], 0);
    const num = (v: number) => (Math.round(v * 10) / 10).toString();
    return `
      <div class="rankHero">
        <div class="ring" style="--p:${total / (roster(s).length * RANK_TOP)}"><b>${total}</b><small>levels</small></div>
        <div class="grow"><b>Level up your mochi</b>
          <small>Pick a mochi and pay Star Candy to raise its level. Lv ${META.rank.max} gives +${pct(levelDmg(META.rank.max))} damage. Every evolution unlocks ${META.evolveLevels.levelsPerStar} more levels, up to Lv ${RANK_TOP} at +${pct(levelDmg(RANK_TOP))}. Each level costs more than the last.</small></div>
      </div>
      <div class="row between secHead"><b>Your mochi</b><small class="muted">line-up first</small></div>
      <div class="upGrid">
        ${list.map((k) => { const b = TOWERS[k], lv = s.ranks[k], c = rankCost(s, k), ok = c !== null && s.candy >= c;
          const star = 1 + charBonus(s, k), now = (b.dmg ?? 0) * (1 + levelDmg(lv)) * star, next = (b.dmg ?? 0) * (1 + levelDmg(lv + 1)) * star;
          const stat = !b.dmg ? `<div class="dmg none"><small>No attack</small><b>${b.gen ? 'Makes Sugar' : 'Helper'}</b><small>Levels add nothing</small></div>`
            : `<div class="dmg"><small>Damage per hit</small><b>${num(now)}${c === null ? '' : ` <i>→</i> <em>${num(next)}</em>`}</b><small>base ${b.dmg} · now +${pct(power(s, k))}</small></div>`;
          return `<div class="upCard ${s.loadout.includes(k) ? 'inTeam' : ''}" style="--e:${EL_COLOR[b.el]}">
            <button class="pic" data-act="goChar" data-id="${k}" aria-label="Open ${b.name}">${portraitHtml(k, 64)}<span class="lvBadge">Lv ${lv}/${rankCap(s, k)}</span></button>
            <b class="nm">${b.name}</b>
            <div class="tags"><span class="tEl">${GLYPH[b.el]} ${cap(b.el)}</span><span class="tTg">${tgText(k)}</span></div>
            ${stat}
            ${!b.dmg ? '<span class="tag">Nothing to level</span>' : c === null ? (needsEvolve(s, k) ? `<button class="chunky wide" data-act="goChar" data-id="${k}">Evolve to unlock Lv ${lv + 1}</button>` : '<span class="tag gold">Max level</span>') : `<button class="chunky wide ${ok ? 'primary' : ''}" data-act="rank" data-id="${k}" ${ok ? '' : 'disabled'}>Level ${lv + 1} · ${IC.candy} ${c}</button>`}
          </div>`; }).join('')}
      </div>
      <p class="foot">Damage shown is one hit at guardian level 1 in a stage. Levels add +${pct(levelDmg(META.rank.max))} by Lv ${META.rank.max} and +${pct(levelDmg(RANK_TOP))} by Lv ${RANK_TOP} (each evolution unlocks ${META.evolveLevels.levelsPerStar} more levels); stars from fragments add up to +${pct(META.star.bonus[META.star.bonus.length - 1])} more. Chef Momo fights at the average level of your line-up. Tap a picture to open that mochi and change its look.</p>`;
  }

  function chart(): string {
    const seg = `<div class="seg chartSeg"><button class="${chartView === 'mine' ? 'on' : ''}" data-act="chartView" data-v="mine">My records</button><button class="${chartView === 'coop' ? 'on' : ''}" data-act="chartView" data-v="coop">Co-op rankings</button></div>`;
    if (chartView === 'coop') {
      const mine = totalStars(s), L = rankLobby;
      const me = `<div class="meCard">${rankTag(mine)}<b>${esc(s.name)}</b><span class="st">★ ${mine}</span></div>`;
      const body = !L || L.state === 'connecting' ? '<p class="muted center">Connecting…</p>'
        : L.state === 'offline' ? '<p class="foot eLow">Cannot reach the ranking server.</p><button class="chunky wide" data-act="rankRetry">Try again</button>'
        : rankingsBox(L);
      return seg + me + body + `<p class="foot">Ranks come from stage stars: ${NET.ranks.map((k) => `${k.name} ${k.stars}★`).join(' · ')}.</p>`;
    }
    return seg + chartMine();
  }
  function openRankLobby() {
    rankLobby?.close();
    if (!s.name) { rollName(s, d.rng); d.save(); }
    const l = new Lobby(NET.url, { name: s.name, stars: totalStars(s), profile: metaBonus(s) }, s.blocked ?? []);
    rankLobby = l;
    l.onUpdate = () => { if (rankLobby === l && tab === 'chart' && chartView === 'coop') { const y = $('tabBody').scrollTop; render(); $('tabBody').scrollTop = y; } };
    l.onRenamed = (name) => { s.name = name; d.save(); };
    l.onError = () => {};
    l.askBoards();
  }
  function closeRankLobby() { const l = rankLobby; rankLobby = null; l?.close(); }
  /** Ranking page maze buttons: MAP_PAGE at a time, arrows for the rest. */
  let chartPage = 0;
  const chartArrow = (dir: -1 | 1, n: number) => {
    const pages = Math.ceil(n / MAP_PAGE);
    if (pages < 2) return '';
    const off = dir < 0 ? chartPage === 0 : chartPage >= pages - 1;
    return `<button class="mapArrow" data-act="chartPage" data-dir="${dir}" ${off ? 'disabled' : ''} aria-label="${dir < 0 ? 'Previous mazes' : 'More mazes'}">${dir < 0 ? '‹' : '›'}</button>`;
  };
  function chartMine(): string {
    const mazes = [...new Set<MapId>([...CHALLENGE_MAPS, ...COOP_MAPS, ...s.runs.map((r) => r.map)])];
    if (!mazes.includes(chartMap)) chartMap = mazes[0];
    chartPage = Math.min(Math.max(0, chartPage), Math.ceil(mazes.length / MAP_PAGE) - 1);
    const best = (m: MapId) => s.runs.find((r) => r.map === m)?.wave ?? 0;
    // One ranking per maze and difficulty; solo and co-op apart.
    const boards = [...TIERS.map((t) => ({ name: TIER_NAME[t], runs: mazeRuns(s, chartMap, false, t) })), { name: 'Co-op', runs: mazeRuns(s, chartMap, true, 'easy') }].filter((b) => b.runs.length);
    return `
      <div class="statTiles"><div><b>${s.bestWave}</b><small>best wave</small></div><div><b>${s.runs.length}</b><small>runs ranked</small></div><div><b>${s.streak.count}</b><small>day streak</small></div></div>
      <div class="mapPick chartPick">${chartArrow(-1, mazes.length)}<div class="mazeTabs">${mazes.slice(chartPage * MAP_PAGE, chartPage * MAP_PAGE + MAP_PAGE).map((m) => `<button class="${m === chartMap ? 'on' : ''}" data-act="chartMap" data-id="${m}"><b>${MAPS[m].name}${[...CHALLENGE_MAPS, ...COOP_MAPS].includes(m) ? '' : ' (old)'}</b><small>${best(m) ? 'wave ' + best(m) : 'no runs'}</small></button>`).join('')}</div>${chartArrow(1, mazes.length)}</div>
      ${boards.length ? boards.map((b) => `<div class="row between secHead"><b>${MAPS[chartMap].name} · ${b.name}</b><small class="muted">best ${META.chartSize} kept</small></div>
        <div class="panelCard list">${b.runs.map((r, i) => `<div class="rank r${i + 1}"><span class="n">${i + 1}</span><b class="wv">Wave ${r.wave}</b><span class="grow"><small>${r.day}</small>
          <span class="used">${r.used.map((k) => portraitHtml(k, 24)).join('')}</span></span></div>`).join('')}</div>`).join('')
        : `<div class="panelCard list"><p class="muted">No runs on ${MAPS[chartMap].name} yet. Play the Challenge there to set your first record.</p></div>`}
      <div class="row between secHead"><b>Targets</b><small class="muted">any maze</small></div>
      <div class="panelCard list">${META.tiers.map((t) => `<div class="rank tier"><span class="n">${IC.trophy}</span><b class="wv" style="color:${t.color}">Wave ${t.wave}</b><span class="grow"><small>${t.name} target</small></span>${s.bestWave >= t.wave ? `<span class="pill gold">${IC.check}</span>` : ''}</div>`).join('')}</div>
      <p class="foot">Each maze has its own ranking for each difficulty, with the team that got there. Targets are goals, not other players.</p>`;
  }

  function rewards(): string {
    const now = d.now(), calReady = calendarReady(s, now);
    const today = calReady ? s.cal.claimed % META.calendar.length : -1;
    const done = calReady && s.cal.claimed >= META.calendar.length ? 0 : s.cal.claimed;
    const prize = (candy?: number, frags?: number) => `${candy ? `${IC.candy} ${candy}` : ''}${frags ? ` ${IC.frag} ${frags}` : ''}`;
    const n = claimableCount(s, now);
    return `
      <button class="chunky wide ${n ? 'primary' : ''}" data-act="claimAll" ${n ? '' : 'disabled'}>${n ? `Claim all (${n})` : 'Nothing to claim right now'}</button>
      ${adFreeReady(s, now) || adFreeToday(s, now) ? `<div class="panelCard"><div class="quest"><div class="grow"><span>${adFreeToday(s, now) ? 'No ads today' : `Day ${s.streak.count} streak gift: a day without ads`}</span><small class="muted">${adFreeToday(s, now) ? 'Enjoy. Ads come back tomorrow.' : `Every ${META.adFreeStreak} days in a row. Claim it on a day you plan to play a lot.`}</small></div><button class="chunky ${adFreeToday(s, now) ? '' : 'primary'}" data-act="adFree" ${adFreeToday(s, now) ? 'disabled' : ''}>${adFreeToday(s, now) ? IC.check : 'Claim'}</button></div></div>` : ''}
      <div class="row between secHead"><b>Login calendar</b><small class="muted">One gift each day you play</small></div>
      <div class="cal">${META.calendar.map((c, i) => `<button class="day ${i < done ? 'done' : ''} ${i === today ? 'today' : ''} ${i === META.calendar.length - 1 ? 'big' : ''}" ${i === today ? 'data-act="cal"' : 'disabled'}>
          <small>Day ${i + 1}</small>${c.candy ? IC.candy : IC.frag}<b>${c.candy ?? c.frags}${c.candy && c.frags ? '+' : ''}</b>${i < done ? `<span class="tick">${IC.check}</span>` : ''}</button>`).join('')}</div>
      <div class="row between secHead"><b>Today's quests</b></div>
      <div class="panelCard">
        ${META.quests.map((q) => {
          const p = Math.min(q.target, s.quests[q.id]), claimed = s.quests.claimed.includes(q.id), ready = questReady(s, q.id);
          return `<div class="quest ${claimed ? 'claimed' : ''}"><div class="grow"><span>${q.name}</span><div class="bar"><i style="width:${(p / q.target) * 100}%"></i></div><small class="muted">${p}/${q.target}</small></div>
            <button class="chunky ${ready ? 'primary' : ''}" data-act="quest" data-id="${q.id}" ${ready ? '' : 'disabled'}>${claimed ? IC.check : prize(q.candy, q.frags)}</button></div>`;
        }).join('')}
      </div>
      <div class="row between secHead"><b>This week</b><small class="muted">Resets Monday</small></div>
      <div class="panelCard">
        ${META.weekly.map((q) => {
          const p = Math.min(q.target, s.weekly[q.id]), claimed = s.weekly.claimed.includes(q.id), ready = weeklyReady(s, q.id);
          return `<div class="quest ${claimed ? 'claimed' : ''}"><div class="grow"><span>${q.name}</span><div class="bar"><i style="width:${(p / q.target) * 100}%"></i></div><small class="muted">${p}/${q.target}</small></div>
            <button class="chunky ${ready ? 'primary' : ''}" data-act="week" data-id="${q.id}" ${ready ? '' : 'disabled'}>${claimed ? IC.check : prize(q.candy, q.frags)}</button></div>`;
        }).join('')}
      </div>
      <div class="row between secHead"><b>Challenge milestones</b><small class="muted">Best: wave ${s.bestWave}</small></div>
      <div class="track">
        ${META.milestones.map((m) => {
          const claimed = s.milestones.includes(m.wave), ready = milestoneReady(s, m.wave), hit = s.bestWave >= m.wave;
          return `<div class="stop ${hit ? 'hit' : ''}"><span class="node">${claimed ? IC.check : hit ? IC.gift : IC.lock}</span><span class="grow"><b>Wave ${m.wave}</b>${hit ? '' : `<div class="bar"><i style="width:${Math.min(100, (s.bestWave / m.wave) * 100)}%"></i></div>`}</span>
            <button class="chunky ${ready ? 'primary' : ''}" data-act="mile" data-id="${m.wave}" ${ready ? '' : 'disabled'}>${claimed ? 'Claimed' : prize(m.candy, m.frags)}</button></div>`;
        }).join('')}
      </div>`;
  }

  // ---------- render ----------
  function paintEnergy() {
    const e = tickEnergy(s, d.now());
    $('mEnergy').innerHTML = `${e}<small>/${META.energy.max}</small>`;
    $('energyBtn').classList.toggle('low', e < META.energy.cost);
    $('energyBtn').classList.toggle('over', e > META.energy.max);
  }
  const mmss = (ms: number) => { const t = Math.ceil(ms / 1000); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  function energyNote(): string {
    const E = META.energy, next = energyNextIn(s, d.now());
    return `Each game costs ${E.cost} energy, win or lose. +1 every ${E.regenMin} min, up to ${E.max}.` + (next ? ` Next in ${mmss(next)}.` : '');
  }
  function render() {
    setSkins(s.skins);
    $('mCandy').textContent = s.candy >= 100000 ? Math.floor(s.candy / 1000) + 'k' : s.candy >= 10000 ? (Math.floor(s.candy / 100) / 10) + 'k' : String(s.candy);
    paintEnergy();
    $('mSpecial').textContent = String(s.special);
    const claim = claimableCount(s, d.now());
    $('giftDot').classList.toggle('on', claim > 0);
    if (!(tab === 'chart' && chartView === 'coop')) closeRankLobby(); else if (!rankLobby) openRankLobby();
    const body = $('tabBody');
    // One top bar: the game's name on Home, a Home button and the page name everywhere else.
    const HEAD: Record<Exclude<Tab, 'home'>, [string, string]> = { mochi: ['Mochi', IC.mochi], upgrades: ['Upgrades', IC.up], chart: ['Ranking', IC.trophy], rewards: ['Rewards', IC.gift], stages: ['Stage Map', IC.land], shop: ['Shop', IC.gem] };
    $('brand').innerHTML = tab === 'home'
      ? `<div class="logoWrap"><i class="logoMochi" id="logoMochi"></i><div><b class="logo">Mochi</b><em class="logoSub">Guardians</em></div></div><small class="streak">${s.streak.count > 1 ? `${s.streak.count}-day streak` : 'Defend the Snack Jars'}</small>`
      : `<button class="backBtn" data-tab="home" aria-label="Back">${IC.back}</button><b class="pageName">${HEAD[tab][1]} ${HEAD[tab][0]}</b>`;
    $('menu').dataset.tab = tab;
    body.innerHTML = tab === 'home' ? home() : tab === 'mochi' ? mochi() : tab === 'upgrades' ? upgrades() : tab === 'chart' ? chart() : tab === 'stages' ? stages() : tab === 'shop' ? shop() : rewards();
    body.dataset.tab = tab;
    if (tab === 'stages') document.getElementById('world-' + stageInfo(curStage()).world)?.scrollIntoView({ block: 'center' });
    paint();
  }
  function paint() {
    paintPortraits($('tabBody'), clock);
    if ($('sheet').classList.contains('show')) paintPortraits($('sheetBox'), clock);
    const crew = document.getElementById('crew') as HTMLCanvasElement | null;
    const head = crew ? paintVillage(crew, clock, s.loadout, hopAt, { theme: stageInfo(curStage()).theme, bottom: (document.querySelector('.journey') as HTMLElement | null)?.offsetTop ?? crew.clientHeight }, star) : null;
    const bub = document.getElementById('bubble');
    // The bubble rides above the mochi out in the middle.
    if (bub && head && crew) { bub.style.left = crew.offsetLeft + head.x + 'px'; bub.style.top = crew.offsetTop + head.y - 34 + 'px'; bub.style.translate = '-30% 0'; }
    if (bub && bub.classList.contains('on') && clock > bubbleUntil) bub.classList.remove('on');
  }

  function showReward(title: string, r: Reward) {
    $('rewardBox').innerHTML = `<div class="burst"></div><h3>${title}</h3><div class="loot">${rewardHtml(r)}</div><button class="primary" style="width:100%;margin-top:12px" data-close>Nice!</button>`;
    $('reward').classList.add('show');
    paintPortraits($('rewardBox'), clock);
  }
  function got(title: string, r: Reward | null) {
    if (!r) return;
    d.save(); render(); showReward(title, r);
  }

  const isStage = () => sheetMode === 'solo' && !sheetCoop;
  /** Energy for the Start button: a Double Sugar start costs more. */
  /** Double Sugar can be paid two ways: more energy, or (while today's video is left) a video plus the normal energy. */
  const doubleVideo = () => isStage() && sheetDouble && adsAvailable() && adsLeft(s, 'sugar', d.now()) > 0;
  /** True once the Double Sugar video has been watched and not yet used: the next Double Sugar start costs the normal energy. */
  let sugarReady = false;
  const startCost = () => (isStage() && sheetDouble && !(sugarReady && doubleVideo()) ? META.energy.doubleCost : META.energy.cost);
  function openSheet(mode: Mode, coop: boolean, stage = sheetStage) {
    if (coop) mode = 'solo'; // co-op is the 10-wave level only, no Challenge
    sheetMode = mode; sheetCoop = coop; sheetStage = stage; sheetDouble = false;
    if (coop) sheetOnline = true; // co-op is online only: quick match or a private room
    if (coop && sheetOnline) openLobby(); else closeLobby();
    sheetTier = coop ? coopTier : mode === 'challenge' ? chalTier : stageOpen(s, stage, s.tier) ? s.tier : 'easy';
    const list = coop ? COOP_MAPS : CHALLENGE_MAPS;
    if (isStage()) sheetMap = stageInfo(stage).map;
    else if (!list.includes(sheetMap)) sheetMap = list[0];
    mapPage = Math.floor(Math.max(0, list.indexOf(sheetMap)) / MAP_PAGE);
    renderSheet();
    $('sheet').classList.add('show');
  }
  /** One short warning if the team has a hole. */
  function teamWarn(): string {
    const can = (air: boolean) => s.loadout.some((k) => { const tg = TOWERS[k].tg; return tg === 'both' || tg === (air ? 'air' : 'ground'); });
    const msg = !s.loadout.length ? 'Pick at least one guardian.' : !can(true) ? 'No one on this team can hit Air.' : !can(false) ? 'No one on this team can hit Land.' : '';
    return msg ? `<p class="warn">${msg}</p>` : '';
  }

  const waveRows = (waves: WavePreview[]) => waves.map((w) => `<div class="waveRow"><b>${w.n}</b>${waveChips(w)}${w.label ? `<span class="tag ${w.label === 'boss' ? 'red' : ''}">${w.label}</span>` : ''}</div>`).join('');

  // ---------- online lobby ----------
  const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const rankTag = (stars: number) => { const k = rankOf(stars); return `<span class="rk rk-${k.name.toLowerCase()}">${k.name}</span>`; };
  /** Saved line-ups: tap one to use it. Shown on the Mochi page and above every Start button. */
  const teamSets = () => `<div class="seg sets">${s.teams.map((_, i) => `<button class="${i === s.team ? 'on' : ''}" data-teamset="${i}">Set ${i + 1}</button>`).join('')}</div>`;
  const roomCfg = (): RoomCfg => isStage() ? { mode: 'solo', map: sheetMap, tier: sheetTier, noWait: false, stage: sheetStage } : { mode: sheetMode, map: sheetMap, tier: sheetCoop ? sheetTier : 'easy', noWait: false };
  const cfgText = (c: RoomCfg) => c.stage ? `Needs help: Stage ${c.stage} · ${stageInfo(c.stage).theme.name}${c.tier === 'easy' ? '' : ' · ' + TIER_NAME[c.tier]}` : `${c.mode === 'challenge' ? '200-Wave Challenge' : 'Level 1'} · ${MAPS[c.map]?.name ?? '?'}`;
  function closeLobby() { const l = lobby; lobby = null; l?.close(); }
  function openLobby() {
    closeLobby();
    if (!s.name) { rollName(s, d.rng); d.save(); }
    const l = new Lobby(NET.url, { name: s.name, stars: totalStars(s), profile: metaBonus(s) }, s.blocked ?? []);
    lobby = l;
    l.onRenamed = (name) => { s.name = name; d.save(); flash(`Other players reported your name, so it is now ${name}. You can change it on your profile.`); };
    l.onUpdate = () => { if (lobby === l && netSheet() && $('sheet').classList.contains('show')) renderSheet(); };
    l.onError = (m) => flash(m);
    l.onStart = (info) => {
      if (lobby !== l) return;
      // The player whose stage it is pays more for the help; the helper pays the normal cost.
      if (!spendEnergy(s, d.now(), info.cfg.stage && info.me === 0 ? META.energy.helpCost : META.energy.cost)) { closeLobby(); flash(`Not enough energy. ${energyNote()}`); renderSheet(); return; }
      d.save();
      lobby = null; // the run owns the connection now
      $('sheet').classList.remove('show');
      d.onOnline(info);
    };
  }
  function onlineBlock(): string {
    const L = lobby, me = '';
    if (!L || L.state === 'connecting') return me + '<p class="muted center">Connecting…</p>';
    if (L.state === 'offline') return me + `<p class="foot eLow">Cannot reach the room server.</p><button class="chunky wide" data-act="retry">Try again</button>`;
    if (L.waiting !== null && L.code) return me + `<div class="waitBox codeBox"><small class="muted">Your room code</small><div class="roomCode">${L.code.split('').map((c) => `<i>${c}</i>`).join('')}</div><small class="muted">Send it to a friend. They tap Co-op, then Join with code.</small><div class="row two"><button class="primary" data-act="shareCode">Share code</button><button class="chunky" data-act="cancelRoom">Cancel</button></div><p class="waitLine"><i class="spin"></i>Waiting for your friend…</p><small class="muted">No energy used until your friend joins.</small></div>`;
    if (L.waiting !== null) return me + `<div class="waitBox"><i class="spin"></i><b>Waiting for a partner…</b><small class="muted">No energy used until someone joins · ${cfgText(roomCfg())}${starMin ? ` · partners need ${starMin}★ or more` : ''}</small><button class="chunky" data-act="cancelRoom">Cancel</button></div>`;
    return `
      <div class="coopWays">
        <button class="primary xl" data-act="quick">${IC.bolt}<span class="grow"><b>Quick match</b><small>Play with anyone online</small></span></button>
        <button class="chunky xl" data-act="privateRoom"><span class="grow"><b>Private room</b><small>Get a code, invite a friend</small></span></button>
      </div>
      <p class="eNote">Uses ${IC.bolt}${META.energy.cost} when the game starts · cancel is free</p>
      <div class="joinCode"><input id="codeIn" value="${codeDraft}" maxlength="4" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="CODE" aria-label="Room code"><button class="chunky" data-act="joinCode">Join with code</button></div>
      <div class="row between lineHead"><small class="muted">Quick match with players who have at least</small></div>
      <div class="seg starSeg">${NET.starFilters.map((n) => `<button class="${n === starMin ? 'on' : ''}" data-starmin="${n}">${n ? n + '★' : 'Anyone'}</button>`).join('')}</div>`;
  }

  /** A little mochi face for a player on the rankings, its colour picked from the name. */
  const blob = (name: string) => { let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `<i class="rkBlob" style="--h:${h % 360}"><i></i></i>`; };
  function rankingsBox(L: Lobby): string {
    const B = L.boards, key = `${rankMap}|${rankTier}`, unit = rankMap === 'all' ? 'pts' : 'waves';
    const rows = !B ? null : rankMap === 'all' ? B.overall : B.maps[key] ?? [];
    const me = !B ? null : rankMap === 'all' ? B.me?.overall ?? null : B.me?.maps[key] ?? null;
    // Other players' names get a Report button (two taps); a name this player reported shows as "Hidden player".
    const row = (r: { pos: number; name: string; score: number }, you = false) => {
      const other = !you && r.name !== s.name, hid = other && isBlocked(s, r.name);
      return `<div class="rkRow ${you ? 'you' : r.name === s.name ? 'me' : ''} ${r.pos <= 3 ? 'top' + r.pos : ''}">
      <b class="rkPos">${r.pos <= 3 ? `<i class="crown"></i>` : ''}${r.pos}</b>${blob(hid ? '?' : r.name)}
      <span class="grow"><b class="rkName ${hid ? 'muted' : ''}">${hid ? 'Hidden player' : esc(r.name)}</b>${you ? '<small class="youTag">You</small>' : ''}</span>
      ${other && !hid ? `<button class="rkReport ${reportArm === r.name ? 'armed' : ''}" data-report="${esc(r.name)}" aria-label="Report ${esc(r.name)}">${reportArm === r.name ? 'Report?' : '⚑'}</button>` : ''}
      <span class="rkScore"><b>${r.score}</b><small>${unit}</small></span></div>`;
    };
    const mine = !B ? '' : me ? row(me, true)
      : `<div class="rkRow you empty"><b class="rkPos">–</b>${blob(s.name)}<span class="grow"><b class="rkName">${esc(s.name)}</b><small class="youTag">You</small></span><small class="muted">${rankMap === 'all' ? 'Play co-op to join!' : 'No score here yet'}</small></div>`;
    const list = rows === null ? '<p class="muted center">Loading…</p>'
      : !rows.length ? '<p class="muted center">No scores yet. Be the first!</p>'
      : `<div class="rkList">${rows.map((r) => row(r)).join('')}</div>`;
    const w = B?.weight;
    return `<div class="rankBox cute">
      <div class="row between"><b class="rkTitle">${IC.trophy} Co-op rankings</b></div>
      <div class="seg rkMaps"><button class="${rankMap === 'all' ? 'on' : ''}" data-rkmap="all">Overall</button>${COOP_MAPS.map((k) => `<button class="${rankMap === k ? 'on' : ''}" data-rkmap="${k}">${MAPS[k].name}</button>`).join('')}</div>
      ${rankMap === 'all' ? '' : `<div class="seg tiers">${TIERS.map((t) => `<button class="t-${t} ${t === rankTier ? 'on' : ''}" data-rktier="${t}">${TIER_NAME[t]}</button>`).join('')}</div>`}
      ${mine}
      <div class="rkDivider"><span>Top players</span></div>
      ${list}
      <small class="muted center">${rankMap === 'all' ? `Points = best waves on each map${w ? ` × ${TIERS.map((t) => `${TIER_NAME[t]} ${w[t]}`).join(' · ')}` : ''}` : 'Waves cleared. Play a harder level and your name moves up to it.'}</small>
    </div>`;
  }

  /** Map choice: up to MAP_PAGE maps at a time, with arrows to see the rest. */
  const MAP_PAGE = 4;
  let mapPage = 0;
  function mapPicker(): string {
    const list = sheetCoop ? COOP_MAPS : CHALLENGE_MAPS, pages = Math.ceil(list.length / MAP_PAGE);
    mapPage = Math.min(Math.max(0, mapPage), pages - 1);
    const shown = list.slice(mapPage * MAP_PAGE, mapPage * MAP_PAGE + MAP_PAGE);
    const btn = (k: MapId) => `<button class="mapBtn ${k === sheetMap ? 'on' : ''}" data-map="${k}"><canvas class="mini" data-mini="${k}" style="width:54px;height:78px"></canvas><b>${MAPS[k].name}</b>${sheetCoop ? '<small>2 lanes</small>' : ''}</button>`;
    const arrow = (dir: -1 | 1) => pages > 1 ? `<button class="mapArrow" data-act="mapPage" data-dir="${dir}" ${(dir < 0 ? mapPage === 0 : mapPage === pages - 1) ? 'disabled' : ''} aria-label="${dir < 0 ? 'Previous maps' : 'More maps'}">${dir < 0 ? '‹' : '›'}</button>` : '';
    return `<div class="mapPick">${arrow(-1)}<div class="maps" style="grid-template-columns:repeat(${MAP_PAGE},minmax(0,1fr))">${shown.map(btn).join('')}</div>${arrow(1)}</div>`;
  }
  function renderSheet() {
    const keep = $('sheetBox').scrollTop;
    const lanes = MAPS[sheetMap].lanes.length;
    const count = sheetMode === 'challenge' ? 6 : RULES.wavesPerLevel;
    const waves = Array.from({ length: count }, (_, i) => wavePreview(sheetMode === 'challenge' ? challengeWave(i + 1, sheetCoop ? 'easy' : sheetTier) : isStage() ? stageWave(sheetStage, i + 1) : soloWave(i + 1), i + 1, lanes));
    $('sheetBox').innerHTML = `
      <div class="row sheetHead"><button class="backBtn" data-close aria-label="Back">${IC.back}</button><h3>${sheetCoop ? 'Co-op' : sheetMode === 'challenge' ? '200-Wave Challenge' : `Stage ${sheetStage} · ${stageInfo(sheetStage).theme.name}`}</h3>${isStage() && stageStars(s, sheetStage, sheetTier) !== undefined ? `<span class="bestStars">${'★'.repeat(stageStars(s, sheetStage, sheetTier)!)}</span>` : ''}</div>
      ${sheetMode === 'challenge' && !sheetCoop ? `<div class="seg tiers big">${TIERS.map((t) => `<button class="t-${t} ${t === sheetTier ? 'on' : ''}" data-stier="${t}">${TIER_NAME[t]}</button>`).join('')}</div>` : ''}
      ${sheetCoop ? `<div class="seg tiers big">${TIERS.map((t) => `<button class="t-${t} ${t === sheetTier ? 'on' : ''}" data-stier="${t}">${TIER_NAME[t]}</button>`).join('')}</div>` : ''}
      ${isStage() ? `<div class="stageTop"><canvas class="mini" data-mini="${sheetMap}" style="width:32px;height:46px"></canvas><div class="grow">${tierSeg('data-stier', sheetTier)}</div></div>` : `<small class="muted">Pick a map</small>
      ${mapPicker()}`}
      <div class="teamRow">${teamSets()}<button class="editTeam" data-act="editTeam" aria-label="Edit team">${IC.pen}</button></div>
      <div class="lineFaces">${s.loadout.map((k) => `<span style="--e:${EL_COLOR[TOWERS[k].el]}">${portraitHtml(k, 38)}</span>`).join('')}${Array.from({ length: RULES.loadoutSize - s.loadout.length }, () => '<span class="empty">+</span>').join('')}</div>
      ${teamWarn()}
      ${sheetCoop && !sheetOnline ? `<p class="earnLine">${IC.candy} Co-op runs earn Star Candy and fragments just like playing alone${sheetMode === 'challenge' ? ', and go on the ranking' : ''}.</p>` : ''}
      ${sheetMode === 'challenge' || sheetCoop ? '' : `<details class="allWaves"><summary>${sheetCoop ? 'First 10 waves' : 'All 10 waves'}</summary><div class="waveList">${waveRows(waves)}</div></details>`}
      ${isStage() ? `<div class="seg where"><button class="${sheetDouble ? '' : 'on'}" data-double="0">Normal</button><button class="${sheetDouble ? 'on' : ''}" data-double="1">Double Sugar ×${META.energy.doubleMul}</button></div>` : ''}
      ${doubleVideo() ? (sugarReady ? `<p class="vidDone">Video watched: start for ${IC.bolt}${META.energy.cost}</p>` : `<button class="chunky wide vidBar" data-act="sugarVideo">${IC.play} Watch a video: start for ${IC.bolt}${META.energy.cost}</button>`) : ''}
      ${netSheet() ? onlineBlock() : `<div class="startRow"><button class="primary xl" data-act="start" ${s.loadout.length ? '' : 'disabled'}>Start <span class="eCost">${IC.bolt}${startCost()}</span></button>${isStage() && sheetDouble ? '': isStage() && !sheetDouble && skipCost(s, sheetStage, sheetTier) !== null ? `<button class="chunky skipBtn" data-act="skip" data-stage="${sheetStage}" data-tier="${sheetTier}" aria-label="Skip with diamonds"><b>Skip</b><small>★ ${IC.gem}${skipCost(s, sheetStage, sheetTier)}</small></button>` : ''}</div>`}
      ${tickEnergy(s, d.now()) < startCost() ? `<p class="foot eLow">Not enough energy. ${energyNote()}</p>` : ''}`;
    $('sheetBox').querySelectorAll<HTMLCanvasElement>('canvas.mini').forEach((cv) => paintMiniMap(cv, cv.dataset.mini as MapId));
    paintPortraits($('sheetBox'), clock);
    $('sheetBox').scrollTop = keep;
  }

  // ---------- input ----------
  $('tabs').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-tab]');
    if (!b) return;
    tab = b.dataset.tab as Tab;
    $('tabBody').scrollTop = 0;
    render();
  });
  $('giftBtn').addEventListener('click', () => { tab = 'rewards'; render(); });
  $('specialBtn').addEventListener('click', () => { tab = 'shop'; render(); });
  $('energyBtn').addEventListener('click', () => { tab = 'shop'; render(); });
  $('energyIc').innerHTML = IC.bolt;
  setInterval(() => { if ($('menu').classList.contains('show') || $('menu').offsetParent) paintEnergy(); }, 15000);
  $('brand').addEventListener('click', (ev) => {
    const t = ev.target as HTMLElement;
    if (t.closest('button[data-tab]')) { tab = 'home'; render(); return; }
    const logo = t.closest('.logoWrap')?.querySelector<HTMLElement>('.logoMochi');
    if (!logo) return;
    // Tap the logo mochi: it jumps and laughs, and the whole team jumps with it.
    logo.classList.remove('laugh'); void logo.offsetWidth; logo.classList.add('laugh');
    hopAt = clock; bubbleUntil = clock + 1.4;
    const bub = document.getElementById('bubble');
    if (bub) { bub.textContent = LAUGHS[Math.floor(Math.random() * LAUGHS.length)]; bub.style.left = '8%'; bub.style.top = ''; bub.style.translate = ''; star = undefined; bub.classList.add('on'); }
  });
  $('tabBody').addEventListener('click', (ev) => {
    const nav = (ev.target as HTMLElement).closest<HTMLElement>('button[data-tab]');
    if (nav) { tab = nav.dataset.tab as Tab; $('tabBody').scrollTop = 0; render(); return; }
    const tb = (ev.target as HTMLElement).closest<HTMLButtonElement>('[data-tier]');
    if (tb) { if (!tb.disabled) { s.tier = tb.dataset.tier as Tier; d.save(); render(); } return; }
    const tt = ev.target as HTMLElement;
    const keepY = () => { const y = $('tabBody').scrollTop; render(); $('tabBody').scrollTop = y; };
    const rkm = tt.closest<HTMLElement>('[data-rkmap]');
    if (rkm) { rankMap = rkm.dataset.rkmap as MapId | 'all'; keepY(); return; }
    const rkt = tt.closest<HTMLElement>('[data-rktier]');
    if (rkt) { rankTier = rkt.dataset.rktier as Tier; keepY(); return; }
    const rep = tt.closest<HTMLElement>('[data-report]');
    if (rep) {
      // Two taps: the first asks, the second reports and hides the name for this player.
      const name = rep.dataset.report!;
      if (reportArm !== name) { reportArm = name; keepY(); window.setTimeout(() => { if (reportArm === name) { reportArm = null; if (tab === 'chart') keepY(); } }, 5000); return; }
      reportArm = null;
      rankLobby?.report(name); blockName(s, name); d.save();
      flash('Thanks. We got your report, and you will not see or meet this player again.');
      keepY(); return;
    }
    const set = (ev.target as HTMLElement).closest<HTMLElement>('[data-teamset]');
    if (set) { useTeam(s, +set.dataset.teamset!); if (!s.loadout.includes(selChar) && s.loadout.length) selChar = s.loadout[0]; d.save(); render(); return; }
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('[data-act]');
    if (!b || b.disabled) return;
    const act = b.dataset.act, now = d.now();
    if (act === 'play') openSheet(b.dataset.mode as Mode, !!b.dataset.coop);
    else if (act === 'stage') openSheet('solo', false, +b.dataset.n!); else if (act === 'hop') {
      // Tap the village: a random mochi from the line-up runs out to the open middle, jumps and cheers.
      if (!s.loadout.length) return;
      let i = Math.floor(Math.random() * s.loadout.length);
      if (star && s.loadout.length > 1 && i === star.i) i = (i + 1) % s.loadout.length; // a different one each tap
      star = { i, at: clock }; bubbleUntil = clock + STAR_TIME - 0.3;
      const bub = $('bubble');
      bub.textContent = LINES[Math.floor(Math.random() * LINES.length)];
      bub.classList.add('on');
    }
    else if (act === 'pickChar') { selChar = b.dataset.id as TowerId; const y = $('tabBody').scrollTop; render(); $('tabBody').scrollTop = y; document.getElementById('charDetail')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (act === 'addHint') { document.getElementById('allMochi')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); flash('Tap + on a mochi to add it.'); }
    else if (act === 'team') {
      if (toggleLoadout(s, b.dataset.id as TowerId)) { d.save(); render(); }
      else flash('Team is full. Tap − on one first.');
    }
    else if (act === 'spRank') { const id = b.dataset.id as TowerId; if (specialRank(s, id)) { d.save(); render(); flash(`${TOWERS[id].name} is level ${s.ranks[id]}!`); } }
    else if (act === 'goChar') { selChar = b.dataset.id as TowerId; tab = 'mochi'; $('tabBody').scrollTop = 0; render(); }
    else if (act === 'spMochi') { const id = b.dataset.id as TowerId; if (buyMochi(s, id)) { d.save(); selChar = id; render(); flash(`${TOWERS[id].name} joined! Add them to your team.`); } }
    else if (act === 'adEnergy') {
      b.disabled = true; b.textContent = 'Loading…';
      playRewarded().then((ok) => {
        if (ok && useAd(s, 'energy', d.now())) { addEnergy(s, META.energy.video, d.now()); d.save(); flash(`+${META.energy.video} energy`); }
        render();
      }).catch((e) => { flash(String(e?.message ?? e)); render(); });
    }
    else if (act === 'spEnergy') { if (buyEnergy(s, now)) { d.save(); render(); flash(`+${META.energy.tokenGain} energy`); } }
    else if (act === 'spChest') got('Extra Daily Surprise!', specialChest(s, d.rng));
    else if (act === 'skin') { const id = b.dataset.id as TowerId, y = $('tabBody').scrollTop; if (setSkin(s, id, +b.dataset.look!)) { d.save(); render(); $('tabBody').scrollTop = y; } }
    else if (act === 'buyLook') { const id = b.dataset.id as TowerId, y = $('tabBody').scrollTop, l = META.special.looks.find((x) => x.id === +b.dataset.look!); if (l && buyLook(s, id, l.id)) { d.save(); render(); $('tabBody').scrollTop = y; flash(`${TOWERS[id].name} now wears ${l.name}!`); } }
    else if (act === 'spFragOne') { const id = b.dataset.id as TowerId, y = $('tabBody').scrollTop; if (specialFragsFor(s, id)) { d.save(); render(); $('tabBody').scrollTop = y; flash(`+${META.special.fragOne} ${TOWERS[id].name} fragments`); } }
    else if (act === 'chartPage') { chartPage += +b.dataset.dir!; const y = $('tabBody').scrollTop; render(); $('tabBody').scrollTop = y; }
    else if (act === 'chartView') { chartView = b.dataset.v as 'mine' | 'coop'; if (chartView === 'coop' && !rankLobby) openRankLobby(); render(); }
    else if (act === 'rankRetry') { openRankLobby(); render(); }
    else if (act === 'chartMap') { chartMap = b.dataset.id as MapId; const y = $('tabBody').scrollTop; render(); $('tabBody').scrollTop = y; }
    else if (act === 'spFrags') got('Team fragments', specialFrags(s));
    else if (act === 'chest') {
      if (chestReady(s, now)) got('Daily Surprise!', openChest(s, now, d.rng));
      else { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
    } else if (act === 'star') { if (upgradeChar(s, b.dataset.id as TowerId)) { d.save(); render(); const st = s.stars[b.dataset.id as TowerId]; flash(`${TOWERS[b.dataset.id as TowerId].name} evolved to ${st}★${st >= 2 ? `: ${META.looks[evolveLook(st)]} look unlocked` : ''}!`); } }
    else if (act === 'rank') { const id = b.dataset.id as TowerId, y = $('tabBody').scrollTop; if (buyRank(s, id)) { d.save(); render(); $('tabBody').scrollTop = y; flash(`${TOWERS[id].name} is level ${s.ranks[id]}!`); } }
    else if (act === 'cal') got('Login gift', claimCalendar(s, now, d.rng));
    else if (act === 'adFree') { if (claimAdFree(s, now)) { d.save(); render(); flash('No ads for the rest of today.'); } }
    else if (act === 'week') got('Weekly quest complete', claimWeekly(s, b.dataset.id as 'coop' | 'solo', d.rng));
    else if (act === 'quest') got('Quest complete', claimQuest(s, b.dataset.id as 'waves' | 'kills' | 'reach', d.rng));
    else if (act === 'mile') got('Milestone reached', claimMilestone(s, +b.dataset.id!, d.rng));
    else if (act === 'claimAll') { const r = claimAll(s, now, d.rng); if (r.candy || Object.keys(r.frags).length) got('All claimed', r); }
  });
  /** Close the sheet and start the run it describes. Energy is already paid. */
  const go = (double: boolean, watched = false) => {
    d.save(); $('sheet').classList.remove('show');
    d.onPlay(sheetMode, sheetMap, sheetCoop, isStage() ? sheetStage : 1, isStage() || (sheetMode === 'challenge' && !sheetCoop) ? sheetTier : 'easy', double, watched);
  };
  $('sheet').addEventListener('click', (ev) => {
    const t = ev.target as HTMLElement;
    if (t.id === 'sheet' || t.closest('[data-close]')) { closeLobby(); $('sheet').classList.remove('show'); return; }
    const wh = t.closest<HTMLElement>('[data-where]');
    if (wh) { sheetOnline = wh.dataset.where === 'online'; if (sheetOnline) openLobby(); else closeLobby(); renderSheet(); return; }
    const ts = t.closest<HTMLElement>('[data-teamset]');
    if (ts) { if (lobby?.waiting) { flash('Cancel the room before changing your team.'); return; } useTeam(s, +ts.dataset.teamset!); d.save(); renderSheet(); return; }
    const db = t.closest<HTMLElement>('[data-double]');
    if (db) { sheetDouble = db.dataset.double === '1'; renderSheet(); return; }
    const sm0 = t.closest<HTMLElement>('[data-starmin]');
    if (sm0) { starMin = +sm0.dataset.starmin!; renderSheet(); return; }
    if (t.closest('[data-act="shareCode"]') && lobby?.code) {
      const text = `Play Mochi Guardians co-op with me! Room code: ${lobby.code}`;
      if (navigator.share) navigator.share({ text }).catch(() => {});
      else navigator.clipboard?.writeText(text).then(() => flash('Code copied'), () => {});
      return;
    }
    const oa = t.closest<HTMLButtonElement>('[data-act="quick"],[data-act="createRoom"],[data-act="privateRoom"],[data-act="joinCode"],[data-join]');
    if (oa && lobby) {
      if (oa.disabled) return;
      if (!s.loadout.length) { flash('Pick a team first.'); return; }
      if (tickEnergy(s, d.now()) < META.energy.cost) { paintEnergy(); flash(`Not enough energy. ${energyNote()}`); return; }
      if (oa.dataset.act === 'joinCode') {
        const code = (document.getElementById('codeIn') as HTMLInputElement | null)?.value.trim().toUpperCase() ?? '';
        if (code.length !== 4) { flash('Type the 4-letter code.'); return; }
        lobby.joinCode(code);
      } else if (oa.dataset.act === 'privateRoom') lobby.createPrivate(roomCfg());
      else if (oa.dataset.join) lobby.join(+oa.dataset.join); else if (oa.dataset.act === 'quick') lobby.quick(roomCfg(), starMin); else lobby.create(roomCfg(), starMin);
      return;
    }
    if (t.closest('[data-act="cancelRoom"]')) { lobby?.cancel(); return; }
    if (t.closest('[data-act="refreshRooms"]')) { lobby?.refresh(); return; }
    if (t.closest('[data-act="retry"]')) { openLobby(); renderSheet(); return; }
    const mp = t.closest<HTMLButtonElement>('[data-act="mapPage"]');
    if (mp) { if (!mp.disabled) { mapPage += +mp.dataset.dir!; renderSheet(); } return; }
    const m = t.closest<HTMLElement>('[data-map]');
    if (m) { sheetMap = m.dataset.map as MapId; lobby?.cancel(); renderSheet(); return; }
    const pk = t.closest<HTMLElement>('[data-pick]');
    if (pk) {
      if (toggleLoadout(s, pk.dataset.pick as TowerId)) { d.save(); renderSheet(); }
      else { const c = $('sheetBox').querySelector('.team')!; c.classList.remove('shake'); void (c as HTMLElement).offsetWidth; c.classList.add('shake'); flash('Team is full. Tap one to take it out.'); }
      return;
    }
    const st = t.closest<HTMLButtonElement>('[data-stier]');
    if (st && sheetCoop) { sheetTier = coopTier = st.dataset.stier as Tier; lobby?.cancel(); renderSheet(); return; }
    if (st && sheetMode === 'challenge') { sheetTier = chalTier = st.dataset.stier as Tier; renderSheet(); return; }
    if (st) { if (!st.disabled && stageOpen(s, sheetStage, st.dataset.stier as Tier)) { sheetTier = st.dataset.stier as Tier; lobby?.cancel(); renderSheet(); } else flash(`Clear this stage on ${st.dataset.stier === 'hard' ? 'Easy' : 'Hard'} first.`); return; }
    if (t.closest('[data-act="editTeam"]')) { closeLobby(); $('sheet').classList.remove('show'); tab = 'mochi'; $('tabBody').scrollTop = 0; render(); return; }
    const sk = t.closest<HTMLButtonElement>('[data-act="skip"]');
    if (sk) {
      const tier = sk.dataset.tier as Tier, stage = +sk.dataset.stage!, cost = skipCost(s, stage, tier);
      if (cost === null) return;
      if (s.special < cost) { flash(`Not enough Diamonds: this star costs ${cost}.`); return; }
      if (skipStage(s, stage, tier)) { d.save(); renderSheet(); render(); flash(`Stage ${stage}: ${'★'.repeat(stageStars(s, stage, tier)!)} with diamonds.`); }
      return;
    }
    const sm = t.closest<HTMLElement>('[data-smode]');
    if (sm) { sheetMode = sm.dataset.smode as Mode; lobby?.cancel(); renderSheet(); return; }
    const vidBtn = t.closest<HTMLButtonElement>('[data-act="sugarVideo"]');
    if (vidBtn && !vidBtn.disabled && doubleVideo() && !sugarReady) {
      // The video only lowers the price; the player still taps Start.
      vidBtn.disabled = true; vidBtn.textContent = 'Loading…';
      playRewarded().then((ok) => {
        if (ok) sugarReady = true; else flash('Watch the whole video to start for less.');
        renderSheet();
      }).catch((e) => { flash(String(e?.message ?? e)); renderSheet(); });
      return;
    }
    const startBtn = t.closest<HTMLButtonElement>('[data-act="start"]');
    if (startBtn && s.loadout.length && !startBtn.disabled) {
      const double = isStage() && sheetDouble, byVideo = double && sugarReady && doubleVideo();
      if (!spendEnergy(s, d.now(), startCost())) { paintEnergy(); flash(`Not enough energy. ${energyNote()}`); return; }
      // Today's video is counted when it is used, and that run skips the ad before the game.
      if (byVideo) { useAd(s, 'sugar', d.now()); sugarReady = false; }
      go(double, byVideo);
    }
  });
  // The keyboard must never cover the code field: shrink the sheet to the visible area and keep the field in view.
  const vv = window.visualViewport;
  const fitKb = () => { const box = $('sheetBox'); if (document.activeElement?.id === 'codeIn' && vv) { box.style.maxHeight = `${vv.height - 24}px`; document.getElementById('codeIn')!.scrollIntoView({ block: 'center' }); } else box.style.maxHeight = ''; };
  vv?.addEventListener('resize', fitKb);
  $('sheet').addEventListener('focusin', (ev) => { if ((ev.target as HTMLElement).id === 'codeIn') setTimeout(fitKb, 350); });
  $('sheet').addEventListener('focusout', () => setTimeout(fitKb, 50));
  $('sheet').addEventListener('input', (ev) => { const el = ev.target as HTMLInputElement; if (el.id === 'codeIn') codeDraft = el.value = el.value.toUpperCase().replace(/[^A-Z]/g, ''); });
  $('sheet').addEventListener('keydown', (ev) => { if ((ev.target as HTMLElement).id === 'codeIn' && ev.key === 'Enter') ($('sheetBox').querySelector('[data-act="joinCode"]') as HTMLElement | null)?.click(); });
  $('reward').addEventListener('click', () => $('reward').classList.remove('show'));

  function flash(msg: string) {
    const el = document.createElement('div');
    el.className = 'flash'; el.textContent = msg;
    // Long messages wrap and stay up long enough to read.
    const ms = Math.max(1600, msg.length * 55);
    el.style.animationDuration = `${ms}ms`;
    // On the page itself, not inside the menu, so it shows above the open panel (profile, co-op, rankings).
    document.body.appendChild(el);
    setTimeout(() => el.remove(), ms);
  }

  // ---------- idle animation ----------
  function loop(now: number) {
    if (!visible) return;
    clock += Math.min(0.05, (now - last) / 1000); last = now;
    paint();
    const sec = Math.floor(d.now() / 1000);
    if (sec !== lastSecond) {
      lastSecond = sec;
      const sub = document.getElementById('chestSub');
      if (sub) {
        // Re-render once when the chest becomes ready so the card switches state.
        if (chestReady(s, d.now()) && sub.textContent !== 'Open!') render();
        else if (!chestReady(s, d.now())) sub.textContent = chestLeft();
      }
    }
    raf = requestAnimationFrame(loop);
  }

  $('candyIc').innerHTML = IC.candy;
  $('specialIc').innerHTML = IC.gem;
  $('giftIc').innerHTML = IC.gift;
  $('meIc').innerHTML = IC.gear;

  // ---------- Menu: one screen for profile, wallet, membership, purchases, sound and account ----------
  let nameDraft: string | null = null;
  function renderMe() {
    const keep = $('meBox').scrollTop, mine = totalStars(s), L = getLevels();
    const gc = s.account?.kind === 'gamecenter';
    const face = s.loadout[0] ?? ALL_MOCHI[0];
    const bought = [
      ...s.owned.map((k) => `<span class="buyChip">${portraitHtml(k, 28)}<b>${TOWERS[k].name}</b><small>Special mochi</small></span>`),
      ...Object.entries(s.looksOwned).flatMap(([k, ids]) => (ids ?? []).map((id) => `<span class="buyChip">${portraitHtml(k as TowerId, 28)}<b>${META.special.looks.find((l) => l.id === id)?.name ?? 'Look'}</b><small>${TOWERS[k as TowerId].name} look</small></span>`)),
    ];
    const vol = (id: 'music' | 'sfx', icon: string, label: string) => `<label class="volRow"><span class="volIc">${icon}</span><span class="volName">${label}</span>
      <input type="range" min="0" max="100" step="5" value="${Math.round(L[id] * 100)}" data-vol="${id}" aria-label="${label} volume"><b class="volPct" id="vol-${id}">${L[id] ? Math.round(L[id] * 100) + '%' : 'Off'}</b></label>`;
    $('meBox').innerHTML = `
      <div class="row sheetHead"><button class="backBtn" data-meclose aria-label="Back">${IC.back}</button><h3>Menu</h3></div>
      <div class="meHero">
        <span class="meFace" style="--e:${EL_COLOR[TOWERS[face].el]}">${portraitHtml(face, 64)}</span>
        <div class="grow"><b class="meBig">${esc(s.name || 'Mochi')}</b>
          <div class="meTags">${rankTag(mine)}<span class="st">★ ${mine}</span>${s.pro ? '<span class="proTag">PRO</span>' : ''}</div></div>
      </div>
      <div class="nameEdit"><input id="nameIn" value="${esc(nameDraft ?? s.name)}" maxlength="16" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Your name">
        <button class="chunky" data-act="nameDice" aria-label="Random name">${IC.dice}</button><button class="primary" data-act="nameSave">Save</button></div>
      <small class="muted">Other players see this name in co-op and on the rankings.</small>
      <div class="wallet">
        <div class="wl gem">${IC.gem}<b>${s.special}</b><small>Diamonds</small></div>
        <div class="wl">${IC.candy}<b>${s.candy}</b><small>Star Candy</small></div>
        <div class="wl">${IC.bolt}<b>${tickEnergy(s, d.now())}</b><small>Energy</small></div>
      </div>
      <div class="row between secHead"><b>Sound</b></div>
      <div class="panelCard">${vol('music', IC.music, 'Music')}${vol('sfx', IC.sound, 'Sound')}</div>
      <div class="row between secHead"><b>Membership</b></div>
      <div class="panelCard"><div class="quest"><div class="grow"><span>${s.pro ? 'Mochi Pro is on' : 'No membership'}</span>
        <small class="muted">${s.pro && s.proPlan ? `Until ${new Date(s.proPlan.until).toLocaleDateString()} · ${IC.gem} ${s.proPlan.monthly} on ${new Date(s.proPlan.nextGems).toLocaleDateString()}` : 'Mochi Pro: no ads, 3× speed, diamonds every month.'}</small></div>
        <button class="chunky" data-act="meShop">${s.pro ? 'Details' : 'See Pro'}</button></div></div>
      <div class="row between secHead"><b>Purchases</b><small class="muted">${bought.length}</small></div>
      <div class="panelCard">${bought.length ? `<div class="buyList">${bought.join('')}</div>` : '<p class="muted center">No purchases yet.</p>'}</div>
      <div class="row between secHead"><b>Account</b><small class="muted">${firebaseReady ? 'cloud save on' : 'saved on this phone'}</small></div>
      <div class="panelCard">
        <div class="quest"><div class="grow"><span>${gc ? `Logged in: ${esc(s.account?.gcName ?? 'Game Center')}` : 'Playing as a guest'}</span>
          <small class="muted">${gc ? 'Game Center keeps your progress across phones.' : d.canGameCenter ? 'Log in with Game Center to keep your progress across phones.' : 'Log in is in the iPhone app. Progress stays on this phone.'}</small></div>
          ${gc ? `<button class="chunky ${outArm ? 'danger' : ''}" data-act="logout">${outArm ? 'Yes, log out' : 'Log out'}</button>` : d.canGameCenter ? '<button class="primary" data-act="login">Log in</button>' : ''}</div>
        <div class="quest"><div class="grow"><span>How to play</span><small class="muted">Free guided Stage 1, then the menu tour.</small></div><button class="chunky" data-act="tour">Show again</button></div>
        ${adsAvailable() ? '<div class="quest"><div class="grow"><span>Ad privacy choices</span><small class="muted">Change what video ads may use.</small></div><button class="chunky" data-act="adPrivacy">Open</button></div>' : ''}
        <div class="quest"><div class="grow"><span>Privacy and terms</span><small class="muted">What the game stores and the rules for playing.</small></div><a class="chunky" href="${SITE.privacy}" target="_blank" rel="noopener">Read</a></div>
        <div class="quest"><div class="grow"><span>Delete my data</span><small class="muted">${delArm ? 'This erases all your progress on this phone and online. It cannot be undone.' : 'Erase your progress on this phone and online.'}</small></div><button class="chunky ${delArm ? 'danger' : ''}" data-act="delData">${delArm ? 'Yes, delete everything' : 'Delete'}</button></div>
      </div>`;
    paintPortraits($('meBox'), clock);
    $('meBox').scrollTop = keep;
  }
  let outArm = false;
  function openMe() { nameDraft = null; outArm = false; delArm = false; renderMe(); $('me').classList.add('show'); $('meBox').scrollTop = 0; }
  function closeMe() { $('me').classList.remove('show'); nameDraft = null; render(); }
  $('meBtn').addEventListener('click', openMe);
  $('me').addEventListener('input', (ev) => {
    const el = ev.target as HTMLInputElement;
    if (el.dataset.vol) {
      const v = +el.value / 100;
      setLevels({ [el.dataset.vol]: v });
      $('vol-' + el.dataset.vol).textContent = v ? Math.round(v * 100) + '%' : 'Off';
    } else if (el.id === 'nameIn') nameDraft = el.value;
  });
  const saveName = () => {
    const err = setName(s, nameDraft ?? s.name);
    if (err) { flash(err); return; }
    nameDraft = null; d.save(); (document.activeElement as HTMLElement | null)?.blur(); renderMe(); flash(`Hi, ${s.name}!`);
  };
  $('me').addEventListener('keydown', (ev) => { if ((ev.target as HTMLElement).id === 'nameIn' && ev.key === 'Enter') saveName(); });
  $('me').addEventListener('click', (ev) => {
    const t = ev.target as HTMLElement;
    if (t.id === 'me' || t.closest('[data-meclose]')) { closeMe(); return; }
    const b = t.closest<HTMLButtonElement>('button[data-act]');
    if (!b || b.disabled) return;
    const act = b.dataset.act;
    if (act === 'nameSave') saveName();
    else if (act === 'nameDice') { nameDraft = rollName({ ...s }, d.rng); renderMe(); }
    else if (act === 'meShop') { closeMe(); tab = 'shop'; $('tabBody').scrollTop = 0; render(); }
    else if (act === 'login') { b.disabled = true; b.textContent = 'Logging in…'; d.onGameCenter().then(() => renderMe()); }
    else if (act === 'logout') {
      // Two taps: the first one only asks. Progress stays on this phone; the Game Center copy stays in the cloud.
      if (!outArm) { outArm = true; renderMe(); window.setTimeout(() => { if (outArm) { outArm = false; if ($('me').classList.contains('show')) renderMe(); } }, 6000); }
      else { outArm = false; s.account = { kind: 'guest' }; d.save(); renderMe(); flash('Logged out. Your progress stays on this phone.'); }
    }
    else if (act === 'tour') { closeMe(); d.onTour(); }
    else if (act === 'adPrivacy') {
      adPrivacyChoices().then((shown) => { if (!shown) flash("Nothing to choose here. To change ad tracking, open your phone's Settings, then Privacy."); })
        .catch(() => flash('Could not open the choices. Try again when you are online.'));
    }
    else if (act === 'delData') {
      if (!delArm) { delArm = true; renderMe(); window.setTimeout(() => { if (delArm) { delArm = false; if ($('me').classList.contains('show')) renderMe(); } }, 6000); }
      else { delArm = false; b.disabled = true; b.textContent = 'Deleting…'; d.onDeleteData().then((ok) => { if (!ok) { flash('Could not reach the server, so nothing was deleted. Try again when you are online.'); renderMe(); } }); }
    }
  });
  // The keyboard must never cover the name field: shrink the box to the visible area and keep the field in view.
  const fitMe = () => { const box = $('meBox'); if (document.activeElement?.id === 'nameIn' && vv) { box.style.maxHeight = `${vv.height - 24}px`; document.getElementById('nameIn')!.scrollIntoView({ block: 'center' }); } else box.style.maxHeight = ''; };
  vv?.addEventListener('resize', fitMe);
  $('me').addEventListener('focusin', (ev) => { if ((ev.target as HTMLElement).id === 'nameIn') setTimeout(fitMe, 350); });
  $('me').addEventListener('focusout', () => setTimeout(fitMe, 50));

  return {
    show(toTab?: Tab) {
      if (toTab) tab = toTab;
      $('menu').hidden = false; visible = true; last = performance.now();
      render();
      cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    },
    hide() { visible = false; cancelAnimationFrame(raf); $('menu').hidden = true; },
    showReward,
  };
}
