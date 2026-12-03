// Firestore persistence. Every path is scoped to users/{uid}; firestore.rules enforce the same.
import { getFirebase } from '../firebase.js';

const now = () => new Date().toISOString();
const clean = (o) => JSON.parse(JSON.stringify(o)); // Firestore rejects undefined values

async function col(uid, ...path) {
  const { db, fsMod } = await getFirebase();
  return { ref: fsMod.collection(db, 'users', uid, ...path), fs: fsMod, db };
}
async function docRef(uid, ...path) {
  const { db, fsMod } = await getFirebase();
  return { ref: fsMod.doc(db, 'users', uid, ...path), fs: fsMod };
}
async function all(uid, ...path) {
  const { ref, fs } = await col(uid, ...path);
  const snap = await fs.getDocs(ref);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export const firestoreRepo = {
  listSessions: (uid) => all(uid, 'sessions'),
  async getSession(uid, id) {
    const { ref, fs } = await docRef(uid, 'sessions', id);
    const snap = await fs.getDoc(ref);
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  },
  async createSession(uid, data) {
    const { ref, fs } = await col(uid, 'sessions');
    const s = clean({ targetCount: 0, plannedMinutes: 0, ...data, createdAt: now(), updatedAt: now() });
    const created = await fs.addDoc(ref, s);
    return { id: created.id, ...s };
  },
  async updateSession(uid, id, patch) {
    const { ref, fs } = await docRef(uid, 'sessions', id);
    await fs.updateDoc(ref, clean({ ...patch, updatedAt: now() }));
    return this.getSession(uid, id);
  },
  async deleteSession(uid, id) {
    const { db, fs } = await col(uid, 'sessions', id, 'targets');
    const targets = await all(uid, 'sessions', id, 'targets');
    const batch = fs.writeBatch(db);
    targets.forEach((t) => batch.delete(fs.doc(db, 'users', uid, 'sessions', id, 'targets', t.id)));
    batch.delete(fs.doc(db, 'users', uid, 'sessions', id));
    await batch.commit();
  },

  listTargets: (uid, sid) => all(uid, 'sessions', sid, 'targets'),
  async setTarget(uid, sid, t) {
    const { ref, fs } = await docRef(uid, 'sessions', sid, 'targets', t.objectId);
    await fs.setDoc(ref, clean(t));
    return t;
  },
  async updateTarget(uid, sid, oid, patch) {
    const { ref, fs } = await docRef(uid, 'sessions', sid, 'targets', oid);
    await fs.updateDoc(ref, clean(patch));
  },
  async removeTarget(uid, sid, oid) {
    const { ref, fs } = await docRef(uid, 'sessions', sid, 'targets', oid);
    await fs.deleteDoc(ref);
  },

  listFavorites: (uid) => all(uid, 'favorites'),
  async addFavorite(uid, f) {
    const { ref, fs } = await docRef(uid, 'favorites', f.objectId);
    await fs.setDoc(ref, clean(f));
    return f;
  },
  async removeFavorite(uid, oid) {
    const { ref, fs } = await docRef(uid, 'favorites', oid);
    await fs.deleteDoc(ref);
  },

  listObservations: (uid) => all(uid, 'observations'),
  async setObservation(uid, o) {
    const { ref, fs } = await docRef(uid, 'observations', o.objectId);
    await fs.setDoc(ref, clean(o));
    return o;
  },
  async updateObservation(uid, oid, patch) {
    const { ref, fs } = await docRef(uid, 'observations', oid);
    await fs.updateDoc(ref, clean(patch));
  },
  async removeObservation(uid, oid) {
    const { ref, fs } = await docRef(uid, 'observations', oid);
    await fs.deleteDoc(ref);
  }
};
