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

function kite(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(42,36,48,.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.stroke();
}

/**
 * Unique prop per guardian, drawn around (0,0) after translate to the body centre.
 * Lv3 branches each change the prop so A and B are told apart by shape, never by a label.
 */
function prop(ctx: Ctx, u: GuardianUnit, r: number, ang: number, clock: number) {
  const A = u.lvl === 2 && u.branch === 'a', B = u.lvl === 2 && u.branch === 'b';
  const wood = '#6b4b2a';
  ctx.strokeStyle = wood; ctx.lineWidth = 2; ctx.lineCap = 'round';
  switch (u.id) {
    case 'pip': { // tiny bow · Ranger: longbow with a nocked green arrow · Volley: three fanned arrows
      ctx.rotate(ang);
      const br = A ? 0.8 : 0.55, sweep = A ? 1.3 : 1.2;
      ctx.beginPath(); ctx.arc(r * 0.9, 0, r * br, -sweep, sweep); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(r * 0.9 + r * br * Math.cos(-sweep), r * br * Math.sin(-sweep));
      ctx.lineTo(r * 0.9 + r * br * Math.cos(sweep), r * br * Math.sin(sweep));
      ctx.strokeStyle = '#e8d9bf'; ctx.lineWidth = 1; ctx.stroke();
      if (A) {
        ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(r * 0.7, 0); ctx.lineTo(r * 2.0, 0); ctx.stroke();
        ctx.fillStyle = '#7fd68a';
        ctx.beginPath(); ctx.moveTo(r * 2.25, 0); ctx.lineTo(r * 1.9, -r * 0.16); ctx.lineTo(r * 1.9, r * 0.16); ctx.closePath(); ctx.fill();
      }
      if (B) {
        ctx.strokeStyle = '#e8d9bf'; ctx.lineWidth = 1.5; ctx.fillStyle = '#ffd27a';
        for (const a of [-0.4, 0, 0.4]) {
          ctx.save(); ctx.rotate(a);
          ctx.beginPath(); ctx.moveTo(r * 0.8, 0); ctx.lineTo(r * 1.75, 0); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(r * 1.95, 0); ctx.lineTo(r * 1.7, -r * 0.12); ctx.lineTo(r * 1.7, r * 0.12); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      }
      break;
    }
    case 'ichi': { // cannon · Inferno: flame at the muzzle · Big Boom: fat barrel with a flared mouth
      ctx.rotate(ang);
      ctx.fillStyle = '#3b3340';
      if (B) {
        ctx.fillRect(r * 0.3, -r * 0.36, r * 1.0, r * 0.72);
        ctx.fillStyle = '#5a5060'; ctx.fillRect(r * 1.2, -r * 0.46, r * 0.2, r * 0.92);
      } else ctx.fillRect(r * 0.3, -r * 0.22, r * 1.1, r * 0.44);
      ctx.fillStyle = '#ffd27a'; ctx.fillRect(-r * 0.1, -r * 0.1, r * 0.2, r * 0.2);
      if (A) {
        const f = 0.5 + 0.5 * Math.sin(clock * 9);
        ctx.fillStyle = '#ff8a3c';
        ctx.beginPath(); ctx.ellipse(r * 1.65, 0, r * (0.3 + 0.08 * f), r * 0.2, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff1a8';
        ctx.beginPath(); ctx.ellipse(r * 1.55, 0, r * 0.14, r * 0.1, 0, 0, TAU); ctx.fill();
      }
      break;
    }
    case 'mimi': { // glass wand · Frostbite: ice-crystal wand · Mist: no wand, drifting cloud puffs
      if (B) {
        ctx.fillStyle = 'rgba(215,240,255,.8)';
        for (let i = 0; i < 3; i++) {
          const a = clock * 1.1 + i * (TAU / 3);
          ctx.beginPath(); ctx.arc(Math.cos(a) * r * 1.15, Math.sin(a) * r * 0.75, r * 0.26, 0, TAU); ctx.fill();
        }
        break;
      }
      ctx.rotate(ang);
      ctx.beginPath(); ctx.moveTo(r * 0.5, r * 0.3); ctx.lineTo(r * 1.2, -r * 0.3); ctx.stroke();
      if (A) {
        const x = r * 1.3, y = -r * 0.4, k = r * 0.36;
        ctx.fillStyle = '#dff6ff'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, y - k); ctx.lineTo(x + k * 0.6, y); ctx.lineTo(x, y + k); ctx.lineTo(x - k * 0.6, y); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - k * 0.9, y - k * 0.5); ctx.lineTo(x - k * 0.55, y - k * 0.2); ctx.moveTo(x + k * 0.9, y - k * 0.5); ctx.lineTo(x + k * 0.55, y - k * 0.2); ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(180,230,255,.9)';
        ctx.beginPath(); ctx.arc(r * 1.25, -r * 0.35, r * 0.22, 0, TAU); ctx.fill();
      }
      break;
    }
    case 'goma': { // kite launcher · Sniper: one tall red kite with a crosshair · Twin Kites: two kites
      ctx.strokeStyle = '#8a8390';
      if (B) {
        ctx.beginPath(); ctx.moveTo(0, -r * 0.8); ctx.lineTo(-r * 0.6, -r * 1.6); ctx.moveTo(0, -r * 0.8); ctx.lineTo(r * 0.6, -r * 1.6); ctx.stroke();
        kite(ctx, -r * 0.6, -r * 1.8, r * 0.42, '#ff9f68'); kite(ctx, r * 0.6, -r * 1.8, r * 0.42, '#ffd27a');
      } else if (A) {
        ctx.beginPath(); ctx.moveTo(0, -r * 0.8); ctx.lineTo(0, -r * 2.0); ctx.stroke();
        kite(ctx, 0, -r * 2.3, r * 0.62, '#ef4a5a');
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(0, -r * 2.3, r * 0.22, 0, TAU); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.moveTo(0, -r * 0.8); ctx.lineTo(0, -r * 1.7); ctx.stroke();
        kite(ctx, 0, -r * 1.7, r * 0.5, '#ff9f68');
      }
      break;
    }
    case 'wabi': { // lantern · Tempo: blue lantern with orbiting sparks · Might: big red lantern with a flame
      const lx = r * 0.9, ly = r * 0.35;
      if (A) {
        ctx.fillStyle = '#4aa3df'; ctx.beginPath(); ctx.ellipse(lx, ly, r * 0.35, r * 0.25, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#dff6ff';
        for (let i = 0; i < 2; i++) {
          const a = clock * 6 + i * Math.PI;
          ctx.beginPath(); ctx.arc(Math.cos(a) * r * 1.25, Math.sin(a) * r * 0.5 - r * 0.1, r * 0.1, 0, TAU); ctx.fill();
        }
      } else if (B) {
        ctx.fillStyle = '#d9433a'; ctx.beginPath(); ctx.ellipse(lx, ly, r * 0.48, r * 0.36, 0, 0, TAU); ctx.fill();
        const f = 0.5 + 0.5 * Math.sin(clock * 8);
        ctx.fillStyle = '#ffb347';
        ctx.beginPath(); ctx.moveTo(lx - r * 0.16, ly - r * 0.3); ctx.quadraticCurveTo(lx, ly - r * (0.85 + 0.15 * f), lx + r * 0.16, ly - r * 0.3); ctx.closePath(); ctx.fill();
      } else {
        ctx.fillStyle = '#b55a3c'; ctx.beginPath(); ctx.ellipse(lx, ly, r * 0.35, r * 0.25, 0, 0, TAU); ctx.fill();
      }
      break;
    }
    case 'mitsu': { // syrup jar · Jam Jar: big jar of red jam · Tip Jar: jar with a coin dropping in
      const k = A ? 1.35 : 1;
      ctx.save(); ctx.translate(r * 0.85, r * 0.6); ctx.scale(k, k);
      ctx.fillStyle = '#e9eef5'; ctx.fillRect(-r * 0.3, -r * 0.7, r * 0.6, r * 0.7);
      ctx.fillStyle = '#d9534f'; ctx.fillRect(-r * 0.35, -r * 0.9, r * 0.7, r * 0.25);
      ctx.fillStyle = A ? '#c8324a' : '#f6c86a'; ctx.fillRect(-r * 0.25, -r * (A ? 0.6 : 0.5), r * 0.5, r * (A ? 0.55 : 0.45));
      ctx.restore();
      if (B) {
        const hop = Math.abs(Math.sin(clock * 3)) * r * 0.35;
        ctx.fillStyle = '#ffd27a'; ctx.strokeStyle = '#8a6a1a'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(r * 0.85, -r * 0.55 - hop, r * 0.2, 0, TAU); ctx.fill(); ctx.stroke();
      }
      break;
    }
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
      const quake = u.lvl === 2 && u.branch === 'a';
      ctx.fillStyle = quake ? '#8c8893' : '#e8d9bf';
      ctx.beginPath(); ctx.ellipse(sx + sr * 1.45, sy - sr * 0.7, sr * (quake ? 0.5 : 0.28), sr * (quake ? 0.34 : 0.18), -0.7, 0, TAU); ctx.fill();
      if (quake) { ctx.strokeStyle = '#4a4652'; ctx.lineWidth = 1; ctx.stroke(); }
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
    prop(ctx, u, r, s.angle || 0, clock);
    ctx.restore();
    if (s.mistRange) {
      ctx.strokeStyle = 'rgba(180,230,255,.45)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.arc(cx, cy, s.mistRange * cell, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Element glyph, and one star per level centred under the guardian. Branches are shown by shape, not by name.
  const tx = s.x * cell, ty = s.y * cell;
  ctx.fillStyle = EL_COLOR[u.el]; ctx.font = `bold ${cell * 0.24}px sans-serif`;
  ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(GLYPH[u.el], tx + cell - 3, ty + cell * 0.3);
  ctx.font = `${cell * 0.2}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const stars = '★'.repeat(u.lvl + 1);
  ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
  ctx.strokeText(stars, cx, ty + cell - 1);
  ctx.fillStyle = '#ffd27a'; ctx.fillText(stars, cx, ty + cell - 1);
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
