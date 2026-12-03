import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { sessionsService } from '../services/sessionsService.js';

/** Load the signed-in user's sessions and expose CRUD actions that keep the list in sync. */
export function useSessions() {
  const { user } = useAuth();
  const uid = user?.uid;
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!uid) return;
    setLoading(true);
    setError(null);
    try { setSessions(await sessionsService.list(uid)); } catch (e) { setError(e); } finally { setLoading(false); }
  }, [uid]);

  useEffect(() => { load(); }, [load]);

  const create = useCallback(async (data) => {
    const s = await sessionsService.create(uid, data);
    setSessions((list) => [s, ...list]);
    return s;
  }, [uid]);
  const update = useCallback(async (id, data) => {
    const s = await sessionsService.update(uid, id, data);
    setSessions((list) => list.map((x) => (x.id === id ? s : x)));
    return s;
  }, [uid]);
  const remove = useCallback(async (id) => {
    await sessionsService.remove(uid, id);
    setSessions((list) => list.filter((x) => x.id !== id));
  }, [uid]);
  const patchLocal = useCallback((s) => setSessions((list) => list.map((x) => (x.id === s.id ? s : x))), []);

  return { sessions, loading, error, reload: load, create, update, remove, patchLocal };
}
