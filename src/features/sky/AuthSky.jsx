import { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { AuthSkyEngine } from './authSkyEngine.js';

const AuthSkyContext = createContext({ jump: () => {} });
export const useAuthSky = () => useContext(AuthSkyContext);

/** Full-screen sky with "Look up." drawn in stars; pages call jump() after a successful sign-in. */
export default function AuthSky({ children }) {
  const canvasRef = useRef(null);
  const holdRef = useRef(null);
  const engineRef = useRef(null);

  useEffect(() => {
    const engine = new AuthSkyEngine();
    engine.mount(canvasRef.current);
    engine.setHold(holdRef.current);
    engineRef.current = engine;
    return () => engine.destroy();
  }, []);

  const value = useMemo(() => ({ jump: () => engineRef.current?.jump() }), []);
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    engineRef.current?.setPointer((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  };

  return (
    <AuthSkyContext.Provider value={value}>
      <div className="auth" onPointerMove={move}>
        <canvas ref={canvasRef} className="auth__sky" aria-hidden="true" />
        <div className="auth__orb" aria-hidden="true" />
        <div className="auth__orb auth__orb--2" aria-hidden="true" />
        <div className="auth__grid">
          <div className="auth__side">
            <Link to="/" className="nav__brand">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4" /></svg>
              Zenith
            </Link>
            <div>
              <div ref={holdRef} className="auth__hold" aria-hidden="true" />
              <p className="auth__sub">Your logbook is where you left it.</p>
              <p className="sr-only">Look up. Your logbook is where you left it.</p>
            </div>
          </div>
          <div className="auth__main">{children}</div>
        </div>
      </div>
    </AuthSkyContext.Provider>
  );
}
