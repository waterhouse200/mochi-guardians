// The first game: stage 1 with a spotlight that walks a new player through one build → wave → upgrade loop.
// It reuses the tour (tour.ts); the steps wait for the player to do each thing on the real board.
import { COLS, ROWS, type Pt } from '../data/maps';
import { RULES } from '../data/rules';
import { TOWERS, type TowerId } from '../data/towers';
import type { Game } from '../guardians/game';
import type { LoadedMap } from '../guardians/map';
import { upCost } from '../guardians/towers';
import type { TourStep } from './tour';

/** The pad the lesson asks for: the buildable tile whose reach covers the most lane tiles, nearest the entrance on ties. */
export function lessonPad(map: LoadedMap, range: number): Pt | null {
  const order = new Map<string, number>();
  map.lanes[0]?.cells.forEach(([x, y], i) => { if (!order.has(x + ',' + y)) order.set(x + ',' + y, i); });
  let best: Pt | null = null, bestCover = -1, bestFirst = Infinity;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (!map.buildable(x, y)) continue;
    let cover = 0, first = Infinity;
    for (const [k, i] of order) {
      const [px, py] = k.split(',').map(Number);
      if (Math.hypot(px - x, py - y) <= range) { cover++; first = Math.min(first, i); }
    }
    if (cover > bestCover || (cover === bestCover && first < bestFirst)) { best = [x, y]; bestCover = cover; bestFirst = first; }
  }
  return best;
}

/** True for a player who has never played: no stars, no waves, no lesson yet. */
export function needsLesson(m: { lessonDone: boolean; stages: number[]; bestWave: number }, stars: number): boolean {
  return !m.lessonDone && stars === 0 && m.bestWave === 0 && m.stages.length === 0;
}

export interface LessonCtx {
  g: Game;
  /** Screen rectangle of a board tile (CSS pixels). */
  tileRect: (x: number, y: number) => DOMRect;
  /** The guardian the lesson builds: Pip when it is in the team, otherwise the first one. */
  first: TowerId;
}

export function lessonSteps({ g, tileRect, first }: LessonCtx): TourStep[] {
  const b = TOWERS[first];
  const pad = lessonPad(g.map, b.range) ?? [4, 4];
  const [px, py] = pad;
  const onPad = () => { const s = g.sel; return !!s && !('tower' in s) && s.x === px && s.y === py; };
  const mine = () => g.towerAt(px, py) ?? g.towers[0];
  const hits = b.tg === 'both' ? 'both Air and Land' : b.tg === 'air' ? 'Air only' : 'Land only';
  return [
    { rect: () => document.getElementById('jars')?.parentElement?.getBoundingClientRect() ?? null,
      text: `The Spoiled are hungry! Each one that reaches the end eats a Snack Jar. Keep all ${RULES.jars} jars safe.` },
    { sel: '#preview', text: 'This strip shows who is coming next: their element, and whether they fly (Air) or walk (Land).' },
    { rect: () => tileRect(px, py), until: onPad, text: 'Guardians stand on grass pads. Tap this glowing pad.' },
    { sel: `#panel [data-a="build"][data-t="${first}"]`, until: () => g.towers.length > 0,
      text: `${b.name} hits ${hits}. Tap ${b.name} to build it for ${b.cost} Sugar.` },
    { sel: '#waveBtn', until: () => g.wave >= 1 || g.over,
      text: `Ready? Tap to send wave 1. After this, each wave starts by itself after ${RULES.autoStart} seconds.` },
    { rect: () => document.getElementById('gold')?.parentElement?.getBoundingClientRect() ?? null, free: true,
      until: () => g.over || (g.wave >= 1 && g.phase === 'build'),
      text: `Watch ${b.name} go! Every Spoiled you stop drops Sugar to spend.` },
    { rect: () => { const t = mine(); return t ? tileRect(t.x, t.y) : null; }, until: () => { const s = g.sel; return g.over || !g.towers.length || (!!s && 'tower' in s); },
      text: `Wave 1 cleared! Tap your ${b.name} to see what it can do.` },
    { sel: '#panel [data-a="up"], #panel [data-a="branch"]',
      until: () => { const t = mine(); return g.over || !t || t.lvl >= 1 || !g.canPay(0, upCost(t)); },
      text: 'Levelling up makes a guardian stronger. Tap the Level button.' },
    { sel: '#helpBtn', text: 'Match elements for ×1.5 damage: Earth ▲ beats Water ●, Water beats Fire ✦, Fire beats Wood ✿, Wood beats Earth. Tap ? any time to see this again.' },
    { sel: '#wrap', next: "Let's go!", text: 'Now fill the free pads with guardians and keep the jars safe until wave 10. Good luck!' },
  ];
}
