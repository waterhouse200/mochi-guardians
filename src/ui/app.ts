// App shell: menu ⇄ level. The level screen is HUD · wave strip · board · loadout row + wave button.
import './styles.css';
import { makeRng } from '../core/rng';
import { EL_COLOR, GLYPH } from '../data/elements';
import { ENEMIES } from '../data/enemies';
import { MAPS, type MapId } from '../data/maps';
import { META } from '../data/meta';
import { RULES } from '../data/rules';
import { HEROES } from '../data/heroes';
import { TOWERS, type TowerId } from '../data/towers';
import { STAGES, stageInfo } from '../data/stages';
import { Game, type MetaBonus, type Mode } from '../guardians/game';
import { draw, fitView, type View } from '../guardians/render';
import { auraOf, branchOf, type BranchKey, type Owner, type TowerInst, targetsOf, towerEl } from '../guardians/towers';
import { wavePreview } from '../guardians/waves';
import { TIER_NAME, type Tier } from '../data/rules';
import { addEnergy, adsLeft, blockName, maxSpeed, metaBonus, postGameAd, preGameAd, recordRun, spendEnergy, startPlay, totalStars, touchDay, useAd, type Reward } from '../meta/meta';
import { SAVE_KEY, loadMeta, saveMeta, saveText } from '../meta/save';
import { ADS, CLOUD, TESTER_ENERGY, firebaseReady } from '../data/cloud';
import { deleteCloud, moreProgress, newer, pullGcSave, pullSave, pushSave, type CloudSave } from '../net/cloud';
import { IC, PERK_IC } from './icons';
import type { Cmd } from '../net/commands';
import { applyCmd } from '../net/commands';
import type { StartInfo } from '../net/lobby';
import { Session } from '../net/session';
import { paintPortraits, portraitHtml } from './portrait';
import { Coach, type CoachStep } from './coach';
import { createMenu, rewardHtml, waveChips } from './menu';
import { adsAvailable, playRewarded, showInterstitial } from '../net/ads';
import { gameCenterAvailable, signInGameCenter } from '../net/account';
import { runTour, showWelcome, type TourStep } from './tour';
import { initAudio, sfxHit, sfxKill, sfxStage } from '../core/audio';
import { playCollect, playDouble } from './collectFx';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export function startApp(): Game {
  const cv = $<HTMLCanvasElement>('c');
  const ctx = cv.getContext('2d')!;
  const meta = loadMeta(localStorage);
  // Owner test builds: one-off energy top-ups for testing stages. Each grant id pays once per phone; add a new id for another.
  if (ADS.testerStages) for (const [id, n] of TESTER_ENERGY) {
    const k = 'mochi-tester-energy-' + id;
    try { if (!localStorage.getItem(k)) { addEnergy(meta, n, Date.now()); saveMeta(localStorage, meta); localStorage.setItem(k, '1'); } } catch { /* storage off */ }
  }
  // Cloud save (Firebase): the phone's copy is written first; the cloud copy follows a few seconds after the last change.
  const SAVED_AT = 'mochi-guardians-saved-at';
  const savedAt = () => { try { return Number(localStorage.getItem(SAVED_AT)) || 0; } catch { return 0; } };
  /** When this phone's save was last written, read before launch touches it: a fresh install is 0, so the cloud copy wins. */
  const savedAtLaunch = savedAt();
  let pushT = 0;
  /** Nothing is written to the cloud until this launch has read what is already there, so an empty new install can never overwrite a real save. */
  let cloudChecked = false;
  function pushNow() {
    if (!cloudChecked) return;
    const a = meta.account;
    pushSave({ save: saveText(meta), at: savedAt() }, { name: meta.name, stars: totalStars(meta), ...(a?.gcName ? { gcName: a.gcName } : {}), ...(a?.gcId ? { gcId: a.gcId } : {}) })
      .catch((e) => console.warn('Cloud save failed', e));
  }
  const save = () => {
    saveMeta(localStorage, meta);
    try { localStorage.setItem(SAVED_AT, String(Date.now())); } catch { /* private mode */ }
    if (firebaseReady) { clearTimeout(pushT); pushT = window.setTimeout(pushNow, CLOUD.pushDelayMs); }
  };
  /** On launch: if the cloud has a newer save (another phone, or a reinstall), use it. */
  async function syncFromCloud() {
    // Two places to look: this phone's own cloud save, and the copy under the Game Center ID (another phone).
    const gcId = meta.account?.gcId;
    let mine: CloudSave | null, gc: CloudSave | null;
    try { [mine, gc] = await Promise.all([pullSave(), gcId ? pullGcSave(gcId) : null]); }
    catch (e) { console.warn('Cloud check failed; saving on this phone only until next launch.', e); return; }
    cloudChecked = true;
    const c = newer(savedAtLaunch, mine && gc ? (gc.at > mine.at ? gc : mine) : mine ?? gc);
    if (!c) { if (firebaseReady) pushNow(); return; }
    adopt(c);
  }
  /** Replace this phone's progress with a save from the cloud. Who is signed in stays as it is on this phone. */
  function adopt(c: CloudSave) {
    const account = meta.account, tourDone = meta.tourDone;
    Object.assign(meta, loadMeta({ getItem: () => c.save, setItem: () => {} }));
    if (account) meta.account = account;
    meta.tourDone = meta.tourDone || tourDone;
    saveMeta(localStorage, meta);
    try { localStorage.setItem(SAVED_AT, String(c.at)); } catch { /* private mode */ }
    if (!playing) menu.show();
    toast('Your save was loaded from the cloud.');
  }
  /** "Delete my data": the cloud save and account first, then this phone's copy. False if the server could not be reached. */
  async function deleteData(): Promise<boolean> {
    clearTimeout(pushT);
    try { await deleteCloud(meta.account?.gcId); } catch (e) { console.warn('Delete failed', e); return false; }
    try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVED_AT); } catch { /* private mode */ }
    location.reload();
    return true;
  }
  initAudio();
  touchDay(meta, Date.now()); save();
  const metaRng = makeRng(Date.now() >>> 0);

  const g = new Game('meadow', Date.now(), { hero: 'momo' });
  let view: View = fitView(360, 520);
  let toastT = 0, bannerT = 0, playing = false, recorded = false;
  /** Revive offer: turned down this run, and videos used for it this run. */
  let reviveNo = false, reviveVideos = 0;
  /** Why an online run stopped early (partner left, phones out of step); empty otherwise. */
  let endNote = '';
  /** The online partner of the run on screen, for the Report link on the results; null offline. */
  let peerReport: { name: string; send: () => void; armed: boolean } | null = null;
  const escHtml = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  /** Online co-op: sends the waves cleared to the rankings once the game ends. */
  let netReport: ((wave: number) => void) | null = null;
  let forgeTip = false; // the "spend Sugar at the Forge" note is shown once a run

  // Online co-op: when set, every action goes through the session so both phones apply it on the same tick.
  let net: Session | null = null;
  const me = (): 0 | 1 => (net ? net.me : 0);
  type Act = Cmd extends infer C ? (C extends Cmd ? Omit<C, 'p'> : never) : never;
  /** Do something to the game: straight away when playing on this phone, through the session when online. */
  function act(c: Act, p: 0 | 1 = me()): void {
    const cmd = { ...c, p } as Cmd;
    if (net) net.act(cmd);
    else { const sel = g.sel; applyCmd(g, cmd); if (cmd.a === 'build' || cmd.a === 'sell') g.sel = cmd.a === 'build' ? (g.towerAt(cmd.x, cmd.y) ? { tower: g.towerAt(cmd.x, cmd.y)! } : sel) : null; g.onChange(); }
  }
  function endNet() { const n = net; net = null; n?.close(); $('game').classList.remove('online'); }

  const menu = createMenu({ state: meta, rng: metaRng, now: () => Date.now(), save, onPlay: (mode, map, coop, stage, tier, double, watched) => startRun(mode, map, coop, stage, tier, undefined, double, watched), onOnline: startOnline, onTour: () => { meta.tourDone = false; startTutorial(); }, onDeleteData: deleteData, onGameCenter: () => gameCenter().then((err) => { if (err) toast(err, 5); return !err; }), canGameCenter: gameCenterAvailable() });
  if (firebaseReady) void syncFromCloud();

  // ---------- first launch: welcome (guest or Game Center), then the tour ----------
  /** Null when signed in; otherwise a short reason to show the player. */
  async function gameCenter(): Promise<string | null> {
    try {
      const p = await signInGameCenter();
      // Look for a save under this Game Center ID before signing in, so this phone can never overwrite it unseen.
      let c: CloudSave | null;
      try { c = await pullGcSave(p.id); }
      catch { return 'Could not reach the server to look for your save. Try again when you are online.'; }
      meta.account = { kind: 'gamecenter', gcName: p.name, gcId: p.id };
      // Progress already saved under this Game Center ID (another phone, or before a reinstall) comes back here,
      // unless this phone has got further.
      const theirs = c ? loadMeta({ getItem: () => c.save, setItem: () => {} }) : null;
      if (c && theirs && moreProgress({ stars: totalStars(meta), bestWave: meta.bestWave, at: savedAt() }, { stars: totalStars(theirs), bestWave: theirs.bestWave, at: c.at }) === 'cloud') adopt(c);
      else { save(); toast(`Signed in as ${p.name}`); }
      return null;
    } catch (e) {
      const m = String((e as Error)?.message ?? e);
      console.warn('Game Center:', m);
      return /cancel/i.test(m) ? 'Sign-in was cancelled.' : 'Game Center is not available right now. Play as a guest; you can log in later from the Menu (the cog at the top).';
    }
  }
  const TOUR: TourStep[] = [
    { sel: '#energyBtn', text: `Energy. Each game costs ${META.energy.cost}. It refills by itself.` },
    { sel: '.cur[title="Star Candy"]', text: 'Star Candy. You win it from stages and spend it here to level up your mochi. In a game you use Sugar instead: every Spoiled you stop drops Sugar.' },
    { sel: '[data-act="stage"]', text: 'Start here. Each stage is 10 waves.' },
    { sel: '.railBtn[data-tab="mochi"]', text: 'Your mochi team. Save up to 3 teams.' },
    { sel: '.railBtn[data-tab="upgrades"]', text: 'Spend Star Candy to make your mochi stronger.' },
    { sel: '[data-act="play"][data-coop]', text: 'Play with a friend, on one phone or online.' },
    { sel: '.railBtn.chest.ready', text: 'A free Daily Surprise. Tap to open it.', tap: true, optional: true },
    { sel: '.railBtn[data-tab="rewards"]', text: 'Free gifts every day. Tap Rewards.', tap: true },
    { sel: '.cal .day.today', text: "Tap to claim today's gift.", tap: true, optional: true },
  ];
  function tour() {
    menu.show('home');
    runTour(TOUR, () => { meta.tourDone = true; save(); window.setTimeout(() => menu.show('home'), 900); });
  }
  async function firstLaunch() {
    if (!meta.account) {
      const how = await showWelcome(gameCenterAvailable(), gameCenter);
      if (how === 'guest') meta.account = { kind: 'guest' };
      save();
    }
    if (!meta.coachDone && !meta.tourDone && !meta.stages.length) startTutorial();
    else if (!meta.tourDone) tour();
  }

  // ---------- guided Level 1 (free: no energy) ----------
  let coach: Coach | null = null;
  const vis = (sel: string) => { const e = document.querySelector<HTMLElement>(sel); return e && e.offsetParent ? e.getBoundingClientRect() : null; };
  const cellRect = (x: number, y: number, size = 1) => { const r = cv.getBoundingClientRect(), c = view.cell * size; return new DOMRect(r.left + view.ox + x * view.cell, r.top + view.oy + y * view.cell, c, c); };
  const laneNear = (x: number, y: number, d: number) => g.map.lanes.reduce((n, l) => n + l.cells.filter(([cx, cy]) => Math.hypot(cx - x, cy - y) <= d).length, 0);
  function startTutorial() {
    freeRun = true;
    void startRun('solo', stageInfo(1).map, false, 1, 'easy');
    const first = g.loadout[0] ?? 'pip';
    let P: [number, number] = [0, 0], T: TowerInst | null = null, R: [number, number] | null = null, tipAt = 0;
    const topUp = (c: number) => { if (g.gold < c) g.gold = c; };
    const tw = () => T ?? g.towerAt(P[0], P[1]);
    const steps: CoachStep[] = [
      { text: 'Tap the glowing pad to build here.', hold: true,
        enter: () => { let best = -1; for (let y = 0; y < g.map.rows; y++) for (let x = 0; x < g.map.cols; x++) if (g.map.buildable(x, y) && !g.towerAt(x, y)) { const n = laneNear(x, y, 2.2) * 10 - y; if (n > best) { best = n; P = [x, y]; } } },
        target: () => cellRect(P[0], P[1]),
        done: () => !!g.towerAt(P[0], P[1]) || (!!g.sel && 'x' in g.sel && g.sel.x === P[0] && g.sel.y === P[1]) },
      { text: `Pick ${TOWERS[first].name}. Each mochi costs Sugar.`, hold: true,
        target: () => vis(`[data-a="build"][data-t="${first}"]`) ?? cellRect(P[0], P[1]),
        done: () => { T = g.towerAt(P[0], P[1]) ?? null; return !!T; } },
      { text: 'Start wave 1. Your mochi shoots by itself.', target: () => vis('#waveBtn'), done: () => g.wave >= 1 },
      { text: 'Stop the Spoiled before they reach the jars!', target: () => null, done: () => g.phase === 'build' && g.wave >= 1 },
      { text: 'Sugar left over? Spend it! Build more mochi on the pads. One mochi is not enough.', hold: true,
        enter: () => { let best = -1; for (let y = 0; y < g.map.rows; y++) for (let x = 0; x < g.map.cols; x++) if (g.map.buildable(x, y) && !g.towerAt(x, y)) { const n = laneNear(x, y, 2.2) * 10 - y; if (n > best) { best = n; P = [x, y]; } } topUp(Math.min(...g.loadout.map((k) => g.buildCost(k)))); },
        target: () => g.towerAt(P[0], P[1]) ? null : vis('[data-a="build"]') ?? cellRect(P[0], P[1]),
        done: () => g.towers.length >= 2 },
      { text: 'The circle is its range. A mochi only hits the Spoiled inside it, so build next to the path.', hold: true,
        enter: () => { const t = tw(); tipAt = performance.now(); if (t) { g.sel = { tower: t }; g.onChange(); } },
        target: () => { const t = tw(); return t ? cellRect(t.x, t.y) : null; },
        done: () => performance.now() - tipAt > 5000 },
      { text: 'Level up your mochi.', hold: true,
        enter: () => { const t = tw()!; topUp(g.upCostOf(t)); g.sel = { tower: t }; g.onChange(); },
        target: () => vis('[data-a="up"]') ?? cellRect(tw()!.x, tw()!.y),
        done: () => tw()!.lvl >= 1 },
      { text: 'Level 3 splits into a path. Pick one!', hold: true,
        enter: () => { const t = tw()!; topUp(g.upCostOf(t)); g.sel = { tower: t }; g.onChange(); },
        target: () => vis('#panel .row.split') ?? cellRect(tw()!.x, tw()!.y),
        done: () => tw()!.lvl >= 2 },
      { text: 'Rocks and trees block pads. Tap this one, then Clear.', hold: true,
        enter: () => { let best = -1; R = null; for (let y = 0; y < g.map.rows; y++) for (let x = 0; x < g.map.cols; x++) if (g.clearCost(x, y)) { const n = laneNear(x, y, 2.2); if (n > best) { best = n; R = [x, y]; } } if (R) g.gold += g.clearCost(R[0], R[1]); /* the first clear is on the house */ },
        target: () => !R ? null : vis('[data-a="clear"]') ?? cellRect(R[0], R[1]),
        done: () => !R || !g.clearCost(R[0], R[1]) },
      { text: 'Lots of Sugar and no room left? The Forge makes every mochi hit harder.', hold: true,
        enter: () => { tipAt = performance.now(); },
        target: () => vis('[data-a="forge"]'),
        done: () => g.forgeLvl > 0 || performance.now() - tipAt > 5000 },
      { text: 'Send wave 2.', target: () => vis('#waveBtn'), done: () => g.wave >= 2 },
      { text: 'Your hero Chef Momo has a Meteor. Tap it, then the Spoiled.',
        pause: true,
        when: () => g.phase === 'wave' && g.enemies.length >= 3,
        target: () => { if (!g.aiming) return vis('#heroBtn'); const e = g.enemies.reduce((a, b) => (b.dist > a.dist ? b : a)); return cellRect(Math.floor(e.x) - 1, Math.floor(e.y) - 1, 3); },
        done: () => !g.heroReady },
      { text: 'This is How to play. Open it any time with ?. Tap back to finish the stage.',
        enter: () => { helpKey(); $('help').classList.add('show'); paintPortraits($('helpTg'), 0); },
        target: () => vis('#helpBack'), done: () => !$('help').classList.contains('show') },
    ];
    coach = new Coach(steps, () => { coach = null; meta.coachDone = true; save(); });
  }

  // The canvas fills the whole play area; the board is scaled to fit and centred inside it.
  function resize() {
    const w = $('wrap').clientWidth, h = $('wrap').clientHeight;
    if (!w || !h) return;
    view = fitView(w, h, g.map.cols, g.map.rows);
    const dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);

  function toast(msg: string, secs = 1.4) {
    $('toast').textContent = msg; $('toast').classList.add('on'); toastT = secs;
  }

  // ---------- screens ----------
  function startOnline(info: StartInfo) {
    endNet();
    // Use the profile this phone sent, not a fresh one: the other phone only knows the sent copy.
    const mine = info.self.profile ?? metaBonus(meta), theirs = info.peer.profile ?? { rank: 0, char: {} };
    // Same seed and same settings on both phones; each player's guardians use that player's own upgrades.
    g.rng = makeRng(info.seed);
    const stage = info.cfg.stage ?? 0;
    startRun(info.cfg.mode, info.cfg.map, true, stage || 1, info.cfg.tier ?? 'easy', { meta: info.me === 0 ? mine : theirs, meta2: info.me === 0 ? theirs : mine, noWait: info.cfg.noWait, help: !!stage });
    net = new Session(g, info.link, info.me);
    g.viewer = stage ? null : info.me;
    peerReport = { name: info.peer.name, send: info.reportPeer, armed: false };
    if (!stage) netReport = info.report;
    $('game').classList.add('online');
    net.onPeerLeft = () => {
      // Partner gone before wave 1 was cleared: give back the energy this game took.
      if (g.cleared === 0) {
        addEnergy(meta, stage && info.me === 0 ? META.energy.helpCost : META.energy.cost, Date.now()); save();
        endNote = `${info.peer.name} left. Your energy is back.`;
      } else endNote = `${info.peer.name} left.`;
      g.quit();
    };
    net.onDesync = () => { endNote = 'The two phones fell out of step.'; g.quit(); };
    renderAll();
    toast(stage ? (info.me ? `Helping ${info.peer.name} with stage ${stage}. Build anywhere with your own Sugar.` : `${info.peer.name} is here to help. You both build anywhere with your own Sugar.`)
      : `You are Player ${info.me + 1}: the ${info.me ? 'blue' : 'pink'} side. Partner: ${info.peer.name}`);
  }
  /** Today's run number for the run on screen; decides whether full-screen ads surround it (ADS). */
  let runPlay = 0;
  /** 3× unlocked by a video for the run on screen only. */
  let fastRun = false;
  /** What the run on the results screen paid, and whether its ×2 bonus video was watched. */
  let endReward: Reward = { candy: 0, frags: {} }, bonusWatched = false;
  let freeRun = false;
  async function startRun(mode: Mode, map: MapId, coop = false, stage = 1, tier: Tier = 'easy', online?: { meta: MetaBonus; meta2: MetaBonus; noWait: boolean; help: boolean }, double = false, watched = false) {
    g.viewer = null; // set again by an online co-op start
    // The guided Level 1 is free: no energy, no ad, and it does not count toward today's free plays.
    const free = freeRun; freeRun = false;
    if (!free) { runPlay = startPlay(meta, Date.now()); save(); }
    // Online runs start in step with the other player, so no ad may hold one side up.
    // A player who just watched a video for Double Sugar is not shown a second ad on the way in.
    if (!free && !online && !watched && preGameAd(meta, runPlay, Date.now())) await showInterstitial();
    if (!online) endNet();
    g.mode = mode;
    g.tier = tier;
    g.stage = stage;
    g.coop = coop;
    g.help = !!online?.help;
    g.startMul = double && mode === 'solo' && !coop ? META.energy.doubleMul : 1;
    g.loadout = [...meta.loadout];
    $('game').classList.toggle('coop', coop); $('gold2Stat').hidden = !coop;
    g.meta = online ? online.meta : metaBonus(meta);
    g.meta2 = online ? online.meta2 : null;
    g.reset(map);
    g.speed = 1; $('speedBtn').textContent = '1×'; fastRun = false;
    g.noWait = online ? online.noWait : noWait; paintWait();
    recorded = false; playing = true; forgeTip = false; reviveNo = false; reviveVideos = 0; endNote = ''; netReport = null; if (!online) peerReport = null; $('revive').classList.remove('show'); $('quitAsk').classList.remove('show');
    hud.gold = hud.gold2 = hud.jars = hud.wave = -1;
    menu.hide();
    if (!free && mode === 'solo' && !coop && (STAGES.rockTip as readonly number[]).includes(stage)) toast(`Rocks and trees cannot be built on. Tap one to clear it for ${STAGES.clearCost} Sugar.`, 8);
    $('game').hidden = false;
    $('end').classList.remove('show'); $('perk').classList.remove('show'); $('pvDetail').classList.remove('on');
    $('waveMax').textContent = String(g.maxWaves); $('waveOf').hidden = g.endless;
    resize(); renderAll();
    sfxStage(); // a soft mochi tap as each new stage begins
    toast(coop ? 'Pink side: Player 1 · Blue side: Player 2' : mode === 'challenge' ? `How deep can you go?${tier === 'easy' ? '' : ' · ' + TIER_NAME[tier]}` : `Stage ${stage} · ${g.theme.name}${tier === 'easy' ? '' : ' · ' + TIER_NAME[tier]}`);
  }
  function toMenu(tab?: 'home' | 'rewards') {
    coach?.end();
    playing = false;
    endNet();
    $('game').hidden = true;
    $('end').classList.remove('show'); $('perk').classList.remove('show');
    touchDay(meta, Date.now());
    menu.show(tab);
    if (!meta.tourDone) window.setTimeout(tour, 400); // after the guided Level 1, the menu tour
  }

  // ---------- HUD ----------
  const hud = { gold: -1, gold2: -1, jars: -1, wave: -1 };
  function bump(id: string) {
    const el = $(id).parentElement!;
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  }
  function updateHud() {
    if (hud.gold !== g.gold) { hud.gold = g.gold; $('gold').textContent = String(g.gold); refreshAfford(); }
    if (hud.gold2 !== g.gold2) { hud.gold2 = g.gold2; $('gold2').textContent = String(g.gold2); refreshAfford(); }
    if (hud.jars !== g.jars) { if (hud.jars > g.jars) bump('jars'); hud.jars = g.jars; $('jars').textContent = String(g.jars); }
    if (hud.wave !== g.wave) { hud.wave = g.wave; $('wave').textContent = String(g.wave); }
  }

  // ---------- wave strip and banner ----------
  function renderPreview() {
    const n = g.phase === 'wave' ? g.wave : g.wave + 1;
    const box = $('pvItems');
    $('preview').querySelector('.lbl')!.textContent = g.phase === 'wave' ? 'Now' : 'Next';
    if (n > g.maxWaves) { box.innerHTML = '<span class="muted">All waves cleared</span>'; $('pvDetail').innerHTML = ''; return; }
    const laneCount = g.map.lanes.length;
    const pv = wavePreview(g.waveDef(n), n, laneCount);
    // During a wave: just the wave number. The intro banner already showed who is coming; the board stays clear.
    if (g.phase === 'wave') {
      box.innerHTML = `<b class="pvNow">Wave ${n}</b>` + (pv.label ? `<span class="tag ${pv.label === 'boss' ? 'red' : ''}">${pv.label}</span>` : '');
      $('pvDetail').classList.remove('on'); $('pvDetail').innerHTML = '';
      return;
    }
    box.innerHTML = waveChips(pv)
      + (pv.label ? `<span class="tag ${pv.label === 'boss' ? 'red' : ''}">${pv.label}</span>` : '')
      + (laneCount > 1 && !g.coop ? `<span class="muted">60% ${g.map.entrances[0][0] === g.map.entrances[1][0] ? (pv.heavy === 0 ? 'top' : 'bottom') : pv.heavy === 0 ? 'left' : 'right'}</span>` : '');
    $('pvDetail').innerHTML = `<div><b>Wave ${n}${pv.label ? ' · ' + pv.label : ''}</b></div>` + pv.entries.map(({ id, count }) => {
      const b = ENEMIES[id];
      return `<div>${count}× ${b.name} · ${GLYPH[b.el]} ${cap(b.el)} · ${b.air ? 'Air' : 'Land'}${b.tdesc ? ' · ' + b.tdesc : ''}</div>`;
    }).join('');
  }
  function showBanner() {
    const pv = wavePreview(g.waveDef(g.wave), g.wave, g.map.lanes.length);
    const parts = pv.entries.filter((e) => !e.cute).map((e) =>
      `<span style="color:${EL_COLOR[e.el]}">${GLYPH[e.el]} ${cap(e.el)}</span> <em>${e.air ? 'Air' : 'Land'}</em>`);
    const B = $('banner');
    B.innerHTML = `<small>${pv.label === 'boss' ? 'Boss wave' : pv.label === 'air raid' ? 'Air raid' : 'Wave'}</small><b>${g.wave}</b><div>${parts.join('<i>+</i>')}</div>`;
    B.classList.toggle('boss', pv.label === 'boss');
    B.classList.remove('on'); void B.offsetWidth; B.classList.add('on');
    bannerT = 1.54; // 30% shorter than 2.2 s so the board is free sooner
  }

  // ---------- bottom panel ----------
  const NOWAIT_KEY = 'mochi-guardians-nowait';
  let noWait = false;
  try { noWait = localStorage.getItem(NOWAIT_KEY) === '1'; } catch { /* private mode */ }
  function paintWait() {
    const b = $('waitBtn');
    b.textContent = noWait ? 'No wait' : 'Wait';
    b.title = noWait ? 'The next wave comes as soon as one ends' : `Waves wait ${RULES.autoStart} s, or tap Send`;
    b.classList.toggle('on', noWait); b.setAttribute('aria-pressed', String(noWait));
  }
  function waveBtnText(): string {
    if (g.phase === 'wave') return `Wave ${g.wave} · ${g.enemies.length + g.queue.length} left`;
    if (g.pendingPerks) return 'Choose a perk';
    if (g.wave === 0) return 'Start wave 1';
    return `Send wave ${g.wave + 1} (auto in ${g.countdown > 0 ? Math.ceil(g.countdown) : 0}s)`;
  }

  function renderPanel() {
    const P = $('panel');
    if (g.over) { P.innerHTML = '<div class="hint">Run over.</div>'; return; }
    let body = '';
    const s = g.sel;
    if (s && 'tower' in s) {
      const t = s.tower, b = TOWERS[t.type], cost = g.upCostOf(t), st = g.statsOf(t), br = branchOf(t);
      const tgt = targetsOf(t), tg = tgt === 'both' ? 'Air + Land' : tgt === 'air' ? 'Air only' : tgt === 'none' ? 'no attack' : 'Land only';
      const a = auraOf(t);
      const chip = (k: string, v: string) => `<span class="sc"><i>${k}</i>${v}</span>`;
      let chips = '', line = '';
      if (b.gen) {
        chips = chip('Sugar', '+' + st.genAmt) + chip('Every', st.gen.toFixed(0) + 's');
        line = 'Only while a wave runs.' + (st.tip ? ` +${st.tip} per kill within ${RULES.tipRadius} tiles; one Tip Jar pays per kill.` : '');
      } else if (st.mist) {
        chips = chip('Slow', '30%') + chip('Range', st.range.toFixed(1));
        line = 'Mist slows everything in range. No shots.';
      } else {
        chips = chip('Dmg', st.dmg.toFixed(0)) + chip('Spd', st.rate.toFixed(1) + '/s') + chip('Rng', st.range.toFixed(1));
        const fx = [
          st.splash ? 'splash ' + st.splash.toFixed(1) : '', st.multi > 1 ? st.multi + ' targets' : '', b.pulse && st.stun ? 'stun ' + st.stun.toFixed(1) + 's' : '',
          b.slow ? 'slows' : '', st.root ? 'root ' + st.root.toFixed(1) + 's' : '', st.poison ? 'poison ' + st.poison.toFixed(0) + '/s' : '',
          st.knock ? 'knock-back' : '', st.burn ? 'burn +' + Math.round(st.burn * 100) + '%' : '', st.crit ? 'crits' : '', t.buff ? 'buffed' : '',
        ].filter(Boolean);
        line = fx.join(' · ');
      }
      if (a) line = `Ring ${a.rad}: allies +${Math.round(a.d * 100)}% dmg${a.r ? `, +${Math.round(a.r * 100)}% speed` : ''}${a.wood ? ` (Wood +${Math.round((a.d + a.wood) * 100)}%)` : ''}${a.range ? `, +${a.range} range` : ''}. No stacking.`;
      if (t.off! > 0) line = `Knocked out for ${Math.ceil(t.off!)} s. ` + line;
      { const te = towerEl(t); line = `<span class="tgTag" style="color:${EL_COLOR[te]}">${GLYPH[te]} ${tg}</span> ` + line; }
      const who = !g.coop ? '' : t.owner === 2 ? '<span class="pp ps">Shared</span> ' : `<span class="pp p${t.owner + 1}">P${t.owner + 1}</span> `;
      const P_ = `data-o="${t.owner}"`;
      body = `<div class="row">${portraitHtml(t.type, 46)}<div class="info"><b>${who}</b><b style="color:${b.color === '#4a4652' ? '#c9c2d2' : b.color}">${b.name}${br ? ' · ' + br.name : ''} <span class="bars">${[0, 1, 2, 3, 4].map((i) => `<i class="${i <= t.lvl ? 'on' : ''}"></i>`).join('')}</span></b><div class="chips">${chips}</div><small>${line}</small></div>`;
      if (t.lvl !== 1 && t.lvl < RULES.maxLvl) body += `<button class="btn2" data-a="up" ${P_} data-cost="${cost}">Level ${t.lvl + 2}<small>${IC.sugar}${cost}</small></button>`;
      else if (t.lvl === 1) {
        // Room for three paths: the stat line gives way to the choices.
        // Room for three paths: keep today's numbers on one line, and show on each path what it would become.
        body = body.replace('<div class="row">', '<div class="row split">').replace(/<small>[^]*<\/small><\/div>$/, '<small class="pick">Now · pick a speciality</small></div>');
        const after = (k: BranchKey) => {
          const n = g.statsOf({ ...t, lvl: 2, branch: k });
          if (b.gen) return `Sugar +${n.genAmt}`;
          if (n.mist) return '30% slow, no shots';
          const up = (v: number, w: number) => (w > v + 0.05 ? 'up' : w < v - 0.05 ? 'down' : '');
          return `<i class="${up(st.dmg, n.dmg)}">Dmg ${n.dmg.toFixed(0)}</i> · <i class="${up(st.rate, n.rate)}">${n.rate.toFixed(1)}/s</i>`;
        };
        body += b.branches.map((B, i) =>
          `<button class="btn2" data-a="branch" data-b="${'abc'[i]}" ${P_} data-cost="${cost}" style="min-width:0;flex:1"><b style="font-size:12px">${B.name}</b><small class="price">${IC.sugar}${cost}</small><small class="bStat">${after(('abc'[i]) as BranchKey)}</small><small class="muted">${B.desc}</small></button>`).join('');
      } else body += `<button class="btn2" disabled>MAX</button>`;
      body += `<button class="btn2" data-a="sell">Sell<small>${IC.sugar}${t.spent}</small></button></div>`;
    } else if (s && s.clear) {
      const c = g.clearCost(s.x, s.y), kind = g.map.tileKind(s.x, s.y) === 'tree' ? 'tree' : 'rock';
      body = `<div class="row clearRow"><div class="grow"><b>A ${kind} is in the way</b><small class="muted">Clear it to build a guardian on this spot. It stays clear for this run.</small></div>
        <button class="btn2" data-a="clear" data-o="0" data-cost="${c}">Clear<small>${IC.sugar}${c}</small></button></div>`;
    } else {
      // In co-op the pad decides who pays: your side, or the shared centre (half each).
      const o = s && g.coop ? (g.help ? me() : g.zone(s.x, s.y)) : null;
      if (net && !g.help && o !== null && o !== 2 && o !== me()) {
        body = `<div class="row"><div class="hint">Your partner's side. You build on your own side or the shared lane.</div></div>`;
      } else {
      body = '<div class="row">' + g.loadout.map((k) => {
        const b = TOWERS[k];
        const tg = b.tg === 'both' ? 'A+L' : b.tg === 'air' ? 'AIR' : b.tg === 'none' ? 'ECO' : 'LAND';
        return `<button class="slot ${s ? 'ready' : ''}" data-a="build" data-t="${k}" data-o="${o ?? (g.coop ? 'any' : 0)}" data-cost="${g.buildCost(k)}" style="--c:${b.color}"><span class="tg">${tg}</span><span class="elc" style="background:${EL_COLOR[b.el]}">${GLYPH[b.el]}</span>${portraitHtml(k, 40)}<b>${b.name}</b><small>${IC.sugar}${g.buildCost(k)}</small></button>`;
      }).join('') + '</div>';
      const perks = g.perksTaken.length ? ` · ${g.perksTaken.length} perk${g.perksTaken.length > 1 ? 's' : ''}` : '';
      const pick = o === null ? 'Pick a guardian for this pad.'
        : o === 2 ? `<span class="pp ps">Shared</span> Centre pad: the cost is split between you.`
          : g.help ? 'Pick a guardian for this pad. You pay with your own Sugar.' : `<span class="pp p${o + 1}">P${o + 1}</span> Player ${o + 1}'s side: Player ${o + 1} pays.`;
      body += `<div class="hint">${s ? pick : (g.help ? 'Tap any pad to build · tap your own guardians to upgrade' : g.coop ? (g.map.def.coop?.split === 'rows' ? 'Tap a pad on your side of the middle lane' : 'Tap a pad on your side, or the shared centre') : 'Tap a pad to build · tap a guardian to upgrade') + perks}</div>`;
    }
    }
    const waveBtn = `<button id="waveBtn" ${g.phase === 'build' && !g.pendingPerks ? 'data-a="next"' : 'disabled'}>${waveBtnText()}</button>`;
    const pc = (v: number) => Math.round(v * 100);
    const forgeBtn = (o: 0 | 1) => {
      // Online you only see your own Forge, so it needs no P1/P2.
      const who = g.coop && !net ? `P${o + 1} ` : '', cls = `btn2 forgeBtn${g.coop ? ' p' + (o + 1) : ''}`, lv = g.forgeLvls[o];
      return g.forgeMaxedFor(o) ? `<button class="${cls}" data-forge="${o}" disabled><b>${IC.forge} ${who}Forge</b><small>${g.coop ? 'your' : 'all'} damage +${pc(g.forgeBonus(o))}%</small><small>MAX</small></button>`
        : `<button class="${cls}" data-forge="${o}" data-a="forge" data-p="${o}"><b>${IC.forge} ${who}Forge${lv ? ' Lv ' + lv : ''}</b><small class="fx">${g.coop ? 'your' : 'all'} damage +${pc(g.forgeNext(o))}%</small><small>${IC.sugar}${g.forgeCostFor(o)}</small></button>`;
    };
    const forge = !g.hasForge ? '' : net ? forgeBtn(me()) : g.coop ? forgeBtn(0) + forgeBtn(1) : forgeBtn(0);
    const loadout = !(s && 'tower' in s);
    const gift = '';
    const H = g.hero ? HEROES[g.hero.id] : null;
    const hero = H ? `<button id="heroBtn" class="btn2 heroBtn${g.aiming ? ' on' : ''}" data-a="hero" title="${H.name}: ${H.ability.desc}">${H.ability.name}<small id="heroCd"></small></button>` : '';
    P.innerHTML = `<div class="top${loadout ? ' loadout' : ''}">${body}</div><div class="row" style="margin-top:6px">${hero}${waveBtn}${gift}${forge}</div>`;
    refreshHero(true);
    paintPortraits(P, g.clock);
    lastWaveText = waveBtnText();
    refreshAfford();
  }
  function refreshAfford() {
    document.querySelectorAll<HTMLButtonElement>('#panel [data-cost]').forEach((b) => {
      const o = b.dataset.o, c = +b.dataset.cost!;
      b.disabled = o === 'any' ? Math.max(g.gold, g.gold2) < c : !g.canPay(+(o ?? 0) as Owner, c);
    });
    const maxed = g.towers.length >= 6 && g.towers.every((t) => t.lvl >= RULES.maxLvl);
    document.querySelectorAll<HTMLButtonElement>('#panel [data-forge]').forEach((f) => {
      const o = +f.dataset.forge! as 0 | 1, can = g.canForgeFor(o);
      f.disabled = !can;
      // Everything built is at top level: the Forge is where Sugar goes now, so make it stand out and say so once.
      f.classList.toggle('hot', maxed && can);
      if (maxed && can && !forgeTip) { forgeTip = true; toast(`All guardians are at top level. Spend Sugar at the Forge: ${g.coop ? 'your' : 'all'} damage goes to +${Math.round(g.forgeNext(o) * 100)}%.`); }
    });
  }
  let lastHero = '';
  function refreshHero(force = false) {
    if (!g.hero) return;
    const txt = g.aiming ? 'aim' : g.hero.ability > 0 ? Math.ceil(g.hero.ability) + 's' : 'ready';
    if (!force && txt === lastHero) return;
    lastHero = txt;
    const b = document.getElementById('heroBtn') as HTMLButtonElement | null;
    if (!b) return;
    b.disabled = !g.heroReady;
    b.classList.toggle('on', g.aiming);
    document.getElementById('heroCd')!.textContent = txt;
    b.style.setProperty('--p', String(Math.round(100 * (1 - g.hero.ability / HEROES[g.hero.id].ability.cd))));
  }
  let lastWaveText = '';
  let waveTotal = 0, waveSeen = -1, lastPct = -1;
  function refreshWaveBar() {
    const left = g.enemies.length + g.queue.length;
    if (g.wave !== waveSeen) { waveSeen = g.wave; waveTotal = 0; }
    waveTotal = Math.max(waveTotal, left);
    const pct = g.phase === 'wave' && waveTotal ? Math.round(100 * (1 - g.queue.length / waveTotal) * 0.5 + 50 * (1 - left / waveTotal)) : 0;
    if (pct === lastPct) return;
    lastPct = pct;
    $('waveBar').style.width = pct + '%';
  }
  function refreshWaveBtn() {
    refreshHero(); refreshWaveBar();
    const txt = waveBtnText();
    if (txt === lastWaveText) return;
    lastWaveText = txt;
    const nb = document.getElementById('waveBtn');
    if (nb) nb.textContent = txt;
  }

  // ---------- perk pick ----------
  function renderPerk() {
    const open = !!g.pendingPerks && !g.over;
    $('perk').classList.toggle('show', open);
    if (!open) return;
    $('perkSub').textContent = `Wave ${g.wave} cleared. Pick one bonus for the rest of this run.`;
    $('perkCards').innerHTML = g.pendingPerks!.map((p, i) => {
      const c = p.tone === 'gold' ? 'var(--gold)' : p.tone === 'jar' ? 'var(--jar)' : EL_COLOR[p.tone];
      const mark = PERK_IC[p.id] ?? (p.tone === 'gold' ? IC.bolt : p.tone === 'jar' ? IC.jar : `<span class="glyph">${GLYPH[p.tone]}</span>`);
      return `<button class="perkCard" data-i="${i}" style="--c:${c};animation-delay:${i * 70}ms"><span class="mark">${mark}</span><span class="grow"><b>${p.name}</b><small>${p.desc}</small></span></button>`;
    }).join('');
  }

  // ---------- results ----------
  function renderEnd() {
    if (!g.over) { $('end').classList.remove('show'); $('revive').classList.remove('show'); $('quitAsk').classList.remove('show'); return; }
    if (recorded) return;
    // Out of jars: offer a revive before the run is counted (not online: both phones would have to agree).
    if (!g.won && !g.gaveUp && !reviveNo && !net) { showRevive(); return; }
    recorded = true;
    const waves = g.cleared;
    const sum = recordRun(meta, { mode: g.mode, map: g.mapKey, wave: waves, won: g.won, stars: g.stars, kills: g.kills, used: [...g.used], coop: g.coop && !(g.help && me() === 0), stage: g.stage, tier: g.tier, helper: g.help && me() === 1, anyStage: ADS.testerStages }, Date.now(), metaRng);
    save();
    if (netReport && waves > 0) netReport(waves);
    netReport = null;
    const ribbon = $('endRibbon');
    ribbon.textContent = sum.newBest ? 'New best!' : sum.firstClear ? 'First clear!' : '';
    ribbon.classList.toggle('on', !!ribbon.textContent);
    if (g.mode === 'challenge') {
      const tier = META.tiers.find((t) => t.wave > meta.bestWave);
      $('endTitle').textContent = g.won ? 'All 200 waves cleared!' : `You held for ${waves} wave${waves === 1 ? '' : 's'}`;
      $('endStars').textContent = '';
      $('endBody').innerHTML = `<div class="stat3"><div><b>${g.kills}</b><small>defeated</small></div><div><b>${g.perksTaken.length}</b><small>perks</small></div><div><b>${g.forgeLvl}</b><small>forge</small></div></div>`
        + `<p class="muted">${sum.place ? `#${sum.place} on your ${MAPS[g.mapKey].name} ranking. ` : ''}${tier ? `${tier.wave - meta.bestWave} more wave${tier.wave - meta.bestWave === 1 ? '' : 's'} to ${tier.name}.` : 'Legend tier reached.'}</p>`;
    } else {
      $('endTitle').textContent = g.won ? 'Village safe!' : endNote ? 'Game ended' : g.endless ? 'Game over' : 'Stage failed';
      $('endStars').innerHTML = g.won ? '★'.repeat(g.stars) + `<span>${'★'.repeat(3 - g.stars)}</span>` : '';
      $('endBody').innerHTML = g.won ? `<p class="muted">${g.map.def.name} · ${g.jars} of ${RULES.jars} jars left</p>`
        : `<div class="lossChips"><span>${IC.jar}<b>${g.endless ? waves : `${g.wave}/${g.maxWaves}`}</b><small>${g.endless ? (waves === 1 ? 'wave cleared' : 'waves cleared') : 'wave'}</small></span></div>`
          + (endNote ? `<p class="muted">${escHtml(endNote)}</p>` : '');
    }
    if (peerReport && meta.blocked?.includes(peerReport.name)) peerReport = null;
    if (peerReport) $('endBody').insertAdjacentHTML('beforeend', `<button class="linkBtn reportPeer" id="reportPeer">Report ${escHtml(peerReport.name)}</button>`);
    $('end').classList.toggle('lost', !g.won);
    $('endLoot').innerHTML = (sum.box ? `<div class="boxOpen">${IC.chest}<b>Treasure box</b><small>First clear${g.tier === 'easy' ? '' : ' on ' + TIER_NAME[g.tier]}: ${g.stage % 10 === 0 ? 'boss box' : 'stage box'}</small></div>` : '') + rewardHtml(sum.reward).replace(/<span class="muted">No rewards this time\.<\/span>/, '');
    paintPortraits($('endLoot'), 0);
    // Results: "View Ads ×2 Bonus Rewards" beside "Continue without Bonus". The bonus video stands in for the post-game ad.
    endReward = sum.reward; bonusWatched = false;
    const bonus = (sum.reward.candy > 0 || Object.keys(sum.reward.frags).length > 0) && adsAvailable() && adsLeft(meta, 'double', Date.now()) > 0;
    $('bonusBtn').hidden = !bonus; ($('bonusBtn') as HTMLButtonElement).disabled = false;
    $('bonusBtn').innerHTML = `${IC.play}<b>View Ads</b><small>×2 Bonus Rewards</small>`;
    $('endRow').classList.toggle('single', !bonus);
    $('collectBtn').innerHTML = bonus ? '<b>Continue</b><small>without Bonus</small>' : '<b>Continue</b>';
    $('perk').classList.remove('show'); $('banner').classList.remove('on'); $('toast').classList.remove('on');
    $('againBtn').hidden = $('game').classList.contains('online'); // an online run needs a new room
    $('end').classList.add('show');
  }

  const R = META.revive, reviveCost = R.lives * R.gemsPerLife;
  function showRevive() {
    $('rvJars').innerHTML = Array.from({ length: R.lives }, (_, i) => `<i style="animation-delay:${i * 80}ms">${IC.jar}</i>`).join('');
    $('rvSub').textContent = `Wave ${g.wave} · get ${R.lives} jars back and keep going`;
    $('rvGemIc').innerHTML = IC.gem;
    $('rvGemCost').textContent = String(reviveCost);
    const rich = meta.special >= reviveCost;
    $('rvGemNote').textContent = rich ? `You have ${meta.special}` : `Need ${reviveCost - meta.special} more`;
    ($('rvGem') as HTMLButtonElement).disabled = !rich;
    $('rvAdIc').innerHTML = IC.play;
    $('rvAd').hidden = !(adsAvailable() && reviveVideos < R.videosPerRun);
    document.querySelector('#revive .rvRow')!.classList.toggle('single', !!$('rvAd').hidden);
    $('perk').classList.remove('show'); $('banner').classList.remove('on'); $('toast').classList.remove('on');
    $('revive').classList.add('show');
  }
  function doRevive() {
    $('revive').classList.remove('show'); $('quitAsk').classList.remove('show');
    g.revive(R.lives);
    hud.jars = -1; updateHud();
    toast(`+${R.lives} jars. Keep going!`);
  }
  $('rvGem').addEventListener('click', () => {
    if (meta.special < reviveCost) return;
    meta.special -= reviveCost; save();
    doRevive();
  });
  $('rvAd').addEventListener('click', async () => {
    const b = $('rvAd') as HTMLButtonElement;
    if (b.disabled) return;
    b.disabled = true; b.classList.add('loading');
    const late = new Promise<boolean>((ok) => setTimeout(() => ok(false), 20000));
    const ok = await Promise.race([playRewarded().catch(() => false), late]);
    b.disabled = false; b.classList.remove('loading');
    if (ok) { reviveVideos++; doRevive(); }
    else { $('rvSub').textContent = 'No video right now. Try again or use diamonds.'; }
  });
  $('rvNo').addEventListener('click', () => { reviveNo = true; $('revive').classList.remove('show'); $('quitAsk').classList.remove('show'); renderEnd(); });

  function renderAll() { renderPreview(); renderPanel(); renderPerk(); renderEnd(); updateHud(); }
  g.onToast = toast;
  g.onSfx = (k, el) => { if (k === 'kill') sfxKill(); else if (el) sfxHit(el); };
  g.onChange = () => { if (playing) { renderPreview(); renderPanel(); renderPerk(); renderEnd(); } };

  // ---------- input ----------
  $('panel').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('[data-a]');
    if (!b || b.disabled) return;
    const a = b.dataset.a, s = g.sel, t = s && 'tower' in s ? s.tower : null;
    const theirs = "That is your partner's side";
    if (a === 'next') act({ a: 'next' });
    else if (a === 'forge') act({ a: 'forge' }, net ? me() : +(b.dataset.p ?? 0) as 0 | 1);
    else if (a === 'clear') {
      // A shared action, like building: online it must happen on both phones.
      const c = g.sel;
      if (!c || !('x' in c)) return;
      if (net && !g.help && g.zone(c.x, c.y) !== me()) { toast(theirs); return; }
      const p = net ? me() : g.coop ? (g.zone(c.x, c.y) === 1 ? 1 : 0) : 0;
      if (!g.canPay(p, g.clearCost(c.x, c.y) ?? 0)) { toast('Not enough Sugar'); return; }
      act({ a: 'clear', x: c.x, y: c.y }, p);
    }
    else if (a === 'build') {
      if (!s || 'tower' in s) { toast('Tap a grass pad first'); return; }
      if (net && !g.help && g.zone(s.x, s.y) !== me()) { toast(theirs); return; }
      act({ a: 'build', x: s.x, y: s.y, t: b.dataset.t as TowerId }, net ? me() : g.coop ? (g.zone(s.x, s.y) === 1 ? 1 : 0) : 0);
    } else if (a === 'hero') { g.aiming = !g.aiming; if (g.aiming) toast('Tap the board: Meteor hits a 3×3 area'); renderPanel(); }
    else if (t && (a === 'up' || a === 'branch' || a === 'sell')) {
      if (net && t.owner !== me()) { toast(g.help ? 'That guardian is your partner\'s' : theirs); return; }
      const p = net ? me() : t.owner === 1 ? 1 : 0;
      if (a === 'up') act({ a: 'up', x: t.x, y: t.y }, p);
      else if (a === 'branch') act({ a: 'branch', x: t.x, y: t.y, b: b.dataset.b as 'a' | 'b' | 'c' }, p);
      else act({ a: 'sell', x: t.x, y: t.y }, p);
    }
    updateHud();
  });
  $('perkCards').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-i]');
    if (b) { act({ a: 'perk', i: +b.dataset.i! }); updateHud(); }
  });
  cv.addEventListener('pointerdown', (ev) => {
    const r = cv.getBoundingClientRect();
    const px = (ev.clientX - r.left - view.ox) / view.cell, py = (ev.clientY - r.top - view.oy) / view.cell;
    if (!net) { g.tap(px, py); return; }
    // Online: looking around is local, but a Meteor or a Lost Puff shield must happen on both phones.
    if (g.aiming) { g.aiming = false; act({ a: 'meteor', x: px, y: py }); renderPanel(); }
    else if (g.enemies.some((e) => e.homeGold && !e.dead && Math.hypot(e.x - px, e.y - py) < RULES.puff.tapRadius)) act({ a: 'puff', x: px, y: py });
    else g.tap(px, py);
  });
  $('waitBtn').addEventListener('click', () => {
    if (net) { toast('Online runs use the normal 20 s build time'); return; }
    noWait = !noWait;
    try { localStorage.setItem(NOWAIT_KEY, noWait ? '1' : '0'); } catch { /* private mode */ }
    g.noWait = noWait;
    // Between waves the change applies to the countdown already running.
    if (g.phase === 'build' && g.countdown > 0) g.countdown = noWait ? RULES.noWaitStart : RULES.autoStart;
    paintWait();
    toast(noWait ? 'No wait: the next wave comes as soon as one ends' : `Waves wait ${RULES.autoStart} s, or tap Send`);
  });
  $('speedBtn').addEventListener('click', () => {
    if (net) { toast('Online runs play at 1× for both players'); return; }
    const top = maxSpeed(meta, g.coop, fastRun || ADS.testerSpeed);
    if (g.speed === ADS.freeSpeed && top < ADS.maxSpeed) {
      if (g.coop) toast(`Co-op plays at 1× or ${ADS.freeSpeed}×`);
      else if (adsAvailable()) { $('fast').classList.add('show'); return; } // offer a video for 3×
    }
    g.speed = g.speed >= top ? 1 : g.speed + 1;
    $('speedBtn').textContent = g.speed + '×';
  });
  // 3× speed: a rewarded video unlocks it for this run (Mochi Pro has it always).
  $('fastNoBtn').addEventListener('click', () => { $('fast').classList.remove('show'); g.speed = 1; $('speedBtn').textContent = '1×'; });
  $('fastAdBtn').addEventListener('click', async () => {
    const b = $('fastAdBtn') as HTMLButtonElement;
    if (b.disabled) return;
    b.disabled = true; b.textContent = 'Loading video…';
    const ok = await playRewarded().catch((e) => { toast(String(e?.message ?? e)); return false; });
    b.disabled = false; b.textContent = 'Watch a video';
    if (!ok) return;
    fastRun = true;
    $('fast').classList.remove('show');
    g.speed = ADS.maxSpeed; $('speedBtn').textContent = g.speed + '×';
    toast('3× unlocked for this run');
  });
  // Back in a run asks first (a tap by accident must not end it). The game pauses while the box is open, except online.
  $('quitBtn').addEventListener('click', () => {
    $('quitSub').textContent = net ? 'The run ends for both players.' : g.wave === 0 ? 'You go back to the menu. The energy for this game is not returned.' : 'The run ends now and you collect what you have earned.';
    $('quitAsk').classList.add('show');
  });
  $('quitNo').addEventListener('click', () => $('quitAsk').classList.remove('show'));
  $('quitYes').addEventListener('click', () => {
    $('quitAsk').classList.remove('show');
    if (g.wave === 0 && !net) { toMenu('home'); return; }
    if (net) act({ a: 'quit' }); else g.quit();
  });
  // Help "Who hits what": faces grouped by Air / Land, built from the data so it never goes stale.
  $('helpTg').innerHTML = ([['both', `${IC.air}+${IC.land}`], ['air', `${IC.air} Air`], ['ground', `${IC.land} Land`]] as const)
    .map(([tg, label]) => `<div><b>${label}</b><span>${(Object.keys(TOWERS) as TowerId[]).filter((k) => TOWERS[k].tg === tg).map((k) => portraitHtml(k, 30)).join('')}</span></div>`).join('');
  const helpKey = () => { const r = g.resist; $('helpKey').innerHTML = `<span class="w">› beats ×${r.strong}</span><span class="r">‹ weak ×${r.weak}</span><span>○ Neutral ×1</span>`; };
  $('helpBtn').addEventListener('click', () => { helpKey(); $('help').classList.add('show'); paintPortraits($('helpTg'), 0); });
  $('helpBack').innerHTML = IC.back;
  $('helpBack').addEventListener('click', () => $('help').classList.remove('show'));
  // Wave details only between waves (planning time).
  $('preview').addEventListener('click', () => { if (g.phase !== 'wave') $('pvDetail').classList.toggle('on'); });
  /** Leaving the results: the post-game ad plays here unless the bonus video already did. */
  let leaving = false;
  /** Collect effect: the rewards (already in the save) fly into Star Candy and fragment counters that run up. */
  function collectFx(): Promise<void> {
    const k = bonusWatched ? 2 : 1, ids = Object.keys(endReward.frags) as (keyof typeof endReward.frags)[];
    const fragsNow = ids.reduce((a, id) => a + meta.frags[id], 0), fragsGot = ids.reduce((a, id) => a + endReward.frags[id]! * k, 0);
    return playCollect($('end').querySelector<HTMLElement>('.box')!, $('endLoot'), { candy: [meta.candy - endReward.candy * k, meta.candy], frags: [fragsNow - fragsGot, fragsNow] });
  }
  async function leaveResults(then: () => void) {
    if (leaving) return;
    leaving = true;
    try {
      await collectFx().catch(() => undefined);
      if (postGameAd(meta, runPlay, Date.now(), bonusWatched)) await showInterstitial();
    } finally { leaving = false; }
    then();
  }
  $('collectBtn').addEventListener('click', () => leaveResults(() => toMenu('home')));
  // Report the online partner: two taps. Their name is blocked for this player and never matched again.
  $('endBody').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('#reportPeer');
    if (!b || !peerReport) return;
    if (!peerReport.armed) { peerReport.armed = true; b.textContent = `Tap again to report ${peerReport.name}`; b.classList.add('armed'); return; }
    peerReport.send(); blockName(meta, peerReport.name); save();
    b.disabled = true; b.textContent = 'Reported. You will not meet this player again.';
    peerReport = null;
  });
  // Result screen: the ×2 bonus video pays the run's rewards once more (Star Candy and fragments).
  $('bonusBtn').addEventListener('click', async () => {
    const b = $('bonusBtn') as HTMLButtonElement;
    if (b.disabled) return;
    b.disabled = true; b.innerHTML = '<b>Loading…</b>';
    const ok = await playRewarded().catch((e) => { toast(String(e?.message ?? e)); return false; });
    if (ok && useAd(meta, 'double', Date.now())) {
      bonusWatched = true;
      meta.candy += endReward.candy;
      for (const k of Object.keys(endReward.frags) as (keyof typeof endReward.frags)[]) meta.frags[k] += endReward.frags[k]!;
      save();
      b.outerHTML = '<p class="goldText bonusDone" id="bonusBtn">×2 bonus added</p>';
      void playDouble($('endLoot'));
      $('collectBtn').innerHTML = '<b>Continue</b>';
    } else { b.disabled = false; b.innerHTML = `${IC.play}<b>View Ads</b><small>×2 Bonus Rewards</small>`; }
  });

  $('againBtn').addEventListener('click', () => {
    if (net || $('game').classList.contains('online')) { toMenu('home'); return; }
    // Playing again is a new game: it costs energy like any other.
    if (!spendEnergy(meta, Date.now())) { toast(`Not enough energy: a game costs ${META.energy.cost}. +1 every ${META.energy.regenMin} min.`); return; }
    save();
    leaveResults(() => startRun(g.mode, g.mapKey, g.coop, g.stage, g.tier));
  });
  new ResizeObserver(resize).observe($('wrap'));

  // ---------- loop ----------
  let last = performance.now(), lastWave = 0;
  function loop(now: number) {
    const real = Math.min(1, (now - last) / 1000), dt = Math.min(0.05, real);
    last = now;
    if (playing) {
      if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); }
      if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('banner').classList.remove('on'); }
      const paused = $('help').classList.contains('show') || $('quitAsk').classList.contains('show') || $('fast').classList.contains('show') || !!g.pendingPerks || !!coach?.pausing;
      if (net) net.advance(real); // real time: a slow frame rate must not slow the run for the other player
      else if (!paused) for (let i = 0; i < g.speed; i++) g.update(dt);
      if (g.wave !== lastWave) { lastWave = g.wave; if (g.wave > 0 && g.phase === 'wave' && !g.over) showBanner(); }
      if (coach) { if (coach.holding && g.phase === 'build' && g.countdown > 0) g.countdown = Math.max(g.countdown, 5); coach.update(); }
      updateHud(); refreshWaveBtn();
      // Screen shake on boss arrival and lost jars.
      const k = g.shake > 0 ? g.shake * 10 : 0;
      cv.style.transform = k ? `translate(${(Math.sin(now / 17) * k).toFixed(1)}px,${(Math.cos(now / 13) * k).toFixed(1)}px)` : '';
      draw(ctx, g, view);
    }
    requestAnimationFrame(loop);
  }

  $('quitBtn').innerHTML = IC.back;
  $('sugarIc').innerHTML = IC.sugar;
  $('sugar2Ic').innerHTML = IC.sugar;
  $('jarIc').innerHTML = IC.jar;
  menu.show('home');
  requestAnimationFrame(loop);
  void firstLaunch(); // last, so everything it uses is set up
  return g;
}
