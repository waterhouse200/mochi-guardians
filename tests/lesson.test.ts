import { describe, expect, it } from 'vitest';
import { MAPS } from '../src/data/maps';
import { stageInfo } from '../src/data/stages';
import { TOWERS } from '../src/data/towers';
import { loadMap } from '../src/guardians/map';
import { newMeta } from '../src/meta/meta';
import { loadMeta, saveMeta } from '../src/meta/save';
import { readFileSync } from 'node:fs';
import { Game } from '../src/guardians/game';
import { lessonPad, lessonSteps, needsLesson } from '../src/ui/lesson';

describe('first lesson', () => {
  it('points at a pad that can be built on and reaches the lane', () => {
    for (const id of Object.keys(MAPS) as (keyof typeof MAPS)[]) {
      const map = loadMap(MAPS[id]);
      const pad = lessonPad(map, TOWERS.pip.range);
      expect(pad, id).not.toBeNull();
      const [x, y] = pad!;
      expect(map.buildable(x, y), id).toBe(true);
      const reach = map.lanes[0].cells.filter(([px, py]) => Math.hypot(px - x, py - y) <= TOWERS.pip.range).length;
      expect(reach, id).toBeGreaterThan(3);
    }
  });
  it('stage 1 gets a pad', () => {
    expect(lessonPad(loadMap(MAPS[stageInfo(1).map]), TOWERS.pip.range)).not.toBeNull();
  });
  it('only a brand-new player gets the lesson, and the choice is saved', () => {
    const m = newMeta();
    expect(needsLesson(m, 0)).toBe(true);
    expect(needsLesson({ ...m, bestWave: 3 }, 0)).toBe(false);
    expect(needsLesson({ ...m, stages: [3] }, 3)).toBe(false);
    m.lessonDone = true;
    const store: Record<string, string> = {};
    const ls = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } };
    saveMeta(ls, m);
    expect(loadMeta(ls).lessonDone).toBe(true);
    expect(needsLesson(loadMeta(ls), 0)).toBe(false);
  });
  it('names every control it points at, and each one is on the game screen', () => {
    const g = new Game(stageInfo(1).map, 1, { mode: 'solo' });
    const steps = lessonSteps({ g, tileRect: () => new DOMRectReadOnly(), first: 'pip' } as never);
    const html = readFileSync('index.html', 'utf8');
    for (const st of steps) {
      expect(st.title, st.text).toBeTruthy();
      // Look-here steps point at fixed parts of the game screen (the panel's buttons are drawn while playing).
      const id = !st.tap && !st.until && !st.free ? st.sel?.match(/^#([\w-]+)$/)?.[1] : undefined;
      if (id) expect(html, id).toContain(`id="${id}"`);
    }
    // Look-here steps (no tap, wait or free play) cover the HUD buttons the player has not pressed yet.
    const looks = steps.filter((s) => !s.tap && !s.until && !s.free).map((s) => s.sel).filter(Boolean);
    expect(looks).toEqual(expect.arrayContaining(['#speedBtn', '#waitBtn', '#helpBtn', '#quitBtn']));
  });
});
