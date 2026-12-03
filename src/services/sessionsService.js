// Secondary entity (observing sessions) and the third resource (session targets).
import { repo } from './data/repository.js';
import { planTarget, summarize, replan, orderTargets } from './planner.js';
import { validateSession } from '../utils/validation.js';
import { tonightDate } from '../../shared/astro.js';
import { SITE } from './config.js';

export class ValidationError extends Error {
  constructor(errors) {
    super('Check the highlighted fields.');
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

const today = () => tonightDate(new Date(), SITE.tzOffsetMin);
const pick = (d) => ({ name: d.name.trim(), date: d.date, startTime: d.startTime, location: (d.location || '').trim(), notes: (d.notes || '').trim() });

export const sessionsService = {
  today,

  async list(uid) {
    const items = await repo.listSessions(uid);
    return items.sort((a, b) => (a.date === b.date ? a.startTime.localeCompare(b.startTime) : b.date.localeCompare(a.date)));
  },

  async get(uid, id) {
    const s = await repo.getSession(uid, id);
    if (!s) throw Object.assign(new Error('This session does not exist or was deleted.'), { status: 404 });
    return s;
  },

  async create(uid, data) {
    const errors = validateSession(data, { isNew: true, today: today() });
    if (Object.keys(errors).length) throw new ValidationError(errors);
    return repo.createSession(uid, pick(data));
  },

  /** Update fields; if the date changes, every target is recalculated for the new night. */
  async update(uid, id, data) {
    const errors = validateSession(data);
    if (Object.keys(errors).length) throw new ValidationError(errors);
    const before = await this.get(uid, id);
    const next = pick(data);
    if (before.date !== next.date) {
      const targets = replan(await repo.listTargets(uid, id), next);
      await Promise.all(targets.map((t) => repo.setTarget(uid, id, t)));
      Object.assign(next, summarize(targets));
    }
    return repo.updateSession(uid, id, next);
  },

  remove: (uid, id) => repo.deleteSession(uid, id),

  async targets(uid, sessionId) {
    return orderTargets(await repo.listTargets(uid, sessionId));
  },

  /**
   * Custom business operation: add a catalog object to a session.
   * Computes its visibility for that night, stores the target and updates the session totals.
   */
  async addObject(uid, sessionId, object) {
    const session = await this.get(uid, sessionId);
    const existing = await repo.listTargets(uid, sessionId);
    if (existing.some((t) => t.objectId === object.id)) {
      throw new Error(`${object.name || object.id} is already in "${session.name}".`);
    }
    const target = planTarget(object, session);
    await repo.setTarget(uid, sessionId, target);
    const all = orderTargets([...existing, target]);
    const updated = await repo.updateSession(uid, sessionId, summarize(all));
    return { target, session: updated, position: all.findIndex((t) => t.objectId === object.id) + 1 };
  },

  async removeObject(uid, sessionId, objectId) {
    await repo.removeTarget(uid, sessionId, objectId);
    const rest = await repo.listTargets(uid, sessionId);
    return repo.updateSession(uid, sessionId, summarize(rest));
  },

  setTargetStatus: (uid, sessionId, objectId, status) => repo.updateTarget(uid, sessionId, objectId, { status })
};
