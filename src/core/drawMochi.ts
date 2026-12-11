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
  branch: 'a' | 'b' | 'c' | null;
  /** Look: 0..4 are evolutions (0 = Classic), 5+ are special looks. Drawing only. */
  evo?: number;
}

export interface HeroUnit {
  kind: 'hero';
  id: string;
  color: string;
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

export type MochiUnit = GuardianUnit | EnemyUnit | HeroUnit;

export interface MochiState {
  /** Pixels per tile. */
  cell: number;
  clock: number;
  /** Tile coords. Guardians: tile origin. Enemies: position on the path. */
  x: number;
  y: number;
  squash?: number;
  angle?: number;
  /** Guardian: leave out the level bars (menus). */
  bare?: boolean;
  /** Hero: ability is ready. */
  ready?: boolean;
  /** Enemy: colour of the shield ring. */
  shield?: string;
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
const PROP_SCALE = 1.3;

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

type Shape = 'round' | 'berry' | 'drop' | 'rice' | 'cube' | 'pot' | 'bush' | 'nut' | 'block' | 'snow' | 'bun' | 'crumb' | 'rock' | 'ghost' | 'loaf' | 'diamond';
type FaceKind = 'happy' | 'spoiled' | 'cute' | 'dot' | 'fierce' | 'cool' | 'sparkle' | 'sleepy' | 'grumpy' | 'derp' | 'fang' | 'manic';

/** One silhouette and one expression per Spoiled. `wings` keeps the generic flier wings. */
const FOE: Record<string, { shape: Shape; face: FaceKind; dy?: number; k?: number; wings?: boolean }> = {
  crumb: { shape: 'crumb', face: 'derp' },
  rush: { shape: 'crumb', face: 'manic' },
  leafbun: { shape: 'round', face: 'grumpy', dy: 0.1 },
  dumpling: { shape: 'bun', face: 'spoiled', dy: 0.05 },
  rockcake: { shape: 'rock', face: 'grumpy' },
  crust: { shape: 'loaf', face: 'grumpy', dy: 0.2, k: 0.9 },
  spark: { shape: 'berry', face: 'manic', dy: -0.2, k: 0.85 },
  hare: { shape: 'drop', face: 'fang', dy: 0.2, k: 0.9 },
  bat: { shape: 'round', face: 'fang', wings: true },
  ghost: { shape: 'ghost', face: 'derp', dy: -0.15 },
  ray: { shape: 'pot', face: 'grumpy', dy: 0.1, k: 0.85 },
  spore: { shape: 'bush', face: 'derp', dy: 0.15, k: 0.85 },
  toad: { shape: 'pot', face: 'spoiled', dy: 0.2, k: 0.85 },
  tortoise: { shape: 'bun', face: 'grumpy', dy: 0.3, k: 0.75 },
  bunny: { shape: 'round', face: 'cute' },
  bee: { shape: 'round', face: 'cute' },
  puff: { shape: 'round', face: 'cute' },
  glutton: { shape: 'pot', face: 'spoiled', dy: 0.05, k: 1.15 },
  scorch: { shape: 'drop', face: 'fang', dy: 0.25 },
  slurp: { shape: 'bun', face: 'manic', dy: 0.1 },
  gourd: { shape: 'snow', face: 'grumpy', dy: 0.3, k: 0.8 },
  colossus: { shape: 'cube', face: 'grumpy' },
  kite: { shape: 'diamond', face: 'fang', k: 0.8 },
};

function poly(ctx: Ctx, r: number, pts: number[][]) {
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * r, y * r) : ctx.moveTo(x * r, y * r)));
}

/** One silhouette and one expression per guardian, so they read apart at a glance. dy and k place and scale the face. */
const LOOK: Record<string, { shape: Shape; face: FaceKind; dy: number; k: number }> = {
  pip: { shape: 'round', face: 'dot', dy: -0.05, k: 1 },
  ichi: { shape: 'berry', face: 'fierce', dy: -0.15, k: 1 },
  mimi: { shape: 'drop', face: 'sparkle', dy: 0.18, k: 0.95 },
  goma: { shape: 'rice', face: 'cool', dy: 0.2, k: 0.9 },
  wabi: { shape: 'cube', face: 'sleepy', dy: 0, k: 1 },
  mitsu: { shape: 'pot', face: 'happy', dy: 0.12, k: 1 },
  macchi: { shape: 'bush', face: 'dot', dy: 0.15, k: 0.95 },
  kuri: { shape: 'nut', face: 'fierce', dy: 0.05, k: 1 },
  sobe: { shape: 'block', face: 'cool', dy: -0.45, k: 0.85 },
  yuki: { shape: 'snow', face: 'dot', dy: -0.6, k: 0.62 },
  yomo: { shape: 'bun', face: 'sleepy', dy: 0, k: 1 },
  saku: { shape: 'bun', face: 'sparkle', dy: 0, k: 1 },
  kina: { shape: 'loaf', face: 'fierce', dy: 0.15, k: 0.9 },
};

/** The body each Lv3 path changes into (a, b, c), so a split is visible in the silhouette, not only the item. */
const PATH_SHAPE: Record<string, Shape[]> = {
  pip: ['nut', 'diamond', 'loaf'],
  taro: ['rock', 'crumb'],
  ichi: ['drop', 'pot'],
  mimi: ['diamond', 'bush'],
  goma: ['block', 'diamond'],
  wabi: ['diamond', 'loaf'],
  mitsu: ['block', 'cube'],
  macchi: ['rice', 'pot'],
  kuri: ['rock', 'crumb'],
  sobe: ['loaf', 'drop'],
  yuki: ['diamond', 'pot'],
  yomo: ['bush', 'rice'],
  saku: ['bush', 'diamond'],
  kina: ['rock', 'block'],
};

/** Where the face sits on each shape: offset down (in radii) and scale. */
const FACE_AT: Record<Shape, [number, number]> = {
  round: [-0.05, 1], berry: [-0.15, 1], drop: [0.18, 0.95], rice: [0.2, 0.9], cube: [0, 1], pot: [0.12, 1], bush: [0.15, 0.95], nut: [0.05, 1],
  block: [-0.45, 0.85], snow: [-0.6, 0.62], bun: [0, 1], crumb: [0, 0.95], rock: [0, 0.95], ghost: [-0.15, 1], loaf: [0.15, 0.9], diamond: [0, 0.75],
};

function shapePath(ctx: Ctx, shape: Shape, r: number) {
  ctx.beginPath();
  switch (shape) {
    case 'berry': // strawberry: broad shoulders, pointed chin
      ctx.moveTo(0, r * 1.0); ctx.bezierCurveTo(-r * 1.55, r * 0.3, -r * 1.15, -r * 1.0, 0, -r * 0.85); ctx.bezierCurveTo(r * 1.15, -r * 1.0, r * 1.55, r * 0.3, 0, r * 1.0); break;
    case 'drop': // water drop: pointed top
      ctx.moveTo(0, -r * 1.4); ctx.bezierCurveTo(r * 0.3, -r * 0.7, r * 1.05, -r * 0.2, r, r * 0.3); ctx.bezierCurveTo(r * 0.95, r * 1.0, -r * 0.95, r * 1.0, -r, r * 0.3); ctx.bezierCurveTo(-r * 1.05, -r * 0.2, -r * 0.3, -r * 0.7, 0, -r * 1.4); break;
    case 'rice': // rice-ball triangle
      ctx.moveTo(0, -r * 1.25); ctx.quadraticCurveTo(r * 0.55, -r * 1.15, r * 1.12, r * 0.35); ctx.quadraticCurveTo(r * 1.25, r * 0.85, r * 0.7, r * 0.85); ctx.lineTo(-r * 0.7, r * 0.85); ctx.quadraticCurveTo(-r * 1.25, r * 0.85, -r * 1.12, r * 0.35); ctx.quadraticCurveTo(-r * 0.55, -r * 1.15, 0, -r * 1.25); break;
    case 'cube': ctx.roundRect(-r * 0.98, -r * 0.95, r * 1.96, r * 1.78, r * 0.42); break;
    case 'pot': // squat and wide
      ctx.moveTo(-r * 1.3, r * 0.15); ctx.bezierCurveTo(-r * 1.3, -r * 0.7, r * 1.3, -r * 0.7, r * 1.3, r * 0.15); ctx.bezierCurveTo(r * 1.3, r * 0.9, -r * 1.3, r * 0.9, -r * 1.3, r * 0.15); break;
    case 'bush': // three leafy bumps on a base
      ctx.ellipse(0, r * 0.3, r * 1.08, r * 0.6, 0, 0, TAU);
      ctx.moveTo(-r * 0.0, -r * 0.1); ctx.arc(-r * 0.6, -r * 0.1, r * 0.6, 0, TAU);
      ctx.moveTo(r * 1.2, -r * 0.1); ctx.arc(r * 0.6, -r * 0.1, r * 0.6, 0, TAU);
      ctx.moveTo(r * 0.68, -r * 0.6); ctx.arc(0, -r * 0.6, r * 0.68, 0, TAU); break;
    case 'nut': // chestnut: pointed crown, wide base
      ctx.moveTo(0, -r * 1.3); ctx.bezierCurveTo(r * 0.35, -r * 0.8, r * 1.25, -r * 0.5, r * 1.18, r * 0.25); ctx.bezierCurveTo(r * 1.1, r * 0.98, -r * 1.1, r * 0.98, -r * 1.18, r * 0.25); ctx.bezierCurveTo(-r * 1.25, -r * 0.5, -r * 0.35, -r * 0.8, 0, -r * 1.3); break;
    case 'block': ctx.roundRect(-r * 0.82, -r * 1.2, r * 1.64, r * 2.05, r * 0.28); break; // tall grilled block
    case 'snow': // two stacked balls
      ctx.arc(0, r * 0.3, r * 0.88, 0, TAU); ctx.moveTo(r * 0.62, -r * 0.6); ctx.arc(0, -r * 0.6, r * 0.62, 0, TAU); break;
    case 'bun': // low dome with a flat base
      ctx.moveTo(-r * 1.18, r * 0.65); ctx.quadraticCurveTo(-r * 1.35, -r * 0.95, 0, -r * 0.95); ctx.quadraticCurveTo(r * 1.35, -r * 0.95, r * 1.18, r * 0.65); ctx.quadraticCurveTo(0, r * 0.95, -r * 1.18, r * 0.65); break;
    case 'crumb': poly(ctx, r, [[-1, -0.2], [-0.6, -0.9], [0.1, -1.0], [0.8, -0.7], [1.05, 0], [0.7, 0.75], [-0.1, 0.9], [-0.85, 0.6]]); break; // broken-off chunk
    case 'rock': poly(ctx, r, [[-0.9, -0.5], [-0.3, -1.05], [0.6, -0.95], [1.1, -0.2], [0.95, 0.7], [0.2, 0.9], [-0.8, 0.85], [-1.15, 0.2]]); break; // boulder
    case 'ghost': // dome with a ragged hem
      ctx.moveTo(-r, r * 0.6); ctx.lineTo(-r, -r * 0.1); ctx.arc(0, -r * 0.1, r, Math.PI, 0); ctx.lineTo(r, r * 0.6);
      ctx.quadraticCurveTo(r * 0.83, r * 1.15, r * 0.5, r * 0.65); ctx.quadraticCurveTo(r * 0.25, r * 1.15, 0, r * 0.65);
      ctx.quadraticCurveTo(-r * 0.25, r * 1.15, -r * 0.5, r * 0.65); ctx.quadraticCurveTo(-r * 0.83, r * 1.15, -r, r * 0.6); break;
    case 'loaf': // bread loaf
      ctx.moveTo(-r * 1.05, r * 0.85); ctx.lineTo(-r * 1.05, -r * 0.2); ctx.bezierCurveTo(-r * 1.05, -r * 1.05, r * 1.05, -r * 1.05, r * 1.05, -r * 0.2); ctx.lineTo(r * 1.05, r * 0.85); break;
    case 'diamond': poly(ctx, r, [[0, -1.3], [1.1, 0], [0, 1.2], [-1.1, 0]]); break;
    default:
      ctx.moveTo(-r, 0); ctx.bezierCurveTo(-r, -r * 1.05, r, -r * 1.05, r, 0); ctx.bezierCurveTo(r, r * 0.85, -r, r * 0.85, -r, 0);
  }
  ctx.closePath();
}

/** Guardian body: dark outline, flat fill, a highlight, and the markings that belong to the shape. */
function body(ctx: Ctx, x: number, y: number, r: number, color: string, shape: Shape, o: { squash?: number; bob?: number; plain?: boolean; outline?: string; mark?: Shape } = {}) {
  const sq = o.squash || 0, bob = o.bob || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1 + sq * 0.25, 1 - sq * 0.25 - bob * 0.03);
  shapePath(ctx, shape, r);
  ctx.strokeStyle = o.outline ?? INK; ctx.lineWidth = Math.max(3, r * 0.3); ctx.lineJoin = 'round'; ctx.stroke();
  ctx.fillStyle = color; ctx.fill();
  ctx.save(); ctx.clip();
  const mark = o.plain ? 'round' : o.mark ?? shape;
  switch (mark) {
    case 'berry': // seeds
      ctx.fillStyle = '#ffe9a8';
      for (const [sx, sy] of [[-0.7, -0.35], [0.7, -0.35], [-0.45, 0.35], [0.45, 0.35], [0, 0.65]]) { ctx.beginPath(); ctx.ellipse(sx * r, sy * r, r * 0.06, r * 0.1, 0, 0, TAU); ctx.fill(); }
      break;
    case 'drop': // see-through belly
      ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.ellipse(0, r * 0.45, r * 0.75, r * 0.45, 0, 0, TAU); ctx.fill(); break;
    case 'rice': // sesame seeds
      ctx.fillStyle = '#f3eee4';
      for (const [sx, sy] of [[-0.35, -0.55], [0.3, -0.7], [0.05, -0.35], [-0.75, 0.55], [0.8, 0.5]]) { ctx.beginPath(); ctx.ellipse(sx * r, sy * r, r * 0.09, r * 0.05, sx * 2, 0, TAU); ctx.fill(); }
      break;
    case 'cube': // kinako dusting
      ctx.fillStyle = 'rgba(190,130,50,.55)'; ctx.fillRect(-r, -r, r * 2, r * 0.45); break;
    case 'pot': // dark syrup pouring over the top
      ctx.fillStyle = '#6b3a12';
      ctx.beginPath(); ctx.moveTo(-r * 1.3, -r * 0.8); ctx.lineTo(r * 1.3, -r * 0.8); ctx.lineTo(r * 1.3, -r * 0.2);
      ctx.quadraticCurveTo(r * 0.85, r * 0.1, r * 0.6, -r * 0.2); ctx.quadraticCurveTo(r * 0.3, -r * 0.4, 0, -r * 0.15); ctx.quadraticCurveTo(-r * 0.35, r * 0.15, -r * 0.65, -r * 0.2); ctx.quadraticCurveTo(-r * 0.95, -r * 0.4, -r * 1.3, -r * 0.2); ctx.closePath(); ctx.fill();
      break;
    case 'nut': // pale chestnut base
      ctx.fillStyle = '#ecd9b4'; ctx.fillRect(-r * 1.3, r * 0.45, r * 2.6, r * 0.6); break;
    case 'block': // grill marks
      ctx.strokeStyle = 'rgba(120,60,20,.55)'; ctx.lineWidth = Math.max(1.5, r * 0.1);
      for (const k of [-0.9, -0.55]) { ctx.beginPath(); ctx.moveTo(-r * 0.5, k * r - r * 0.12); ctx.lineTo(r * 0.5, k * r + r * 0.12); ctx.stroke(); }
      break;
    case 'bun': // herb flecks
      ctx.fillStyle = 'rgba(30,80,40,.5)';
      for (const [sx, sy] of [[-0.75, -0.3], [0.7, -0.45], [0.85, 0.2], [-0.9, 0.3], [0.1, -0.7]]) { ctx.beginPath(); ctx.arc(sx * r, sy * r, r * 0.07, 0, TAU); ctx.fill(); }
      break;
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,.3)';
  ctx.beginPath(); ctx.ellipse(-r * 0.4, shape === 'snow' ? -r * 0.85 : -r * 0.5, r * 0.2, r * 0.12, -0.5, 0, TAU); ctx.fill();
  if (mark === 'berry') { // leafy cap
    ctx.fillStyle = '#4f9a3a'; ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
    for (const a of [-0.9, -0.3, 0.3, 0.9]) { ctx.beginPath(); ctx.ellipse(Math.sin(a) * r * 0.45, -r * 0.92 + Math.abs(a) * r * 0.12, r * 0.14, r * 0.34, a, 0, TAU); ctx.fill(); ctx.stroke(); }
  }
  ctx.restore();
}

function face(ctx: Ctx, x: number, y: number, r: number, kind: FaceKind) {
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
  } else if (kind === 'cute') {
    ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.1, r * 0.1, 0, TAU); ctx.arc(r * 0.35, -r * 0.1, r * 0.1, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(0, r * 0.2, r * 0.15, 0.2, Math.PI - 0.2); ctx.stroke();
  } else {
    const ex = r * 0.36, ey = -r * 0.05;
    const cheeks = () => {
      ctx.fillStyle = 'rgba(255,120,140,.5)';
      ctx.beginPath(); ctx.ellipse(-r * 0.6, r * 0.22, r * 0.15, r * 0.09, 0, 0, TAU); ctx.ellipse(r * 0.6, r * 0.22, r * 0.15, r * 0.09, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = INK;
    };
    if (kind === 'dot') { // bright round eyes, small smile
      ctx.beginPath(); ctx.arc(-ex, ey, r * 0.12, 0, TAU); ctx.arc(ex, ey, r * 0.12, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(0, r * 0.15, r * 0.16, 0.25, Math.PI - 0.25); ctx.stroke(); cheeks();
    } else if (kind === 'fierce') { // slanted brows, set mouth
      ctx.beginPath(); ctx.arc(-ex, ey + r * 0.05, r * 0.11, 0, TAU); ctx.arc(ex, ey + r * 0.05, r * 0.11, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-ex - r * 0.2, ey - r * 0.28); ctx.lineTo(-ex + r * 0.16, ey - r * 0.1); ctx.moveTo(ex + r * 0.2, ey - r * 0.28); ctx.lineTo(ex - r * 0.16, ey - r * 0.1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.14, r * 0.32); ctx.lineTo(r * 0.14, r * 0.32); ctx.stroke();
    } else if (kind === 'cool') { // half-lidded
      ctx.beginPath(); ctx.arc(-ex, ey, r * 0.13, 0, Math.PI); ctx.arc(ex, ey, r * 0.13, 0, Math.PI); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-ex - r * 0.17, ey); ctx.lineTo(-ex + r * 0.17, ey); ctx.moveTo(ex - r * 0.17, ey); ctx.lineTo(ex + r * 0.17, ey); ctx.stroke();
      ctx.beginPath(); ctx.arc(r * 0.05, r * 0.25, r * 0.12, 0.1, Math.PI * 0.8); ctx.stroke();
    } else if (kind === 'sparkle') { // big shiny eyes
      ctx.beginPath(); ctx.arc(-ex, ey, r * 0.17, 0, TAU); ctx.arc(ex, ey, r * 0.17, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-ex + r * 0.06, ey - r * 0.06, r * 0.07, 0, TAU); ctx.arc(ex + r * 0.06, ey - r * 0.06, r * 0.07, 0, TAU); ctx.fill();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, r * 0.22, r * 0.08, 0, TAU); ctx.fill(); cheeks();
    } else if (kind === 'grumpy') { // heavy brows, frown
      ctx.beginPath(); ctx.arc(-ex, ey + r * 0.05, r * 0.1, 0, TAU); ctx.arc(ex, ey + r * 0.05, r * 0.1, 0, TAU); ctx.fill();
      ctx.lineWidth = Math.max(1.5, r * 0.16);
      ctx.beginPath(); ctx.moveTo(-ex - r * 0.22, ey - r * 0.3); ctx.lineTo(-ex + r * 0.2, ey - r * 0.12); ctx.moveTo(ex + r * 0.22, ey - r * 0.3); ctx.lineTo(ex - r * 0.2, ey - r * 0.12); ctx.stroke();
      ctx.lineWidth = Math.max(1.2, r * 0.12);
      ctx.beginPath(); ctx.arc(0, r * 0.5, r * 0.22, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke();
    } else if (kind === 'derp') { // mismatched eyes, wobbly mouth
      ctx.fillStyle = '#f3eee4'; ctx.beginPath(); ctx.arc(-ex, ey, r * 0.2, 0, TAU); ctx.arc(ex, ey - r * 0.05, r * 0.13, 0, TAU); ctx.fill();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-ex + r * 0.04, ey + r * 0.03, r * 0.09, 0, TAU); ctx.arc(ex - r * 0.02, ey - r * 0.05, r * 0.06, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-r * 0.25, r * 0.35); ctx.quadraticCurveTo(-r * 0.1, r * 0.2, 0, r * 0.35); ctx.quadraticCurveTo(r * 0.12, r * 0.5, r * 0.25, r * 0.33); ctx.stroke();
    } else if (kind === 'fang') { // slit eyes and two fangs
      ctx.beginPath(); ctx.ellipse(-ex, ey, r * 0.16, r * 0.07, 0.35, 0, TAU); ctx.ellipse(ex, ey, r * 0.16, r * 0.07, -0.35, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1a1420'; ctx.beginPath(); ctx.ellipse(0, r * 0.32, r * 0.3, r * 0.16, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f3eee4';
      for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(k * r * 0.2, r * 0.2); ctx.lineTo(k * r * 0.08, r * 0.2); ctx.lineTo(k * r * 0.14, r * 0.42); ctx.closePath(); ctx.fill(); }
    } else if (kind === 'manic') { // wide white eyes, pin pupils, toothy grin
      ctx.fillStyle = '#f3eee4'; ctx.beginPath(); ctx.arc(-ex, ey, r * 0.2, 0, TAU); ctx.arc(ex, ey, r * 0.2, 0, TAU); ctx.fill();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-ex, ey, r * 0.06, 0, TAU); ctx.arc(ex, ey, r * 0.06, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f3eee4'; ctx.beginPath(); ctx.arc(0, r * 0.25, r * 0.28, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else { // sleepy: drooping lids
      ctx.beginPath(); ctx.arc(-ex, ey - r * 0.08, r * 0.17, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(ex, ey - r * 0.08, r * 0.17, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, r * 0.2, r * 0.1, 0.2, Math.PI - 0.2); ctx.stroke(); cheeks();
    }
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
  const A = u.lvl >= 2 && u.branch === 'a', B = u.lvl >= 2 && u.branch === 'b';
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
    case 'macchi': { // thorny vine whip · Deep Roots: thick root coil at the feet · Spores: drifting spore puffs
      ctx.strokeStyle = '#3f7a2e'; ctx.lineWidth = 2.5;
      ctx.save(); ctx.rotate(ang);
      ctx.beginPath(); ctx.moveTo(r * 0.6, 0); ctx.quadraticCurveTo(r * 1.1, -r * 0.6, r * 1.6, 0); ctx.stroke();
      ctx.fillStyle = '#d6f0a8';
      for (const k of [0.85, 1.15, 1.45]) { ctx.beginPath(); ctx.moveTo(r * k, -r * 0.42); ctx.lineTo(r * k + r * 0.1, -r * 0.2); ctx.lineTo(r * k - r * 0.1, -r * 0.2); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      // leaf on the head
      ctx.fillStyle = '#3f7a2e'; ctx.beginPath(); ctx.ellipse(0, -r * 1.0, r * 0.3, r * 0.14, -0.5, 0, TAU); ctx.fill();
      if (A) {
        ctx.strokeStyle = '#6b4b2a'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(-r * 0.7, r * 0.6, r * 0.3, 0, TAU * 0.8); ctx.stroke();
        ctx.beginPath(); ctx.arc(r * 0.7, r * 0.6, r * 0.3, Math.PI, Math.PI + TAU * 0.8); ctx.stroke();
      }
      if (B) {
        ctx.fillStyle = 'rgba(190,230,120,.85)';
        for (let i = 0; i < 4; i++) {
          const a = clock * 1.4 + i * (TAU / 4), rr = r * (1.2 + 0.15 * Math.sin(clock * 3 + i));
          ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr * 0.6 - r * 0.1, r * 0.13, 0, TAU); ctx.fill();
        }
      }
      break;
    }
    case 'kuri': { // catapult arm with a chestnut · Boulder: huge grey rock · Caltrops: spiky chestnut burr
      ctx.save(); ctx.rotate(ang);
      ctx.strokeStyle = wood; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-r * 0.2, r * 0.2); ctx.lineTo(r * 1.3, -r * 0.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r * 0.2, r * 0.5); ctx.lineTo(r * 0.5, -r * 0.1); ctx.stroke();
      const bx = r * 1.4, by = -r * 0.6;
      if (A) {
        ctx.fillStyle = '#8c8893'; ctx.strokeStyle = '#4a4652'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(bx, by, r * 0.5, 0, TAU); ctx.fill(); ctx.stroke();
      } else if (B) {
        ctx.fillStyle = '#7a4a1e';
        ctx.beginPath();
        for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, rr = r * (i % 2 ? 0.2 : 0.45); ctx.lineTo(bx + Math.cos(a) * rr, by + Math.sin(a) * rr); }
        ctx.closePath(); ctx.fill();
      } else {
        ctx.fillStyle = '#7a4a1e'; ctx.beginPath(); ctx.arc(bx, by, r * 0.3, 0, TAU); ctx.fill();
        ctx.fillStyle = '#e8d9bf'; ctx.beginPath(); ctx.ellipse(bx, by + r * 0.14, r * 0.2, r * 0.1, 0, 0, TAU); ctx.fill();
      }
      ctx.restore();
      break;
    }
    case 'sobe': { // nori band and a perched flame bird · Ember Chain: three linked embers · Scorch: big double flame
      ctx.fillStyle = '#23302a'; ctx.fillRect(-r * 0.95, r * 0.05, r * 1.9, r * 0.32);
      const f = 0.5 + 0.5 * Math.sin(clock * 8);
      const flame = (x: number, y: number, k: number, c1: string, c2: string) => {
        ctx.fillStyle = c1;
        ctx.beginPath(); ctx.moveTo(x - k * 0.5, y); ctx.quadraticCurveTo(x - k * 0.6, y - k * 0.8, x, y - k * (1.4 + 0.2 * f)); ctx.quadraticCurveTo(x + k * 0.6, y - k * 0.8, x + k * 0.5, y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = c2; ctx.beginPath(); ctx.ellipse(x, y - k * 0.35, k * 0.22, k * 0.35, 0, 0, TAU); ctx.fill();
      };
      if (B) { flame(-r * 0.3, -r * 0.8, r * 0.6, '#e8452c', '#ffd27a'); flame(r * 0.35, -r * 0.8, r * 0.75, '#ff7a2c', '#fff1a8'); }
      else flame(0, -r * 0.8, r * 0.55, '#ff8a3c', '#fff1a8');
      if (A) {
        ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 1.5; ctx.fillStyle = '#ff8a3c';
        ctx.beginPath(); ctx.moveTo(-r * 1.2, -r * 1.3); ctx.lineTo(0, -r * 1.75); ctx.lineTo(r * 1.2, -r * 1.3); ctx.stroke();
        for (const [x, y] of [[-1.2, -1.3], [0, -1.75], [1.2, -1.3]]) { ctx.beginPath(); ctx.arc(x * r, y * r, r * 0.18, 0, TAU); ctx.fill(); }
      }
      break;
    }
    case 'yuki': { // snowy totem ring · Freeze: ice spikes crown · Deep Tide: wide double wave ring
      ctx.strokeStyle = 'rgba(120,190,255,.9)'; ctx.lineWidth = 2;
      const w = 0.5 + 0.5 * Math.sin(clock * 3);
      ctx.beginPath(); ctx.ellipse(0, r * 0.55, r * (1.3 + 0.1 * w), r * 0.4, 0, 0, TAU); ctx.stroke();
      if (B) { ctx.beginPath(); ctx.ellipse(0, r * 0.55, r * (1.75 + 0.15 * w), r * 0.55, 0, 0, TAU); ctx.stroke(); }
      // little blue cap
      ctx.fillStyle = '#4aa3df'; ctx.beginPath(); ctx.arc(0, -r * 0.85, r * 0.32, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -r * 1.2, r * 0.13, 0, TAU); ctx.fill();
      if (A) {
        ctx.fillStyle = '#dff6ff'; ctx.strokeStyle = '#9fd8ff'; ctx.lineWidth = 1;
        for (const x of [-0.75, -0.4, 0.4, 0.75]) {
          ctx.beginPath(); ctx.moveTo(x * r - r * 0.12, -r * 0.6); ctx.lineTo(x * r, -r * (1.25 + (Math.abs(x) < 0.5 ? 0.2 : 0))); ctx.lineTo(x * r + r * 0.12, -r * 0.6); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
      }
      break;
    }
    case 'saku': { // cherry blossom on the head, petals drifting round · Full Bloom: more petals · Thorn: a thorn spear
      ctx.fillStyle = '#ff7fae';
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + clock * 0.5; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.24, -r * 1.05 + Math.sin(a) * r * 0.24, r * 0.18, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(0, -r * 1.05, r * 0.13, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffd0e2';
      for (let i = 0; i < (A ? 6 : 3); i++) { const a = clock * 1.4 + (i / (A ? 6 : 3)) * TAU; ctx.beginPath(); ctx.ellipse(Math.cos(a) * r * 1.35, Math.sin(a) * r * 0.5, r * 0.15, r * 0.08, a, 0, TAU); ctx.fill(); }
      if (B) { ctx.save(); ctx.rotate(ang); ctx.strokeStyle = '#3f6a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r * 0.6, 0); ctx.lineTo(r * 1.6, 0); ctx.stroke(); ctx.fillStyle = '#3f6a2a'; ctx.beginPath(); ctx.moveTo(r * 1.9, 0); ctx.lineTo(r * 1.5, -r * 0.16); ctx.lineTo(r * 1.5, r * 0.16); ctx.closePath(); ctx.fill(); ctx.restore(); }
      break;
    }
    case 'kina': { // a drum in front and two sticks · Rumble: sparks · Avalanche: bigger drum
      const dr = r * (B ? 0.62 : 0.48), beat = Math.sin(clock * 6) * 0.3;
      ctx.fillStyle = '#a8452a'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(r * 0.95, r * 0.45, dr, dr * 0.6, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f3e3c0'; ctx.beginPath(); ctx.ellipse(r * 0.95, r * 0.36, dr * 0.85, dr * 0.42, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = wood; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(r * 0.5, -r * 0.2); ctx.lineTo(r * 0.85, r * (0.2 + beat * 0.3)); ctx.moveTo(r * 1.45, -r * 0.3); ctx.lineTo(r * 1.1, r * (0.2 - beat * 0.3)); ctx.stroke();
      if (A) { ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 2; for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(r * (0.95 + k * 0.7), -r * 0.1); ctx.lineTo(r * (0.95 + k * 0.85), -r * 0.4); ctx.lineTo(r * (0.95 + k * 0.6), -r * 0.45); ctx.lineTo(r * (0.95 + k * 0.8), -r * 0.8); ctx.stroke(); } }
      break;
    }
    case 'yomo': { // sprout on the head and a leaf fan · Bloom: pink flower · Canopy: wide leaf umbrella
      ctx.strokeStyle = '#2f6b3a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -r * 0.85); ctx.lineTo(0, -r * 1.3); ctx.stroke();
      if (B) {
        ctx.fillStyle = '#3f8a4a';
        ctx.beginPath(); ctx.ellipse(0, -r * 1.35, r * 1.25, r * 0.4, 0, Math.PI, 0); ctx.fill();
        ctx.strokeStyle = '#2f6b3a'; ctx.lineWidth = 1;
        for (const x of [-0.7, 0, 0.7]) { ctx.beginPath(); ctx.moveTo(0, -r * 1.35); ctx.lineTo(x * r, -r * 1.68); ctx.stroke(); }
      } else if (A) {
        ctx.fillStyle = '#ff9fc0';
        for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + clock * 0.6; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.26, -r * 1.4 + Math.sin(a) * r * 0.26, r * 0.19, 0, TAU); ctx.fill(); }
        ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.arc(0, -r * 1.4, r * 0.15, 0, TAU); ctx.fill();
      } else {
        ctx.fillStyle = '#3f8a4a';
        ctx.beginPath(); ctx.ellipse(-r * 0.22, -r * 1.35, r * 0.26, r * 0.13, -0.6, 0, TAU); ctx.ellipse(r * 0.22, -r * 1.35, r * 0.26, r * 0.13, 0.6, 0, TAU); ctx.fill();
      }
      ctx.save(); ctx.rotate(ang);
      ctx.fillStyle = '#7fd68a'; ctx.beginPath(); ctx.ellipse(r * 1.15, 0, r * 0.32, r * 0.16, 0, 0, TAU); ctx.fill();
      ctx.restore();
      break;
    }
  }
}

/** Evolution looks, drawn over the body: 1 sprinkles, 2 ribbon bow, 3 crown, 4 crown with orbiting sparkles. */
function evoDeco(ctx: Ctx, x: number, y: number, r: number, evo: number, clock: number) {
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (evo === 1) {
    const cols = ['#ff7fa5', '#ffd45e', '#7fd0ff', '#9be27a', '#fff', '#c79bff'];
    ctx.lineWidth = Math.max(1.5, r * 0.11);
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI * 0.86 + i * Math.PI * 0.145, d = r * (0.62 + (i % 2) * 0.16), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d - r * 0.12, t = a + 1.1 + i;
      ctx.strokeStyle = cols[i];
      ctx.beginPath(); ctx.moveTo(px - Math.cos(t) * r * 0.09, py - Math.sin(t) * r * 0.09); ctx.lineTo(px + Math.cos(t) * r * 0.09, py + Math.sin(t) * r * 0.09); ctx.stroke();
    }
  } else if (evo === 2) {
    const bx = x - r * 0.5, by = y - r * 0.88;
    ctx.fillStyle = '#ff6f9c'; ctx.strokeStyle = '#b83a66'; ctx.lineWidth = Math.max(1, r * 0.06);
    for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + k * r * 0.42, by - r * 0.26); ctx.lineTo(bx + k * r * 0.42, by + r * 0.26); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#ffd0df'; ctx.beginPath(); ctx.arc(bx, by, r * 0.13, 0, TAU); ctx.fill(); ctx.stroke();
  } else if (evo === 5) {
    // Sakura: a blossom on the head and petals drifting down.
    const fx = x + r * 0.5, fy = y - r * 0.9;
    ctx.fillStyle = '#ffb3cf'; ctx.strokeStyle = '#d9779c'; ctx.lineWidth = Math.max(1, r * 0.04);
    for (let i = 0; i < 5; i++) { const a = i * (TAU / 5) - Math.PI / 2; ctx.beginPath(); ctx.ellipse(fx + Math.cos(a) * r * 0.2, fy + Math.sin(a) * r * 0.2, r * 0.17, r * 0.12, a, 0, TAU); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#ffe07a'; ctx.beginPath(); ctx.arc(fx, fy, r * 0.09, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,170,205,.9)';
    for (let i = 0; i < 3; i++) { const t = (clock * 0.35 + i / 3) % 1, px = x + (i - 1) * r * 0.9 + Math.sin(clock * 2 + i * 2) * r * 0.2, py = y - r * 1.3 + t * r * 2.1; ctx.beginPath(); ctx.ellipse(px, py, r * 0.1, r * 0.06, clock * 2 + i, 0, TAU); ctx.fill(); }
  } else if (evo === 6) {
    // Stargazer: a night-blue pointed hat with stars, and a twinkle beside it.
    const by = y - r * 0.82;
    ctx.fillStyle = '#2f3f8f'; ctx.strokeStyle = '#1c2558'; ctx.lineWidth = Math.max(1, r * 0.06);
    ctx.beginPath(); ctx.moveTo(x - r * 0.6, by); ctx.quadraticCurveTo(x - r * 0.1, by - r * 0.7, x + r * 0.25, by - r * 1.15); ctx.quadraticCurveTo(x + r * 0.35, by - r * 0.5, x + r * 0.6, by); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, by, r * 0.8, r * 0.14, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffe07a';
    for (const [dx, dy, k] of [[-0.15, -0.3, 0.09], [0.18, -0.6, 0.07], [0.3, -0.25, 0.06]]) { ctx.beginPath(); ctx.arc(x + dx * r, by + dy * r, k * r, 0, TAU); ctx.fill(); }
    const k = r * (0.14 + 0.06 * Math.sin(clock * 4)), sx = x - r * 1.05, sy = y - r * 0.9;
    ctx.beginPath(); ctx.moveTo(sx, sy - k); ctx.quadraticCurveTo(sx, sy, sx + k, sy); ctx.quadraticCurveTo(sx, sy, sx, sy + k); ctx.quadraticCurveTo(sx, sy, sx - k, sy); ctx.quadraticCurveTo(sx, sy, sx, sy - k); ctx.fill();
  } else if (evo === 7) {
    // Snow Day: a red bobble hat with a white brim, and snowflakes.
    const by = y - r * 0.78;
    ctx.fillStyle = '#e2504a'; ctx.strokeStyle = '#9c2f2c'; ctx.lineWidth = Math.max(1, r * 0.06);
    ctx.beginPath(); ctx.moveTo(x - r * 0.62, by); ctx.quadraticCurveTo(x - r * 0.55, by - r * 0.75, x, by - r * 0.78); ctx.quadraticCurveTo(x + r * 0.55, by - r * 0.75, x + r * 0.62, by); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#c9d4e0';
    ctx.beginPath(); ctx.roundRect(x - r * 0.7, by - r * 0.12, r * 1.4, r * 0.26, r * 0.13); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, by - r * 0.86, r * 0.17, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    for (let i = 0; i < 4; i++) { const t = (clock * 0.3 + i / 4) % 1; ctx.beginPath(); ctx.arc(x + (i - 1.5) * r * 0.7 + Math.sin(clock * 1.5 + i) * r * 0.15, y - r * 1.4 + t * r * 2.2, r * 0.06, 0, TAU); ctx.fill(); }
  } else if (evo === 3 || evo === 4) {
    const cw = r * 0.5, cy0 = y - r * 0.92, ch = r * 0.42;
    if (evo >= 4) {
      const g = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 1.7); g.addColorStop(0, 'rgba(255,220,120,0)'); g.addColorStop(0.6, 'rgba(255,220,120,.22)'); g.addColorStop(1, 'rgba(255,220,120,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.7, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#ffcf4a'; ctx.strokeStyle = '#a86e12'; ctx.lineWidth = Math.max(1, r * 0.06);
    ctx.beginPath(); ctx.moveTo(x - cw, cy0); ctx.lineTo(x - cw, cy0 - ch); ctx.lineTo(x - cw * 0.5, cy0 - ch * 0.45); ctx.lineTo(x, cy0 - ch * 1.15); ctx.lineTo(x + cw * 0.5, cy0 - ch * 0.45); ctx.lineTo(x + cw, cy0 - ch); ctx.lineTo(x + cw, cy0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = evo >= 4 ? '#7fe0ff' : '#ff6f9c'; ctx.beginPath(); ctx.arc(x, cy0 - ch * 0.38, r * 0.1, 0, TAU); ctx.fill();
    if (evo >= 4) {
      ctx.fillStyle = '#fff6c9';
      for (let i = 0; i < 3; i++) {
        const a = clock * 1.4 + i * (TAU / 3), sx = x + Math.cos(a) * r * 1.35, sy = y + Math.sin(a) * r * 0.75 - r * 0.1, k = r * (0.16 + 0.05 * Math.sin(clock * 4 + i));
        ctx.beginPath(); ctx.moveTo(sx, sy - k); ctx.quadraticCurveTo(sx, sy, sx + k, sy); ctx.quadraticCurveTo(sx, sy, sx, sy + k); ctx.quadraticCurveTo(sx, sy, sx - k, sy); ctx.quadraticCurveTo(sx, sy, sx, sy - k); ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawGuardian(ctx: Ctx, u: GuardianUnit, s: MochiState) {
  const { cell, clock } = s;
  const cx = (s.x + 0.5) * cell, cy = (s.y + 0.5) * cell;
  const r = cell * (0.26 + 0.025 * u.lvl);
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

  const path = u.lvl >= 2 && u.branch ? PATH_SHAPE[u.id]?.['abc'.indexOf(u.branch)] : undefined;
  if (u.id === 'taro') {
    // A little crew of stompers, each with a mallet.
    const sr = r * 0.62, n = 3 + (u.lvl >= 2 && u.branch === 'b' ? 1 : 0);
    const pos = [[-0.5, 0.15], [0.5, 0.15], [0, -0.35], [0, 0.55]];
    for (let i = 0; i < n; i++) {
      const sx = cx + pos[i][0] * r * 1.1, sy = cy + pos[i][1] * r;
      body(ctx, sx, sy, sr, u.color, path ?? 'round', { bob: Math.sin(clock * 4 + i * 2), squash });
      face(ctx, sx, sy, sr, 'happy');
      ctx.strokeStyle = '#6b4b2a'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(sx + sr * 0.6, sy + sr * 0.3); ctx.lineTo(sx + sr * 1.4, sy - sr * 0.6); ctx.stroke();
      const quake = u.lvl >= 2 && u.branch === 'a';
      ctx.fillStyle = quake ? '#8c8893' : '#e8d9bf';
      ctx.beginPath(); ctx.ellipse(sx + sr * 1.45, sy - sr * 0.7, sr * (quake ? 0.5 : 0.28), sr * (quake ? 0.34 : 0.18), -0.7, 0, TAU); ctx.fill();
      if (quake) { ctx.strokeStyle = '#4a4652'; ctx.lineWidth = 1; ctx.stroke(); }
    }
  } else {
    const look = LOOK[u.id] ?? { shape: 'round' as Shape, face: 'happy' as FaceKind, dy: -0.05, k: 1 };
    if (u.aura) {
      const pulse = 0.5 + 0.5 * Math.sin(clock * 3);
      ctx.fillStyle = u.color; ctx.globalAlpha = 0.18 + 0.12 * pulse;
      ctx.beginPath(); ctx.arc(cx, cy, r * 1.7, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    }
    const at = path ? FACE_AT[path] : [look.dy, look.k];
    body(ctx, cx, cy, r, u.color, path ?? look.shape, { bob, squash, mark: look.shape });
    face(ctx, cx, cy + r * at[0], r * at[1], look.face);
    // Items are drawn a third larger than the body they were sized for, so they read on a phone.
    ctx.save(); ctx.translate(cx, cy); ctx.scale(PROP_SCALE, PROP_SCALE);
    prop(ctx, u, r, s.angle || 0, clock);
    ctx.restore();
    if (s.mistRange) {
      ctx.strokeStyle = 'rgba(180,230,255,.45)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.arc(cx, cy, s.mistRange * cell, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  if (u.evo) { if (u.id === 'taro') evoDeco(ctx, cx, cy - r * 0.35, r * 0.62, u.evo, clock); else evoDeco(ctx, cx, cy, r, u.evo, clock); }

  // Element glyph, and one star per level centred under the guardian. Branches are shown by shape, not by name.
  const tx = s.x * cell, ty = s.y * cell;
  ctx.fillStyle = EL_COLOR[u.el]; ctx.font = `bold ${cell * 0.24}px sans-serif`;
  ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(GLYPH[u.el], tx + cell - 3, ty + cell * 0.3);
  if (u.lvl >= 2 && u.branch === 'c') {
    // Third path (buffer): a little banner on a pole.
    ctx.strokeStyle = '#6b4b2a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.95, cy + r * 0.3); ctx.lineTo(cx - r * 0.95, cy - r * 1.5); ctx.stroke();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath(); ctx.moveTo(cx - r * 0.95, cy - r * 1.5); ctx.lineTo(cx - r * 0.15, cy - r * 1.25 + Math.sin(clock * 5) * r * 0.08); ctx.lineTo(cx - r * 0.95, cy - r * 1.0); ctx.closePath(); ctx.fill();
  }
  if (s.bare) return;
  // Five bars under the guardian, one lit per level.
  const n = 5, bw = cell * 0.12, gap = cell * 0.03, bh = cell * 0.07, x0 = cx - (n * bw + (n - 1) * gap) / 2, by = ty + cell - bh - 2;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x0 + i * (bw + gap) - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = i <= u.lvl ? (i >= 2 ? '#ffb347' : '#ffd27a') : '#4a4652';
    ctx.fillRect(x0 + i * (bw + gap), by, bw, bh);
  }
}

function drawHero(ctx: Ctx, u: HeroUnit, s: MochiState) {
  const { cell, clock } = s, r = cell * 0.25;
  const cx = s.x * cell, cy = s.y * cell;
  if (s.ready) {
    ctx.strokeStyle = `rgba(255,138,60,${0.5 + 0.4 * Math.sin(clock * 6)})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.5, 0, TAU); ctx.stroke();
  }
  blob(ctx, cx, cy, r, u.color, { squash: s.squash || 0, bob: Math.sin(clock * 3) });
  // chef hat
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = 'rgba(42,36,48,.7)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(cx - r * 0.4, cy - r * 1.25, r * 0.36, 0, TAU); ctx.arc(cx + r * 0.4, cy - r * 1.25, r * 0.36, 0, TAU); ctx.arc(cx, cy - r * 1.45, r * 0.42, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.rect(cx - r * 0.6, cy - r * 1.15, r * 1.2, r * 0.42); ctx.fill(); ctx.stroke();
  // peach leaf
  ctx.fillStyle = '#7fd68a'; ctx.beginPath(); ctx.ellipse(cx + r * 0.75, cy - r * 0.75, r * 0.26, r * 0.12, -0.6, 0, TAU); ctx.fill();
  face(ctx, cx, cy, r, 'cute');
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
  const look = FOE[u.id] ?? { shape: 'round' as Shape, face: (u.cute ? 'cute' : 'spoiled') as FaceKind };
  if (look.wings) { // scalloped bat wings, behind the body
    const flap = Math.sin(clock * 14) * r * 0.25;
    ctx.fillStyle = color; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = 'round';
    for (const k of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(cx + k * r * 0.7, cy - r * 0.2); ctx.lineTo(cx + k * r * 2.0, cy - r * 0.8 + flap);
      ctx.quadraticCurveTo(cx + k * r * 1.75, cy - r * 0.1, cx + k * r * 1.7, cy + r * 0.35 + flap * 0.5);
      ctx.quadraticCurveTo(cx + k * r * 1.45, cy, cx + k * r * 1.25, cy + r * 0.45);
      ctx.quadraticCurveTo(cx + k * r * 1.0, cy + r * 0.1, cx + k * r * 0.7, cy + r * 0.4); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  if (u.id === 'bunny' || u.id === 'hare' || u.id === 'bat') { // ears, behind the body
    const long = u.id !== 'bat';
    ctx.fillStyle = u.id === 'hare' ? '#dff6ff' : color; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    for (const k of [-1, 1]) {
      ctx.beginPath();
      if (long) ctx.ellipse(cx + k * r * 0.42, cy - r * 1.25, r * 0.2, r * 0.6, k * 0.2, 0, TAU);
      else { ctx.moveTo(cx + k * r * 0.2, cy - r * 0.8); ctx.lineTo(cx + k * r * 0.75, cy - r * 1.45); ctx.lineTo(cx + k * r * 0.9, cy - r * 0.5); ctx.closePath(); }
      ctx.fill(); ctx.stroke();
    }
  }
  body(ctx, cx, cy, r, color, look.shape, { plain: true, outline: s.slowed ? '#7fb8ff' : undefined, squash: s.stunned ? 0.5 : 0 });
  if (u.boss) ctx.restore();

  enemyExtras(ctx, u, cx, cy, r, color, clock);
  if (s.shield) {
    ctx.strokeStyle = s.shield; ctx.lineWidth = Math.max(2, r * 0.14); ctx.setLineDash([r * 0.5, r * 0.25]);
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.35, clock * 2, clock * 2 + TAU); ctx.stroke(); ctx.setLineDash([]);
  }
  face(ctx, cx, cy + r * (look.dy ?? 0), r * (look.k ?? 1), look.face);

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

/** Shapes that tell the bosses and the Tortoise apart at a glance. Drawn over the body, under the face. */
function enemyExtras(ctx: Ctx, u: EnemyUnit, cx: number, cy: number, r: number, color: string, clock: number) {
  switch (u.id) {
    case 'crust': { // burnt top crust and a little shield
      ctx.fillStyle = '#2f2622'; ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.45, r * 1.02, r * 0.55, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#c9c2d2'; ctx.strokeStyle = '#2a2430'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx + r * 0.55, cy + r * 0.1); ctx.lineTo(cx + r * 1.15, cy + r * 0.1); ctx.lineTo(cx + r * 1.15, cy + r * 0.5); ctx.lineTo(cx + r * 0.85, cy + r * 0.85); ctx.lineTo(cx + r * 0.55, cy + r * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    }
    case 'spark': { // chilli stem and a flame trail
      ctx.fillStyle = '#5f9a3a'; ctx.beginPath(); ctx.ellipse(cx + r * 0.2, cy - r * 1.05, r * 0.16, r * 0.3, 0.5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath(); ctx.moveTo(cx - r * 0.8, cy - r * 0.3); ctx.lineTo(cx - r * (1.6 + 0.2 * Math.sin(clock * 12)), cy); ctx.lineTo(cx - r * 0.8, cy + r * 0.3); ctx.closePath(); ctx.fill();
      break;
    }
    case 'hare': { // frost crystals on the brow
      ctx.fillStyle = '#dff6ff'; ctx.strokeStyle = '#7fb8ff'; ctx.lineWidth = 1;
      for (const x of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(cx + x * r - r * 0.12, cy - r * 0.55); ctx.lineTo(cx + x * r, cy - r * (0.95 - Math.abs(x) * 0.3)); ctx.lineTo(cx + x * r + r * 0.12, cy - r * 0.55); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      break;
    }
    case 'crumb': { // crack and loose crumbs
      ctx.strokeStyle = 'rgba(42,36,48,.55)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx + r * 0.2, cy - r * 0.95); ctx.lineTo(cx + r * 0.05, cy - r * 0.6); ctx.lineTo(cx + r * 0.3, cy - r * 0.45); ctx.stroke();
      ctx.fillStyle = color;
      for (const [x, y] of [[-1.25, 0.6], [1.2, 0.75], [-1.0, 0.95]]) { ctx.beginPath(); ctx.arc(cx + x * r, cy + y * r, r * 0.12, 0, TAU); ctx.fill(); }
      break;
    }
    case 'rush': { // sprinkles and speed streaks
      for (const [x, y, c] of [[-0.4, -0.75, '#ff8c9a'], [0.2, -0.85, '#7fd6ff'], [0.6, -0.5, '#ffd27a'], [-0.7, -0.35, '#9fe0a0']] as [number, number, string][]) { ctx.fillStyle = c; ctx.fillRect(cx + x * r, cy + y * r, r * 0.28, r * 0.11); }
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (const y of [-0.4, 0.1, 0.55]) { ctx.beginPath(); ctx.moveTo(cx - r * 1.3, cy + y * r); ctx.lineTo(cx - r * (1.9 + 0.2 * Math.sin(clock * 15 + y)), cy + y * r); ctx.stroke(); }
      break;
    }
    case 'leafbun': { // wilted leaf wrap and mould spots
      ctx.fillStyle = '#3f6a2a'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx - r * 0.95, cy - r * 0.3); ctx.quadraticCurveTo(cx, cy - r * 1.5, cx + r * 0.95, cy - r * 0.3); ctx.quadraticCurveTo(cx, cy - r * 0.75, cx - r * 0.95, cy - r * 0.3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b9d48a';
      for (const [x, y, k] of [[-0.6, 0.45, 0.13], [0.65, 0.3, 0.1], [0.3, 0.65, 0.08]]) { ctx.beginPath(); ctx.arc(cx + x * r, cy + y * r, r * k, 0, TAU); ctx.fill(); }
      break;
    }
    case 'dumpling': { // pleated crest and a drip
      ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.fillStyle = color;
      ctx.beginPath(); ctx.moveTo(cx - r * 0.8, cy - r * 0.75);
      for (let i = 0; i < 5; i++) ctx.quadraticCurveTo(cx - r * 0.64 + i * r * 0.32, cy - r * 1.3, cx - r * 0.48 + i * r * 0.32, cy - r * 0.8);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#9fd0ee'; ctx.beginPath(); ctx.ellipse(cx + r * 1.0, cy + r * (0.75 + 0.1 * Math.sin(clock * 3)), r * 0.1, r * 0.17, 0, 0, TAU); ctx.fill();
      break;
    }
    case 'rockcake': { // raisins and a crack
      ctx.fillStyle = '#3a2a22';
      for (const [x, y] of [[-0.6, -0.55], [0.55, -0.6], [0.8, 0.3], [-0.85, 0.4]]) { ctx.beginPath(); ctx.arc(cx + x * r, cy + y * r, r * 0.11, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = 'rgba(42,36,48,.6)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx, cy - r * 1.0); ctx.lineTo(cx - r * 0.12, cy - r * 0.7); ctx.lineTo(cx + r * 0.08, cy - r * 0.5); ctx.stroke();
      break;
    }
    case 'ghost': { // flour puffing off
      ctx.fillStyle = 'rgba(255,255,255,.6)';
      for (let i = 0; i < 3; i++) { const t = (clock * 0.8 + i / 3) % 1; ctx.beginPath(); ctx.arc(cx + (i - 1) * r * 0.7, cy + r * (1.1 + t * 0.6), r * 0.13 * (1 - t), 0, TAU); ctx.fill(); }
      break;
    }
    case 'glutton': { // bib and drool
      ctx.fillStyle = '#f3eee4'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx - r * 0.5, cy + r * 0.55); ctx.lineTo(cx + r * 0.5, cy + r * 0.55); ctx.lineTo(cx, cy + r * 0.95); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#9fd0ee'; ctx.beginPath(); ctx.ellipse(cx + r * 0.45, cy + r * (0.5 + 0.08 * Math.sin(clock * 4)), r * 0.07, r * 0.16, 0, 0, TAU); ctx.fill();
      break;
    }
    case 'ray': { // wide flat fins and a whip tail
      ctx.fillStyle = color;
      for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + k * r * 0.5, cy - r * 0.3); ctx.lineTo(cx + k * r * 1.8, cy + Math.sin(clock * 5) * r * 0.25); ctx.lineTo(cx + k * r * 0.5, cy + r * 0.5); ctx.closePath(); ctx.fill(); }
      ctx.strokeStyle = color; ctx.lineWidth = Math.max(2, r * 0.12); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, cy + r * 0.8); ctx.quadraticCurveTo(cx + Math.sin(clock * 4) * r * 0.4, cy + r * 1.3, cx, cy + r * 1.7); ctx.stroke();
      break;
    }
    case 'spore': { // drifting spore dots and a green healing plus
      ctx.fillStyle = 'rgba(190,230,120,.85)';
      for (let i = 0; i < 5; i++) { const a = clock * 1.5 + i * (TAU / 5); ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r * 1.3, cy + Math.sin(a) * r * 1.3, r * 0.16, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#7fd68a'; ctx.fillRect(cx - r * 0.12, cy - r * 1.55, r * 0.24, r * 0.6); ctx.fillRect(cx - r * 0.3, cy - r * 1.37, r * 0.6, r * 0.24);
      break;
    }
    case 'toad': { // mushroom cap with spots and bulging eyes
      ctx.fillStyle = '#b5523a'; ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.75, r * 1.1, r * 0.6, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#fff7ef';
      for (const [x, y] of [[-0.55, -1.0], [0.05, -1.15], [0.6, -0.95]]) { ctx.beginPath(); ctx.arc(cx + x * r, cy + y * r, r * 0.13, 0, TAU); ctx.fill(); }
      break;
    }
    case 'bee': { // stripes, stinger and buzzing wings
      ctx.fillStyle = '#3a2f22';
      for (const x of [-0.35, 0.2]) ctx.fillRect(cx + x * r, cy - r * 0.8, r * 0.22, r * 1.5);
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      const w = Math.sin(clock * 30) * 0.3;
      for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + k * r * 0.5, cy - r * 1.05, r * 0.45, r * 0.22, k * (0.6 + w), 0, TAU); ctx.fill(); }
      break;
    }
    case 'tortoise': { // macaron shell: two domes with a cream line
      ctx.fillStyle = '#8a6a4a'; ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.35, r * 1.05, r * 0.6, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#f3e6c8'; ctx.lineWidth = Math.max(2, r * 0.14);
      ctx.beginPath(); ctx.moveTo(cx - r * 1.0, cy - r * 0.32); ctx.lineTo(cx + r * 1.0, cy - r * 0.32); ctx.stroke();
      break;
    }
    case 'scorch': { // horns, back spikes and a flickering flame tail
      ctx.fillStyle = '#7a1f14';
      for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + k * r * 0.35, cy - r * 0.8); ctx.lineTo(cx + k * r * 0.75, cy - r * 1.35); ctx.lineTo(cx + k * r * 0.7, cy - r * 0.6); ctx.closePath(); ctx.fill(); }
      const f = 0.5 + 0.5 * Math.sin(clock * 9);
      ctx.fillStyle = '#ff8a3c';
      ctx.beginPath(); ctx.moveTo(cx - r * 0.9, cy + r * 0.2); ctx.quadraticCurveTo(cx - r * 1.5, cy, cx - r * (1.7 + 0.2 * f), cy - r * 0.6); ctx.quadraticCurveTo(cx - r * 1.2, cy - r * 0.2, cx - r * 0.85, cy - r * 0.1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff1a8'; ctx.beginPath(); ctx.arc(cx - r * 1.35, cy - r * 0.2, r * 0.12, 0, TAU); ctx.fill();
      break;
    }
    case 'slurp': { // see-through jelly dome with bubbles and wobbling tentacles
      ctx.fillStyle = 'rgba(190,235,255,.35)'; ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.2, r * 1.2, r * 1.05, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      for (const [x, y, k] of [[-0.5, -0.7, 0.12], [0.3, -0.9, 0.09], [0.65, -0.5, 0.07]]) { ctx.beginPath(); ctx.arc(cx + x * r, cy + y * r, r * k, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = color; ctx.lineWidth = Math.max(2, r * 0.16); ctx.lineCap = 'round';
      for (const x of [-0.6, -0.2, 0.2, 0.6]) {
        const w = Math.sin(clock * 4 + x * 5) * r * 0.18;
        ctx.beginPath(); ctx.moveTo(cx + x * r, cy + r * 0.55); ctx.quadraticCurveTo(cx + x * r + w, cy + r * 0.85, cx + x * r - w, cy + r * 1.15); ctx.stroke();
      }
      break;
    }
    case 'gourd': { // gourd top bulb, curly stem and a white moustache
      ctx.strokeStyle = '#3f6a2a'; ctx.lineWidth = Math.max(2, r * 0.12); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, cy - r * 1.4); ctx.quadraticCurveTo(cx + r * 0.5, cy - r * 1.9, cx + r * 0.15, cy - r * 1.95); ctx.stroke();
      ctx.fillStyle = '#5f9a3a'; ctx.beginPath(); ctx.ellipse(cx - r * 0.35, cy - r * 1.5, r * 0.3, r * 0.14, 0.5, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#f3eee4'; ctx.lineWidth = Math.max(2, r * 0.14);
      ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.02); ctx.quadraticCurveTo(cx - r * 0.5, cy + r * 0.15, cx - r * 0.75, cy - r * 0.1);
      ctx.moveTo(cx, cy - r * 0.02); ctx.quadraticCurveTo(cx + r * 0.5, cy + r * 0.15, cx + r * 0.75, cy - r * 0.1); ctx.stroke();
      break;
    }
    case 'colossus': { // rock plates on the shoulders and cracks
      ctx.fillStyle = '#6a5a4a';
      for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + k * r * 0.5, cy - r * 0.6); ctx.lineTo(cx + k * r * 1.25, cy - r * 0.75); ctx.lineTo(cx + k * r * 1.3, cy - r * 0.1); ctx.lineTo(cx + k * r * 0.8, cy + r * 0.05); ctx.closePath(); ctx.fill(); }
      ctx.strokeStyle = 'rgba(42,36,48,.6)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx - r * 0.1, cy - r * 0.8); ctx.lineTo(cx + r * 0.1, cy - r * 0.5); ctx.lineTo(cx - r * 0.05, cy - r * 0.35); ctx.stroke();
      break;
    }
    case 'kite': { // diamond kite frame behind the body and a ribbon tail
      ctx.strokeStyle = 'rgba(42,36,48,.5)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx, cy - r * 1.3); ctx.lineTo(cx, cy + r * 1.2); ctx.moveTo(cx - r * 1.1, cy); ctx.lineTo(cx + r * 1.1, cy); ctx.stroke();
      ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = Math.max(2, r * 0.1); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, cy + r * 1.4);
      for (let i = 1; i <= 4; i++) ctx.lineTo(cx + Math.sin(clock * 5 + i) * r * 0.3, cy + r * (1.4 + i * 0.3));
      ctx.stroke();
      break;
    }
  }
}

export function drawMochi(ctx: Ctx, unit: MochiUnit, state: MochiState): void {
  if (unit.kind === 'guardian') drawGuardian(ctx, unit, state);
  else if (unit.kind === 'hero') drawHero(ctx, unit, state);
  else drawEnemy(ctx, unit, state);
}
