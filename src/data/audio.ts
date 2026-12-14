// Sound and music levels. All audio is made in code at run time (Web Audio): there are no sound files.
// Volumes are 0..1 of full scale, before the player's own Music and Sound sliders.
export const AUDIO = {
  /** Player sliders start here (0..1). */
  defaults: { music: 0.6, sfx: 0.8 },
  music: {
    /** Loudest the music can be at slider 100%. Kept under the effects so hits stay clear. */
    max: 0.22,
    bpm: 116,
  },
  sfx: {
    /** Element hit: a short pop, its pitch and colour set by the element. Many per second, so quiet and spaced out. */
    hit: { vol: 0.16, minGapMs: 55 },
    /** Enemy defeated: a low, soft "pof". Owner: not too loud, just comfortable to hear. */
    kill: { vol: 0.13, minGapMs: 70 },
    /** New stage: two soft taps on a mochi, a gentle squish. */
    stage: { vol: 0.2 },
    /** Results counter ticking up: a bright ting that climbs with progress. */
    coin: { vol: 0.11, minGapMs: 60 },
  },
};
