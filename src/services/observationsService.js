import { repo } from './data/repository.js';

/** The observing log: one record per Messier object the user has seen. */
export const observationsService = {
  list: (uid) => repo.listObservations(uid),
  log(uid, object, { sessionId = null, notes = '', observedAt } = {}) {
    if (!uid) throw new Error('Log in to keep an observing log.');
    return repo.setObservation(uid, {
      objectId: object.id || object.objectId,
      name: object.name || object.id || object.objectId,
      type: object.type,
      image: object.image || null,
      observedAt: observedAt || new Date().toISOString(),
      sessionId,
      notes: notes.slice(0, 300)
    });
  },
  update: (uid, objectId, patch) => repo.updateObservation(uid, objectId, patch),
  remove: (uid, objectId) => repo.removeObservation(uid, objectId)
};
