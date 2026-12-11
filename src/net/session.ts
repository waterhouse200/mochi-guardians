// Lockstep for two players. Both phones run the same simulation from the same seed in fixed ticks. The host seals a
// "frame" of commands every NET.frameMs and sends it to the guest; neither phone steps past the last frame it has.
// The link is any Link: the dev room server today, a hosted backend later.
import { NET, TICK } from '../data/net';
import type { Game } from '../guardians/game';
import { applyCmd, stateHash, type Cmd } from './commands';

export interface Link {
  send(msg: unknown): void;
  onMessage: (msg: unknown) => void;
  onPeerLeft: () => void;
  close(): void;
}

type Wire = { t: 'f'; n: number; c: Cmd[] } | { t: 'c'; c: Cmd } | { t: 'h'; n: number; h: number };

export class Session {
  /** Sealed frames not yet simulated. */
  private frames: { n: number; c: Cmd[] }[] = [];
  private pending: Cmd[] = [];
  private frameNo = 0;
  private done = 0;
  private ticksLeft = 0;
  private acc = 0;
  private sealAcc = 0;
  private hashes = new Map<number, number>();
  private theirs = new Map<number, number>();
  ended = false;
  onDesync: () => void = () => {};
  onPeerLeft: () => void = () => {};

  constructor(readonly g: Game, readonly link: Link, readonly me: 0 | 1) {
    link.onMessage = (m) => this.recv(m as Wire);
    link.onPeerLeft = () => { if (!this.ended) { this.ended = true; this.onPeerLeft(); } };
  }

  get host(): boolean { return this.me === 0; }
  /** Frames received but not yet played: above 0 means this phone is behind. */
  get lag(): number { return this.frames.length; }

  /** Ask for an action. It happens on both phones a moment later. */
  act(c: Cmd): void {
    if (this.ended) return;
    if (this.host) this.pending.push(c); else this.link.send({ t: 'c', c } satisfies Wire);
  }

  private recv(m: Wire): void {
    if (this.ended) return;
    if (m.t === 'f' && !this.host) this.frames.push({ n: m.n, c: m.c });
    else if (m.t === 'c' && this.host) this.pending.push({ ...m.c, p: 1 }); // the guest is always Player 2
    else if (m.t === 'h') { this.theirs.set(m.n, m.h); this.check(m.n); }
  }

  private check(n: number): void {
    const a = this.hashes.get(n), b = this.theirs.get(n);
    if (a === undefined || b === undefined) return;
    this.hashes.delete(n); this.theirs.delete(n);
    if (a !== b && !this.ended) { this.ended = true; this.onDesync(); }
  }

  /** Host only: close the current frame and send it. */
  private seal(): void {
    const f = { n: ++this.frameNo, c: this.pending };
    this.pending = [];
    this.frames.push(f);
    this.link.send({ t: 'f', n: f.n, c: f.c } satisfies Wire);
  }

  /** Call every animation frame with real seconds passed. Steps the game as far as the sealed frames allow. */
  advance(dt: number): void {
    if (this.ended) return;
    if (this.host && !this.g.over) {
      this.sealAcc += dt * 1000;
      // After a stall (app in the background) do not flood: catch up at most a second.
      this.sealAcc = Math.min(this.sealAcc, 1000);
      while (this.sealAcc >= NET.frameMs) { this.sealAcc -= NET.frameMs; this.seal(); }
    }
    // Play at real speed; run faster while behind so both phones stay together.
    this.acc += dt * (this.frames.length > 3 ? 4 : this.frames.length > 1 ? 1.5 : 1);
    let guard = 0;
    while (this.acc >= TICK && guard++ < 240) {
      if (this.ticksLeft === 0) {
        const f = this.frames.shift();
        if (!f) { this.acc = Math.min(this.acc, TICK); break; }
        for (const c of f.c) applyCmd(this.g, c);
        this.ticksLeft = NET.ticksPerFrame;
        this.done = f.n;
      }
      this.acc -= TICK;
      // Picking a perk stops the clock for both players.
      if (!this.g.pendingPerks) this.g.update(TICK);
      if (--this.ticksLeft === 0 && this.done % NET.hashEvery === 0) {
        const h = stateHash(this.g);
        this.hashes.set(this.done, h);
        this.link.send({ t: 'h', n: this.done, h } satisfies Wire);
        this.check(this.done);
      }
    }
  }

  close(): void {
    this.ended = true;
    this.link.close();
  }
}
