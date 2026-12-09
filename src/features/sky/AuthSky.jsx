import { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import Wordmark from '../../components/Wordmark.jsx';
import { Link } from 'react-router-dom';
import { AuthSkyEngine } from './authSkyEngine.js';
import { nightInfo, tonightDate } from '../../../shared/astro.js';
import { fmtTime } from '../../utils/format.js';
import { toggleNightVision, useNightVision } from '../fx/nightVision.js';

const night0 = nightInfo(tonightDate());
const AuthSkyContext = createContext({ jump: () => {} });
export const useAuthSky = () => useContext(AuthSkyContext);

/** Full-screen sky with a working planisphere beside the form; pages call jump() after a successful sign-in. */
export default function AuthSky({ children }) {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const night = useNightVision();

  useEffect(() => {
    const engine = new AuthSkyEngine();
    engine.mount(canvasRef.current);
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
        <div className="auth__grid">
          <header className="auth__top">
            <Link to="/" className="nav__brand" aria-label="Zenith, home">
          <Wordmark />
        </Link>
            <span className="auth__tools">
              <span className="auth__coords">Almaty, 43.24° N 76.89° E</span>
              <button type="button" className="nv-toggle" aria-pressed={night} onClick={toggleNightVision} title="Shortcut: N"><span className="nv-toggle__dot" aria-hidden="true" />Night vision</button>
            </span>
          </header>
          <div className="auth__side">
            <div className="auth-pitch">
              <h2 className="auth-pitch__title">Plan the night. Log what you find.</h2>
              <ul className="auth-pitch__list">
                <li>See which Messier objects are up, hour by hour</li>
                <li>Build a session and tick objects off as you go</li>
                <li>Install it once; it works with no signal</li>
              </ul>
              <p className="auth-pitch__now">Tonight in Almaty, dark from <b>{fmtTime(night0.darkStart)}</b> to <b>{fmtTime(night0.darkEnd)}</b></p>
            </div>
          </div>
          <div className="auth__main">{children}</div>
        </div>
      </div>
    </AuthSkyContext.Provider>
  );
}
