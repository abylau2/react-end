// Demo-mode persistence: same interface as firestoreRepo, stored in this browser per account.
import { storage } from '../storage.js';

const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const key = (uid) => 'demo.data.' + uid;
const load = (uid) => storage.get(key(uid), { sessions: {}, targets: {}, favorites: {}, observations: {} });
const save = (uid, db) => storage.set(key(uid), db);
const now = () => new Date().toISOString();

async function tx(uid, fn) {
  await wait();
  const db = load(uid);
  const result = fn(db);
  save(uid, db);
  return result;
}

export const localRepo = {
  async listSessions(uid) { await wait(); return Object.values(load(uid).sessions); },
  async getSession(uid, id) { await wait(); return load(uid).sessions[id] || null; },
  createSession: (uid, data) => tx(uid, (db) => {
    const id = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const s = { targetCount: 0, plannedMinutes: 0, ...data, id, createdAt: now(), updatedAt: now() };
    db.sessions[id] = s;
    return s;
  }),
  updateSession: (uid, id, patch) => tx(uid, (db) => {
    if (!db.sessions[id]) throw new Error('This session no longer exists.');
    db.sessions[id] = { ...db.sessions[id], ...patch, updatedAt: now() };
    return db.sessions[id];
  }),
  deleteSession: (uid, id) => tx(uid, (db) => { delete db.sessions[id]; delete db.targets[id]; }),

  async listTargets(uid, sid) { await wait(); return Object.values(load(uid).targets[sid] || {}); },
  setTarget: (uid, sid, t) => tx(uid, (db) => { db.targets[sid] = { ...(db.targets[sid] || {}), [t.objectId]: t }; return t; }),
  updateTarget: (uid, sid, oid, patch) => tx(uid, (db) => { const t = { ...db.targets[sid][oid], ...patch }; db.targets[sid][oid] = t; return t; }),
  removeTarget: (uid, sid, oid) => tx(uid, (db) => { if (db.targets[sid]) delete db.targets[sid][oid]; }),

  async listFavorites(uid) { await wait(150); return Object.values(load(uid).favorites); },
  addFavorite: (uid, f) => tx(uid, (db) => { db.favorites[f.objectId] = f; return f; }),
  removeFavorite: (uid, oid) => tx(uid, (db) => { delete db.favorites[oid]; }),

  async listObservations(uid) { await wait(150); return Object.values(load(uid).observations); },
  setObservation: (uid, o) => tx(uid, (db) => { db.observations[o.objectId] = o; return o; }),
  updateObservation: (uid, oid, patch) => tx(uid, (db) => { db.observations[oid] = { ...db.observations[oid], ...patch }; return db.observations[oid]; }),
  removeObservation: (uid, oid) => tx(uid, (db) => { delete db.observations[oid]; })
};
