// Menu: Mochi · Upgrades · Home · Chart · Rewards, plus the pre-run sheet and the reward pop-up.
import type { Rng } from '../core/rng';
import { CHALLENGE } from '../data/challenge';
import { EL_COLOR, GLYPH } from '../data/elements';
import { ENEMIES } from '../data/enemies';
import { COOP_MAPS, MAPS, MAP_ORDER, type MapId } from '../data/maps';
import { META } from '../data/meta';
import { RULES } from '../data/rules';
import { HEROES } from '../data/heroes';
import { LOADOUT, TOWERS, type TowerId } from '../data/towers';
import { challengeWave } from '../guardians/challenge';
import type { Mode } from '../guardians/game';
import { soloWave, wavePreview, type WavePreview } from '../guardians/waves';
import {
  buyRank, calendarReady, charBonus, chestReady, claimAll, claimCalendar, claimMilestone, claimQuest, claimableCount,
  fragNeed, milestoneReady, openChest, questReady, rankCost, toggleLoadout, upgradeChar, type MetaState, type Reward,
} from '../meta/meta';
import { IC } from './icons';
import { paintCrew, paintMiniMap, paintPortraits, portraitHtml } from './portrait';

type Tab = 'mochi' | 'upgrades' | 'home' | 'chart' | 'rewards';

export interface MenuDeps {
  state: MetaState;
  rng: Rng;
  now: () => number;
  save: () => void;
  onPlay: (mode: Mode, map: MapId, coop: boolean) => void;
}

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const pct = (v: number) => Math.round(v * 100) + '%';

/** One wave as chips: element glyph, element name, Air or Land, count. Shared with the in-level strip. */
export function waveChips(pv: WavePreview): string {
  return pv.entries.map((e) => {
    const b = ENEMIES[e.id];
    if (e.cute) return `<span class="chip" style="--c:${b.color}"><i>♥</i><b>${b.name}</b><small>×${e.count}</small></span>`;
    return `<span class="chip" style="--c:${EL_COLOR[e.el]}"><i>${GLYPH[e.el]}</i><b>${e.boss ? 'Boss' : e.el[0].toUpperCase() + e.el.slice(1)}</b>`
      + `<em class="${e.air ? 'air' : 'land'}">${e.air ? IC.air + 'Air' : IC.land + 'Land'}</em><small>×${e.count}</small></span>`;
  }).join('');
}

export function rewardHtml(r: Reward): string {
  const parts: string[] = [];
  if (r.candy) parts.push(`<span class="lootItem">${IC.candy}<b>+${r.candy}</b><small>Star Candy</small></span>`);
  for (const k of Object.keys(r.frags) as TowerId[])
    parts.push(`<span class="lootItem">${IC.frag}<b>+${r.frags[k]}</b><small>${TOWERS[k].name} fragments</small></span>`);
  return parts.join('') || '<span class="muted">No rewards this time.</span>';
}

export function createMenu(d: MenuDeps) {
  const s = d.state;
  let tab: Tab = 'home';
  let sheetMode: Mode = 'challenge', sheetMap: MapId = 'meadow', sheetCoop = false;
  let clock = 0, raf = 0, last = 0, visible = false, lastSecond = -1;


  // ---------- pieces ----------
  function chestLeft(): string {
    const ms = Math.max(0, s.chestAt - d.now()), h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), sec = Math.floor((ms % 60000) / 1000);
    return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m ${String(sec).padStart(2, '0')}s`;
  }
  function nextTier() {
    return META.tiers.find((t) => t.wave > s.bestWave) ?? null;
  }
  function upgradable(): number {
    return LOADOUT.filter((k) => { const n = fragNeed(s, k); return n !== null && s.frags[k] >= n; }).length;
  }

  const LINES = ["Let's go!", 'Snack time!', 'We got this!', 'One more run?', 'Guard the jars!', 'Squish them!'];
  let hopAt = -9, bubbleUntil = 0;

  function railBtn(id: Tab, label: string, icon: string, dot: boolean): string {
    return `<button class="railBtn" data-tab="${id}">${icon}<span>${label}</span>${dot ? '<i class="ndot on"></i>' : ''}</button>`;
  }

  /** Home: the team in the village, menus down both sides, and the last run in the middle. */
  function home(): string {
    const now = d.now(), ready = chestReady(s, now), tier = nextTier(), L = s.last, claim = claimableCount(s, now);
    const soloStars = MAP_ORDER.reduce((a, k) => a + (s.solo[k] ?? 0), 0);
    const goal = tier ? tier.wave : CHALLENGE.waves;
    let title = 'Start here', sub = 'Level 1 on Meadow: 10 waves to learn the ropes.', btn = 'Play', bar = '';
    if (L) {
      title = `${L.coop ? 'Co-op · ' : ''}${L.mode === 'challenge' ? '200-Wave Challenge' : 'Level 1'} · ${MAPS[L.map].name}`;
      btn = 'Continue';
      if (L.mode === 'challenge') {
        sub = `Last run reached wave ${L.wave}. Best: wave ${s.bestWave}.`;
        bar = `<div class="bar"><i style="width:${Math.min(100, (s.bestWave / goal) * 100)}%"></i></div><small class="muted">${tier ? `${tier.name} tier at wave ${tier.wave}` : 'All tiers reached'}</small>`;
      } else sub = L.won ? `Cleared with ${'★'.repeat(L.stars)}. Go for 3 stars, or try the next map.` : `You fell on wave ${L.wave + 1} of ${RULES.wavesPerLevel}. Try again?`;
    }
    return `
      <div class="scene" data-act="hop">
        <i class="cloud c1"></i><i class="cloud c2"></i><i class="cloud c3"></i><i class="hill h1"></i><i class="hill h2"></i>
        <div class="rail left">
          ${railBtn('mochi', 'Mochi', IC.mochi, upgradable() > 0)}
          ${railBtn('upgrades', 'Upgrades', IC.up, (rankCost(s) ?? Infinity) <= s.candy)}
        </div>
        <div class="rail right">
          <button class="railBtn chest ${ready ? 'ready' : ''}" data-act="chest">${IC.chest}<span id="chestSub">${ready ? 'Open!' : chestLeft()}</span>${ready ? '<i class="ndot on"></i>' : ''}</button>
          ${railBtn('rewards', 'Rewards', IC.gift, claim > 0)}
          ${railBtn('chart', 'Chart', IC.trophy, false)}
        </div>
        <div class="bubble" id="bubble"></div>
        <canvas id="crew"></canvas>
        <div class="resume">
          <small class="tag gold">${L ? 'Where you left off' : 'New here?'}</small>
          <b>${title}</b>
          <small>${sub}</small>
          ${bar}
          <button class="primary xl" data-act="resume">${btn}</button>
        </div>
        <div class="modes">
          <button data-act="play" data-mode="challenge"><b>Challenge</b><small>Best wave ${s.bestWave}</small></button>
          <button data-act="play" data-mode="solo"><b>Solo</b><small>★ ${soloStars}/12</small></button>
          <button data-act="play" data-mode="challenge" data-coop="1"><b>Co-op</b><small><span class="pp p1">P1</span>+<span class="pp p2">P2</span></small></button>
        </div>
      </div>`;
  }

  function mochi(): string {
    return `<h2>Your Mochi</h2><p class="muted">Earn fragments from runs, quests and the Daily Surprise. Each star adds +2% power, up to +8%.</p>
      <div class="grid">` + LOADOUT.map((k) => {
      const b = TOWERS[k], need = fragNeed(s, k), have = s.frags[k], stars = s.stars[k] + 1, can = need !== null && have >= need;
      const tg = b.tg === 'both' ? 'Air + Land' : b.tg === 'air' ? 'Air only' : b.tg === 'none' ? 'Economy' : 'Land only';
      return `<div class="card char ${can ? 'canUp' : ''}">
        ${portraitHtml(k, 72)}
        <b>${b.name}</b>
        <small style="color:${EL_COLOR[b.el]}">${GLYPH[b.el]} ${b.el} · ${tg}</small>
        <div class="starRow">${'★'.repeat(stars)}<span>${'★'.repeat(5 - stars)}</span></div>
        <small class="muted">${b.desc}</small>
        ${need === null
          ? `<div class="bar full"><i style="width:100%"></i></div><small class="goldText">Max power +${pct(charBonus(s, k))}</small>`
          : `<div class="bar"><i style="width:${Math.min(100, (have / need) * 100)}%"></i></div>
             <div class="row between"><small>${IC.frag} ${have}/${need}</small><small class="muted">now +${pct(charBonus(s, k))}</small></div>
             <button class="${can ? 'primary' : ''}" data-act="star" data-id="${k}" ${can ? '' : 'disabled'}>${can ? 'Upgrade to ' + (stars + 1) + '★' : 'Need ' + (need - have) + ' more'}</button>`}
      </div>`;
    }).join('') + '</div>';
  }

  function upgrades(): string {
    const cost = rankCost(s), can = cost !== null && s.candy >= cost;
    return `<h2>Upgrades</h2>
      <div class="card">
        <div class="row between"><b>Base damage</b><b class="goldText">+${pct(s.rank * META.rank.dmg)}</b></div>
        <small class="muted">Every guardian hits harder in every mode. +4% per rank, 10 ranks.</small>
        <div class="pips">${Array.from({ length: META.rank.max }, (_, i) => `<i class="${i < s.rank ? 'on' : ''}"></i>`).join('')}</div>
        ${cost === null ? '<button disabled>Max rank</button>'
          : `<button class="${can ? 'primary' : ''}" data-act="rank" ${can ? '' : 'disabled'}>Rank ${s.rank + 1} · ${IC.candy} ${cost}</button>
             ${can ? '' : `<small class="muted">You need ${cost - s.candy} more Star Candy. Play the Challenge or claim rewards.</small>`}`}
      </div>
      <div class="card">
        <b>Power summary</b>
        <small class="muted">Rank bonus × star bonus for each guardian.</small>
        ${LOADOUT.map((k) => `<div class="row between line"><span style="color:${EL_COLOR[TOWERS[k].el]}">${GLYPH[TOWERS[k].el]} ${TOWERS[k].name}</span><b>+${pct((1 + s.rank * META.rank.dmg) * (1 + charBonus(s, k)) - 1)}</b></div>`).join('')}
      </div>`;
  }

  function chart(): string {
    type Row = { wave: number; html: string };
    const rows: Row[] = s.runs.map((r) => ({
      wave: r.wave,
      html: `<b class="wv">Wave ${r.wave}</b><span class="grow"><small>${MAPS[r.map].name} · ${r.day}${r.coop ? ' · Co-op' : ''}</small>
        <span class="used">${r.used.map((k) => `<i style="background:${TOWERS[k].color}" title="${TOWERS[k].name}">${TOWERS[k].name[0]}</i>`).join('')}</span></span>`,
    }));
    let place = 0;
    const list = [
      ...rows.map((r) => ({ ...r, kind: 'run' as const })),
      ...META.tiers.map((t) => ({ wave: t.wave, kind: 'tier' as const, html: `<b class="wv" style="color:${t.color}">Wave ${t.wave}</b><span class="grow"><small>${t.name} target</small></span>${s.bestWave >= t.wave ? `<span class="pill gold">${IC.check}</span>` : ''}` })),
    ].sort((a, b) => b.wave - a.wave || (a.kind === 'tier' ? -1 : 1));
    return `<h2>Chart</h2><p class="muted">Your best Challenge runs on this device, with the build that got there. Target rows are goals, not other players.</p>
      <div class="card stat3"><div><b>${s.bestWave}</b><small>best wave</small></div><div><b>${s.runs.length}</b><small>runs ranked</small></div><div><b>${s.streak.count}</b><small>day streak</small></div></div>
      <div class="card list">` + (rows.length ? '' : '<p class="muted">No runs yet. Play the Challenge to set your first record.</p>')
      + list.map((r) => r.kind === 'run'
        ? `<div class="rank"><span class="n">${++place}</span>${r.html}</div>`
        : `<div class="rank tier"><span class="n">${IC.trophy}</span>${r.html}</div>`).join('') + '</div>';
  }

  function rewards(): string {
    const now = d.now(), n = claimableCount(s, now), calReady = calendarReady(s, now);
    const today = calReady ? s.cal.claimed % META.calendar.length : -1;
    const done = calReady && s.cal.claimed >= META.calendar.length ? 0 : s.cal.claimed;
    return `<div class="row between"><h2>Rewards</h2><button class="${n ? 'primary' : ''}" data-act="claimAll" ${n ? '' : 'disabled'}>Claim all${n ? ' (' + n + ')' : ''}</button></div>
      <div class="card"><b>Login calendar</b><small class="muted">One gift each day you play. Day 7 is the big one.</small>
        <div class="cal">${META.calendar.map((c, i) => `<button class="day ${i < done ? 'done' : ''} ${i === today ? 'today' : ''}" ${i === today ? 'data-act="cal"' : 'disabled'}>
          <small>Day ${i + 1}</small>${c.candy ? IC.candy : IC.frag}<b>${c.candy ?? c.frags}${c.candy && c.frags ? '+' : ''}</b>${i < done ? `<span class="tick">${IC.check}</span>` : ''}</button>`).join('')}</div>
      </div>
      <div class="card"><b>Today's quests</b>
        ${META.quests.map((q) => {
          const p = Math.min(q.target, s.quests[q.id]), claimed = s.quests.claimed.includes(q.id), ready = questReady(s, q.id);
          return `<div class="quest"><div class="grow"><span>${q.name}</span><div class="bar"><i style="width:${(p / q.target) * 100}%"></i></div><small class="muted">${p}/${q.target}</small></div>
            <button class="${ready ? 'primary' : ''}" data-act="quest" data-id="${q.id}" ${ready ? '' : 'disabled'}>${claimed ? IC.check : `${IC.candy} ${q.candy}${q.frags ? ` ${IC.frag} ${q.frags}` : ''}`}</button></div>`;
        }).join('')}
      </div>
      <div class="card"><b>Challenge milestones</b><small class="muted">Your best is wave ${s.bestWave}.</small>
        ${META.milestones.map((m) => {
          const claimed = s.milestones.includes(m.wave), ready = milestoneReady(s, m.wave);
          return `<div class="quest"><div class="grow"><span>Reach wave ${m.wave}</span><div class="bar"><i style="width:${Math.min(100, (s.bestWave / m.wave) * 100)}%"></i></div></div>
            <button class="${ready ? 'primary' : ''}" data-act="mile" data-id="${m.wave}" ${ready ? '' : 'disabled'}>${claimed ? IC.check : `${IC.candy} ${m.candy}${m.frags ? ` ${IC.frag} ${m.frags}` : ''}`}</button></div>`;
        }).join('')}
      </div>`;
  }

  // ---------- render ----------
  function render() {
    $('mCandy').textContent = String(s.candy);
    $('streak').textContent = s.streak.count > 1 ? `${s.streak.count}-day streak` : 'Defend the Snack Jars';
    const claim = claimableCount(s, d.now());
    $('giftDot').classList.toggle('on', claim > 0);
    const body = $('tabBody');
    // Pages open from the side rails on Home and close with the back button.
    const back = `<button class="backBtn" data-tab="home">${IC.back}<span>Home</span></button>`;
    body.innerHTML = tab === 'home' ? home() : back + (tab === 'mochi' ? mochi() : tab === 'upgrades' ? upgrades() : tab === 'chart' ? chart() : rewards());
    body.dataset.tab = tab;
    paint();
  }
  function paint() {
    paintPortraits($('tabBody'), clock);
    if ($('sheet').classList.contains('show')) paintPortraits($('sheetBox'), clock);
    const crew = document.getElementById('crew') as HTMLCanvasElement | null;
    if (crew) paintCrew(crew, clock, s.loadout, hopAt);
    const bub = document.getElementById('bubble');
    if (bub && bub.classList.contains('on') && clock > bubbleUntil) bub.classList.remove('on');
  }

  function showReward(title: string, r: Reward) {
    $('rewardBox').innerHTML = `<div class="burst"></div><h3>${title}</h3><div class="loot">${rewardHtml(r)}</div><button class="primary" style="width:100%;margin-top:12px" data-close>Nice!</button>`;
    $('reward').classList.add('show');
  }
  function got(title: string, r: Reward | null) {
    if (!r) return;
    d.save(); render(); showReward(title, r);
  }

  function openSheet(mode: Mode, coop: boolean) {
    sheetMode = mode; sheetCoop = coop;
    const list = coop ? COOP_MAPS : MAP_ORDER;
    if (!list.includes(sheetMap)) sheetMap = list[0];
    renderSheet();
    $('sheet').classList.add('show');
  }
  /** One short warning if the team has a hole. */
  function teamWarn(): string {
    const can = (air: boolean) => s.loadout.some((k) => { const tg = TOWERS[k].tg; return tg === 'both' || tg === (air ? 'air' : 'ground'); });
    const msg = !s.loadout.length ? 'Pick at least one guardian.' : !can(true) ? 'No one on this team can hit Air.' : !can(false) ? 'No one on this team can hit Land.' : '';
    return msg ? `<p class="warn">${msg}</p>` : '';
  }

  function renderSheet() {
    const lanes = MAPS[sheetMap].lanes.length;
    const count = sheetMode === 'challenge' ? 6 : RULES.wavesPerLevel;
    const waves = Array.from({ length: count }, (_, i) => wavePreview(sheetMode === 'challenge' ? challengeWave(i + 1) : soloWave(i + 1), i + 1, lanes));
    $('sheetBox').innerHTML = `
      <div class="row between"><h3>${sheetCoop ? 'Co-op · ' : ''}${sheetMode === 'challenge' ? '200-Wave Challenge' : sheetCoop ? 'Level 1' : 'Solo · Level 1'}</h3><button class="iconbtn" data-close aria-label="Close">${IC.back}</button></div>
      ${sheetCoop ? `<div class="seg"><button class="${sheetMode === 'challenge' ? 'on' : ''}" data-smode="challenge">Challenge</button><button class="${sheetMode === 'solo' ? 'on' : ''}" data-smode="solo">Level 1</button></div>` : ''}
      <small class="muted">Pick a map</small>
      <div class="maps">${(sheetCoop ? COOP_MAPS : MAP_ORDER).map((k) => `<button class="mapBtn ${k === sheetMap ? 'on' : ''}" data-map="${k}"><canvas class="mini" data-mini="${k}" style="width:54px;height:78px"></canvas><b>${MAPS[k].name}</b><small>${MAPS[k].lanes.length > 1 ? '2 lanes' : '1 lane'}${sheetMode === 'solo' && s.solo[k] ? ' · ' + '★'.repeat(s.solo[k]!) : ''}</small></button>`).join('')}</div>
      <div class="row between"><small class="muted">Your team: tap to swap</small><small class="${s.loadout.length === RULES.loadoutSize ? 'goldText' : 'muted'}">${s.loadout.length}/${RULES.loadoutSize}</small></div>
      <div class="team">${LOADOUT.map((k) => {
        const b = TOWERS[k], on = s.loadout.includes(k);
        const tg = b.tg === 'both' ? 'A+L' : b.tg === 'air' ? 'Air' : b.tg === 'none' ? 'Eco' : 'Land';
        return `<button class="pick ${on ? 'on' : ''}" data-pick="${k}">${portraitHtml(k, 38)}<b>${b.name}</b><small style="color:${EL_COLOR[b.el]}">${GLYPH[b.el]} ${tg}</small></button>`;
      }).join('')}</div>
      ${teamWarn()}
      <div class="heroLine"><b>Hero · ${HEROES.momo.name}</b><small class="muted">Shoots across the whole map. ${HEROES.momo.ability.name}: ${HEROES.momo.ability.desc}.</small></div>
      <small class="muted">${sheetMode === 'challenge' ? 'First waves' : 'All 10 waves'} — plan your counters</small>
      <div class="waveList">${waves.map((w) => `<div class="waveRow"><b>${w.n}</b>${waveChips(w)}${w.label ? `<span class="tag ${w.label === 'boss' ? 'red' : ''}">${w.label}</span>` : ''}</div>`).join('')}</div>
      <button class="primary xl" data-act="start" ${s.loadout.length ? '' : 'disabled'}>Start</button>
      ${sheetCoop ? `<p class="muted coopHelp"><span class="pp p1">P1</span> defends the left lane, <span class="pp p2">P2</span> the right. You build on your own side with your own Sugar and earn from your own lane. The lanes merge in the <span class="pp ps">Shared</span> centre, where guardians cost half each.</p>` : ''}`;
    $('sheetBox').querySelectorAll<HTMLCanvasElement>('canvas.mini').forEach((cv) => paintMiniMap(cv, cv.dataset.mini as MapId));
    paintPortraits($('sheetBox'), clock);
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
  $('tabBody').addEventListener('click', (ev) => {
    const nav = (ev.target as HTMLElement).closest<HTMLElement>('button[data-tab]');
    if (nav) { tab = nav.dataset.tab as Tab; $('tabBody').scrollTop = 0; render(); return; }
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('[data-act]');
    if (!b || b.disabled) return;
    const act = b.dataset.act, now = d.now();
    if (act === 'play') openSheet(b.dataset.mode as Mode, !!b.dataset.coop);
    else if (act === 'resume') {
      const L = s.last;
      if (L) sheetMap = L.map;
      openSheet(L ? L.mode : 'solo', L ? L.coop : false);
    } else if (act === 'hop') {
      // Tap the village: the team hops and one of them cheers.
      hopAt = clock; bubbleUntil = clock + 1.4;
      const bub = $('bubble');
      bub.textContent = LINES[Math.floor(Math.random() * LINES.length)];
      bub.style.left = 22 + Math.random() * 46 + '%';
      bub.classList.add('on');
    }
    else if (act === 'chest') {
      if (chestReady(s, now)) got('Daily Surprise!', openChest(s, now, d.rng));
      else { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
    } else if (act === 'star') { if (upgradeChar(s, b.dataset.id as TowerId)) { d.save(); render(); flash(`${TOWERS[b.dataset.id as TowerId].name} is stronger!`); } }
    else if (act === 'rank') { if (buyRank(s)) { d.save(); render(); flash(`Base damage +${pct(s.rank * META.rank.dmg)}`); } }
    else if (act === 'cal') got('Login gift', claimCalendar(s, now, d.rng));
    else if (act === 'quest') got('Quest complete', claimQuest(s, b.dataset.id as 'waves' | 'kills' | 'reach', d.rng));
    else if (act === 'mile') got('Milestone reached', claimMilestone(s, +b.dataset.id!, d.rng));
    else if (act === 'claimAll') { const r = claimAll(s, now, d.rng); if (r.candy || Object.keys(r.frags).length) got('All claimed', r); }
  });
  $('sheet').addEventListener('click', (ev) => {
    const t = ev.target as HTMLElement;
    if (t.id === 'sheet' || t.closest('[data-close]')) { $('sheet').classList.remove('show'); return; }
    const m = t.closest<HTMLElement>('[data-map]');
    if (m) { sheetMap = m.dataset.map as MapId; renderSheet(); return; }
    const pk = t.closest<HTMLElement>('[data-pick]');
    if (pk) {
      if (toggleLoadout(s, pk.dataset.pick as TowerId)) { d.save(); renderSheet(); }
      else { const c = $('sheetBox').querySelector('.team')!; c.classList.remove('shake'); void (c as HTMLElement).offsetWidth; c.classList.add('shake'); flash('Team is full. Tap one to take it out.'); }
      return;
    }
    const sm = t.closest<HTMLElement>('[data-smode]');
    if (sm) { sheetMode = sm.dataset.smode as Mode; renderSheet(); return; }
    if (t.closest('[data-act="start"]') && s.loadout.length) { $('sheet').classList.remove('show'); d.onPlay(sheetMode, sheetMap, sheetCoop); }
  });
  $('reward').addEventListener('click', () => $('reward').classList.remove('show'));

  function flash(msg: string) {
    const el = document.createElement('div');
    el.className = 'flash'; el.textContent = msg;
    $('menu').appendChild(el);
    setTimeout(() => el.remove(), 1600);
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
  $('giftIc').innerHTML = IC.gift;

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
