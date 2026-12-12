// Backend and ads settings. Real keys come from `.env.release.local`, read only by release builds (see `.env.example`).
// With no Firebase keys the game runs fully offline: guest play, local save only.

const env = import.meta.env;

/** Firebase web config for the project (Project settings → Your apps → Web app). */
export const FIREBASE = {
  apiKey: env.VITE_FIREBASE_API_KEY ?? '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: env.VITE_FIREBASE_PROJECT_ID ?? '',
  appId: env.VITE_FIREBASE_APP_ID ?? '',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: env.VITE_FIREBASE_SENDER_ID ?? '',
};

export const firebaseReady = !!(FIREBASE.apiKey && FIREBASE.projectId && FIREBASE.appId);

/**
 * Local Firebase emulator for testing (`npm run emu`, then a `--mode emu` build). Off in normal builds.
 * Ports match firebase.json. The Android emulator reaches this Mac at 10.0.2.2; the iPhone Simulator at localhost.
 */
export const EMULATOR = {
  on: env.VITE_FIREBASE_EMULATOR === '1',
  authPort: 9399,
  firestorePort: 8380,
  androidHost: '10.0.2.2',
};

/** Public pages on Firebase Hosting (deployed with `npx firebase deploy --only hosting` from `dist-site`). */
export const SITE = {
  privacy: 'https://mochiguardians.com/privacy',
  terms: 'https://mochiguardians.com/terms',
  support: 'https://mochiguardians.com/support',
};

export const CLOUD = {
  /** Firestore collection with one document per player, keyed by Firebase user id. */
  players: 'players',
  /**
   * A second copy of the save for players signed in with Game Center, keyed by their Game Center player ID, so it
   * can come back on a new phone or after a reinstall (where the Firebase user id is new).
   */
  gcSaves: 'gcSaves',
  /** Wait this long after the last change before writing the save to the cloud. */
  pushDelayMs: 4000,
};

/**
 * Rewarded videos (BRIEF §6). Until the real AdMob ids are set in `.env.local`, Google's public test ids are used:
 * they always fill with a "Test Ad" and never pay. Ads only play in the phone app, not in a browser.
 */
const TEST = {
  ios: { app: 'ca-app-pub-3940256099942544~1458002511', rewarded: 'ca-app-pub-3940256099942544/1712485313', interstitial: 'ca-app-pub-3940256099942544/4411468910' },
  android: { app: 'ca-app-pub-3940256099942544~3347511713', rewarded: 'ca-app-pub-3940256099942544/5224354917', interstitial: 'ca-app-pub-3940256099942544/1033173712' },
};

const REAL = {
  iosRewarded: env.VITE_ADMOB_IOS_REWARDED,
  androidRewarded: env.VITE_ADMOB_ANDROID_REWARDED,
  iosInterstitial: env.VITE_ADMOB_IOS_INTERSTITIAL,
  androidInterstitial: env.VITE_ADMOB_ANDROID_INTERSTITIAL,
};

/**
 * Ad rules (owner decision 2026-12-12). Ads come only around a game, never on the menu:
 * - Mochi Pro players never see ads.
 * - The first `freePlaysPerDay` runs each day are ad-free. From the next run on, a full-screen ad plays before every
 *   `preGameEvery`-th run (so every other run), and one after each run unless the player watched the ×2 bonus video.
 * - 3× speed is for Mochi Pro; everyone else can watch a video to unlock it for one run. Co-op is 1× or 2× only.
 * - Day 7 of a login streak lets a free player claim one day without ads (META.adFreeStreak).
 */
export const ADS = {
  rewarded: {
    ios: REAL.iosRewarded || TEST.ios.rewarded,
    android: REAL.androidRewarded || TEST.android.rewarded,
  },
  interstitial: {
    ios: REAL.iosInterstitial || TEST.ios.interstitial,
    android: REAL.androidInterstitial || TEST.android.interstitial,
  },
  /** True while any test id is in use. */
  testing: !Object.values(REAL).every(Boolean),
  /** Videos a day for +energy (META.energy.video each) and for doubling a stage's Star Candy. First-pass values. */
  energyPerDay: 5,
  doublePerDay: 3,
  /** Double Sugar starts paid by a video each day; after that they cost energy (META.energy.doubleCost). */
  sugarPerDay: 1,
  /** Runs a day before full-screen ads start. */
  freePlaysPerDay: 2,
  /** Full-screen ad before a run, on every `preGameEvery`-th run once the free runs are used up (2 = every other run). */
  preGame: true,
  preGameEvery: 2,
  /** Full-screen ad after a run, unless the ×2 bonus video was watched instead. */
  postGame: true,
  /** Fastest speed without Mochi Pro or today's video unlock, and the cap in co-op. */
  freeSpeed: 2,
  maxSpeed: 3,
  /** Owner test builds (anything not built with --mode release): 3× is always open in solo, no video or Pro needed. */
  testerSpeed: env.MODE !== 'release',
  /** Owner test builds: every Easy stage (1–100) is open for solo play. */
  testerStages: env.MODE !== 'release',
};

/** Owner test builds only: one-off energy grants, [id, amount]. Each id pays once per phone on next launch. */
export const TESTER_ENERGY: [string, number][] = [['2026-12-12', 100]];
