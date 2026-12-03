import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import { favoritesService } from '../services/favoritesService.js';
import { observationsService } from '../services/observationsService.js';

const UserDataContext = createContext(null);

/**
 * Personal data shared across pages: favorites and the observing log.
 * Guests keep favorites on this device; when they sign in those move into the account.
 */
export function UserDataProvider({ children }) {
  const { user, isReady } = useAuth();
  const uid = user?.uid || null;
  const [favorites, setFavorites] = useState([]);
  const [observations, setObservations] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isReady) return;
    let cancelled = false;
    setStatus('loading');
    setError(null);
    (async () => {
      try {
        if (uid) await favoritesService.mergeGuestInto(uid);
        const [favs, obs] = await Promise.all([favoritesService.list(uid), uid ? observationsService.list(uid) : []]);
        if (!cancelled) { setFavorites(favs); setObservations(obs); setStatus('ready'); }
      } catch (err) {
        if (!cancelled) { setError(err); setStatus('error'); }
      }
    })();
    return () => { cancelled = true; };
  }, [uid, isReady]);

  const favoriteIds = useMemo(() => new Set(favorites.map((f) => f.objectId)), [favorites]);
  const observedIds = useMemo(() => new Set(observations.map((o) => o.objectId)), [observations]);

  const toggleFavorite = useCallback(async (object) => {
    const isFav = favoriteIds.has(object.id);
    const prev = favorites;
    // Optimistic update, rolled back if saving fails.
    setFavorites(isFav ? prev.filter((f) => f.objectId !== object.id) : [...prev, favoritesService.toRecord(object)]);
    try {
      if (isFav) await favoritesService.remove(uid, object.id);
      else await favoritesService.add(uid, object);
      return !isFav;
    } catch (err) {
      setFavorites(prev);
      throw err;
    }
  }, [uid, favorites, favoriteIds]);

  const logObservation = useCallback(async (object, extra) => {
    const rec = await observationsService.log(uid, object, extra);
    setObservations((list) => [...list.filter((o) => o.objectId !== rec.objectId), rec]);
    return rec;
  }, [uid]);

  const updateObservation = useCallback(async (objectId, patch) => {
    await observationsService.update(uid, objectId, patch);
    setObservations((list) => list.map((o) => (o.objectId === objectId ? { ...o, ...patch } : o)));
  }, [uid]);

  const removeObservation = useCallback(async (objectId) => {
    await observationsService.remove(uid, objectId);
    setObservations((list) => list.filter((o) => o.objectId !== objectId));
  }, [uid]);

  const value = useMemo(() => ({
    status, error, favorites, observations, favoriteIds, observedIds,
    toggleFavorite, logObservation, updateObservation, removeObservation, isGuest: !uid
  }), [status, error, favorites, observations, favoriteIds, observedIds, toggleFavorite, logObservation, updateObservation, removeObservation, uid]);

  return <UserDataContext.Provider value={value}>{children}</UserDataContext.Provider>;
}

export function useUserData() {
  const ctx = useContext(UserDataContext);
  if (!ctx) throw new Error('useUserData must be used inside UserDataProvider');
  return ctx;
}
