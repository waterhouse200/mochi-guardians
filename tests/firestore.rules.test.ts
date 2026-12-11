// Cloud save rules against the local Firebase emulator (`npm run emu`). Skipped when the emulator is not running.
import { describe, expect, it } from 'vitest';
import { initializeApp, deleteApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth';
import { connectFirestoreEmulator, doc, getDoc, getFirestore, initializeFirestore, setDoc } from 'firebase/firestore';
import { EMULATOR } from '../src/data/cloud';

const up = await fetch(`http://127.0.0.1:${EMULATOR.authPort}/`).then(() => true, () => false);

let n = 0;
async function player() {
  const app: FirebaseApp = initializeApp({ apiKey: 'demo-key', projectId: 'demo-mochi', appId: '1:0:web:demo' }, `p${n++}`);
  const auth = getAuth(app);
  connectAuthEmulator(auth, `http://127.0.0.1:${EMULATOR.authPort}`, { disableWarnings: true });
  const db = initializeFirestore(app, {});
  connectFirestoreEmulator(db, '127.0.0.1', EMULATOR.firestorePort);
  const { user } = await signInAnonymously(auth);
  return { app, db, uid: user.uid, ref: (uid: string) => doc(db, 'players', uid) };
}

const save = (s = '{"candy":5}') => ({ save: s, at: Date.now(), name: 'Mochi Fan', stars: 3 });

describe.skipIf(!up)('cloud save rules (Firebase emulator)', () => {
  it('a player saves and loads their own progress', async () => {
    const a = await player();
    await setDoc(a.ref(a.uid), save());
    const back = await getDoc(a.ref(a.uid));
    expect(back.data()?.save).toBe('{"candy":5}');
    await deleteApp(a.app);
  });

  it('a player cannot read or change someone else\'s save', async () => {
    const a = await player(), b = await player();
    await setDoc(a.ref(a.uid), save());
    await expect(getDoc(b.ref(a.uid))).rejects.toMatchObject({ code: 'permission-denied' });
    await expect(setDoc(b.ref(a.uid), save('{"candy":999999}'))).rejects.toMatchObject({ code: 'permission-denied' });
    expect((await getDoc(a.ref(a.uid))).data()?.save).toBe('{"candy":5}');
    await Promise.all([deleteApp(a.app), deleteApp(b.app)]);
  });

  it('a save over the size limit is refused', async () => {
    const a = await player();
    await expect(setDoc(a.ref(a.uid), save('x'.repeat(200_000)))).rejects.toMatchObject({ code: 'permission-denied' });
    await deleteApp(a.app);
  });

  it('nobody signed out can read saves', async () => {
    const a = await player();
    await setDoc(a.ref(a.uid), save());
    const anon = initializeApp({ apiKey: 'demo-key', projectId: 'demo-mochi', appId: '1:0:web:demo' }, 'nobody');
    const db = getFirestore(anon);
    connectFirestoreEmulator(db, '127.0.0.1', EMULATOR.firestorePort);
    await expect(getDoc(doc(db, 'players', a.uid))).rejects.toMatchObject({ code: 'permission-denied' });
    await Promise.all([deleteApp(a.app), deleteApp(anon)]);
  });
});
