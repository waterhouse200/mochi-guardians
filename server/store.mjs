// Where the co-op rankings are kept. On this Mac: server/ranking.json. In the cloud (RANK_STORE=firestore):
// one Firestore document, because cloud servers lose their files whenever they restart.
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = new URL('./ranking.json', import.meta.url);
const useFirestore = process.env.RANK_STORE === 'firestore';
let doc = null;

async function firestoreDoc() {
  if (!doc) {
    const { initializeApp } = await import('firebase-admin/app');
    const { getFirestore } = await import('firebase-admin/firestore');
    doc = getFirestore(initializeApp()).doc('server/coopRanking');
  }
  return doc;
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
