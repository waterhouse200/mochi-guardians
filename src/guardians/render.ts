import { EL_COLOR } from '../data/elements';
import { HEROES } from '../data/heroes';
import { drawMochi } from '../core/drawMochi';
import { COLS, ROWS } from '../data/maps';
import { TOWERS } from '../data/towers';
import type { EnemyInst, Game } from './game';
import { auraOf, stats, type TowerInst } from './towers';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

function drawTree(ctx: Ctx, x: number, y: number, cell: number, crown: [string, string] = ['#2f6b3a', '#3f8a4a']) {
  const cx = x * cell + cell / 2, cy = y * cell + cell / 2;
  ctx.fillStyle = '#5a3b22'; ctx.fillRect(cx - cell * 0.06, cy, cell * 0.12, cell * 0.3);
  ctx.fillStyle = crown[0]; ctx.beginPath(); ctx.arc(cx, cy - cell * 0.05, cell * 0.3, 0, TAU); ctx.fill();
  ctx.fillStyle = crown[1]; ctx.beginPath(); ctx.arc(cx - cell * 0.1, cy - cell * 0.15, cell * 0.2, 0, TAU); ctx.fill();
}

function drawRock(ctx: Ctx, x: number, y: number, cell: number) {
  const cx = x * cell + cell / 2, cy = y * cell + cell / 2;
  ctx.fillStyle = '#6d6a73'; ctx.beginPath();
  ctx.moveTo(cx - cell * 0.32, cy + cell * 0.22); ctx.lineTo(cx - cell * 0.2, cy - cell * 0.18); ctx.lineTo(cx + cell * 0.08, cy - cell * 0.28);
  ctx.lineTo(cx + cell * 0.32, cy + cell * 0.05); ctx.lineTo(cx + cell * 0.22, cy + cell * 0.25); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8c8893'; ctx.beginPath();
  ctx.moveTo(cx - cell * 0.2, cy - cell * 0.18); ctx.lineTo(cx + cell * 0.08, cy - cell * 0.28); ctx.lineTo(cx + cell * 0.1, cy - cell * 0.05); ctx.closePath(); ctx.fill();
}

/** Entrance marker: a kine (mochi mallet) with a lump of mochi stuck to it. */
function drawHammer(ctx: Ctx, x: number, y: number, cell: number, clock: number) {
  const c = cell;
  ctx.save();
  ctx.translate((x + 0.5) * c, (y + 0.55) * c);
  ctx.rotate(-0.55 + Math.sin(clock * 2 + x) * 0.12);
  ctx.lineJoin = 'round'; ctx.strokeStyle = '#4a2f18'; ctx.lineWidth = Math.max(1, c * 0.035);
  // handle
  ctx.fillStyle = '#a9743f';
  ctx.beginPath(); ctx.roundRect(-c * 0.045, -c * 0.12, c * 0.09, c * 0.5, c * 0.04); ctx.fill(); ctx.stroke();
  // head
  ctx.fillStyle = '#c98f52';
  ctx.beginPath(); ctx.roundRect(-c * 0.3, -c * 0.34, c * 0.6, c * 0.26, c * 0.07); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e6c08a';
  ctx.beginPath(); ctx.ellipse(c * 0.27, -c * 0.21, c * 0.05, c * 0.11, 0, 0, TAU); ctx.fill();
  // mochi lump on the striking end, with a tiny face
  ctx.fillStyle = '#fff7ef';
  ctx.beginPath(); ctx.ellipse(-c * 0.31, -c * 0.2, c * 0.1, c * 0.15, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(74,47,24,.35)'; ctx.stroke();
  ctx.fillStyle = '#2a2430';
  ctx.beginPath(); ctx.arc(-c * 0.33, -c * 0.25, c * 0.016, 0, TAU); ctx.arc(-c * 0.33, -c * 0.16, c * 0.016, 0, TAU); ctx.fill();
  ctx.restore();
}

/** Exit marker: a smiling Snack Jar with a pink mochi inside. */
function drawJar(ctx: Ctx, x: number, y: number, cell: number, clock: number) {
  const c = cell, bob = Math.sin(clock * 2.5 + y) * c * 0.02;
  ctx.save();
  ctx.translate((x + 0.5) * c, (y + 0.5) * c + bob);
  ctx.fillStyle = 'rgba(0,0,0,.2)';
  ctx.beginPath(); ctx.ellipse(0, c * 0.36 - bob, c * 0.3, c * 0.08, 0, 0, TAU); ctx.fill();
  // glass
  ctx.beginPath(); ctx.roundRect(-c * 0.27, -c * 0.2, c * 0.54, c * 0.55, c * 0.14);
  ctx.fillStyle = 'rgba(233,244,255,.55)'; ctx.fill();
  // mochi inside
  ctx.save(); ctx.clip();
  ctx.fillStyle = '#ffb6c9';
  ctx.beginPath(); ctx.ellipse(0, c * 0.3, c * 0.34, c * 0.3, 0, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#f3f8ff'; ctx.lineWidth = Math.max(1, c * 0.04);
  ctx.beginPath(); ctx.roundRect(-c * 0.27, -c * 0.2, c * 0.54, c * 0.55, c * 0.14); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.7)';
  ctx.beginPath(); ctx.ellipse(-c * 0.17, -c * 0.03, c * 0.03, c * 0.1, 0.2, 0, TAU); ctx.fill();
  // lid + knob
  ctx.fillStyle = '#ef6b4a';
  ctx.beginPath(); ctx.roundRect(-c * 0.24, -c * 0.31, c * 0.48, c * 0.13, c * 0.04); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -c * 0.33, c * 0.05, 0, TAU); ctx.fill();
  // face
  ctx.fillStyle = '#2a2430'; ctx.strokeStyle = '#2a2430'; ctx.lineWidth = Math.max(1, c * 0.03); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(-c * 0.1, c * 0.1, c * 0.03, 0, TAU); ctx.arc(c * 0.1, c * 0.1, c * 0.03, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(0, c * 0.14, c * 0.05, 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.fillStyle = 'rgba(255,90,120,.5)';
  ctx.beginPath(); ctx.ellipse(-c * 0.18, c * 0.17, c * 0.04, c * 0.025, 0, 0, TAU); ctx.ellipse(c * 0.18, c * 0.17, c * 0.04, c * 0.025, 0, 0, TAU); ctx.fill();
  ctx.restore();
}

/** Where the 9×13 board sits inside the canvas. */
export interface View {
  /** Pixels per tile. */
  cell: number;
  /** Board origin inside the canvas. */
  ox: number;
  oy: number;
  /** Canvas size in CSS pixels. */
  w: number;
  h: number;
}

export function fitView(w: number, h: number): View {
  const cell = Math.max(8, Math.min(w / COLS, h / ROWS));
  return { cell, ox: (w - cell * COLS) / 2, oy: (h - cell * ROWS) / 2, w, h };
}

/** Co-op colours: Player 1 pink, Player 2 blue, shared violet. */
export const PLAYER_COLOR = ['#ff8c9a', '#6fb8ff', '#c9a0ff'] as const;

function tower(ctx: Ctx, g: Game, t: TowerInst, cell: number) {
  const b = TOWERS[t.type];
  if (g.coop) {
    // A coloured mat under each guardian shows who owns it.
    const pad = cell * 0.06;
    ctx.fillStyle = PLAYER_COLOR[t.owner]; ctx.strokeStyle = PLAYER_COLOR[t.owner];
    ctx.lineWidth = Math.max(2, cell * 0.06);
    ctx.beginPath(); ctx.roundRect(t.x * cell + pad, t.y * cell + pad, cell - pad * 2, cell - pad * 2, cell * 0.22);
    ctx.globalAlpha = 0.28; ctx.fill();
    ctx.globalAlpha = 1; ctx.stroke();
  }
  drawMochi(
    ctx,
    { kind: 'guardian', id: t.type, el: b.el, color: b.color, aura: !!b.aura, lvl: t.lvl, branch: t.branch, evo: g.meta.skin?.[t.type] ?? 0 },
    { cell, clock: g.clock, x: t.x, y: t.y, squash: t.squash, angle: t.angle, buffed: !!t.buff, mistRange: stats(t).mist ? stats(t).range : undefined },
  );  if (t.off! > 0) {
    // Knocked out by a boss: dimmed, with a countdown.
    const cx = (t.x + 0.5) * cell, cy = (t.y + 0.5) * cell;
    ctx.fillStyle = 'rgba(20,16,24,.6)';
    ctx.beginPath(); ctx.arc(cx, cy, cell * 0.46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff8c9a'; ctx.font = `bold ${cell * 0.34}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.ceil(t.off!)), cx, cy);
  }
}

function enemy(ctx: Ctx, g: Game, e: EnemyInst, cell: number) {
  drawMochi(
    ctx,
    { kind: 'enemy', id: e.type, el: e.el, size: e.size, air: e.air, boss: e.boss, cute: e.cute, color: e.color, homeGold: e.homeGold },
    {
      cell, clock: g.clock, x: e.x, y: e.y, bob: e.bob, flash: e.flash > 0, burning: e.burnT > 0,
      slowed: e.slow > 0 || e.mist > 0, stunned: e.stun > 0, bubble: e.bubble > 0, hpFrac: e.hp / e.maxHp,
      shield: e.shield > 0 ? (e.shieldEl ? EL_COLOR[e.shieldEl] : '#d8f5d0') : undefined,
    },
  );
}

export function draw(ctx: Ctx, g: Game, view: View): void {
  const { cell, ox, oy } = view, map = g.map;
  ctx.clearRect(0, 0, view.w, view.h);

  // Grass continues past the board so the field fills the whole screen.
  const th = g.theme;
  const mx = Math.ceil(ox / cell), my = Math.ceil(oy / cell);
  ctx.save();
  ctx.translate(ox, oy);
  for (let y = -my; y < ROWS + my; y++)
    for (let x = -mx; x < COLS + mx; x++) {
      if (x >= 0 && x < COLS && y >= 0 && y < ROWS) continue;
      ctx.fillStyle = th.rim[(x + y) & 1 ? 0 : 1];
      ctx.fillRect(x * cell - 0.5, y * cell - 0.5, cell + 1, cell + 1);
    }

  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const k = map.tileKind(x, y);
      ctx.fillStyle = (k === 'path' ? th.path : th.grass)[(x + y) & 1 ? 0 : 1];
      ctx.fillRect(x * cell - 0.5, y * cell - 0.5, cell + 1, cell + 1);
      if (k === 'pad') {
        ctx.fillStyle = 'rgba(0,0,0,.08)';
        ctx.beginPath(); ctx.ellipse(x * cell + cell / 2, y * cell + cell * 0.62, cell * 0.36, cell * 0.22, 0, 0, TAU); ctx.fill();
      } else if (k === 'tree') drawTree(ctx, x, y, cell, th.tree);
      else if (k === 'rock') drawRock(ctx, x, y, cell);
    }

  if (g.coop) {
    // Tint each player's ground so it is clear where they can build.
    ctx.globalAlpha = 0.28;
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) {
        if (map.isPath(x, y)) continue;
        ctx.fillStyle = PLAYER_COLOR[g.zone(x, y)];
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    ctx.globalAlpha = 1;
  }
  for (const [x, y] of map.entrances) drawHammer(ctx, x, y, cell, g.clock);
  if (g.coop && map.entrances.length === 2) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `bold ${cell * 0.24}px sans-serif`;
    map.entrances.forEach(([x, y], i) => {
      const bx = (x + 0.5) * cell, by = (y + 1.2) * cell;
      ctx.fillStyle = PLAYER_COLOR[i];
      ctx.beginPath(); ctx.roundRect(bx - cell * 0.3, by - cell * 0.17, cell * 0.6, cell * 0.34, cell * 0.1); ctx.fill();
      ctx.fillStyle = '#1b1a22'; ctx.fillText('P' + (i + 1), bx, by + 1);
    });
  }
  for (const [x, y] of map.exits) drawJar(ctx, x, y, cell, g.clock);
  if (g.hero) drawMochi(ctx, { kind: 'hero', id: g.hero.id, color: HEROES[g.hero.id].color }, { cell, clock: g.clock, x: g.hero.x, y: g.hero.y, squash: g.hero.squash, ready: g.heroReady });
  if (g.aiming) { ctx.fillStyle = 'rgba(255,138,60,.10)'; ctx.fillRect(0, 0, COLS * cell, ROWS * cell); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (map.lanes.length > 1 && g.phase === 'wave' && !g.coop) {
    const en = map.entrances[g.heavy];
    ctx.fillStyle = 'rgba(255,210,122,.9)'; ctx.font = `bold ${cell * 0.26}px sans-serif`;
    ctx.fillText('60%', (en[0] + 0.5) * cell, (en[1] + 0.5) * cell - cell * 0.42);
  }

  const sel = g.sel;
  if (sel && !('tower' in sel)) {
    ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 2.5;
    ctx.strokeRect(sel.x * cell + 2, sel.y * cell + 2, cell - 4, cell - 4);
  }
  for (const t of g.towers) {
    const a = auraOf(t);
    if (!a) continue;
    const pulse = 0.5 + 0.5 * Math.sin(g.clock * 3);
    ctx.strokeStyle = `rgba(255,210,122,${0.25 + 0.25 * pulse})`; ctx.setLineDash([6, 6]); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc((t.x + 0.5) * cell, (t.y + 0.5) * cell, a.rad * cell, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  }
  if (sel && 'tower' in sel) {
    const t = sel.tower, rr = stats(t).range * cell;
    ctx.strokeStyle = 'rgba(255,210,122,.85)'; ctx.fillStyle = 'rgba(255,210,122,.07)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc((t.x + 0.5) * cell, (t.y + 0.5) * cell, rr, 0, TAU); ctx.fill(); ctx.stroke();
  }

  // Spoiled smoke trail.
  for (const s of g.smoke) {
    const a = s.t / s.life;
    ctx.fillStyle = `rgba(90,50,120,${a * 0.5})`;
    ctx.beginPath(); ctx.arc(s.x * cell, (s.y - (1 - a) * 0.4) * cell, s.r * cell * (1.5 - a), 0, TAU); ctx.fill();
  }

  // Guardians and ground enemies sorted by depth; fliers on top.
  const objs: { y: number; d: () => void }[] = [];
  for (const t of g.towers) objs.push({ y: t.y + 0.5, d: () => tower(ctx, g, t, cell) });
  const air: EnemyInst[] = [];
  for (const e of g.enemies) {
    if (e.air) air.push(e);
    else objs.push({ y: e.y, d: () => enemy(ctx, g, e, cell) });
  }
  objs.sort((a, b) => a.y - b.y);
  // Units walk in from the board edge, not from the margin.
  ctx.save();
  ctx.beginPath(); ctx.rect(0, -cell, cell * COLS, cell * (ROWS + 1)); ctx.clip();
  for (const o of objs) o.d();

  for (const p of g.proj) {
    ctx.fillStyle = p.t ? TOWERS[p.t.type].color : '#ffc4a3'; ctx.strokeStyle = '#2a2430'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(p.x * cell, p.y * cell, cell * (p.t && TOWERS[p.t.type].splash ? 0.13 : 0.08), 0, TAU); ctx.fill(); ctx.stroke();
  }
  for (const e of air) enemy(ctx, g, e, cell);
  ctx.restore();

  // Coins arc toward the HUD.
  for (const c of g.coins) {
    const a = c.t / c.life, k = 1 - a, tx = 0.5, ty = 0.4;
    const x = c.x + (tx - c.x) * k * k + c.vx * a * 0.3, y = c.y + (ty - c.y) * k * k + c.vy * a * 0.3;
    ctx.fillStyle = '#ffd27a'; ctx.strokeStyle = '#8a6a1a';
    ctx.beginPath(); ctx.arc(x * cell, y * cell, cell * 0.09, 0, TAU); ctx.fill(); ctx.stroke();
  }
  for (const f of g.floats) {
    const a = Math.max(0, f.t / f.life);
    ctx.globalAlpha = a;
    if (f.box) {
      const k = f.box * cell;
      ctx.fillStyle = f.color; ctx.globalAlpha = a * 0.6;
      ctx.fillRect(f.x * cell - k / 2, f.y * cell - k / 2, k, k);
      ctx.globalAlpha = a; ctx.strokeStyle = '#fff1a8'; ctx.lineWidth = 3;
      ctx.strokeRect(f.x * cell - k / 2, f.y * cell - k / 2, k, k);
    } else if (f.ring) {
      ctx.strokeStyle = f.color; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(f.x * cell, f.y * cell, f.r! * cell * (1.3 - a * 0.3), 0, TAU); ctx.stroke();
    } else {
      ctx.fillStyle = f.color; ctx.font = `bold ${f.big ? cell * 0.4 : cell * 0.3}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 3;
      const yy = (f.y - (f.life - f.t) * 0.6) * cell;
      ctx.strokeText(f.text!, f.x * cell, yy); ctx.fillText(f.text!, f.x * cell, yy);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
