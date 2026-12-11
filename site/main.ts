// The Mochi Guardians website. Everything on it is drawn with the game's own drawMochi() and read from the game's
// data tables, so the cast, elements and numbers here can never drift from the game.
import { drawMochi } from '../src/core/drawMochi';
import { elMult } from '../src/core/elements';
import { EL_COLOR, GLYPH, type Element } from '../src/data/elements';
import { ENEMIES, type EnemyId } from '../src/data/enemies';
import { STAGES, THEMES } from '../src/data/stages';
import { ALL_MOCHI, DEFAULT_LOADOUT, TOWERS, type TowerId } from '../src/data/towers';
import { paintPortraits, portraitHtml } from '../src/ui/portrait';
import { LINKS } from './links';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CYCLE: Element[] = ['earth', 'water', 'fire', 'wood'];

function fit(cv: HTMLCanvasElement): { ctx: CanvasRenderingContext2D; w: number; h: number } {
  const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const ctx = cv.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}

/** One guardian, centred on (cx, cy), about `size` px across. Same framing as the game's menu portraits. */
function guardian(ctx: CanvasRenderingContext2D, id: TowerId, cx: number, cy: number, size: number, clock: number, squash: number, angle: number) {
  const b = TOWERS[id], cell = size * 1.25;
  ctx.save();
  ctx.translate(cx - cell / 2 - size * 0.07, cy - cell / 2 + size * 0.12);
  drawMochi(ctx, { kind: 'guardian', id, el: b.el, color: b.color, aura: !!b.aura, lvl: 0, branch: null, evo: 0 }, { cell, clock, x: 0, y: 0, angle, bare: true, squash });
  ctx.restore();
}

// ---------- store buttons ----------
const STORES = [
  { key: 'ios' as const, small: 'Download on the', big: 'App Store', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="18" r="1.2" fill="currentColor"/></svg>' },
  { key: 'android' as const, small: 'Get it on', big: 'Google Play', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4l13 8-13 8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>' },
];
document.querySelectorAll<HTMLElement>('[data-stores]').forEach((box) => {
  box.innerHTML = STORES.map((s) => {
    const url = LINKS[s.key], inner = `${s.icon}<span><small>${url ? s.small : 'Coming soon to the'}</small><b>${s.big}</b></span>`;
    return url ? `<a class="store" href="${url}" rel="noopener">${inner}</a>` : `<button class="store soon" type="button" data-soon="${s.big}">${inner}</button>`;
  }).join('');
});
const anyLive = !!(LINKS.ios || LINKS.android);
$('storeNote').textContent = anyLive ? 'Free to play.' : 'Not in the stores yet. The buttons go live on launch day.';
document.addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-soon]');
  if (!b) return;
  b.classList.remove('wiggle'); void b.offsetWidth; b.classList.add('wiggle');
});

// ---------- hero: the mochi yard ----------
const LAUGHS = ['Boing!', 'Hehe!', 'Mochi!', 'Squish!', 'Wheee!', 'Again!'];
interface Yarder { id: TowerId; x: number; h: number; v: number; sq: number; look: number; wait: number }
const yard: Yarder[] = DEFAULT_LOADOUT.map((id, i, a) => ({ id, x: (i + 0.5) / a.length, h: 0, v: 0, sq: 0, look: 0, wait: 1 + i * 0.6 }));
let pokes = 0, pointer: { x: number; y: number } | null = null, bubbleT = 0;
const yardCv = $<HTMLCanvasElement>('yard');
const hill = (x: number, w: number, h: number) => h - 26 - Math.sin(x * Math.PI) * Math.min(46, w * 0.07);
const yardSize = (w: number) => Math.max(44, Math.min(92, w / 7.2));

function hop(m: Yarder, power = 1) { if (m.h < 2) { m.v = 330 * power; m.sq = -0.5; } }
function yardPos(ev: PointerEvent) { const r = yardCv.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
yardCv.addEventListener('pointermove', (ev) => { pointer = yardPos(ev); });
yardCv.addEventListener('pointerleave', () => { pointer = null; });
yardCv.addEventListener('pointerdown', (ev) => {
  const p = yardPos(ev), w = yardCv.clientWidth, h = yardCv.clientHeight, S = yardSize(w);
  let best: Yarder | null = null, bd = S * 0.9;
  for (const m of yard) { const d = Math.hypot(m.x * w - p.x, hill(m.x, w, h) - S * 0.45 - m.h - p.y); if (d < bd) { bd = d; best = m; } }
  if (!best) { yard.forEach((m, i) => setTimeout(() => hop(m, 0.7), i * 60)); return; }
  hop(best, 1.25);
  // Its neighbours join in a beat later.
  yard.forEach((m) => { if (m !== best) setTimeout(() => hop(m, 0.55), 90 + Math.abs(m.x - best!.x) * 420); });
  pokes++; $('pokes').textContent = `× ${pokes}`;
  const bub = $('bubble');
  bub.textContent = LAUGHS[pokes % LAUGHS.length];
  bub.style.left = `${best.x * 100}%`; bub.style.top = `${hill(best.x, w, h) - S * 1.5}px`;
  bub.classList.add('on'); bubbleT = 1.1;
});

function paintYard(clock: number, dt: number) {
  const { ctx, w, h } = fit(yardCv), S = yardSize(w);
  // The hill.
  ctx.fillStyle = '#5c9a4c';
  ctx.beginPath(); ctx.moveTo(0, h);
  for (let i = 0; i <= 40; i++) ctx.lineTo((i / 40) * w, hill(i / 40, w, h) + 4);
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4f8a41';
  ctx.beginPath(); ctx.moveTo(0, h);
  for (let i = 0; i <= 40; i++) ctx.lineTo((i / 40) * w, hill(i / 40, w, h) + 16 + Math.sin(i * 1.7) * 2);
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  for (const m of yard) {
    if (!calm) {
      m.wait -= dt;
      if (m.wait < 0) { hop(m, 0.5 + Math.random() * 0.3); m.wait = 2.5 + Math.random() * 4; }
      m.v -= 1500 * dt; m.h += m.v * dt;
      if (m.h < 0) { if (m.v < -120) m.sq = 0.9; m.h = 0; m.v = 0; }
      m.sq *= Math.pow(0.004, dt);
    }
    const gx = m.x * w, gy = hill(m.x, w, h);
    const want = pointer ? Math.atan2(pointer.y - (gy - S * 0.5), pointer.x - gx) : -0.5 + Math.sin(clock * 0.6 + m.x * 9) * 0.5;
    m.look += (want - m.look) * Math.min(1, dt * 8);
    ctx.fillStyle = `rgba(0,0,0,${0.22 - Math.min(0.14, m.h / 500)})`;
    ctx.beginPath(); ctx.ellipse(gx, gy + 2, S * (0.34 - Math.min(0.12, m.h / 700)), S * 0.09, 0, 0, Math.PI * 2); ctx.fill();
    guardian(ctx, m.id, gx, gy - S * 0.42 - m.h, S, clock + m.x * 5, m.sq, m.look);
  }
  if (bubbleT > 0) { bubbleT -= dt; if (bubbleT <= 0) $('bubble').classList.remove('on'); }
}

// ---------- stats strip ----------
$('stats').innerHTML = [
  [ALL_MOCHI.length, 'mochi to collect'], [STAGES.count, 'stages'], [THEMES.length, 'worlds'], [200, 'wave Challenge'], [2, 'player co-op'],
].map(([n, t]) => `<div><b data-count="${n}">0</b><span>${t}</span></div>`).join('');

// ---------- cast ----------
let castEl: Element | 'all' = 'all';
const tgText = (id: TowerId) => { const tg = TOWERS[id].tg; return tg === 'both' ? 'Air + Land' : tg === 'air' ? 'Air' : 'Land'; };
function renderCast() {
  const els = ['all', ...CYCLE, 'neutral'] as const;
  $('elChips').innerHTML = els.map((e) => `<button class="chip ${e === castEl ? 'on' : ''}" data-el="${e}" ${e === 'all' ? '' : `style="--c:${EL_COLOR[e]}"`}>${e === 'all' ? 'All' : `<i>${GLYPH[e]}</i>${cap(e)}`}</button>`).join('');
  $('castGrid').innerHTML = ALL_MOCHI.filter((k) => castEl === 'all' || TOWERS[k].el === castEl).map((k) => {
    const b = TOWERS[k];
    return `<button class="card" data-card="${k}" style="--c:${EL_COLOR[b.el]}">
      <span class="cardArt">${portraitHtml(k, 92)}</span>
      <b>${b.name}</b>
      <span class="tag"><i>${GLYPH[b.el]}</i>${cap(b.el)} · ${tgText(k)}</span>
      <span class="more"><em>${b.mochi}</em>${b.desc}</span>
    </button>`;
  }).join('');
}
renderCast();
$('elChips').addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-el]');
  if (b) { castEl = b.dataset.el as Element | 'all'; renderCast(); }
});
$('castGrid').addEventListener('click', (ev) => {
  const c = (ev.target as HTMLElement).closest<HTMLElement>('[data-card]');
  if (!c) return;
  const was = c.classList.contains('open');
  $('castGrid').querySelectorAll('.card.open').forEach((x) => x.classList.remove('open'));
  if (!was) c.classList.add('open');
});
// Cards lean toward the pointer.
$('castGrid').addEventListener('pointermove', (ev) => {
  const c = (ev.target as HTMLElement).closest<HTMLElement>('[data-card]');
  if (!c || calm || ev.pointerType === 'touch') return;
  const r = c.getBoundingClientRect();
  c.style.setProperty('--rx', `${((ev.clientY - r.top) / r.height - 0.5) * -10}deg`);
  c.style.setProperty('--ry', `${((ev.clientX - r.left) / r.width - 0.5) * 12}deg`);
});
$('castGrid').addEventListener('pointerout', (ev) => {
  const c = (ev.target as HTMLElement).closest<HTMLElement>('[data-card]');
  if (c) { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); }
});

// ---------- element ring ----------
let ringEl: Element = 'fire';
function renderRing() {
  const pos = [[50, 8], [92, 50], [50, 92], [8, 50]];
  $('ring').innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${CYCLE.map((e, i) => {
    const [x1, y1] = pos[i], [x2, y2] = pos[(i + 1) % 4], on = e === ringEl;
    const mx = (x1 + x2) / 2 + (50 - (x1 + x2) / 2) * -0.32, my = (y1 + y2) / 2 + (50 - (y1 + y2) / 2) * -0.32;
    return `<path d="M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}" class="${on ? 'on' : ''}" style="--c:${EL_COLOR[e]}"/>`;
  }).join('')}</svg>` + CYCLE.map((e, i) => `<button class="orb ${e === ringEl ? 'on' : ''}" data-ring="${e}" style="--c:${EL_COLOR[e]};left:${pos[i][0]}%;top:${pos[i][1]}%"><i>${GLYPH[e]}</i><b>${cap(e)}</b></button>`).join('')
    + `<button class="orb mid ${ringEl === 'neutral' ? 'on' : ''}" data-ring="neutral" style="--c:${EL_COLOR.neutral};left:50%;top:50%"><i>${GLYPH.neutral}</i><b>Neutral</b></button>`;
  const name = (e: Element) => `<b style="color:${EL_COLOR[e]}">${GLYPH[e]} ${cap(e)}</b>`;
  const strong = CYCLE.filter((d) => elMult(ringEl, d) > 1), weak = CYCLE.filter((d) => elMult(ringEl, d) < 1);
  const team = ALL_MOCHI.filter((k) => TOWERS[k].el === ringEl);
  $('ringInfo').innerHTML = `<h3 style="color:${EL_COLOR[ringEl]}">${GLYPH[ringEl]} ${cap(ringEl)}</h3>` + (ringEl === 'neutral'
    ? '<p>Hits everything for normal damage, and takes normal damage from everything. Never the best pick, never the wrong one.</p>'
    : `<p>Hits ${strong.map(name).join(', ')} for <b>×${elMult(ringEl, strong[0])}</b> damage.</p><p>${weak.map(name).join(', ')} shrugs it off: <b>×${elMult(ringEl, weak[0])}</b>.</p>`)
    + `<div class="ringTeam">${team.map((k) => `<span>${portraitHtml(k, 52)}<small>${TOWERS[k].name}</small></span>`).join('')}</div>`;
}
renderRing();
$('ring').addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-ring]');
  if (b) { ringEl = b.dataset.ring as Element; renderRing(); }
});

// ---------- modes ----------
$('bento').innerHTML = [
  { k: 'pip' as TowerId, t: 'The Journey', d: `${STAGES.count} stages across ${THEMES.length} worlds, each with its own Spoiled and a boss on wave 10. Easy, Hard and Hell.`, c: 'a' },
  { k: 'goma' as TowerId, t: '200-Wave Challenge', d: 'One maze, 200 waves, a perk every few waves. How deep can your team go?', c: 'b' },
  { k: 'mimi' as TowerId, t: 'Co-op', d: 'Two players, one board. Each brings their own team and their own Sugar.', c: 'c' },
].map((m) => `<article class="tile ${m.c}">${portraitHtml(m.k, 76)}<h3>${m.t}</h3><p>${m.d}</p></article>`).join('')
  + `<article class="tile worlds"><h3>${THEMES.length} worlds</h3><div class="worldRow">${THEMES.map((t) => `<span style="background:linear-gradient(${t.sky[0]},${t.sky[1]})"><i style="background:${t.grass[1]}"></i><small>${t.name}</small></span>`).join('')}</div></article>`;

// ---------- mini game: guard the jar ----------
interface Foe { id: EnemyId; x: number; lane: number; sp: number; pop: number; bob: number }
const gameCv = $<HTMLCanvasElement>('game');
const WAVE: EnemyId[] = ['crumb', 'crumb', 'rush', 'crumb', 'bat', 'rush', 'spark', 'crumb', 'bat'];
const game = { on: false, t: 0, score: 0, jars: 3, foes: [] as Foe[], next: 0, n: 0, puffs: [] as { x: number; y: number; t: number }[], shake: 0 };
const CELL = 104;
function foeXY(f: Foe, w: number, h: number): [number, number] {
  const e = ENEMIES[f.id];
  return [f.x * (w - 70), h * (0.36 + f.lane * 0.3) - (e.air ? 30 + Math.sin(game.t * 5 + f.bob) * 6 : 0)];
}
function startGame() {
  Object.assign(game, { on: true, t: 0, score: 0, jars: 3, foes: [], next: 0.3, n: 0, puffs: [], shake: 0 });
  $('gOver').classList.remove('show'); hud();
}
function endGame() {
  game.on = false;
  $('gMsg').textContent = game.jars > 0 ? `Jar safe! You bonked ${game.score} Spoiled.` : `The jar is empty. You bonked ${game.score}.`;
  $('gStart').textContent = 'Play again'; $('gOver').classList.add('show');
}
function hud() { $('gScore').textContent = String(game.score); $('gJars').textContent = String(game.jars); $('gTime').textContent = String(Math.max(0, Math.ceil(30 - game.t))); }
$('gStart').addEventListener('click', startGame);
gameCv.addEventListener('pointerdown', (ev) => {
  if (!game.on) return;
  const r = gameCv.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top;
  let best: Foe | null = null, bd = 44;
  for (const f of game.foes) { if (f.pop) continue; const [x, y] = foeXY(f, r.width, r.height), d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; best = f; } }
  if (best) { best.pop = 0.001; game.score++; const [x, y] = foeXY(best, r.width, r.height); game.puffs.push({ x, y, t: 0 }); hud(); }
});
function paintGame(clock: number, dt: number) {
  const { ctx, w, h } = fit(gameCv);
  if (game.on) {
    game.t += dt; game.next -= dt;
    if (game.next <= 0 && game.t < 28) {
      const id = WAVE[game.n % WAVE.length];
      game.foes.push({ id, x: -0.06, lane: game.n % 2, sp: (0.13 + ENEMIES[id].sp * 0.035) * (1 + game.t / 45), pop: 0, bob: game.n });
      game.n++; game.next = Math.max(0.38, 1.05 - game.t * 0.022);
    }
    for (const f of game.foes) {
      if (f.pop) { f.pop += dt; continue; }
      f.x += f.sp * dt;
      if (f.x >= 1) { f.pop = 9; game.jars--; game.shake = 0.35; hud(); }
    }
    game.foes = game.foes.filter((f) => f.pop < 0.25);
    hud();
    if (game.jars <= 0 || (game.t >= 30 && !game.foes.length)) endGame();
  }
  // Lanes.
  for (let l = 0; l < 2; l++) {
    const y = h * (0.36 + l * 0.3);
    ctx.fillStyle = l ? '#927c5e' : '#8a7558';
    ctx.beginPath(); ctx.roundRect(-20, y - 22, w - 30, 46, 23); ctx.fill();
  }
  // The jar.
  game.shake = Math.max(0, game.shake - dt);
  const jx = w - 46 + Math.sin(clock * 60) * game.shake * 14, jy = h * 0.5;
  ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(jx, jy + 50, 34, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fbe6c8'; ctx.strokeStyle = '#3a2a22'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(jx - 30, jy - 38, 60, 86, 16); ctx.fill(); ctx.stroke();
  const fill = (game.jars / 3) * 66;
  ctx.fillStyle = '#f08aa6'; ctx.beginPath(); ctx.roundRect(jx - 24, jy + 42 - fill, 48, fill, 10); ctx.fill();
  ctx.fillStyle = '#c9794a'; ctx.beginPath(); ctx.roundRect(jx - 34, jy - 52, 68, 18, 8); ctx.fill(); ctx.stroke();
  for (const f of game.foes) {
    const e = ENEMIES[f.id], [x, y] = foeXY(f, w, h);
    ctx.save();
    if (f.pop) { ctx.globalAlpha = Math.max(0, 1 - f.pop / 0.25); ctx.translate(x, y); ctx.scale(1 + f.pop * 3, 1 + f.pop * 3); ctx.translate(-x, -y); }
    drawMochi(ctx, { kind: 'enemy', id: e.id, el: e.el, size: e.size, air: e.air }, { cell: CELL, clock, x: x / CELL, y: y / CELL, bob: f.bob });
    ctx.restore();
  }
  game.puffs = game.puffs.filter((p) => (p.t += dt) < 0.4);
  for (const p of game.puffs) {
    ctx.strokeStyle = `rgba(255,230,150,${1 - p.t / 0.4})`; ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r0 = 14 + p.t * 60, r1 = r0 + 10; ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * r0, p.y + Math.sin(a) * r0); ctx.lineTo(p.x + Math.cos(a) * r1, p.y + Math.sin(a) * r1); ctx.stroke(); }
  }
}
$('gOver').classList.add('show');

// ---------- the sky walks through the five worlds as you scroll ----------
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
function paintSky() {
  const max = document.documentElement.scrollHeight - innerHeight, p = max > 0 ? Math.min(0.999, scrollY / max) * (THEMES.length - 1) : 0;
  const i = Math.floor(p), t = p - i, a = THEMES[i], b = THEMES[Math.min(THEMES.length - 1, i + 1)];
  const root = document.documentElement.style;
  root.setProperty('--sky1', mix(a.sky[0], b.sky[0], t)); root.setProperty('--sky2', mix(a.sky[1], b.sky[1], t));
  root.setProperty('--scroll', String(max > 0 ? scrollY / max : 0));
  document.querySelector('.nav')!.classList.toggle('stuck', scrollY > 20);
}
addEventListener('scroll', paintSky, { passive: true }); paintSky();

// ---------- reveal on scroll, counting numbers ----------
const io = new IntersectionObserver((list) => {
  for (const e of list) {
    if (!e.isIntersecting) continue;
    e.target.classList.add('in'); io.unobserve(e.target);
    e.target.querySelectorAll<HTMLElement>('[data-count]').forEach((b) => {
      const to = +b.dataset.count!, t0 = performance.now();
      const step = (now: number) => { const k = calm ? 1 : Math.min(1, (now - t0) / 900); b.textContent = String(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }
}, { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

// ---------- one loop for every canvas ----------
let last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000), clock = now / 1000; last = now;
  paintYard(clock, dt);
  paintGame(clock, dt);
  paintPortraits(document.body, calm ? 0 : clock);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
