// Guided Level 1: a glowing ring and one short line at a time, moving on when the player does the thing.
// It never blocks the screen: taps go through to the game underneath.

export interface CoachStep {
  text: string;
  /** What to ring: a screen rectangle (a button or a board tile), or null to show the line without a ring. */
  target: () => DOMRect | null;
  /** True once the player has done it. */
  done: () => boolean;
  /** Runs once when the step starts (for example tops up Sugar so the player can afford it). */
  enter?: () => void;
  /** The step waits, hidden, until this is true (for example enough enemies on the board for the Meteor). */
  when?: () => boolean;
  /** Hold the next wave's auto-start while this step is up, so the player has time to learn it. */
  hold?: boolean;
  /** Freeze the game while this step is up (for example so the Spoiled wait to be hit by the Meteor). */
  pause?: boolean;
}

export class Coach {
  private i = 0;
  private entered = -1;
  private since = 0;
  private root: HTMLElement;
  private ring: HTMLElement;
  private tip: HTMLElement;
  active = true;
  /** True while the current step wants the game frozen. */
  get pausing(): boolean { const s = this.steps[this.i]; return this.active && this.entered === this.i && !!s?.pause && !s.done(); }
  /** True while the current step wants the wave timer held. */
  get holding(): boolean { const s = this.steps[this.i]; return this.active && !!s?.hold && (!s.when || s.when()); }

  constructor(private steps: CoachStep[], private onEnd: () => void) {
    this.root = document.createElement('div');
    this.root.id = 'coach';
    this.root.innerHTML = '<div class="cRing"></div><div class="cTip"><p></p><button class="linkBtn" data-c="skip">Skip tutorial</button></div>';
    document.body.appendChild(this.root);
    this.ring = this.root.querySelector('.cRing')!;
    this.tip = this.root.querySelector('.cTip')!;
    this.root.querySelector('[data-c="skip"]')!.addEventListener('click', () => this.end());
  }

  /** Call every frame. */
  update(): void {
    if (!this.active) return;
    let s = this.steps[this.i];
    while (s && this.entered === this.i && s.done()) { this.i++; s = this.steps[this.i]; }
    if (!s) { this.end(); return; }
    if (s.when && !s.when()) { this.root.classList.remove('on'); return; }
    if (this.entered !== this.i) { this.entered = this.i; s.enter?.(); this.tip.querySelector('p')!.textContent = s.text; this.since = performance.now(); }
    const r = s.target(), H = window.innerHeight;
    // A line with nothing to point at fades after 3 s, so it does not hide the board.
    this.root.classList.toggle('on', !!r || performance.now() - this.since < 3000);
    this.ring.style.display = r ? '' : 'none';
    if (r) Object.assign(this.ring.style, { left: r.left - 6 + 'px', top: r.top - 6 + 'px', width: r.width + 12 + 'px', height: r.height + 12 + 'px' });
    // The line sits above the ring when the ring is low on screen, below it otherwise.
    const th = this.tip.offsetHeight;
    const top = !r ? H * 0.12 : r.top > H * 0.5 ? Math.max(8, r.top - 18 - th) : r.bottom + 18;
    this.tip.style.top = top + 'px';
  }

  end(): void {
    if (!this.active) return;
    this.active = false;
    this.root.remove();
    this.onEnd();
  }
}
