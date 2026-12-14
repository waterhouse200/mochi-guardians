// Music and sound effects, all made in code with Web Audio: no sound files to load or ship.
// Phones only allow sound after the player touches the screen, so nothing plays until the first tap.
import { AUDIO } from '../data/audio';
import type { Element } from '../data/elements';

const KEY = 'mochi-audio';
export interface AudioLevels { music: number; sfx: number }

let ctx: AudioContext | null = null;
let musicBus: GainNode, sfxBus: GainNode, noise: AudioBuffer;
let levels: AudioLevels = load();
const lastAt = { hit: 0, kill: 0, coin: 0 };

function load(): AudioLevels {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (v && typeof v.music === 'number' && typeof v.sfx === 'number') return { music: clamp(v.music), sfx: clamp(v.sfx) };
  } catch { /* storage off */ }
  return { ...AUDIO.defaults };
}
const clamp = (v: number) => Math.max(0, Math.min(1, v));

export function getLevels(): AudioLevels { return { ...levels }; }
export function setLevels(l: Partial<AudioLevels>): void {
  levels = { music: clamp(l.music ?? levels.music), sfx: clamp(l.sfx ?? levels.sfx) };
  try { localStorage.setItem(KEY, JSON.stringify(levels)); } catch { /* storage off */ }
  if (!ctx) return;
  musicBus.gain.setTargetAtTime(levels.music * AUDIO.music.max, ctx.currentTime, 0.05);
  sfxBus.gain.setTargetAtTime(levels.sfx, ctx.currentTime, 0.02);
}

/** Call once at start-up. Sound starts on the first touch, pauses while the app is in the background. */
export function initAudio(): void {
  const unlock = () => {
    if (!ctx) build();
    void ctx?.resume();
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('touchend', unlock, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) void ctx.suspend(); else void ctx.resume();
  });
}

function build(): void {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  musicBus = ctx.createGain(); musicBus.gain.value = levels.music * AUDIO.music.max;
  // Effects go through a gentle limiter so a burst of hits never gets harsh.
  const lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -16; lim.ratio.value = 6; lim.attack.value = 0.003; lim.release.value = 0.15;
  sfxBus = ctx.createGain(); sfxBus.gain.value = levels.sfx;
  sfxBus.connect(lim); lim.connect(ctx.destination); musicBus.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  startMusic();
}

// ---------- small instruments ----------

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

/** One oscillator with a pitch glide and a soft envelope. */
function tone(out: AudioNode, t: number, o: { type: OscillatorType; f0: number; f1?: number; glide?: number; vol: number; atk?: number; dur: number; lp?: number }): void {
  const c = ctx!, osc = c.createOscillator(), g = c.createGain();
  osc.type = o.type;
  osc.frequency.setValueAtTime(o.f0, t);
  if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t + (o.glide ?? o.dur));
  const atk = o.atk ?? 0.005;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(o.vol, t + atk);
  g.gain.exponentialRampToValueAtTime(0.0001, t + atk + o.dur);
  let src: AudioNode = osc;
  if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; osc.connect(f); src = f; }
  src.connect(g); g.connect(out);
  osc.start(t); osc.stop(t + atk + o.dur + 0.05);
}

/** A burst of filtered noise. */
function hiss(out: AudioNode, t: number, o: { type: BiquadFilterType; f: number; q?: number; vol: number; dur: number }): void {
  const c = ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noise; s.loop = true;
  f.type = o.type; f.frequency.value = o.f; f.Q.value = o.q ?? 0.8;
  g.gain.setValueAtTime(o.vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
  s.connect(f); f.connect(g); g.connect(out);
  s.start(t, Math.random() * 0.5); s.stop(t + o.dur + 0.02);
}

// ---------- sound effects ----------

const wobble = () => 0.95 + Math.random() * 0.1;

/** An element's attack lands on an enemy. */
export function sfxHit(el: Element): void {
  if (!ctx || ctx.state !== 'running' || levels.sfx <= 0) return;
  const now = performance.now();
  if (now - lastAt.hit < AUDIO.sfx.hit.minGapMs) return;
  lastAt.hit = now;
  const t = ctx.currentTime, v = AUDIO.sfx.hit.vol, w = wobble();
  switch (el) {
    case 'fire': // a crackle
      hiss(sfxBus, t, { type: 'bandpass', f: 2600 * w, q: 1.2, vol: v * 1.1, dur: 0.08 });
      tone(sfxBus, t, { type: 'sine', f0: 620 * w, f1: 300, vol: v * 0.5, dur: 0.07 });
      break;
    case 'water': // a bloop
      tone(sfxBus, t, { type: 'sine', f0: 480 * w, f1: 980 * w, vol: v, dur: 0.09 });
      break;
    case 'earth': // a thump
      tone(sfxBus, t, { type: 'sine', f0: 170 * w, f1: 70, vol: v * 1.3, dur: 0.1 });
      hiss(sfxBus, t, { type: 'lowpass', f: 500, vol: v * 0.6, dur: 0.06 });
      break;
    case 'wood': // a woody tock
      tone(sfxBus, t, { type: 'triangle', f0: 940 * w, f1: 640 * w, vol: v * 0.9, dur: 0.05 });
      tone(sfxBus, t, { type: 'sine', f0: 470 * w, vol: v * 0.4, dur: 0.06 });
      break;
    default: // neutral: a light tick
      tone(sfxBus, t, { type: 'triangle', f0: 1250 * w, f1: 1000 * w, vol: v * 0.8, dur: 0.04 });
  }
}

/** An enemy is defeated: a low, soft "pof". */
export function sfxKill(): void {
  if (!ctx || ctx.state !== 'running' || levels.sfx <= 0) return;
  const now = performance.now();
  if (now - lastAt.kill < AUDIO.sfx.kill.minGapMs) return;
  lastAt.kill = now;
  const t = ctx.currentTime, v = AUDIO.sfx.kill.vol, w = wobble();
  tone(sfxBus, t, { type: 'sine', f0: 240 * w, f1: 75, vol: v, atk: 0.008, dur: 0.17, lp: 900 });
  hiss(sfxBus, t, { type: 'lowpass', f: 700, vol: v * 0.45, dur: 0.12 });
}

/** Rewards counting up on the results: a short ting, higher as `p` (0..1) goes up. */
export function sfxCoin(p = 0): void {
  if (!ctx || ctx.state !== 'running' || levels.sfx <= 0) return;
  const now = performance.now();
  if (now - lastAt.coin < AUDIO.sfx.coin.minGapMs) return;
  lastAt.coin = now;
  const t = ctx.currentTime, v = AUDIO.sfx.coin.vol, f = 900 + 700 * Math.min(1, Math.max(0, p));
  tone(sfxBus, t, { type: 'triangle', f0: f, f1: f * 1.25, vol: v, atk: 0.004, dur: 0.09 });
}

/** A new stage begins: two soft taps on a mochi. */
export function sfxStage(): void {
  if (!ctx || levels.sfx <= 0) return;
  const t = ctx.currentTime + 0.05, v = AUDIO.sfx.stage.vol;
  for (const [dt, f] of [[0, 300], [0.17, 360]] as const) {
    tone(sfxBus, t + dt, { type: 'sine', f0: f, f1: f * 1.45, glide: 0.06, vol: v, atk: 0.018, dur: 0.26, lp: 1400 });
    tone(sfxBus, t + dt, { type: 'triangle', f0: f * 2, f1: f * 2.6, glide: 0.06, vol: v * 0.18, atk: 0.018, dur: 0.14, lp: 1800 });
  }
}

// ---------- music ----------
// A bouncy 16-bar loop in C major: lead melody, bass, plucked chords and soft drums. One step is an eighth note.

const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (n: string) => 12 * (+n.slice(1) + 1) + NOTE[n[0]];
// Melody, 8 steps a bar: a note, '-' holds the note before, '.' is a rest.
const MELODY = [
  'E5 . G5 . C6 - G5 .', 'A5 - G5 . E5 . C5 .', 'F5 . A5 . C6 . A5 .', 'G5 - - . D5 . G5 .',
  'E5 . G5 . C6 - D6 .', 'E6 - D6 . C6 . A5 .', 'A5 . C6 . A5 . F5 .', 'G5 - - - . . . .',
  'A5 . A5 C6 . A5 G5 .', 'G5 . B5 . D6 - B5 .', 'G5 . E5 . G5 . B5 .', 'A5 - - . C6 . E6 .',
  'F6 - E6 . C6 . A5 .', 'B5 - D6 . G5 . B5 .', 'C6 . G5 . E5 . G5 .', 'C6 - - - . . . .',
].map((b) => b.split(' '));
// Chord per bar: root, then the notes for the plucks.
const CHORDS: [string, string[]][] = [
  ['C2', ['C4', 'E4', 'G4']], ['A1', ['A3', 'C4', 'E4']], ['F1', ['F3', 'A3', 'C4']], ['G1', ['G3', 'B3', 'D4']],
  ['C2', ['C4', 'E4', 'G4']], ['A1', ['A3', 'C4', 'E4']], ['F1', ['F3', 'A3', 'C4']], ['G1', ['G3', 'B3', 'D4']],
  ['F1', ['F3', 'A3', 'C4']], ['G1', ['G3', 'B3', 'D4']], ['E2', ['E3', 'G3', 'B3']], ['A1', ['A3', 'C4', 'E4']],
  ['F1', ['F3', 'A3', 'C4']], ['G1', ['G3', 'B3', 'D4']], ['C2', ['C4', 'E4', 'G4']], ['C2', ['C4', 'E4', 'G4']],
];
const STEPS = MELODY.length * 8;

let step = 0, nextAt = 0, timer = 0;

function startMusic(): void {
  if (!ctx || timer) return;
  nextAt = ctx.currentTime + 0.1;
  timer = window.setInterval(schedule, 25);
}

function schedule(): void {
  const c = ctx!;
  if (c.state !== 'running') { nextAt = c.currentTime + 0.1; return; }
  const dur = 60 / AUDIO.music.bpm / 2;
  // After a long stall, skip ahead instead of playing a pile of late notes.
  if (nextAt < c.currentTime - 0.2) nextAt = c.currentTime + 0.05;
  while (nextAt < c.currentTime + 0.15) {
    if (levels.music > 0) playStep(step, nextAt, dur);
    step = (step + 1) % STEPS;
    nextAt += dur;
  }
}

function playStep(i: number, t: number, dur: number): void {
  const bar = Math.floor(i / 8), s = i % 8, out = musicBus;
  // Lead: the note lasts while the next steps say '-'.
  const m = MELODY[bar][s];
  if (m !== '.' && m !== '-') {
    let len = 1;
    while (s + len < 8 && MELODY[bar][s + len] === '-') len++;
    const f = hz(midi(m));
    tone(out, t, { type: 'triangle', f0: f, vol: 0.5, atk: 0.01, dur: dur * len * 0.95, lp: 3200 });
    tone(out, t, { type: 'sine', f0: f * 2, vol: 0.08, atk: 0.01, dur: dur * len * 0.6 });
  }
  const [root, chord] = CHORDS[bar], r = midi(root);
  // Bass bounces on the beat, an octave hop in between.
  if (s === 0 || s === 4) tone(out, t, { type: 'square', f0: hz(r), vol: 0.32, atk: 0.005, dur: dur * 1.6, lp: 520 });
  if (s === 3 || s === 7) tone(out, t, { type: 'square', f0: hz(r + 12), vol: 0.2, atk: 0.005, dur: dur * 0.8, lp: 620 });
  // Plucked chord notes on the off-beats.
  if (s % 2 === 1) tone(out, t, { type: 'sine', f0: hz(midi(chord[(s >> 1) % 3])), vol: 0.22, atk: 0.004, dur: dur * 1.4 });
  // Soft drums.
  if (s === 0 || s === 4) tone(out, t, { type: 'sine', f0: 150, f1: 48, vol: 0.55, atk: 0.003, dur: 0.14 });
  if (s === 2 || s === 6) hiss(out, t, { type: 'bandpass', f: 1900, q: 0.9, vol: 0.18, dur: 0.09 });
  if (s % 2 === 1) hiss(out, t, { type: 'highpass', f: 7500, vol: 0.06, dur: 0.03 });
}
