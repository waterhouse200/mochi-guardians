// Guardians screen: HUD · map strip (dev) · wave preview strip · board · loadout row + wave button.
import './styles.css';
import { BEATEN_BY, EL_COLOR, GLYPH } from '../data/elements';
import { ENEMIES } from '../data/enemies';
import { MAPS, MAP_ORDER, type MapId } from '../data/maps';
import { RULES } from '../data/rules';
import { LOADOUT, TOWERS, type TowerId } from '../data/towers';
import { Game } from '../guardians/game';
import { draw, fitView, type View } from '../guardians/render';
import { auraOf, branchOf, stats, upCost } from '../guardians/towers';
import { wavePreview } from '../guardians/waves';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export function startApp(): Game {
  const cv = $<HTMLCanvasElement>('c');
  const ctx = cv.getContext('2d')!;
  const g = new Game('meadow');
  let view: View = fitView(360, 520);
  let toastT = 0;

  // The canvas fills the whole play area; the board is scaled to fit and centred inside it.
  function resize() {
    const w = $('wrap').clientWidth, h = $('wrap').clientHeight;
    if (!w || !h) return;
    view = fitView(w, h);
    const dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);

  function toast(msg: string) {
    $('toast').textContent = msg; $('toast').classList.add('on'); toastT = 2;
  }

  // ---------- HUD ----------
  const hud = { gold: -1, jars: -1, wave: -1 };
  function updateHud() {
    if (hud.gold !== g.gold) { hud.gold = g.gold; $('gold').textContent = String(g.gold); refreshAfford(); }
    if (hud.jars !== g.jars) { hud.jars = g.jars; $('jars').textContent = String(g.jars); }
    if (hud.wave !== g.wave) { hud.wave = g.wave; $('wave').textContent = String(g.wave); }
  }

  function renderMaps() {
    $('maps').innerHTML = MAP_ORDER.map((k) => {
      const m = MAPS[k];
      return `<button data-m="${k}" class="${k === g.mapKey ? 'on' : ''}">${m.name}${m.lanes.length > 1 ? ' · 2 lanes' : ''}</button>`;
    }).join('');
  }

  // ---------- wave preview ----------
  function renderPreview() {
    const n = g.phase === 'wave' ? g.wave : g.wave + 1;
    const box = $('pvItems');
    $('preview').querySelector('.lbl')!.textContent = g.phase === 'wave' ? 'Now:' : 'Next:';
    if (n > RULES.wavesPerLevel) { box.innerHTML = '<span class="lbl">All waves cleared</span>'; $('pvDetail').innerHTML = ''; return; }
    const laneCount = g.map.lanes.length;
    const pv = wavePreview(n, laneCount);
    box.innerHTML = pv.entries.map(({ id, count }) => {
      const b = ENEMIES[id];
      const col = b.cute ? b.color : EL_COLOR[b.el];
      return `<span class="pv" style="--c:${col}"><i>${b.cute ? '♥' : GLYPH[b.el]}</i><b>×${count}</b><small>${b.boss ? 'BOSS' : b.air ? 'air' : 'gnd'}</small></span>`;
    }).join('') + (laneCount > 1 ? `<span class="lbl" style="margin-left:4px">60% ${pv.heavy === 0 ? 'left' : 'right'} lane</span>` : '');
    $('pvDetail').innerHTML = `<div><b>Wave ${n}${pv.label ? ' — ' + pv.label : ''}</b></div>` + pv.entries.map(({ id, count }) => {
      const b = ENEMIES[id];
      const weak = BEATEN_BY[b.el];
      const counter = weak ? `weak to ${GLYPH[weak]} ${weak}` : 'no element edge';
      return `<div>${count}× ${b.name} · ${GLYPH[b.el]} ${b.el} · ${b.air ? 'air' : 'ground'}${b.cute ? '' : ' · ' + counter}${b.tdesc ? ' · ' + b.tdesc : ''}</div>`;
    }).join('');
  }

  // ---------- bottom panel ----------
  function waveBtnText(): string {
    if (g.phase === 'wave') return `Wave ${g.wave} · ${g.enemies.length + g.queue.length} left`;
    if (g.wave === 0) return 'Start wave 1';
    return `Send wave ${g.wave + 1} now (auto in ${g.countdown > 0 ? Math.ceil(g.countdown) : 0}s)`;
  }

  function renderPanel() {
    const P = $('panel');
    if (g.over) { P.innerHTML = '<div class="hint">Game over.</div>'; return; }
    let body = '';
    const s = g.sel;
    if (s && 'tower' in s) {
      const t = s.tower, b = TOWERS[t.type], cost = upCost(t), st = stats(t), br = branchOf(t);
      let line = `${GLYPH[b.el]} ${b.el} · ${b.tg} · dmg ${st.dmg.toFixed(1)} · ${st.rate.toFixed(2)}/s · range ${st.range.toFixed(1)}`
        + `${st.splash ? ' · splash ' + st.splash.toFixed(1) : ''}${st.multi > 1 ? ` · ${st.multi} targets` : ''}${b.pulse ? ' · stun ' + st.stun + 's' : ''}${t.buff ? ' · ✨buffed' : ''}`;
      const a = auraOf(t);
      if (a) line = `aura +${Math.round(a.d * 100)}% dmg, +${Math.round(a.r * 100)}% speed · radius ${a.rad}`;
      if (b.gen) line = `+${st.genAmt} sugar every ${st.gen}s while a wave runs${st.tip ? ` · +${st.tip} per kill within ${RULES.tipRadius} tiles` : ''} · no attack`;
      if (st.mist) line = `mist: 30% slow to everything within ${st.range.toFixed(1)} · no shots`;
      body = `<div class="row"><div class="card"><b style="color:${b.color === '#4a4652' ? '#c9c2d2' : b.color}">${b.name} · Lv${t.lvl + 1}${br ? ' ' + br.name : ''}</b><small>${line}</small></div>`;
      if (t.lvl === 0) body += `<button class="btn2" data-a="up" data-cost="${cost}">Upgrade<small>🍬${cost}</small></button>`;
      else if (t.lvl === 1) {
        body += b.branches.map((B, i) =>
          `<button class="btn2" data-a="branch" data-b="${i === 0 ? 'a' : 'b'}" data-cost="${cost}" style="min-width:0;flex:1"><b style="font-size:12px">${B.name}</b><small style="color:var(--muted)">${B.desc}</small><small>🍬${cost}</small></button>`).join('');
      } else body += `<button class="btn2" disabled>MAX</button>`;
      body += `<button class="btn2" data-a="sell">Sell<small>🍬${t.spent}</small></button></div>`;
    } else {
      body = '<div class="row">' + LOADOUT.map((k) => {
        const b = TOWERS[k];
        const tg = b.tg === 'both' ? 'G+A' : b.tg === 'air' ? 'AIR' : b.tg === 'none' ? 'ECO' : 'GND';
        return `<button class="slot ${s ? 'ready' : ''}" data-a="build" data-t="${k}" data-cost="${b.cost}" style="--c:${b.color}"><span class="tg">${tg}</span><span class="dot">${GLYPH[b.el]}</span><b>${b.name}</b><small>🍬${b.cost}</small></button>`;
      }).join('') + '</div>';
      body += `<div class="hint">${s ? 'Pick a guardian for this pad.' : 'Tap a pad to build · tap a guardian to upgrade'}</div>`;
    }
    const waveBtn = `<button id="waveBtn" ${g.phase === 'build' ? 'data-a="next"' : 'disabled'}>${waveBtnText()}</button>`;
    const loadout = !(s && 'tower' in s);
    P.innerHTML = `<div class="top${loadout ? ' loadout' : ''}">${body}</div><div class="row" style="margin-top:6px">${waveBtn}</div>`;
    lastWaveText = waveBtnText();
    refreshAfford();
  }
  function refreshAfford() {
    document.querySelectorAll<HTMLButtonElement>('#panel [data-cost]').forEach((b) => { b.disabled = g.gold < +b.dataset.cost!; });
  }
  let lastWaveText = '';
  function refreshWaveBtn() {
    const txt = waveBtnText();
    if (txt === lastWaveText) return;
    lastWaveText = txt;
    const nb = document.getElementById('waveBtn');
    if (nb) nb.textContent = txt;
  }

  function renderEnd() {
    if (!g.over) { $('end').classList.remove('show'); return; }
    $('endTitle').textContent = g.won ? 'Shop safe!' : 'The shop was eaten';
    $('endStars').textContent = g.won ? '★'.repeat(g.stars) + '☆'.repeat(3 - g.stars) : '';
    $('endBody').innerHTML = g.won
      ? `${g.map.def.name} · ${g.jars} jars left · ${g.towers.length} guardians<br>Star Candy +${g.starCandy} (meta not in this slice)`
      : `${g.map.def.name} · reached wave ${g.wave}. Check the preview: match element and ground/air.`;
    $('end').classList.add('show');
  }

  function renderAll() { renderMaps(); renderPreview(); renderPanel(); renderEnd(); updateHud(); }
  g.onToast = toast;
  g.onChange = () => { renderPreview(); renderPanel(); renderEnd(); };

  // ---------- input ----------
  $('panel').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('[data-a]');
    if (!b || b.disabled) return;
    const a = b.dataset.a, s = g.sel, t = s && 'tower' in s ? s.tower : null;
    if (a === 'next') g.startWave();
    else if (a === 'build') {
      if (!s || 'tower' in s) { toast('Tap a grass pad first'); return; }
      g.build(s.x, s.y, b.dataset.t as TowerId);
    } else if (a === 'up' && t) g.upgrade(t);
    else if (a === 'branch' && t) g.chooseBranch(t, b.dataset.b as 'a' | 'b');
    else if (a === 'sell' && t) g.sell(t);
    updateHud();
  });
  $('maps').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('[data-m]');
    if (!b || b.dataset.m === g.mapKey) return;
    g.reset(b.dataset.m as MapId);
    $('speedBtn').textContent = '1×'; $('pvDetail').classList.remove('on');
    renderAll();
    toast(g.map.def.name + ' — fresh start');
  });
  cv.addEventListener('pointerdown', (ev) => {
    const r = cv.getBoundingClientRect();
    g.tap((ev.clientX - r.left - view.ox) / view.cell, (ev.clientY - r.top - view.oy) / view.cell);
  });
  $('speedBtn').addEventListener('click', () => {
    g.speed = g.speed === 1 ? 2 : g.speed === 2 ? 3 : 1;
    $('speedBtn').textContent = g.speed + '×';
  });
  $('helpBtn').addEventListener('click', () => $('help').classList.add('show'));
  $('closeHelp').addEventListener('click', () => $('help').classList.remove('show'));
  $('preview').addEventListener('click', () => $('pvDetail').classList.toggle('on'));
  $('restartBtn').addEventListener('click', () => { g.reset(); $('speedBtn').textContent = '1×'; renderAll(); });
  new ResizeObserver(resize).observe($('wrap'));

  // ---------- loop ----------
  let last = performance.now();
  function loop(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); }
    if (!$('help').classList.contains('show')) for (let i = 0; i < g.speed; i++) g.update(dt);
    updateHud(); refreshWaveBtn();
    draw(ctx, g, view);
    requestAnimationFrame(loop);
  }
  $('waveMax').textContent = String(RULES.wavesPerLevel);
  resize(); renderAll();
  requestAnimationFrame(loop);
  return g;
}
