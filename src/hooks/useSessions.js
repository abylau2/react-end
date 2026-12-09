import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { sessionsService } from '../services/sessionsService.js';

/** Load the signed-in user's sessions and expose CRUD actions that keep the list in sync. */
const cache = new Map(); // uid -> sessions from the last visit, so the list shows instantly while it refreshes

export function useSessions() {
  const { user } = useAuth();
  const uid = user?.uid;
  const [sessions, setSessions] = useState(() => cache.get(uid) || []);
  const [loading, setLoading] = useState(() => !cache.has(uid));
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!uid) return;
    if (!cache.has(uid)) setLoading(true);
    setError(null);
    try { const list = await sessionsService.list(uid); cache.set(uid, list); setSessions(list); } catch (e) { setError(e); } finally { setLoading(false); }
  }, [uid]);

  useEffect(() => { load(); }, [load]);

  const create = useCallback(async (data) => {
    const s = await sessionsService.create(uid, data);
    setSessions((list) => { const n = [s, ...list]; cache.set(uid, n); return n; });
    return s;
  }, [uid]);
  const update = useCallback(async (id, data) => {
    const s = await sessionsService.update(uid, id, data);
    setSessions((list) => { const n = list.map((x) => (x.id === id ? s : x)); cache.set(uid, n); return n; });
    return s;
  }, [uid]);
  const remove = useCallback(async (id) => {
    await sessionsService.remove(uid, id);
    setSessions((list) => { const n = list.filter((x) => x.id !== id); cache.set(uid, n); return n; });
  }, [uid]);
  const patchLocal = useCallback((s) => setSessions((list) => { const n = list.map((x) => (x.id === s.id ? s : x)); cache.set(uid, n); return n; }), [uid]);

  return { sessions, loading, error, reload: load, create, update, remove, patchLocal };
}
