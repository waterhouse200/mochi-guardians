// Firebase: every player gets an account (anonymous for guests) and their save is copied to Firestore,
// so it can come back after a reinstall. Off entirely until the Firebase keys are set (src/data/cloud.ts).
import { Capacitor } from '@capacitor/core';
import { CLOUD, EMULATOR, FIREBASE, firebaseReady } from '../data/cloud';

type Firestore = typeof import('firebase/firestore');
interface Conn { F: Firestore; db: import('firebase/firestore').Firestore; uid: string }

/** What the cloud keeps per player. `save` is the same JSON as the local save. */
export interface CloudSave { save: string; at: number }

/** Extra fields stored next to the save; `name` and `stars` are what other players may see in rooms later. */
export interface CloudProfile { name: string; stars: number; gcName?: string; gcId?: string }

let conn: Promise<Conn | null> | null = null;

/** Sign in (anonymously the first time; the same account comes back on later launches) and open Firestore. */
export function connect(): Promise<Conn | null> {
  if (!firebaseReady) return Promise.resolve(null);
  conn ??= (async () => {
    const [{ initializeApp }, A, F] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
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
    return { F, db, uid: user.uid };
  })().catch((e) => {
    console.warn('Cloud save is off:', e);
    conn = null; // try again next time
    return null;
  });
  return conn;
}

export async function pullSave(): Promise<CloudSave | null> {
  const c = await connect();
  if (!c) return null;
  const snap = await c.F.getDoc(c.F.doc(c.db, CLOUD.players, c.uid));
  const d = snap.data();
  return d && typeof d.save === 'string' && typeof d.at === 'number' ? { save: d.save, at: d.at } : null;
}

export async function pushSave(save: CloudSave, profile: CloudProfile): Promise<boolean> {
  const c = await connect();
  if (!c) return false;
  await c.F.setDoc(c.F.doc(c.db, CLOUD.players, c.uid), { ...save, ...profile, updated: c.F.serverTimestamp() });
  return true;
}

/** Which copy to keep on launch: the cloud one only when it is newer than this phone's. */
export function newer(local: number, cloud: CloudSave | null): CloudSave | null {
  return cloud && cloud.at > local ? cloud : null;
}
