// Rewarded videos through AdMob. Only in the phone app; a browser gets `false` and the button explains why.
import { Capacitor } from '@capacitor/core';
import { ADS } from '../data/cloud';

export const adsAvailable = (): boolean => Capacitor.isNativePlatform();

let ready: Promise<typeof import('@capacitor-community/admob')> | null = null;
function admob() {
  ready ??= import('@capacitor-community/admob').then(async (m) => {
    await m.AdMob.initialize({ initializeForTesting: ADS.testing });
    return m;
  });
  return ready;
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
