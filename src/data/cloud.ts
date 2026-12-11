// Backend and ads settings. Keys come from `.env.local` (see `.env.example`); nothing here is secret.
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

export const CLOUD = {
  /** Firestore collection with one document per player, keyed by Firebase user id. */
  players: 'players',
  /** Wait this long after the last change before writing the save to the cloud. */
  pushDelayMs: 4000,
};

/**
 * Rewarded videos (BRIEF §6). Until the real AdMob ids are set in `.env.local`, Google's public test ids are used:
 * they always fill with a "Test Ad" and never pay. Ads only play in the phone app, not in a browser.
 */
const TEST = {
  ios: { app: 'ca-app-pub-3940256099942544~1458002511', rewarded: 'ca-app-pub-3940256099942544/1712485313' },
  android: { app: 'ca-app-pub-3940256099942544~3347511713', rewarded: 'ca-app-pub-3940256099942544/5224354917' },
};

export const ADS = {
  rewarded: {
    ios: env.VITE_ADMOB_IOS_REWARDED || TEST.ios.rewarded,
    android: env.VITE_ADMOB_ANDROID_REWARDED || TEST.android.rewarded,
  },
  /** True while the test ids are in use. */
  testing: !(env.VITE_ADMOB_IOS_REWARDED && env.VITE_ADMOB_ANDROID_REWARDED),
  /** Videos a day for +energy (META.energy.video each) and for doubling a stage's Star Candy. First-pass values. */
  energyPerDay: 5,
  doublePerDay: 3,
};
