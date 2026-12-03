import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useUserData } from '../context/UserDataContext.jsx';
import { sessionsService } from '../services/sessionsService.js';
import { orderTargets } from '../services/planner.js';

/**
 * Business-logic hook for one session's observing plan:
 * add or remove objects, and mark them observed (which also writes the observing log).
 */
export function useSessionPlan(sessionId, { onSessionChange } = {}) {
  const { user } = useAuth();
  const { logObservation } = useUserData();
  const uid = user?.uid;
  const [targets, setTargets] = useState([]);
  const [loading, setLoading] = useState(Boolean(sessionId));
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!uid || !sessionId) { setTargets([]); setLoading(false); return; }
    setLoading(true);
    setError(null);
    try { setTargets(await sessionsService.targets(uid, sessionId)); } catch (e) { setError(e); } finally { setLoading(false); }
  }, [uid, sessionId]);

  useEffect(() => { load(); }, [load]);

  const remove = useCallback(async (objectId) => {
    const prev = targets;
    setTargets((t) => t.filter((x) => x.objectId !== objectId));
    try {
      const s = await sessionsService.removeObject(uid, sessionId, objectId);
      onSessionChange?.(s);
    } catch (e) { setTargets(prev); throw e; }
  }, [uid, sessionId, targets, onSessionChange]);

  const markObserved = useCallback(async (target) => {
    const next = target.status === 'observed' ? 'planned' : 'observed';
    await sessionsService.setTargetStatus(uid, sessionId, target.objectId, next);
    setTargets((t) => t.map((x) => (x.objectId === target.objectId ? { ...x, status: next } : x)));
    if (next === 'observed') await logObservation({ id: target.objectId, name: target.name, type: target.type, image: target.image }, { sessionId });
    return next;
  }, [uid, sessionId, logObservation]);

  return { targets: orderTargets(targets), loading, error, reload: load, remove, markObserved };
}

/** Add an object to one of the user's sessions (used from the object page). */
export function useAddToSession() {
  const { user } = useAuth();
  const [pending, setPending] = useState(false);
  const add = useCallback(async (sessionId, object) => {
    setPending(true);
    try { return await sessionsService.addObject(user.uid, sessionId, object); } finally { setPending(false); }
  }, [user]);
  return { add, pending };
}
