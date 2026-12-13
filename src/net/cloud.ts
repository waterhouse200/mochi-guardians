// Firebase: every player gets an account (anonymous for guests) and their save is copied to Firestore,
// so it can come back after a reinstall. Off entirely until the Firebase keys are set (src/data/cloud.ts).
import { Capacitor } from '@capacitor/core';
import { CLOUD, EMULATOR, FIREBASE, firebaseReady } from '../data/cloud';

type Firestore = typeof import('firebase/firestore/lite');
interface Conn { F: Firestore; A: typeof import('firebase/auth'); auth: import('firebase/auth').Auth; db: import('firebase/firestore/lite').Firestore; uid: string }

/** What the cloud keeps per player. `save` is the same JSON as the local save. */
export interface CloudSave { save: string; at: number }

/** Extra fields stored next to the save; `name` and `stars` are what other players may see in rooms later. */
export interface CloudProfile { name: string; stars: number; gcName?: string; gcId?: string }

let conn: Promise<Conn | null> | null = null;

/** Sign in (anonymously the first time; the same account comes back on later launches) and open Firestore. */
export function connect(): Promise<Conn | null> {
  if (!firebaseReady) return Promise.resolve(null);
  conn ??= (async () => {
    const [{ initializeApp }, A, F] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore/lite')]);
    const app = initializeApp(FIREBASE);
    // initializeAuth with explicit persistence: getAuth() hangs inside the iOS app's web view.
    const auth = A.initializeAuth(app, { persistence: [A.indexedDBLocalPersistence, A.browserLocalPersistence] });
    const db = F.getFirestore(app);
    if (EMULATOR.on) {
      const host = Capacitor.getPlatform() === 'android' ? EMULATOR.androidHost : 'localhost';
      A.connectAuthEmulator(auth, `http://${host}:${EMULATOR.authPort}`, { disableWarnings: true });
      F.connectFirestoreEmulator(db, host, EMULATOR.firestorePort);
    }
    await auth.authStateReady();
    const user = auth.currentUser ?? (await A.signInAnonymously(auth)).user;
    return { F, A, auth, db, uid: user.uid };
  })().catch((e) => {
    console.warn('Cloud save is off:', e);
    conn = null; // try again next time
    return null;
  });
  return conn;
}

/** Throws when cloud save is on but the server could not be reached: "no save" and "could not check" must not look alike. */
export async function pullSave(): Promise<CloudSave | null> {
  const c = await connect();
  if (!c) { if (firebaseReady) throw new Error('offline'); return null; }
  const snap = await c.F.getDoc(c.F.doc(c.db, CLOUD.players, c.uid));
  const d = snap.data();
  return d && typeof d.save === 'string' && typeof d.at === 'number' ? { save: d.save, at: d.at } : null;
}

export async function pushSave(save: CloudSave, profile: CloudProfile): Promise<boolean> {
  const c = await connect();
  if (!c) return false;
  const data = { ...save, ...profile, updated: c.F.serverTimestamp() };
  await c.F.setDoc(c.F.doc(c.db, CLOUD.players, c.uid), data);
  // Signed in with Game Center: keep a copy under that ID too, so a new phone can find it.
  if (profile.gcId) await c.F.setDoc(c.F.doc(c.db, CLOUD.gcSaves, profile.gcId), data);
  return true;
}

/** The save kept under a Game Center player ID, if there is one. */
export async function pullGcSave(gcId: string): Promise<CloudSave | null> {
  const c = await connect();
  if (!c) { if (firebaseReady) throw new Error('offline'); return null; }
  const d = (await c.F.getDoc(c.F.doc(c.db, CLOUD.gcSaves, gcId))).data();
  return d && typeof d.save === 'string' && typeof d.at === 'number' ? { save: d.save, at: d.at } : null;
}

/**
 * "Delete my data": removes the player's cloud save, the Game Center copy and the Firebase account itself.
 * Throws if the server cannot be reached, so the caller never tells a player their data is gone when it is not.
 * Resolves false when cloud save is off (nothing is stored online).
 */
export async function deleteCloud(gcId?: string): Promise<boolean> {
  if (!firebaseReady) return false;
  const c = await connect();
  if (!c) throw new Error('offline');
  if (gcId) await c.F.deleteDoc(c.F.doc(c.db, CLOUD.gcSaves, gcId));
  await c.F.deleteDoc(c.F.doc(c.db, CLOUD.players, c.uid));
  if (c.auth.currentUser) await c.A.deleteUser(c.auth.currentUser);
  conn = null;
  return true;
}

/** What decides which save holds more progress. */
export interface Progress { stars: number; bestWave: number; at: number }

/**
 * At the moment of signing in to Game Center: keep whichever save has more progress, not whichever is newer.
 * A fresh install is always "newer", and must not wipe the progress waiting under the Game Center ID.
 */
export function moreProgress(local: Progress, cloud: Progress): 'local' | 'cloud' {
  if (cloud.stars !== local.stars) return cloud.stars > local.stars ? 'cloud' : 'local';
  if (cloud.bestWave !== local.bestWave) return cloud.bestWave > local.bestWave ? 'cloud' : 'local';
  return cloud.at > local.at ? 'cloud' : 'local';
}

/** Which copy to keep on launch: the cloud one only when it is newer than this phone's. */
export function newer(local: number, cloud: CloudSave | null): CloudSave | null {
  return cloud && cloud.at > local ? cloud : null;
}
