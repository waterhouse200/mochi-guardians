// Where the co-op rankings are kept. On this Mac: server/ranking.json. In the cloud (RANK_STORE=firestore):
// one Firestore document, because cloud servers lose their files whenever they restart.
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = new URL('./ranking.json', import.meta.url);
const REPORTS_FILE = new URL('./reports.json', import.meta.url);
const useFirestore = process.env.RANK_STORE === 'firestore';
let db = null;

async function firestoreDoc(id = 'coopRanking') {
  if (!db) {
    const { initializeApp } = await import('firebase-admin/app');
    const { getFirestore } = await import('firebase-admin/firestore');
    db = getFirestore(initializeApp());
  }
  return db.doc(`server/${id}`);
}

export async function loadBoard() {
  if (useFirestore) {
    const snap = await (await firestoreDoc()).get();
    // Stored as one JSON string: player names may hold characters Firestore field names do not allow.
    return snap.exists ? JSON.parse(snap.get('board') ?? '{}') : {};
  }
  try { return JSON.parse(readFileSync(FILE, 'utf8')); } catch { return {}; }
}

export async function saveBoard(board) {
  if (useFirestore) await (await firestoreDoc()).set({ board: JSON.stringify(board), at: Date.now() });
  else writeFileSync(FILE, JSON.stringify(board));
}

/** Name reports: { [reported name]: { by: [reporter names], at: ms of the last report } }. Kept so the owner can review them. */
export async function loadReports() {
  if (useFirestore) {
    const snap = await (await firestoreDoc('nameReports')).get();
    return snap.exists ? JSON.parse(snap.get('reports') ?? '{}') : {};
  }
  try { return JSON.parse(readFileSync(REPORTS_FILE, 'utf8')); } catch { return {}; }
}

export async function saveReports(reports) {
  if (useFirestore) await (await firestoreDoc('nameReports')).set({ reports: JSON.stringify(reports), at: Date.now() });
  else writeFileSync(REPORTS_FILE, JSON.stringify(reports));
}
