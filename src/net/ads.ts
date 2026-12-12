// Rewarded videos through AdMob. Only in the phone app; a browser gets `false` and the button explains why.
import { Capacitor } from '@capacitor/core';
import { ADS } from '../data/cloud';

export const adsAvailable = (): boolean => Capacitor.isNativePlatform();

/** What Google's consent check said. Mirrors the plugin's AdmobConsentInfo. */
export interface ConsentInfo { status: string; isConsentFormAvailable?: boolean; canRequestAds: boolean; privacyOptionsRequirementStatus?: string }

/**
 * What to do with a consent answer: show Google's consent screen (players in Europe, the UK and some US states,
 * who have not chosen yet), go ahead with ads, or keep ads off.
 */
export function consentStep(i: ConsentInfo): 'form' | 'ads' | 'blocked' {
  if (i.status === 'REQUIRED' && i.isConsentFormAvailable) return 'form';
  return i.canRequestAds ? 'ads' : 'blocked';
}

export const NO_CONSENT = 'Videos stay off until you make an ad privacy choice. You can still play everything.';

export const NO_VIDEO = 'Videos are not available right now. Please try again later.';

let ready: Promise<typeof import('@capacitor-community/admob')> | null = null;
/**
 * Before the first video, in this order: Google's consent screen where the law asks for one, then the iPhone
 * "Allow tracking?" prompt, and only then is the ad SDK started. Nothing is sent to the ad network before that.
 */
function admob() {
  ready ??= import('@capacitor-community/admob').then(async (m) => {
    // Google's check can fail (no network, or no consent message set up for the app yet): say so plainly, show no ad.
    let info: ConsentInfo = await m.AdMob.requestConsentInfo().catch(() => { throw new Error(NO_VIDEO); });
    if (consentStep(info) === 'form') info = await m.AdMob.showConsentForm();
    if (consentStep(info) !== 'ads') throw new Error(NO_CONSENT);
    if (Capacitor.getPlatform() === 'ios' && (await m.AdMob.trackingAuthorizationStatus()).status === 'notDetermined')
      await m.AdMob.requestTrackingAuthorization();
    await m.AdMob.initialize({ initializeForTesting: ADS.testing });
    return m;
  });
  ready.catch(() => { ready = null; }); // ask again on the next tap
  return ready;
}

/**
 * "Ad privacy choices" in the Shop: reopens Google's choices screen where one applies.
 * Resolves false where there is none, so the caller can point the player to the phone's own settings.
 */
export async function adPrivacyChoices(): Promise<boolean> {
  if (!adsAvailable()) return false;
  const { AdMob } = await import('@capacitor-community/admob');
  const info: ConsentInfo = await AdMob.requestConsentInfo();
  if (info.privacyOptionsRequirementStatus !== 'REQUIRED') return false;
  await AdMob.showPrivacyOptionsForm();
  return true;
}

/**
 * Show one full-screen ad (before or after a run) and wait until it is closed. Never throws: when no ad can load,
 * or the player has not agreed to ads, the game simply goes on.
 */
export async function showInterstitial(): Promise<void> {
  if (!adsAvailable()) return;
  try {
    const { AdMob, InterstitialAdPluginEvents } = await admob();
    const adId = Capacitor.getPlatform() === 'ios' ? ADS.interstitial.ios : ADS.interstitial.android;
    await AdMob.prepareInterstitial({ adId, isTesting: ADS.testing });
    let done = () => {};
    const closed = new Promise<void>((ok) => { done = ok; });
    const subs = await Promise.all([
      AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => done()),
      AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, () => done()),
    ]);
    try {
      await AdMob.showInterstitial();
      await closed;
    } finally {
      await Promise.all(subs.map((h) => h.remove()));
    }
  } catch {
    // no fill, no network, or no consent: play without the ad
  }
}

/** Play one rewarded video. Resolves true only if the player watched it to the reward. */
export async function playRewarded(): Promise<boolean> {
  if (!adsAvailable()) return false;
  const { AdMob, RewardAdPluginEvents } = await admob();
  const adId = Capacitor.getPlatform() === 'ios' ? ADS.rewarded.ios : ADS.rewarded.android;
  await AdMob.prepareRewardVideoAd({ adId, isTesting: ADS.testing });
  let earned = false, done = () => {}, fail = (_: Error) => {};
  const closed = new Promise<void>((ok, no) => { done = ok; fail = no; });
  const subs = await Promise.all([
    AdMob.addListener(RewardAdPluginEvents.Rewarded, () => { earned = true; }),
    AdMob.addListener(RewardAdPluginEvents.Dismissed, () => done()),
    AdMob.addListener(RewardAdPluginEvents.FailedToShow, () => fail(new Error('The video could not play.'))),
  ]);
  try {
    await AdMob.showRewardVideoAd();
    await closed;
  } finally {
    await Promise.all(subs.map((h) => h.remove()));
  }
  return earned;
}
