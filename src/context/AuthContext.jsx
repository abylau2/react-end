import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService, authMode } from '../services/auth/authService.js';

const AuthContext = createContext(null);

/** Global, reactive authentication state shared by every page. */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready

  useEffect(() => authService.onChange((u) => { setUser(u); setStatus('ready'); }), []);

  const signIn = useCallback((creds) => authService.signIn(creds), []);
  const signUp = useCallback((data) => authService.signUp(data), []);
  const signOut = useCallback(() => authService.signOut(), []);
  const updateName = useCallback(async (name) => {
    await authService.updateName(name);
    setUser((u) => (u ? { ...u, displayName: name.trim() } : u));
  }, []);

  const value = useMemo(() => ({ user, status, isReady: status === 'ready', mode: authMode, signIn, signUp, signOut, updateName }), [user, status, signIn, signUp, signOut, updateName]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
