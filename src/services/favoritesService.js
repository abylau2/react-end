import { repo } from './data/repository.js';
import { storage } from './storage.js';

const GUEST_KEY = 'guest.favorites';

const toRecord = (o) => ({
  objectId: o.id, name: o.name || o.id, type: o.type, image: o.image || null,
  size: o.size || null, ra: o.ra, dec: o.dec, addedAt: new Date().toISOString()
});

/** Favorites: in the account when signed in, on this device for guests. */
export const favoritesService = {
  toRecord,
  async list(uid) {
    return uid ? repo.listFavorites(uid) : Object.values(storage.get(GUEST_KEY, {}));
  },
  async add(uid, object) {
    const rec = toRecord(object);
    if (uid) return repo.addFavorite(uid, rec);
    storage.set(GUEST_KEY, { ...storage.get(GUEST_KEY, {}), [rec.objectId]: rec });
    return rec;
  },
  async remove(uid, objectId) {
    if (uid) return repo.removeFavorite(uid, objectId);
    const all = storage.get(GUEST_KEY, {});
    delete all[objectId];
    storage.set(GUEST_KEY, all);
  },
  /** Move favorites saved as a guest into the signed-in account, then clear the device copy. */
  async mergeGuestInto(uid) {
    const guest = Object.values(storage.get(GUEST_KEY, {}));
    if (!guest.length) return 0;
    await Promise.all(guest.map((f) => repo.addFavorite(uid, f)));
    storage.remove(GUEST_KEY);
    return guest.length;
  }
};
