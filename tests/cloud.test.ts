import { describe, expect, it } from 'vitest';
import { ADS } from '../src/data/cloud';
import { adFreeReady, adsForPlay, adsLeft, buyLook, claimAdFree, grantPro, maxSpeed, newMeta, postGameAd, preGameAd, skipCost, skipStage, startPlay, tickPro, touchDay, useAd } from '../src/meta/meta';
import { META } from '../src/data/meta';
import { loadMeta, saveMeta, saveText } from '../src/meta/save';
import { moreProgress, newer } from '../src/net/cloud';
import { consentStep } from '../src/net/ads';

const DAY = 86_400_000, T = Date.UTC(2026, 11, 12, 10);
const mem = () => { const m: Record<string, string> = {}; return { getItem: (k: string) => m[k] ?? null, setItem: (k: string, v: string) => { m[k] = v; } }; };

describe('rewarded videos', () => {
  it('count per placement and reset the next day', () => {
    const s = newMeta();
    for (let i = 0; i < ADS.energyPerDay; i++) expect(useAd(s, 'energy', T)).toBe(true);
    expect(useAd(s, 'energy', T)).toBe(false);
    expect(adsLeft(s, 'energy', T)).toBe(0);
    expect(adsLeft(s, 'double', T)).toBe(ADS.doublePerDay);
    expect(adsLeft(s, 'energy', T + DAY)).toBe(ADS.energyPerDay);
    expect(useAd(s, 'double', T + DAY)).toBe(true);
    expect(s.ads).toEqual({ day: s.ads.day, energy: 0, double: 1, sugar: 0, plays: 0 });
  });
  it('use Google test ads until real ids are set', () => {
    expect(ADS.testing).toBe(true);
    expect(ADS.rewarded.ios).toMatch(/^ca-app-pub-3940256099942544\//);
    expect(ADS.interstitial.android).toMatch(/^ca-app-pub-3940256099942544\//);
  });
});

describe('full-screen ads around a run', () => {
  it('start after the free runs of the day and reset the next day', () => {
    const s = newMeta();
    const plays = [1, 2, 3, 4].map(() => startPlay(s, T));
    expect(plays).toEqual([1, 2, 3, 4]);
    expect(plays.map((p) => adsForPlay(s, p, T))).toEqual([false, false, true, true]);
    expect(startPlay(s, T + DAY)).toBe(1);
  });
  it('play before every other run from the 3rd, and after each run unless the bonus video was watched', () => {
    const s = newMeta();
    expect([1, 2, 3, 4, 5, 6, 7].map((p) => preGameAd(s, p, T))).toEqual([false, false, true, false, true, false, true]);
    expect([1, 2, 3, 4].map((p) => postGameAd(s, p, T, false))).toEqual([false, false, true, true]);
    expect(postGameAd(s, 3, T, true)).toBe(false);
  });
  it('never show for Mochi Pro', () => {
    const s = newMeta();
    grantPro(s, 'pro1', T);
    expect(adsForPlay(s, startPlay(s, T), T)).toBe(false);
    expect(preGameAd(s, 99, T)).toBe(false);
  });
  it('survive a save round trip', () => {
    const s = newMeta();
    startPlay(s, T); startPlay(s, T); startPlay(s, T);
    const back = loadMeta({ getItem: () => saveText(s), setItem: () => {} });
    expect(back.ads.plays).toBe(3);
    expect(back.pro).toBe(false);
  });
});

describe('day-7 streak gift: a day without ads', () => {
  const streak = (n: number) => { const s = newMeta(); for (let i = 0; i < n; i++) touchDay(s, T + i * DAY); return s; };
  it('is claimable on day 7 and 14, not before, and turns ads off for that day only', () => {
    const now = T + 6 * DAY;
    expect(adFreeReady(streak(6), T + 5 * DAY)).toBe(false);
    const s = streak(7);
    expect(adFreeReady(s, now)).toBe(true);
    expect(claimAdFree(s, now)).toBe(true);
    expect(adFreeReady(s, now)).toBe(false); // once per streak day
    expect(adsForPlay(s, 5, now)).toBe(false);
    expect(adsForPlay(s, 5, now + DAY)).toBe(true);
    for (let i = 7; i < 14; i++) touchDay(s, T + i * DAY);
    expect(adFreeReady(s, T + 13 * DAY)).toBe(true);
  });
  it('is not offered to Pro players', () => {
    const s = streak(7);
    grantPro(s, 'pro1', T);
    expect(adFreeReady(s, T + 6 * DAY)).toBe(false);
  });
});

describe('Mochi Pro plans', () => {
  const MONTH = META.pro.monthDays * DAY;
  it('pay the first month now, later months as they come, and end when the plan runs out', () => {
    const s = newMeta();
    expect(grantPro(s, 'pro3', T)).toBe(true);
    expect(s.pro).toBe(true);
    expect(s.special).toBe(300);
    tickPro(s, T + MONTH - 1);
    expect(s.special).toBe(300);
    tickPro(s, T + 2 * MONTH + 1);
    expect(s.special).toBe(900);
    tickPro(s, T + 3 * MONTH);
    expect(s.special).toBe(900); // three months, three payments
    expect(s.pro).toBe(false);
    expect(s.proPlan).toBeNull();
  });
  it('give one free special look on the first plan only', () => {
    const s = newMeta();
    grantPro(s, 'pro1', T);
    expect(s.lookVouchers).toBe(1);
    expect(buyLook(s, 'ichi', 5)).toBe(true);
    expect(s.special).toBe(300); // no tokens spent
    expect(s.lookVouchers).toBe(0);
    grantPro(s, 'pro1', T + 10 * DAY);
    expect(s.lookVouchers).toBe(0);
    expect(buyLook(s, 'ichi', 6)).toBe(true);
    expect(s.special).toBe(600 - 150); // the second look costs tokens
  });
  it('survive a save round trip', () => {
    const s = newMeta();
    grantPro(s, 'pro6', T);
    const back = loadMeta({ getItem: () => saveText(s), setItem: () => {} });
    expect(back.pro).toBe(true);
    expect(back.proPlan?.until).toBe(T + 6 * MONTH);
    expect(back.proSkinGiven).toBe(true);
  });
});

describe('skipping a stage with tokens', () => {
  it('sells one star at a time at 5, 12 then 20, and opens the next stage', () => {
    const s = newMeta();
    s.special = 100;
    expect(skipCost(s, 1, 'easy')).toBe(5);
    expect(skipCost(s, 2, 'easy')).toBeNull(); // not open yet
    expect(skipStage(s, 1, 'easy')).toBe(true);
    expect(s.stages).toEqual([1]);
    expect(skipCost(s, 1, 'easy')).toBe(12);
    expect(skipCost(s, 2, 'easy')).toBe(5);
    expect(skipStage(s, 1, 'easy') && skipStage(s, 1, 'easy')).toBe(true);
    expect(s.stages[0]).toBe(3);
    expect(skipCost(s, 1, 'easy')).toBeNull(); // full stars
    expect(s.special).toBe(100 - 5 - 12 - 20);
  });
  it('refuses without enough tokens', () => {
    const s = newMeta();
    s.special = 4;
    expect(skipStage(s, 1, 'easy')).toBe(false);
    expect(s.stages).toEqual([]);
  });
});

describe('3× speed', () => {
  it('is 2× for everyone by default, 3× for Pro, and 2× in co-op no matter what', () => {
    const s = newMeta();
    expect(maxSpeed(s, false)).toBe(2);
    grantPro(s, 'pro1', T);
    expect(maxSpeed(s, false)).toBe(3);
    expect(maxSpeed(s, true)).toBe(2);
  });
  it('is unlocked by a video for one run, never in co-op', () => {
    const s = newMeta();
    expect(maxSpeed(s, false, true)).toBe(3);
    expect(maxSpeed(s, true, true)).toBe(2);
    expect(maxSpeed(s, false, false)).toBe(2); // the next run starts locked again
  });
});

describe('cloud save', () => {
  it('keeps the phone copy unless the cloud one is newer', () => {
    expect(newer(100, null)).toBeNull();
    expect(newer(100, { save: '{}', at: 50 })).toBeNull();
    expect(newer(100, { save: '{}', at: 150 })).toEqual({ save: '{}', at: 150 });
  });
  it('a cloud copy loads back into the same progress', () => {
    const s = newMeta(); s.candy = 1234; s.account = { kind: 'gamecenter', gcName: 'Mochi Fan', gcId: 'T:1' }; s.tourDone = true;
    const back = loadMeta({ getItem: () => saveText(s), setItem: () => {} });
    expect(back.candy).toBe(1234);
    expect(back.account).toEqual(s.account);
    expect(back.tourDone).toBe(true);
  });
});

describe('first launch', () => {
  it('a new player has not chosen how to sign in and has not seen the tour', () => {
    const s = newMeta();
    expect(s.account).toBeNull();
    expect(s.tourDone).toBe(false);
  });
  it('an old save without these fields sees the welcome and tour once, and keeps its choice after', () => {
    const st = mem(), s = newMeta();
    const old = JSON.parse(saveText(s)); delete old.account; delete old.tourDone; delete old.ads;
    st.setItem('mochi-guardians-save-v1', JSON.stringify(old));
    const back = loadMeta(st);
    expect(back.account).toBeNull();
    expect(back.tourDone).toBe(false);
    back.account = { kind: 'guest' }; back.tourDone = true; saveMeta(st, back);
    expect(loadMeta(st)).toMatchObject({ account: { kind: 'guest' }, tourDone: true });
  });
});

describe('signing in to Game Center with a save already in the cloud', () => {
  it('a fresh install never beats real progress, even though it is newer', () => {
    expect(moreProgress({ stars: 0, bestWave: 0, at: 2000 }, { stars: 120, bestWave: 40, at: 1000 })).toBe('cloud');
  });
  it('a phone that has got further keeps its own progress', () => {
    expect(moreProgress({ stars: 150, bestWave: 10, at: 1000 }, { stars: 120, bestWave: 40, at: 2000 })).toBe('local');
    expect(moreProgress({ stars: 120, bestWave: 60, at: 1000 }, { stars: 120, bestWave: 40, at: 2000 })).toBe('local');
  });
  it('equal progress: the newer save wins', () => {
    expect(moreProgress({ stars: 5, bestWave: 3, at: 1000 }, { stars: 5, bestWave: 3, at: 2000 })).toBe('cloud');
    expect(moreProgress({ stars: 5, bestWave: 3, at: 2000 }, { stars: 5, bestWave: 3, at: 1000 })).toBe('local');
  });
});

describe('ad consent before the first video', () => {
  it('shows the consent screen when one is required and not yet answered', () => {
    expect(consentStep({ status: 'REQUIRED', isConsentFormAvailable: true, canRequestAds: false })).toBe('form');
  });
  it('goes ahead where no consent is needed or it was already given', () => {
    expect(consentStep({ status: 'NOT_REQUIRED', canRequestAds: true })).toBe('ads');
    expect(consentStep({ status: 'OBTAINED', isConsentFormAvailable: true, canRequestAds: true })).toBe('ads');
  });
  it('keeps ads off when consent is needed but could not be asked', () => {
    expect(consentStep({ status: 'REQUIRED', isConsentFormAvailable: false, canRequestAds: false })).toBe('blocked');
    expect(consentStep({ status: 'UNKNOWN', canRequestAds: false })).toBe('blocked');
  });
});
