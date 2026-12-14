// Results-screen reward effects: (1) collecting, where each reward flies into a counter that runs up to the new total,
// and (2) the ×2 bonus, where each reward's number runs up to double. A tap skips to the end. Drawing only: the
// rewards are already in the save before these play.
import { sfxCoin } from '../core/audio';
import { IC } from './icons';

const FX = {
  /** Counting time (ms) and how long the result stays before moving on. */
  countMs: 1100, holdMs: 450,
  /** Icons that fly from each reward card, and the gap between them (ms). */
  perItem: 6, flyGap: 55, flyMs: 650,
};

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const fmt = (n: number) => Math.round(n).toLocaleString('en');
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Runs `step(p)` from p = 0 to 1 over `ms`, with a coin tick as it goes. Resolves early on skip(). */
function run(ms: number, step: (p: number) => void, skipped: () => boolean): Promise<void> {
  return new Promise((done) => {
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = skipped() ? 1 : Math.min(1, (now - t0) / ms);
      step(easeOut(p)); sfxCoin(p);
      if (p < 1) requestAnimationFrame(tick); else done();
    };
    requestAnimationFrame(tick);
  });
}

/** One small icon flying from `from` to `to` (both inside `layer`). */
function fly(layer: HTMLElement, html: string, from: DOMRect, to: DOMRect, delay: number): void {
  const box = layer.getBoundingClientRect();
  const el = document.createElement('i');
  el.className = 'cfxBit'; el.innerHTML = html;
  const x0 = from.left + from.width / 2 - box.left + (Math.random() - 0.5) * from.width * 0.5, y0 = from.top + from.height / 2 - box.top;
  const x1 = to.left + 18 - box.left, y1 = to.top + to.height / 2 - box.top;
  el.style.transform = `translate(${x0}px,${y0}px) scale(.6)`;
  el.style.opacity = '0';
  layer.appendChild(el);
  setTimeout(() => {
    el.style.transition = `transform ${FX.flyMs}ms cubic-bezier(.5,-0.3,.6,1), opacity 200ms`;
    el.style.opacity = '1';
    el.style.transform = `translate(${x1}px,${y1}px) scale(1)`;
    setTimeout(() => el.remove(), FX.flyMs + 40);
  }, delay);
}

export interface Totals { candy: [number, number]; frags: [number, number] }

/**
 * Collect: a counter strip appears at the top of `box`, icons fly into it from every `.lootItem` in `loot`, and the
 * totals run from the old value to the new. Resolves when done (or right away if there is nothing to show).
 */
export async function playCollect(box: HTMLElement, loot: HTMLElement, t: Totals): Promise<void> {
  const items = [...loot.querySelectorAll<HTMLElement>('.lootItem')];
  if (!items.length || reduced()) return;
  let skip = false;
  const layer = document.createElement('div');
  layer.className = 'cfx';
  const gotFrags = t.frags[1] > t.frags[0];
  layer.innerHTML = `<div class="cfxBar"><span class="cfxPill" data-k="candy">${IC.candy}<b>${fmt(t.candy[0])}</b></span>${gotFrags ? `<span class="cfxPill" data-k="frags">${IC.frag}<b>${fmt(t.frags[0])}</b></span>` : ''}</div><small class="cfxSkip">Tap to skip</small>`;
  box.appendChild(layer);
  layer.addEventListener('click', () => { skip = true; });
  const pill = (k: string) => layer.querySelector<HTMLElement>(`[data-k="${k}"]`);
  await wait(30);
  items.forEach((it, i) => {
    const k = it.classList.contains('fragItem') ? 'frags' : 'candy', target = pill(k);
    if (!target) return;
    for (let j = 0; j < FX.perItem; j++) fly(layer, k === 'frags' ? IC.frag : IC.candy, it.getBoundingClientRect(), target.getBoundingClientRect(), (i * FX.perItem + j) * FX.flyGap);
    it.classList.add('cfxGive');
  });
  await wait(skip ? 0 : FX.flyMs * 0.6);
  const cb = pill('candy')!.querySelector('b')!, fb = pill('frags')?.querySelector('b');
  await run(FX.countMs, (p) => {
    cb.textContent = fmt(t.candy[0] + (t.candy[1] - t.candy[0]) * p);
    if (fb) fb.textContent = fmt(t.frags[0] + (t.frags[1] - t.frags[0]) * p);
  }, () => skip);
  layer.querySelectorAll('.cfxPill').forEach((p) => p.classList.add('cfxDone'));
  await wait(skip ? 150 : FX.holdMs);
  layer.remove();
}

/** ×2 bonus: every reward card's "+n" runs up to "+2n" with a sparkle. */
export async function playDouble(loot: HTMLElement): Promise<void> {
  const bs = [...loot.querySelectorAll<HTMLElement>('.lootItem b')].map((b) => ({ b, n: Number((b.textContent ?? '').replace(/[^\d]/g, '')) || 0 }));
  if (!bs.length) return;
  bs.forEach(({ b }) => b.parentElement!.classList.add('cfxBoost'));
  if (!reduced()) await run(FX.countMs, (p) => bs.forEach(({ b, n }) => (b.textContent = '+' + fmt(n + n * p))), () => false);
  bs.forEach(({ b, n }) => (b.textContent = '+' + fmt(n * 2)));
  setTimeout(() => bs.forEach(({ b }) => b.parentElement!.classList.remove('cfxBoost')), 700);
}
