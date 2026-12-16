import { EL_COLOR } from '../data/elements';
import { HEROES } from '../data/heroes';
import { drawMochi } from '../core/drawMochi';
import { COLS as BASE_COLS, ROWS as BASE_ROWS } from '../data/maps';
import { RULES } from '../data/rules';
import { TOWERS } from '../data/towers';
import type { EnemyInst, Game, Rain } from './game';
import { auraOf, stats, towerEl, type TowerInst } from './towers';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

function drawTree(ctx: Ctx, x: number, y: number, cell: number, crown: [string, string] = ['#2f6b3a', '#3f8a4a']) {
  const cx = x * cell + cell / 2, cy = y * cell + cell / 2;
  ctx.fillStyle = '#5a3b22'; ctx.fillRect(cx - cell * 0.06, cy, cell * 0.12, cell * 0.3);
  ctx.fillStyle = crown[0]; ctx.beginPath(); ctx.arc(cx, cy - cell * 0.05, cell * 0.3, 0, TAU); ctx.fill();
  ctx.fillStyle = crown[1]; ctx.beginPath(); ctx.arc(cx - cell * 0.1, cy - cell * 0.15, cell * 0.2, 0, TAU); ctx.fill();
}

/** A dying tree: bare brown branches, a few last leaves and one on the ground. Marks a tree the player can clear. */
function drawDeadTree(ctx: Ctx, x: number, y: number, cell: number) {
  const cx = x * cell + cell / 2, cy = y * cell + cell / 2, u = cell;
  ctx.fillStyle = 'rgba(0,0,0,.1)'; ctx.beginPath(); ctx.ellipse(cx, cy + u * 0.31, u * 0.22, u * 0.07, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#6b4a2c'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const line = (w: number, pts: number[][]) => { ctx.lineWidth = u * w; ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(cx + a * u, cy + b * u) : ctx.moveTo(cx + a * u, cy + b * u))); ctx.stroke(); };
  line(0.11, [[0, 0.3], [0.01, 0], [-0.02, -0.14]]);
  line(0.07, [[-0.02, -0.12], [-0.2, -0.28], [-0.3, -0.26]]);
  line(0.07, [[0, -0.05], [0.2, -0.22], [0.22, -0.36]]);
  line(0.05, [[-0.2, -0.28], [-0.18, -0.4]]);
  line(0.05, [[0.2, -0.22], [0.33, -0.2]]);
  line(0.05, [[-0.02, -0.14], [0.02, -0.36]]);
  ctx.strokeStyle = '#8a6a44'; line(0.03, [[-0.02, 0.2], [0.03, 0.05]]);
  ctx.fillStyle = '#c98a3a';
  for (const [a, b, r] of [[-0.3, -0.3, 0.5], [0.24, -0.4, -0.6], [0.14, 0.3, 0.2]]) {
    ctx.beginPath(); ctx.ellipse(cx + a * u, cy + b * u, u * 0.06, u * 0.035, r, 0, TAU); ctx.fill();
  }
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

export function fitView(w: number, h: number, COLS = BASE_COLS, ROWS = BASE_ROWS): View {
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
    { kind: 'guardian', id: t.type, el: towerEl(t), color: b.color, aura: !!b.aura, lvl: t.lvl, branch: t.branch, evo: g.meta.skin?.[t.type] ?? 0 },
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
      shield: e.shield > 0 ? (e.shieldEl ? EL_COLOR[e.shieldEl] : '#d8f5d0') : e.block > 0 ? '#d8f5d0' : undefined,
    },
  );
}

/** What each guardian fires. Anything not listed fires a plain ball in its own colour. */
const SHOT: Record<string, 'arrow' | 'bomb' | 'drop' | 'kite' | 'thorn' | 'nut' | 'flame' | 'spark' | 'petal' | 'leaf'> = {
  pip: 'arrow', ichi: 'bomb', mimi: 'drop', goma: 'kite', macchi: 'thorn', kuri: 'nut', sobe: 'flame', wabi: 'spark', saku: 'petal', yomo: 'leaf',
};

function shot(ctx: Ctx, p: Game['proj'][number], cell: number, clock: number) {
  const col = p.t ? TOWERS[p.t.type].color : '#ffc4a3', kind = p.t ? SHOT[p.t.type] : undefined;
  const u = cell * 0.1, ang = Math.atan2(p.tgt.y - p.y, p.tgt.x - p.x);
  ctx.save(); ctx.translate(p.x * cell, p.y * cell);
  ctx.fillStyle = col; ctx.strokeStyle = '#2a2430'; ctx.lineWidth = 1; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const path = (pts: number[][]) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * u, y * u) : ctx.moveTo(x * u, y * u))); ctx.closePath(); ctx.fill(); ctx.stroke(); };
  switch (kind) {
    case 'arrow': // shaft, head and feathers
      ctx.rotate(ang);
      ctx.strokeStyle = '#6b4b2a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-2.6 * u, 0); ctx.lineTo(1.4 * u, 0); ctx.stroke();
      ctx.strokeStyle = '#2a2430'; ctx.lineWidth = 1; ctx.fillStyle = '#e9e6ef'; path([[2.8, 0], [1.2, -0.9], [1.2, 0.9]]);
      ctx.fillStyle = col; path([[-2.6, 0], [-3.4, -0.9], [-2.2, 0]]); path([[-2.6, 0], [-3.4, 0.9], [-2.2, 0]]);
      break;
    case 'bomb': // round bomb with a lit fuse
      ctx.fillStyle = '#3a3440'; ctx.beginPath(); ctx.arc(0, 0, 1.5 * u, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(-0.5 * u, -0.5 * u, 0.45 * u, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#6b4b2a'; ctx.beginPath(); ctx.moveTo(0.8 * u, -1.2 * u); ctx.lineTo(1.5 * u, -2 * u); ctx.stroke();
      ctx.fillStyle = Math.sin(clock * 30) > 0 ? '#ffd27a' : '#ff8a3d'; ctx.beginPath(); ctx.arc(1.6 * u, -2.2 * u, 0.5 * u, 0, TAU); ctx.fill();
      break;
    case 'drop': // water drop, point trailing
      ctx.rotate(ang);
      ctx.beginPath(); ctx.moveTo(-2.4 * u, 0); ctx.quadraticCurveTo(0, -1.5 * u, 1.2 * u, 0); ctx.quadraticCurveTo(0, 1.5 * u, -2.4 * u, 0); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(0.3 * u, -0.3 * u, 0.3 * u, 0, TAU); ctx.fill();
      break;
    case 'kite': // diamond kite with a tail
      ctx.rotate(ang);
      path([[2.2, 0], [0, -1.3], [-1.4, 0], [0, 1.3]]);
      ctx.beginPath(); ctx.moveTo(-1.4 * u, 0); ctx.quadraticCurveTo(-2.4 * u, 0.9 * u, -3.4 * u, -0.2 * u); ctx.stroke();
      break;
    case 'thorn': // long green spike
      ctx.rotate(ang);
      path([[2.8, 0], [-1.6, -0.8], [-1, 0], [-1.6, 0.8]]);
      break;
    case 'nut': // tumbling chestnut
      ctx.rotate(clock * 9);
      ctx.fillStyle = '#7a4a22'; path([[0, -1.9], [1.5, -0.2], [1.1, 1.3], [-1.1, 1.3], [-1.5, -0.2]]);
      ctx.fillStyle = '#e8cfa0'; ctx.beginPath(); ctx.ellipse(0, 0.9 * u, 0.9 * u, 0.4 * u, 0, 0, TAU); ctx.fill();
      break;
    case 'flame': // fireball with a flickering tail
      ctx.rotate(ang);
      ctx.fillStyle = '#ff8a3d'; path([[1.4, 0], [0, -1.3], [-2.6 - Math.sin(clock * 40) * 0.5, 0], [0, 1.3]]);
      ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(0.3 * u, 0, 0.7 * u, 0, TAU); ctx.fill();
      break;
    case 'spark': // lantern spark: a four-point star
      ctx.rotate(clock * 5);
      path([[2.2, 0], [0.5, 0.5], [0, 2.2], [-0.5, 0.5], [-2.2, 0], [-0.5, -0.5], [0, -2.2], [0.5, -0.5]]);
      break;
    case 'petal': // spinning petal
      ctx.rotate(clock * 7);
      ctx.fillStyle = '#ffb7d0'; ctx.beginPath(); ctx.ellipse(0, 0, 1.9 * u, 0.9 * u, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff7fa8'; ctx.beginPath(); ctx.arc(-0.9 * u, 0, 0.35 * u, 0, TAU); ctx.fill();
      break;
    case 'leaf': // leaf with a vein
      ctx.rotate(ang);
      ctx.beginPath(); ctx.moveTo(2.4 * u, 0); ctx.quadraticCurveTo(0, -1.7 * u, -2.2 * u, 0); ctx.quadraticCurveTo(0, 1.7 * u, 2.4 * u, 0); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-2.2 * u, 0); ctx.lineTo(1.4 * u, 0); ctx.stroke();
      break;
    default:
      ctx.beginPath(); ctx.arc(0, 0, cell * (p.t && TOWERS[p.t.type].splash ? 0.13 : 0.08), 0, TAU); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

export function draw(ctx: Ctx, g: Game, view: View): void {
  const { cell, ox, oy } = view, map = g.map, COLS = map.cols, ROWS = map.rows;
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
      } else if (k === 'tree') { if (g.clearCost(x, y)) drawDeadTree(ctx, x, y, cell); else drawTree(ctx, x, y, cell, th.tree); }
      else if (k === 'rock') drawRock(ctx, x, y, cell);
    }

  if (g.coop && !g.help) {
    // Tint each player's ground so it is clear where they can build.
    ctx.globalAlpha = 0.28;
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) {
        if (map.isPath(x, y)) continue;
        ctx.fillStyle = PLAYER_COLOR[g.zone(x, y)];
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    ctx.globalAlpha = 1;
    // Online: your side brighter, your partner's darker, so you see at once where you build.
    if (g.viewer !== null) {
      for (let y = 0; y < ROWS; y++)
        for (let x = 0; x < COLS; x++) {
          const z = g.zone(x, y);
          // Your side: only the build squares light up, so your lane stays easy to see.
          if (z === 2 || (z === g.viewer && map.isPath(x, y))) continue;
          ctx.fillStyle = z === g.viewer ? 'rgba(255,255,255,.2)' : 'rgba(20,14,30,.38)';
          ctx.fillRect(x * cell, y * cell, cell, cell);
        }
    }
  }
  for (const [x, y] of map.entrances) drawHammer(ctx, x, y, cell, g.clock);
  if (g.coop && !g.help && map.entrances.length === 2) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `bold ${cell * 0.24}px sans-serif`;
    map.entrances.forEach(([x, y], i) => {
      const bx = (x + 0.5) * cell, by = (y + 1.2) * cell;
      ctx.fillStyle = PLAYER_COLOR[i];
      ctx.beginPath(); ctx.roundRect(bx - cell * 0.3, by - cell * 0.17, cell * 0.6, cell * 0.34, cell * 0.1); ctx.fill();
      ctx.fillStyle = '#1b1a22'; ctx.fillText(g.viewer === null ? 'P' + (i + 1) : i === g.viewer ? 'YOU' : 'P' + (i + 1), bx, by + 1);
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

  // Online, before the first wave: a big "YOU" over your own side.
  if (g.viewer !== null && !g.help && g.wave === 0) {
    let sx = 0, sy = 0, n = 0;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (g.zone(x, y) === g.viewer && !map.isPath(x, y)) { sx += x; sy += y; n++; }
    if (n) {
      const px = (sx / n + 0.5) * cell, py = (sy / n + 0.5) * cell, k = 1 + Math.sin(g.clock * 4) * 0.06, size = cell * 0.95 * k;
      ctx.font = `900 ${size}px sans-serif`; ctx.lineJoin = 'round';
      ctx.strokeStyle = '#1b1a22'; ctx.lineWidth = size * 0.2; ctx.strokeText('YOU', px, py);
      ctx.fillStyle = PLAYER_COLOR[g.viewer]; ctx.fillText('YOU', px, py);
      ctx.font = `bold ${cell * 0.3}px sans-serif`; ctx.lineWidth = cell * 0.08;
      ctx.strokeText('build on this side', px, py + size * 0.75); ctx.fillStyle = '#fff'; ctx.fillText('build on this side', px, py + size * 0.75);
    }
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

  // Poison puddles on the lane: a green blot with slow bubbles, fading out.
  for (const p of g.pools) {
    const a = Math.min(1, p.t / p.life * 2.5), age = p.life - p.t, px = p.x * cell, py = p.y * cell, r = cell * 0.3 * Math.min(1, 0.5 + age * 2);
    ctx.fillStyle = `rgba(110,190,60,${0.42 * a})`;
    ctx.beginPath(); ctx.ellipse(px, py, r, r * 0.45, 0, 0, TAU); ctx.ellipse(px + r * 0.5, py + r * 0.12, r * 0.5, r * 0.25, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = `rgba(60,130,40,${0.5 * a})`;
    ctx.beginPath(); ctx.ellipse(px - r * 0.2, py, r * 0.45, r * 0.18, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = `rgba(200,245,140,${0.8 * a})`;
    for (let i = 0; i < 3; i++) {
      const k = (g.clock * 0.9 + i / 3 + p.x) % 1;
      ctx.beginPath(); ctx.arc(px + (i - 1) * r * 0.45, py - k * cell * 0.18, cell * 0.035 * (1 - k * 0.5), 0, TAU); ctx.fill();
    }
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

  for (const p of g.proj) shot(ctx, p, cell, g.clock);
  for (const e of air) enemy(ctx, g, e, cell);
  ctx.restore();

  // Coins arc toward the HUD.
  for (const c of g.coins) {
    const a = c.t / c.life, k = 1 - a, tx = 0.5, ty = 0.4;
    const x = c.x + (tx - c.x) * k * k + c.vx * a * 0.3, y = c.y + (ty - c.y) * k * k + c.vy * a * 0.3;
    ctx.fillStyle = '#ffd27a'; ctx.strokeStyle = '#8a6a1a';
    ctx.beginPath(); ctx.arc(x * cell, y * cell, cell * 0.09, 0, TAU); ctx.fill(); ctx.stroke();
  }
  for (const r of g.rains) drawRain(ctx, r, cell);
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
    } else if (f.crit) {
      // Critical hit: a big red number that slams in and settles, with a white edge so it reads on any ground.
      const C = RULES.critFloat, age = f.life - f.t, k = Math.min(1, age / C.slamTime);
      const size = cell * 0.3 * (C.slam + (C.rest - C.slam) * (1 - (1 - k) * (1 - k)));
      ctx.globalAlpha = Math.min(1, a * 2.5) * (0.35 + 0.65 * k);
      ctx.font = `900 ${size}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      const xx = Math.min(Math.max(f.x * cell, size), cell * COLS - size), yy = (f.y - 0.3 - age * 0.5) * cell;
      ctx.save(); ctx.translate(xx, yy); ctx.rotate(-0.08);
      ctx.strokeStyle = '#3a0000'; ctx.lineWidth = size * 0.22; ctx.strokeText(f.text!, 0, 0);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = size * 0.1; ctx.strokeText(f.text!, 0, 0);
      ctx.fillStyle = f.color; ctx.fillText(f.text!, 0, 0);
      ctx.restore();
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

/** Stable pseudo-random 0..1 for drop k of a rain, so every frame (and both co-op phones) agree. */
function hash(k: number, seed: number): number {
  const v = Math.sin(k * 12.9898 + seed * 78.233) * 43758.5453;
  return v - Math.floor(v);
}

/** Meteor shower: a soft round glow on the area, fireballs with tails falling in, and a burst where each lands. */
function drawRain(ctx: Ctx, r: Rain, cell: number): void {
  const age = r.life - r.t, cx = r.x * cell, cy = r.y * cell, R = r.half * cell * 1.15, seed = r.x * 7 + r.y * 13;
  const FALL = 0.38, BURST = 0.45;
  ctx.save();
  // Warm round glow under the shower; fades in fast and out at the end.
  const glow = Math.min(1, age / 0.2) * Math.min(1, Math.max(0, r.t + BURST) / 0.5);
  const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
  gr.addColorStop(0, `rgba(255,170,60,${0.42 * glow})`); gr.addColorStop(0.7, `rgba(255,110,40,${0.24 * glow})`); gr.addColorStop(1, 'rgba(255,90,30,0)');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
  for (let k = 0; k < r.drops; k++) {
    const land = (k / r.drops) * r.life, dt = age - land;
    if (dt < -FALL || dt > BURST) continue;
    // Landing spot inside the circle.
    const ang = hash(k, seed) * TAU, rad = Math.sqrt(hash(k + 50, seed)) * r.half * 0.85;
    const tx = cx + Math.cos(ang) * rad * cell, ty = cy + Math.sin(ang) * rad * cell;
    if (dt < 0) {
      // Falling: comes in from the upper right with a glowing tail.
      const f = -dt / FALL, x = tx + cell * 1.1 * f, y = ty - cell * 2.6 * f, s = cell * (0.24 + 0.08 * hash(k + 9, seed));
      const tail = ctx.createLinearGradient(x, y, x + cell * 0.55, y - cell * 1.3);
      tail.addColorStop(0, 'rgba(255,200,90,0.9)'); tail.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.strokeStyle = tail; ctx.lineCap = 'round'; ctx.lineWidth = s * 1.5;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + cell * 0.55, y - cell * 1.3); ctx.stroke();
      const ball = ctx.createRadialGradient(x - s * 0.3, y - s * 0.3, 0, x, y, s);
      ball.addColorStop(0, '#fff6c8'); ball.addColorStop(0.45, '#ffb347'); ball.addColorStop(1, '#e0452b');
      ctx.fillStyle = ball; ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill();
    } else {
      // Burst: a flash, a widening ring and a few embers.
      const b = dt / BURST, a = 1 - b;
      const fl = ctx.createRadialGradient(tx, ty, 0, tx, ty, cell * 0.8);
      fl.addColorStop(0, `rgba(255,240,180,${0.9 * a})`); fl.addColorStop(0.5, `rgba(255,140,50,${0.55 * a})`); fl.addColorStop(1, 'rgba(255,90,30,0)');
      ctx.fillStyle = fl; ctx.beginPath(); ctx.arc(tx, ty, cell * (0.4 + 0.45 * b), 0, TAU); ctx.fill();
      ctx.strokeStyle = `rgba(255,214,120,${0.8 * a})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(tx, ty, cell * (0.2 + 0.6 * b), 0, TAU); ctx.stroke();
      ctx.fillStyle = `rgba(255,190,80,${a})`;
      for (let e = 0; e < 5; e++) {
        const ea = hash(k * 7 + e, seed) * TAU, ed = cell * 0.55 * b * (0.6 + 0.4 * hash(k * 7 + e + 3, seed));
        ctx.beginPath(); ctx.arc(tx + Math.cos(ea) * ed, ty + Math.sin(ea) * ed - cell * 0.2 * b, cell * 0.06 * a + 0.8, 0, TAU); ctx.fill();
      }
    }
  }
  ctx.restore();
}
