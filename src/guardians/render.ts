import { drawMochi } from '../core/drawMochi';
import { COLS, ROWS } from '../data/maps';
import { TOWERS } from '../data/towers';
import type { EnemyInst, Game } from './game';
import { auraOf, branchOf, stats, type TowerInst } from './towers';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

function drawTree(ctx: Ctx, x: number, y: number, cell: number) {
  const cx = x * cell + cell / 2, cy = y * cell + cell / 2;
  ctx.fillStyle = '#5a3b22'; ctx.fillRect(cx - cell * 0.06, cy, cell * 0.12, cell * 0.3);
  ctx.fillStyle = '#2f6b3a'; ctx.beginPath(); ctx.arc(cx, cy - cell * 0.05, cell * 0.3, 0, TAU); ctx.fill();
  ctx.fillStyle = '#3f8a4a'; ctx.beginPath(); ctx.arc(cx - cell * 0.1, cy - cell * 0.15, cell * 0.2, 0, TAU); ctx.fill();
}

function drawRock(ctx: Ctx, x: number, y: number, cell: number) {
  const cx = x * cell + cell / 2, cy = y * cell + cell / 2;
  ctx.fillStyle = '#6d6a73'; ctx.beginPath();
  ctx.moveTo(cx - cell * 0.32, cy + cell * 0.22); ctx.lineTo(cx - cell * 0.2, cy - cell * 0.18); ctx.lineTo(cx + cell * 0.08, cy - cell * 0.28);
  ctx.lineTo(cx + cell * 0.32, cy + cell * 0.05); ctx.lineTo(cx + cell * 0.22, cy + cell * 0.25); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8c8893'; ctx.beginPath();
  ctx.moveTo(cx - cell * 0.2, cy - cell * 0.18); ctx.lineTo(cx + cell * 0.08, cy - cell * 0.28); ctx.lineTo(cx + cell * 0.1, cy - cell * 0.05); ctx.closePath(); ctx.fill();
}

function tower(ctx: Ctx, g: Game, t: TowerInst, cell: number) {
  const b = TOWERS[t.type];
  drawMochi(
    ctx,
    { kind: 'guardian', id: t.type, el: b.el, color: b.color, aura: !!b.aura, lvl: t.lvl, branch: t.branch, branchName: branchOf(t)?.name },
    { cell, clock: g.clock, x: t.x, y: t.y, squash: t.squash, angle: t.angle, buffed: !!t.buff, mistRange: stats(t).mist ? stats(t).range : undefined },
  );
}

function enemy(ctx: Ctx, g: Game, e: EnemyInst, cell: number) {
  drawMochi(
    ctx,
    { kind: 'enemy', id: e.type, el: e.el, size: e.size, air: e.air, boss: e.boss, cute: e.cute, color: e.color, homeGold: e.homeGold },
    {
      cell, clock: g.clock, x: e.x, y: e.y, bob: e.bob, flash: e.flash > 0, burning: e.burnT > 0,
      slowed: e.slow > 0 || e.mist > 0, stunned: e.stun > 0, bubble: e.bubble > 0, hpFrac: e.hp / e.maxHp,
    },
  );
}

export function draw(ctx: Ctx, g: Game, cell: number): void {
  const W = cell * COLS, H = cell * ROWS, map = g.map;
  ctx.clearRect(0, 0, W, H);

  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const k = map.tileKind(x, y);
      ctx.fillStyle = k === 'path' ? ((x + y) % 2 ? '#8a7558' : '#927c5e') : ((x + y) % 2 ? '#4f7a3f' : '#558444');
      ctx.fillRect(x * cell, y * cell, cell, cell);
      if (k === 'pad') {
        ctx.fillStyle = 'rgba(0,0,0,.08)';
        ctx.beginPath(); ctx.ellipse(x * cell + cell / 2, y * cell + cell * 0.62, cell * 0.36, cell * 0.22, 0, 0, TAU); ctx.fill();
      } else if (k === 'tree') drawTree(ctx, x, y, cell);
      else if (k === 'rock') drawRock(ctx, x, y, cell);
    }

  ctx.font = `${cell * 0.5}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const [x, y] of map.entrances) ctx.fillText('🚪', (x + 0.5) * cell, (y + 0.5) * cell);
  for (const [x, y] of map.exits) ctx.fillText('🏠', (x + 0.5) * cell, (y + 0.5) * cell);
  if (map.lanes.length > 1 && g.phase === 'wave') {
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
  for (const o of objs) o.d();

  for (const p of g.proj) {
    ctx.fillStyle = TOWERS[p.t.type].color; ctx.strokeStyle = '#2a2430'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(p.x * cell, p.y * cell, cell * (TOWERS[p.t.type].splash ? 0.13 : 0.08), 0, TAU); ctx.fill(); ctx.stroke();
  }
  for (const e of air) enemy(ctx, g, e, cell);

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
    if (f.ring) {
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
}
