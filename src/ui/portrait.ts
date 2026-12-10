// Small canvases that show a guardian (menu cards, the home banner, map thumbnails).
import { drawMochi } from '../core/drawMochi';
import { COLS, MAPS, ROWS, type MapId } from '../data/maps';
import { LOADOUT, TOWERS, type TowerId } from '../data/towers';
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
    drawMochi(ctx, { kind: 'guardian', id, el: b.el, color: b.color, aura: !!b.aura, lvl: 0, branch: null }, { cell, clock, x: 0, y: 0, angle: -0.5 });
    ctx.restore();
  });
}

/** Home banner: the whole crew bobbing in a row. */
export function paintCrew(cv: HTMLCanvasElement, clock: number, ids: TowerId[] = LOADOUT, hopAt = -9): void {
  const w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return;
  const ctx = prep(cv, w, h);
  // Bigger than the spacing so the crew overlaps a little, like a group photo.
  const n = Math.max(1, ids.length), step = w / (n + 0.4), cell = Math.min(step * 1.5, h * 0.62);
  const ox = (w - step * (n - 1) - cell) / 2, oy = h - cell * 1.12;
  ctx.save(); ctx.translate(ox, oy);
  ids.forEach((id, i) => {
    const b = TOWERS[id];
    // A tap makes them hop one after another.
    const t = clock - hopAt - i * 0.07, hop = t > 0 && t < 0.5 ? Math.sin((t / 0.5) * Math.PI) * 0.45 : 0;
    drawMochi(ctx, { kind: 'guardian', id, el: b.el, color: b.color, aura: !!b.aura, lvl: 0, branch: null },
      { cell, clock: clock + i * 0.37, x: (i * step) / cell, y: Math.abs(Math.sin(clock * 2 + i * 0.9)) * -0.08 - hop, angle: -0.6, squash: hop > 0 ? -0.4 * hop : 0 });
  });
  ctx.restore();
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
