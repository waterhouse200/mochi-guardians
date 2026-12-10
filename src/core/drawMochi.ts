// The single place every mochi (guardian or Spoiled) is drawn. Real sprites replace this later.
import { EL_COLOR, GLYPH, SPOIL_COLOR, type Element } from '../data/elements';

export interface GuardianUnit {
  kind: 'guardian';
  id: string;
  el: Element;
  color: string;
  aura?: boolean;
  /** 0-based level (0 = Lv1). */
  lvl: number;
  branch: 'a' | 'b' | null;
  branchName?: string;
}

export interface EnemyUnit {
  kind: 'enemy';
  id: string;
  el: Element;
  /** Radius in tiles. */
  size: number;
  air: boolean;
  boss?: boolean;
  cute?: boolean;
  color?: string;
  homeGold?: number;
}

export type MochiUnit = GuardianUnit | EnemyUnit;

export interface MochiState {
  /** Pixels per tile. */
  cell: number;
  clock: number;
  /** Tile coords. Guardians: tile origin. Enemies: position on the path. */
  x: number;
  y: number;
  squash?: number;
  angle?: number;
  buffed?: boolean;
  /** Mist ring radius in tiles (Mimi's Mist branch). */
  mistRange?: number;
  /** Random phase for the air bob. */
  bob?: number;
  flash?: boolean;
  burning?: boolean;
  slowed?: boolean;
  stunned?: boolean;
  bubble?: boolean;
  /** 0..1, draws an HP bar when set. */
  hpFrac?: number;
}

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const INK = '#2a2430';

function blob(ctx: Ctx, x: number, y: number, r: number, color: string, o: { squash?: number; bob?: number; stroke?: string | null } = {}) {
  const sq = o.squash || 0, bob = o.bob || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1 + sq * 0.25, 1 - sq * 0.25 - bob * 0.03);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-r, 0);
  ctx.bezierCurveTo(-r, -r * 1.05, r, -r * 1.05, r, 0);
  ctx.bezierCurveTo(r, r * 0.85, -r, r * 0.85, -r, 0);
  ctx.closePath();
  ctx.fill();
  if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = 2; ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,.25)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.35, -r * 0.45, r * 0.22, r * 0.14, -0.5, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function face(ctx: Ctx, x: number, y: number, r: number, kind: 'happy' | 'spoiled' | 'cute') {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = INK; ctx.fillStyle = INK;
  ctx.lineWidth = Math.max(1.2, r * 0.12); ctx.lineCap = 'round';
  if (kind === 'happy') {
    ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.05, r * 0.18, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(r * 0.35, -r * 0.05, r * 0.18, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.fillStyle = 'rgba(255,120,140,.45)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.55, r * 0.2, r * 0.14, r * 0.08, 0, 0, TAU);
    ctx.ellipse(r * 0.55, r * 0.2, r * 0.14, r * 0.08, 0, 0, TAU);
    ctx.fill();
  } else if (kind === 'spoiled') {
    ctx.beginPath(); ctx.arc(-r * 0.4, -r * 0.25, r * 0.08, 0, TAU); ctx.arc(r * 0.4, -r * 0.25, r * 0.08, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1a1420';
    ctx.beginPath(); ctx.ellipse(0, r * 0.25, r * 0.42, r * 0.3, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f3eee4';
    ctx.fillRect(-r * 0.3, r * 0.02, r * 0.14, r * 0.12);
    ctx.fillRect(r * 0.16, r * 0.02, r * 0.14, r * 0.12);
  } else {
    ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.1, r * 0.1, 0, TAU); ctx.arc(r * 0.35, -r * 0.1, r * 0.1, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(0, r * 0.2, r * 0.15, 0.2, Math.PI - 0.2); ctx.stroke();
  }
  ctx.restore();
}

/** Unique prop per guardian, drawn around (0,0) after translate to the body centre. */
function prop(ctx: Ctx, u: GuardianUnit, r: number, ang: number) {
  const B = u.lvl === 2 && u.branch === 'b';
  ctx.strokeStyle = '#6b4b2a'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  switch (u.id) {
    case 'pip': // tiny bow
      ctx.rotate(ang);
      ctx.beginPath(); ctx.arc(r * 0.9, 0, r * 0.55, -1.2, 1.2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(r * 0.9 + r * 0.55 * Math.cos(-1.2), r * 0.55 * Math.sin(-1.2));
      ctx.lineTo(r * 0.9 + r * 0.55 * Math.cos(1.2), r * 0.55 * Math.sin(1.2));
      ctx.strokeStyle = '#e8d9bf'; ctx.lineWidth = 1; ctx.stroke();
      if (B) { ctx.strokeStyle = '#6b4b2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(r * 0.9, 0, r * 0.75, -1.1, 1.1); ctx.stroke(); }
      break;
    case 'ichi': // cannon
      ctx.rotate(ang);
      ctx.fillStyle = '#3b3340'; ctx.fillRect(r * 0.3, -r * 0.22, r * 1.1, r * 0.44);
      if (B) ctx.fillRect(r * 0.3, -r * 0.5, r * 1.0, r * 0.2);
      ctx.fillStyle = '#ffd27a'; ctx.fillRect(-r * 0.1, -r * 0.1, r * 0.2, r * 0.2);
      break;
    case 'mimi': // glass wand
      ctx.rotate(ang);
      ctx.beginPath(); ctx.moveTo(r * 0.5, r * 0.3); ctx.lineTo(r * 1.2, -r * 0.3); ctx.stroke();
      ctx.fillStyle = 'rgba(180,230,255,.9)';
      ctx.beginPath(); ctx.arc(r * 1.25, -r * 0.35, r * 0.22, 0, TAU); ctx.fill();
      break;
    case 'goma': // kite launcher
      ctx.strokeStyle = '#8a8390';
      ctx.beginPath(); ctx.moveTo(0, -r * 0.8); ctx.lineTo(0, -r * 1.7); ctx.stroke();
      ctx.fillStyle = '#ff9f68';
      ctx.beginPath(); ctx.moveTo(0, -r * 2.2); ctx.lineTo(r * 0.5, -r * 1.7); ctx.lineTo(0, -r * 1.2); ctx.lineTo(-r * 0.5, -r * 1.7); ctx.closePath(); ctx.fill();
      break;
    case 'wabi': // lantern
      ctx.fillStyle = '#b55a3c';
      ctx.beginPath(); ctx.ellipse(r * 0.9, r * 0.35, r * 0.35, r * 0.25, 0, 0, TAU); ctx.fill();
      break;
    case 'mitsu': // syrup jar
      ctx.fillStyle = '#e9eef5'; ctx.fillRect(r * 0.55, -r * 0.1, r * 0.6, r * 0.7);
      ctx.fillStyle = '#d9534f'; ctx.fillRect(r * 0.5, -r * 0.3, r * 0.7, r * 0.25);
      ctx.fillStyle = '#f6c86a'; ctx.fillRect(r * 0.6, r * 0.1, r * 0.5, r * 0.45);
      break;
  }
}

function drawGuardian(ctx: Ctx, u: GuardianUnit, s: MochiState) {
  const { cell, clock } = s;
  const cx = (s.x + 0.5) * cell, cy = (s.y + 0.5) * cell;
  const r = cell * (0.26 + 0.04 * u.lvl);
  const bob = Math.sin((clock * TAU) / 1.2 + s.x * 1.7 + s.y * 2.3);
  const squash = s.squash || 0;

  ctx.fillStyle = '#2b3a26';
  ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.6, r * 1.25, r * 0.45, 0, 0, TAU); ctx.fill();
  if (s.buffed) {
    ctx.save();
    ctx.shadowColor = '#ffd27a'; ctx.shadowBlur = 12;
    ctx.strokeStyle = 'rgba(255,210,122,.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.6, r * 1.25, r * 0.45, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  if (u.id === 'taro') {
    // A little crew of stompers, each with a mallet.
    const sr = r * 0.62, n = 3 + (u.lvl === 2 && u.branch === 'b' ? 1 : 0);
    const pos = [[-0.5, 0.15], [0.5, 0.15], [0, -0.35], [0, 0.55]];
    for (let i = 0; i < n; i++) {
      const sx = cx + pos[i][0] * r * 1.1, sy = cy + pos[i][1] * r;
      blob(ctx, sx, sy, sr, u.color, { bob: Math.sin(clock * 4 + i * 2), squash });
      face(ctx, sx, sy, sr, 'happy');
      ctx.strokeStyle = '#6b4b2a'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(sx + sr * 0.6, sy + sr * 0.3); ctx.lineTo(sx + sr * 1.4, sy - sr * 0.6); ctx.stroke();
      ctx.fillStyle = '#e8d9bf';
      ctx.beginPath(); ctx.ellipse(sx + sr * 1.45, sy - sr * 0.7, sr * 0.28, sr * 0.18, -0.7, 0, TAU); ctx.fill();
    }
  } else {
    if (u.aura) {
      const pulse = 0.5 + 0.5 * Math.sin(clock * 3);
      ctx.save(); ctx.shadowColor = u.color; ctx.shadowBlur = 18 + 8 * pulse;
      blob(ctx, cx, cy, r, u.color, { bob, squash });
      ctx.restore();
    } else blob(ctx, cx, cy, r, u.color, { bob, squash });
    face(ctx, cx, cy - r * 0.05, r, 'happy');
    ctx.save(); ctx.translate(cx, cy);
    prop(ctx, u, r, s.angle || 0);
    ctx.restore();
    if (s.mistRange) {
      ctx.strokeStyle = 'rgba(180,230,255,.45)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.arc(cx, cy, s.mistRange * cell, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Element glyph, level pips, branch name.
  const tx = s.x * cell, ty = s.y * cell;
  ctx.fillStyle = EL_COLOR[u.el]; ctx.font = `bold ${cell * 0.24}px sans-serif`;
  ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(GLYPH[u.el], tx + cell - 3, ty + cell * 0.3);
  ctx.fillStyle = '#ffd27a';
  for (let i = 0; i <= u.lvl; i++) ctx.fillRect(tx + 4 + i * 6, ty + cell - 7, 4, 4);
  if (u.lvl === 2 && u.branchName) {
    ctx.fillStyle = '#f3eee4'; ctx.font = `bold ${cell * 0.18}px sans-serif`; ctx.textAlign = 'left';
    ctx.fillText(u.branchName, tx + 22, ty + cell - 3);
  }
}

function drawEnemy(ctx: Ctx, u: EnemyUnit, s: MochiState) {
  const { cell, clock } = s;
  const r = u.size * cell;
  const bobv = u.air ? Math.sin(clock * 4 + (s.bob || 0)) * cell * 0.08 : 0;
  const cx = s.x * cell, cy = s.y * cell - (u.air ? cell * 0.35 : 0) + bobv;

  if (u.air) {
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath(); ctx.ellipse(s.x * cell, s.y * cell + r * 0.5, r * 0.8, r * 0.3, 0, 0, TAU); ctx.fill();
  }
  let color = u.cute ? (u.color || '#fff7ef') : SPOIL_COLOR[u.el];
  if (s.burning) color = '#e07a3a';
  if (s.flash) color = '#ffffff';
  if (u.boss) { ctx.save(); ctx.shadowColor = '#8a3cff'; ctx.shadowBlur = 16; }
  blob(ctx, cx, cy, r, color, { stroke: s.slowed ? '#7fb8ff' : null, squash: s.stunned ? 0.5 : 0 });
  if (u.boss) ctx.restore();

  if (u.air && !u.cute) { // wings
    ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(cx - r * 0.9, cy); ctx.lineTo(cx - r * 1.6, cy - r * 0.6); ctx.lineTo(cx - r * 1.3, cy + r * 0.3); ctx.closePath();
    ctx.moveTo(cx + r * 0.9, cy); ctx.lineTo(cx + r * 1.6, cy - r * 0.6); ctx.lineTo(cx + r * 1.3, cy + r * 0.3); ctx.closePath();
    ctx.fill();
  }
  if (u.id === 'bunny') { // ears
    ctx.fillStyle = color; ctx.beginPath();
    ctx.ellipse(cx - r * 0.4, cy - r * 1.2, r * 0.18, r * 0.5, 0, 0, TAU);
    ctx.ellipse(cx + r * 0.4, cy - r * 1.2, r * 0.18, r * 0.5, 0, 0, TAU);
    ctx.fill();
  }
  face(ctx, cx, cy, r, u.cute ? 'cute' : 'spoiled');

  if (s.stunned) { // yellow star ring
    ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, cy - r * 1.1, r * 0.7, r * 0.25, 0, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#ffd27a';
    for (let i = 0; i < 3; i++) {
      const a = clock * 6 + i * 2.1;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r * 0.7, cy - r * 1.1 + Math.sin(a) * r * 0.25, r * 0.1, 0, TAU); ctx.fill();
    }
  }
  if (u.boss) { // crown
    ctx.fillStyle = '#ffd27a'; ctx.beginPath();
    ctx.moveTo(cx - r * 0.6, cy - r * 0.9); ctx.lineTo(cx - r * 0.6, cy - r * 1.4); ctx.lineTo(cx - r * 0.3, cy - r * 1.1);
    ctx.lineTo(cx, cy - r * 1.5); ctx.lineTo(cx + r * 0.3, cy - r * 1.1); ctx.lineTo(cx + r * 0.6, cy - r * 1.4);
    ctx.lineTo(cx + r * 0.6, cy - r * 0.9); ctx.closePath(); ctx.fill();
  }
  if (u.homeGold) {
    ctx.fillStyle = '#ff8c9a'; ctx.font = `bold ${cell * 0.3}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', cx, cy - r * 1.4);
  }
  if (s.bubble) {
    ctx.strokeStyle = 'rgba(180,230,255,.9)'; ctx.fillStyle = 'rgba(180,230,255,.15)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.6, 0, TAU); ctx.fill(); ctx.stroke();
  }
  if (!u.cute) {
    ctx.fillStyle = EL_COLOR[u.el]; ctx.font = `bold ${cell * 0.2}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(GLYPH[u.el], cx + r * 0.95, cy - r * 0.9);
  }
  if (s.hpFrac !== undefined) {
    const w = cell * (u.boss ? 1.1 : 0.65), hx = cx - w / 2, hy = cy - r - 9, f = Math.max(0, s.hpFrac);
    ctx.fillStyle = '#000'; ctx.fillRect(hx, hy, w, 4);
    ctx.fillStyle = f > 0.5 ? '#7fd68a' : f > 0.25 ? '#ffd27a' : '#ff8c9a';
    ctx.fillRect(hx, hy, w * f, 4);
  }
}

export function drawMochi(ctx: Ctx, unit: MochiUnit, state: MochiState): void {
  if (unit.kind === 'guardian') drawGuardian(ctx, unit, state);
  else drawEnemy(ctx, unit, state);
}
