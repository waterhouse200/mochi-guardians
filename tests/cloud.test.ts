import { describe, expect, it } from 'vitest';
import { ADS } from '../src/data/cloud';
import { adsForPlay, adsLeft, grantPro, maxSpeed, newMeta, startPlay, unlockFast, useAd } from '../src/meta/meta';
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
    expect(s.ads).toEqual({ day: s.ads.day, energy: 0, double: 1, plays: 0, fast: false });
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
    expect(plays.map((p) => adsForPlay(s, p))).toEqual([false, false, true, true]);
    expect(startPlay(s, T + DAY)).toBe(1);
  });
  it('never show for Mochi Pro', () => {
    const s = newMeta();
    grantPro(s);
    expect(adsForPlay(s, startPlay(s, T))).toBe(false);
    expect(adsForPlay(s, 99)).toBe(false);
  });
  it('survive a save round trip', () => {
    const s = newMeta();
    startPlay(s, T); startPlay(s, T); startPlay(s, T); unlockFast(s, T);
    const back = loadMeta({ getItem: () => saveText(s), setItem: () => {} });
    expect(back.ads.plays).toBe(3);
    expect(back.ads.fast).toBe(true);
    expect(back.pro).toBe(false);
  });
});

describe('3× speed', () => {
  it('is 2× for everyone by default, 3× for Pro, and 2× in co-op no matter what', () => {
    const s = newMeta();
    expect(maxSpeed(s, T, false)).toBe(2);
    grantPro(s);
    expect(maxSpeed(s, T, false)).toBe(3);
    expect(maxSpeed(s, T, true)).toBe(2);
  });
  it('is unlocked by a video for the rest of the day only', () => {
    const s = newMeta();
    unlockFast(s, T);
    expect(maxSpeed(s, T, false)).toBe(3);
    expect(maxSpeed(s, T, true)).toBe(2);
    expect(maxSpeed(s, T + DAY, false)).toBe(2);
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
