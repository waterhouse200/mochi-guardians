import type { Theme } from '../data/stages';
// Small canvases that show a guardian (menu cards, the home banner, map thumbnails).
import { drawMochi } from '../core/drawMochi';
import { MAPS, type MapId } from '../data/maps';
import { TOWERS, type TowerId } from '../data/towers';
import { loadMap } from '../guardians/map';

let SKINS: Partial<Record<TowerId, number>> = {};
/** The looks the player's mochi wear; portraits and the home scene use them unless a portrait names its own. */
export function setSkins(skins: Partial<Record<TowerId, number>>): void { SKINS = skins; }

export function portraitHtml(id: TowerId, size: number, look?: number): string {
  return `<canvas class="portrait" data-mochi="${id}" data-size="${size}"${look === undefined ? '' : ` data-evo="${look}"`} style="width:${size}px;height:${size}px"></canvas>`;
}

function prep(cv: HTMLCanvasElement, w: number, h: number): CanvasRenderingContext2D {
  const dpr = window.devicePixelRatio || 1;
  if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const ctx = cv.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return ctx;
}

/** Redraw every portrait under `root`. Call each frame for the idle bob. */
export function paintPortraits(root: HTMLElement, clock: number): void {
  root.querySelectorAll<HTMLCanvasElement>('canvas.portrait').forEach((cv) => {
    const id = cv.dataset.mochi as TowerId, size = +cv.dataset.size!, b = TOWERS[id];
    const ctx = prep(cv, size, size);
    const cell = size * 1.25;
    ctx.save();
    // The glyph and stars drawn by drawMochi fall outside the canvas on purpose; the card shows them in text.
    ctx.translate(size / 2 - cell / 2 - size * 0.07, size / 2 - cell / 2 + size * 0.12);
    drawMochi(ctx, { kind: 'guardian', id, el: b.el, color: b.color, aura: !!b.aura, lvl: 0, branch: null, evo: cv.dataset.evo !== undefined ? +cv.dataset.evo : SKINS[id] ?? 0 }, { cell, clock, x: 0, y: 0, angle: -0.5, bare: true });
    ctx.restore();
  });
}

/** Tiny map thumbnail for the pre-run sheet. */
export function paintMiniMap(cv: HTMLCanvasElement, id: MapId): void {
  const px = 6, map = loadMap(MAPS[id]), ctx = prep(cv, map.cols * px, map.rows * px);
  for (let y = 0; y < map.rows; y++)
    for (let x = 0; x < map.cols; x++) {
      const k = map.tileKind(x, y);
      ctx.fillStyle = k === 'path' ? '#c9a878' : k === 'pad' ? '#558444' : '#3d6133';
      ctx.fillRect(x * px, y * px, px, px);
    }
  ctx.fillStyle = '#ffd27a';
  for (const [x, y] of map.entrances) ctx.fillRect(x * px + 1, y * px + 1, px - 2, px - 2);
  ctx.fillStyle = '#ff8c9a';
  for (const [x, y] of map.exits) ctx.fillRect(x * px + 1, y * px + 1, px - 2, px - 2);
}

const R = (i: number) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };

/** The ground and scenery of a world, drawn from the horizon line `hz` down. One look per world. */
function drawLand(ctx: CanvasRenderingContext2D, w: number, h: number, hz: number, t: number, th: Theme): void {
  const TAU = Math.PI * 2;
  const tri = (x: number, y: number, bw: number, bh: number, fill: string) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(x - bw / 2, y); ctx.lineTo(x, y - bh); ctx.lineTo(x + bw / 2, y); ctx.fill(); };
  const blob = (x: number, y: number, rx: number, ry: number, fill: string) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); };
  // ---- far scenery, behind the ground ----
  if (th.id === 'meadow') {
    blob(w * 0.2, hz + 30, w * 0.42, 70, '#7fbf6a'); blob(w * 0.85, hz + 34, w * 0.4, 62, '#8fca76');
    for (const [x, k] of [[0.3, 1], [0.42, 0.75], [0.72, 0.9], [0.6, 0.6]]) {
      const tx = w * x, ty = hz - 2;
      ctx.fillStyle = '#7a5a3a'; ctx.fillRect(tx - 3 * k, ty - 20 * k, 6 * k, 24 * k);
      blob(tx, ty - 30 * k, 18 * k, 17 * k, th.tree[0]); blob(tx - 5 * k, ty - 35 * k, 11 * k, 10 * k, th.tree[1]);
    }
  } else if (th.id === 'shore') {
    ctx.fillStyle = th.rim[0]; ctx.fillRect(0, hz - 46, w, 70);
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(0, hz - 46, w, 3);
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const y = hz - 38 + (i % 4) * 9, x = ((R(i) * w + t * (8 + i * 2)) % (w + 60)) - 30; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 9, y - 4, x + 18, y); ctx.stroke(); }
  } else if (th.id === 'oven') {
    for (const [x, bw, bh] of [[0.28, 190, 96], [0.74, 230, 120]]) {
      tri(w * x, hz + 10, bw, bh, '#4a2a2a');
      const cx = w * x, cy = hz + 10 - bh;
      const g = ctx.createRadialGradient(cx, cy + 6, 2, cx, cy + 6, 34); g.addColorStop(0, 'rgba(255,200,90,.95)'); g.addColorStop(1, 'rgba(255,90,30,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy + 6, 34, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ff8a3a'; ctx.beginPath(); ctx.moveTo(cx - 12, cy + 12); ctx.lineTo(cx, cy); ctx.lineTo(cx + 12, cy + 12); ctx.lineTo(cx + 5, cy + 30); ctx.lineTo(cx - 4, cy + 22); ctx.fill();
    }
    for (let i = 0; i < 14; i++) { const life = (t * 0.25 + R(i)) % 1; blob(w * R(i + 20) + Math.sin(t + i) * 6, hz - life * hz * 0.8, 1.8, 1.8, `rgba(255,${150 + Math.floor(R(i) * 80)},60,${1 - life})`); }
  } else if (th.id === 'peak') {
    for (const [x, bw, bh] of [[0.18, 220, 120], [0.55, 280, 160], [0.9, 210, 110]]) {
      tri(w * x, hz + 12, bw, bh, '#8fa6c8'); tri(w * x, hz + 12 - bh * 0.62, bw * 0.38, bh * 0.38, '#fff');
    }
    for (const x of [0.33, 0.4, 0.7, 0.78]) { tri(w * x, hz + 2, 22, 34, th.tree[0]); tri(w * x, hz - 12, 16, 22, th.tree[1]); }
  } else {
    for (let i = 0; i < 9; i++) tri(w * (0.06 + i * 0.115), hz + 10, 40 + R(i) * 30, 50 + R(i + 9) * 90, i % 2 ? '#5a2a66' : '#3f1f4c');
    for (let i = 0; i < 5; i++) { const x = w * (0.15 + i * 0.18), y = hz - 60 - R(i) * 60 + Math.sin(t * 0.8 + i) * 8; const g = ctx.createRadialGradient(x, y, 1, x, y, 14); g.addColorStop(0, 'rgba(255,170,220,.95)'); g.addColorStop(1, 'rgba(255,90,170,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 14, 0, TAU); ctx.fill(); }
  }
  // ---- the ground itself: a gentle roll, lighter at the horizon ----
  const grd = ctx.createLinearGradient(0, hz, 0, h); grd.addColorStop(0, th.grass[1]); grd.addColorStop(0.5, th.grass[0]); grd.addColorStop(1, th.grass[0]);
  ctx.fillStyle = grd; ctx.beginPath(); ctx.moveTo(0, hz + 8);
  ctx.quadraticCurveTo(w * 0.25, hz - 12, w * 0.5, hz + 4); ctx.quadraticCurveTo(w * 0.78, hz + 18, w, hz - 2); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(0, hz + 120, w, h);
  // ---- things on the ground ----
  for (let i = 0; i < 16; i++) {
    const x = R(i + 3) * w, y = hz + 22 + R(i + 40) * 110;
    if (th.id === 'meadow') { for (let p = 0; p < 5; p++) blob(x + Math.cos(p * 1.26) * 3.2, y + Math.sin(p * 1.26) * 3.2, 2.2, 2.2, i % 3 ? '#fff' : '#ffb3c7'); blob(x, y, 1.8, 1.8, '#ffd45e'); }
    else if (th.id === 'shore') { if (i % 3) blob(x, y, 4, 2.6, i % 2 ? '#f6e3c0' : '#ffb3a0'); else { ctx.fillStyle = '#ff9a6a'; for (let p = 0; p < 5; p++) { const a = p * 1.257 - 1.57; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a - 0.35) * 2.5, y + Math.sin(a - 0.35) * 2.5); ctx.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6); ctx.lineTo(x + Math.cos(a + 0.35) * 2.5, y + Math.sin(a + 0.35) * 2.5); ctx.fill(); } } }
    else if (th.id === 'oven') { ctx.strokeStyle = `rgba(255,${120 + Math.floor(40 * Math.sin(t * 2 + i))},50,.8)`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.lineTo(x - 2, y + 3); ctx.lineTo(x + 3, y - 2); ctx.lineTo(x + 10, y + 2); ctx.stroke(); }
    else if (th.id === 'peak') blob(x, y, 9 + R(i) * 8, 3.5, 'rgba(255,255,255,.75)');
    else blob(x, y, 8 + R(i) * 7, 3, `rgba(255,120,190,${0.35 + 0.2 * Math.sin(t * 1.5 + i)})`);
  }
  if (th.id === 'shore') for (const [x, flip] of [[0.16, 1], [0.88, -1]]) {
    const bx = w * x, by = hz + 26;
    ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + 14 * flip, by - 40, bx + 6 * flip, by - 78); ctx.stroke();
    const sway = Math.sin(t * 0.9 + x * 9) * 0.08;
    for (let p = 0; p < 6; p++) { const a = -Math.PI / 2 + (p - 2.5) * 0.62 + sway; ctx.save(); ctx.translate(bx + 6 * flip, by - 78); ctx.rotate(a); ctx.fillStyle = p % 2 ? th.tree[1] : th.tree[0]; ctx.beginPath(); ctx.ellipse(22, 0, 24, 6.5, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  }
  if (th.id === 'peak') { ctx.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 34; i++) { const y = ((R(i) * h + t * (18 + R(i + 5) * 22)) % (h * 0.75)); ctx.beginPath(); ctx.arc(R(i + 60) * w + Math.sin(t + i) * 8, y, 1.2 + R(i + 9) * 1.4, 0, TAU); ctx.fill(); } }
}

/**
 * Home scene: the world the player is in, with the line-up walking on its ground. Each one strolls back and forth at
 * its own pace, turns to face where it is going, and now and then stops for a little jump. `hopAt` is the clock time
 * of the last tap. `scene.bottom` is where the journey card starts: the ground they walk on ends just above it.
 */
export function paintVillage(cv: HTMLCanvasElement, clock: number, ids: TowerId[], hopAt = -9, scene?: { theme: Theme; bottom: number }, star?: { i: number; at: number }): { x: number; y: number } | null {
  const w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return null;
  let head: { x: number; y: number } | null = null;
  const ctx = prep(cv, w, h), base = Math.min(62, w / 6);
  const bottom = scene ? Math.min(h, scene.bottom) : h;
  const hz = scene ? bottom - Math.max(130, h * 0.2) : 0, feet0 = scene ? hz + 46 : h * 0.7, feet1 = bottom - 12, side = scene ? 64 : 0;
  if (scene) drawLand(ctx, w, h, hz, clock, scene.theme);
  const n = Math.max(1, ids.length), ROWS3 = [0.05, 0.55, 1], span = Math.max(1, w - side * 2);
  // Same-row neighbours are three strips apart: roam only as far as keeps a gap between them.
  const roam = Math.max(0, Math.min(0.5 / n, ((3 / n) * span - base * 1.1) / 2 / span - 0.01));
  const crew = ids.map((id, i) => {
    // Each mochi keeps to its own strip of ground, on one of three rows, so no two ever stand on top of each other.
    const pace = 0.16 + 0.07 * ((i * 5) % 4), phase = i * 1.9 + 0.6, depth = ROWS3[i % 3];
    const swing = clock * pace + phase, vx = Math.cos(swing);
    return { id, i, depth, x: (i + 0.5) / n + roam * Math.sin(swing), vx, moving: Math.abs(vx) > 0.3 };
  }).sort((a, b) => (star && clock - star.at < STAR_TIME ? +(a.i === star.i) - +(b.i === star.i) : 0) || a.depth - b.depth);
  for (const m of crew) {
    const b = TOWERS[m.id], cell = base * (0.78 + 0.3 * m.depth);
    const tap = clock - hopAt - m.i * 0.07, hop = tap > 0 && tap < 0.5 ? Math.sin((tap / 0.5) * Math.PI) * 0.5 : 0;
    // Walking is a quick little bounce; standing still, a jump every few seconds.
    const idle = (clock * 0.5 + m.i * 0.37) % 3;
    const jump = m.moving ? Math.abs(Math.sin(clock * 7 + m.i)) * 0.07 : idle < 0.4 ? Math.sin((idle / 0.4) * Math.PI) * 0.3 : 0;
    // Feet stay on the ground band: further back is higher up and smaller.
    let px = side + Math.max(0, Math.min(span - cell, m.x * span - cell / 2)), py = feet0 + m.depth * (feet1 - feet0) - cell;
    let size = cell, lift = jump + hop;
    // The tapped mochi: runs out to the open middle (clear of the side buttons and the stage card), jumps twice, goes back.
    const st = star && star.i === m.i ? clock - star.at : -1;
    if (st >= 0 && st < STAR_TIME) {
      const k = st < 0.35 ? st / 0.35 : st > STAR_TIME - 0.35 ? (STAR_TIME - st) / 0.35 : 1, e = k * k * (3 - 2 * k);
      size = cell * (1 + 0.45 * e);
      const cx = w / 2 - size / 2, cy = feet0 + 0.45 * (feet1 - feet0) - size;
      px += (cx - px) * e; py += (cy - py) * e;
      const hold = st - 0.35, hops = hold > 0 && hold < STAR_TIME - 0.7 ? Math.abs(Math.sin((hold / (STAR_TIME - 0.7)) * Math.PI * 2)) * 1.1 : 0;
      lift = hops;
      head = { x: px + size / 2, y: py - lift * size };
    }
    ctx.save();
    ctx.translate(px + size / 2, py);
    if (m.vx < 0 && !head) ctx.scale(-1, 1);
    ctx.translate(-size / 2, 0);
    drawMochi(ctx, { kind: 'guardian', id: m.id, el: b.el, color: b.color, aura: false, lvl: 0, branch: null, evo: SKINS[m.id] ?? 0 },
      { cell: size, clock: clock + m.i * 0.37, x: 0, y: -lift, angle: -0.6, squash: lift > 0.05 ? -0.3 * lift : 0, bare: true });
    ctx.restore();
  }
  return head;
}

/** How long a tapped home mochi stays out in the middle (s). */
export const STAR_TIME = 1.8;
