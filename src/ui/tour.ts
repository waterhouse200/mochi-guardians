// First launch: a welcome card (guest or Game Center), then a spotlight tour that points at one thing at a time.
import type { TowerId } from '../data/towers';
import { portraitHtml, paintPortraits } from './portrait';

export interface TourStep {
  /** CSS selector of the thing to point at (or give `rect`). */
  sel?: string;
  /** Where to point when the thing is not an element, for example one pad on the board canvas. */
  rect?: () => DOMRect | null;
  text: string;
  /** The player taps the highlighted thing to go on (no Next button). */
  tap?: boolean;
  /** The step goes on by itself once this is true (no Next button); the highlighted spot stays pressable. */
  until?: () => boolean;
  /** Nothing is blocked or dimmed: the player plays freely while the tip shows (used with `until`). */
  free?: boolean;
  /** Label for the Next button on this step. */
  next?: string;
  /** Leave the step out when the thing is not on screen (for example the chest is not ready). */
  optional?: boolean;
}

const PAD = 6;

/** Welcome card. Resolves with the choice; Game Center only when offered. */
/** `tryGameCenter` resolves with null when signed in, or the reason it did not work. */
export function showWelcome(offerGameCenter: boolean, tryGameCenter: () => Promise<string | null>): Promise<'guest' | 'gamecenter'> {
  return new Promise((done) => {
    const el = document.createElement('div');
    el.id = 'welcome';
    el.innerHTML = `<div class="wCard">
        <div class="wFaces">${(['pip', 'taro', 'ichi'] as TowerId[]).map((k) => portraitHtml(k, 64)).join('')}</div>
        <h1>Mochi <span>Guardians</span></h1>
        <p>Build a team of mochi and defend the Snack Jars.</p>
        <button class="primary xl" data-w="guest">Play as guest</button>
        ${offerGameCenter ? '<button class="chunky wide gcBtn" data-w="gc">Sign in with Game Center</button>' : ''}
        <p class="wErr" hidden></p>
        <small class="muted">A guest keeps progress on this phone. You can sign in later in the Shop.</small>
      </div>`;
    document.body.appendChild(el);
    paintPortraits(el, 0);
    el.addEventListener('click', async (ev) => {
      const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('[data-w]');
      if (!b || b.disabled) return;
      if (b.dataset.w === 'gc') {
        b.disabled = true; b.textContent = 'Signing in…';
        const err = await tryGameCenter();
        b.disabled = false; b.textContent = 'Sign in with Game Center';
        const box = el.querySelector<HTMLElement>('.wErr')!;
        box.hidden = !err; box.textContent = err ?? '';
        if (err) return; // they can still play as a guest
      }
      el.remove();
      done(b.dataset.w === 'gc' ? 'gamecenter' : 'guest');
    });
  });
}

/** Run the spotlight tour. `done` is called when it ends or is skipped (`skipped` true for Skip). `onStep` hears each step as it shows, and null at the end. Returns a function that stops it. */
export function runTour(steps: TourStep[], done: (skipped: boolean) => void, onStep?: (st: TourStep | null) => void): () => void {
  document.getElementById('tour')?.remove();
  const root = document.createElement('div');
  root.id = 'tour';
  root.innerHTML = '<div class="tBlock"></div><div class="tRing"></div><div class="tTip"><p></p><div class="tBtns"><button class="linkBtn" data-t="skip">Skip</button><button class="chunky primary" data-t="next">Next</button></div><small class="tCount"></small></div>';
  document.body.appendChild(root);
  const block = root.querySelector<HTMLElement>('.tBlock')!, ring = root.querySelector<HTMLElement>('.tRing')!;
  const tip = root.querySelector<HTMLElement>('.tTip')!, next = root.querySelector<HTMLButtonElement>('[data-t="next"]')!;
  let i = -1, target: HTMLElement | null = null, onTap: ((e: Event) => void) | null = null, timer = 0, ended = false;

  const finish = (skipped: boolean) => {
    if (ended) return;
    ended = true;
    if (onTap) document.removeEventListener('click', onTap, true);
    clearInterval(timer); window.removeEventListener('resize', reposition);
    root.remove(); onStep?.(null); done(skipped);
  };

  /** Where the step points now: an element found by selector, or the step's own rectangle. */
  function locate(st: TourStep): DOMRect | null {
    if (st.rect) { target = null; return st.rect(); }
    target = st.sel ? document.querySelector<HTMLElement>(st.sel) : null;
    return target ? target.getBoundingClientRect() : null;
  }

  function place(r: DOMRect) {
    const st = steps[i], W = window.innerWidth, H = window.innerHeight;
    const x1 = Math.max(0, r.left - PAD), y1 = Math.max(0, r.top - PAD), x2 = Math.min(W, r.right + PAD), y2 = Math.min(H, r.bottom + PAD);
    Object.assign(ring.style, { left: x1 + 'px', top: y1 + 'px', width: x2 - x1 + 'px', height: y2 - y1 + 'px' });
    // A tap or wait-for step leaves a hole in the blocker so the highlighted thing can be pressed; other steps block everything.
    block.style.clipPath = st.tap || st.until
      ? `polygon(evenodd, 0 0, ${W}px 0, ${W}px ${H}px, 0 ${H}px, 0 0, ${x1}px ${y1}px, ${x1}px ${y2}px, ${x2}px ${y2}px, ${x2}px ${y1}px, ${x1}px ${y1}px)`
      : 'none';
    const th = tip.offsetHeight, below = y2 + 12 + th < H - 8;
    tip.style.top = (below ? y2 + 12 : Math.max(8, y1 - 12 - th)) + 'px';
    tip.classList.toggle('up', !below);
  }
  function reposition() { if (i >= 0 && i < steps.length) { const r = locate(steps[i]); if (r) place(r); } }

  function show(n: number) {
    if (onTap) { document.removeEventListener('click', onTap, true); onTap = null; }
    clearInterval(timer);
    i = n;
    if (i >= steps.length) { finish(false); return; }
    const st = steps[i];
    root.classList.toggle('free', !!st.free);
    // The page may still be drawing (after a tap opened it): look for the target for up to 1.5 s.
    let tries = 0, shown = false;
    root.classList.add('wait');
    timer = window.setInterval(() => {
      if (st.until && st.until()) { show(i + 1); return; }
      const r = locate(st);
      if (!r) {
        // A wait-for step keeps waiting (the thing comes back after the board redraws); others are skipped.
        if (st.until) { if (shown) root.classList.add('wait'); return; }
        if (++tries < 15) return;
        show(i + 1); return;
      }
      root.classList.remove('wait');
      place(r);
      if (shown) { if (!st.until) clearInterval(timer); return; }
      shown = true;
      target?.scrollIntoView({ block: 'nearest' });
      tip.querySelector('p')!.textContent = st.text;
      next.hidden = !!(st.tap || st.until);
      next.textContent = st.next ?? 'Next';
      root.querySelector('.tCount')!.textContent = `${i + 1} / ${steps.length}`;
      place(r);
      onStep?.(st);
      if (st.tap) {
        const el = target;
        onTap = (e) => { if (el && el.contains(e.target as Node)) window.setTimeout(() => show(i + 1), 350); };
        document.addEventListener('click', onTap, true);
      }
      if (!st.until) clearInterval(timer);
    }, st.until ? 120 : 100);
  }

  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-t]');
    if (b?.dataset.t === 'skip') finish(true);
    else if (b?.dataset.t === 'next') show(i + 1);
  });
  window.addEventListener('resize', reposition);
  show(0);
  return () => finish(true);
}
