// Small canvases that show a guardian (menu cards, the home banner, map thumbnails).
import { drawMochi } from '../core/drawMochi';
import { COLS, MAPS, ROWS, type MapId } from '../data/maps';
import { TOWERS, type TowerId } from '../data/towers';
import { loadMap } from '../guardians/map';

export function portraitHtml(id: TowerId, size: number): string {
  return `<canvas class="portrait" data-mochi="${id}" data-size="${size}" style="width:${size}px;height:${size}px"></canvas>`;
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
    drawMochi(ctx, { kind: 'guardian', id, el: b.el, color: b.color, aura: !!b.aura, lvl: 0, branch: null }, { cell, clock, x: 0, y: 0, angle: -0.5, bare: true });
    ctx.restore();
  });
}

/** Tiny map thumbnail for the pre-run sheet. */
export function paintMiniMap(cv: HTMLCanvasElement, id: MapId): void {
  const px = 6, ctx = prep(cv, COLS * px, ROWS * px), map = loadMap(MAPS[id]);
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const k = map.tileKind(x, y);
      ctx.fillStyle = k === 'path' ? '#c9a878' : k === 'pad' ? '#558444' : '#3d6133';
      ctx.fillRect(x * px, y * px, px, px);
    }
  ctx.fillStyle = '#ffd27a';
  for (const [x, y] of map.entrances) ctx.fillRect(x * px + 1, y * px + 1, px - 2, px - 2);
  ctx.fillStyle = '#ff8c9a';
  for (const [x, y] of map.exits) ctx.fillRect(x * px + 1, y * px + 1, px - 2, px - 2);
}

/**
 * Home scene: the team wandering about the hill. Each one strolls back and forth at its own pace, turns to face
 * where it is going, and now and then stops for a little jump. `hopAt` is the clock time of the last tap.
 */
export function paintVillage(cv: HTMLCanvasElement, clock: number, ids: TowerId[], hopAt = -9): void {
  const w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return;
  const ctx = prep(cv, w, h), base = Math.min(h * 0.5, w / 4.6);
  const crew = ids.map((id, i) => {
    const pace = 0.16 + 0.07 * ((i * 5) % 4), phase = i * 1.9 + 0.6, depth = ((i * 0.41) % 1);
    const swing = clock * pace + phase, vx = Math.cos(swing);
    return { id, i, depth, x: 0.5 + 0.4 * Math.sin(swing) * (0.75 + 0.25 * Math.sin(i * 2.3)), vx, moving: Math.abs(vx) > 0.3 };
  }).sort((a, b) => a.depth - b.depth);
  for (const m of crew) {
    const b = TOWERS[m.id], cell = base * (0.78 + 0.3 * m.depth);
    const tap = clock - hopAt - m.i * 0.07, hop = tap > 0 && tap < 0.5 ? Math.sin((tap / 0.5) * Math.PI) * 0.5 : 0;
    // Walking is a quick little bounce; standing still, a jump every few seconds.
    const idle = (clock * 0.5 + m.i * 0.37) % 3;
    const jump = m.moving ? Math.abs(Math.sin(clock * 7 + m.i)) * 0.07 : idle < 0.4 ? Math.sin((idle / 0.4) * Math.PI) * 0.3 : 0;
    const px = m.x * (w - cell) , py = h - cell * 1.1 - (1 - m.depth) * h * 0.3;
    ctx.save();
    ctx.translate(px + cell / 2, py);
    if (m.vx < 0) ctx.scale(-1, 1);
    ctx.translate(-cell / 2, 0);
    drawMochi(ctx, { kind: 'guardian', id: m.id, el: b.el, color: b.color, aura: false, lvl: 0, branch: null },
      { cell, clock: clock + m.i * 0.37, x: 0, y: -(jump + hop), angle: -0.6, squash: jump + hop > 0.05 ? -0.3 * (jump + hop) : 0, bare: true });
    ctx.restore();
  }
}
