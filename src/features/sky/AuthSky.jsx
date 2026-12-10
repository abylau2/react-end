import { createContext, useContext, useMemo, useState } from 'react';
import Wordmark from '../../components/Wordmark.jsx';
import { Link } from 'react-router-dom';
import { nightInfo, tonightDate } from '../../../shared/astro.js';
import { fmtTime } from '../../utils/format.js';
import { toggleNightVision, useNightVision } from '../fx/nightVision.js';

const night0 = nightInfo(tonightDate());
const AuthSkyContext = createContext({ jump: () => {} });
export const useAuthSky = () => useContext(AuthSkyContext);

/**
 * Sign-in screen: tonight's engraved plate with its live photographs on one side, the form on the other.
 * Pages call jump() after a successful sign-in; the plate answers with a shooting star.
 */
export default function AuthSky({ children }) {
  const night = useNightVision();
  const [burst, setBurst] = useState(0);
  const value = useMemo(() => ({ jump: () => setBurst((b) => b + 1) }), []);

  return (
    <AuthSkyContext.Provider value={value}>
      <div className="auth">
        <div className="auth__sky" aria-hidden="true">
          <img className="auth__plate" src="/atlas/plate-tonight.svg" alt="" />
          <img className="auth__gx auth__gx--a" src="/objects/m31.jpg" alt="" />
          <img className="auth__gx auth__gx--b" src="/objects/m51.jpg" alt="" />
          <span className="auth__mt" /><span className="auth__mt auth__mt--2" />
          {burst > 0 && <span key={burst} className="auth__mt auth__mt--burst" />}
          <div className="auth__plate-card">
            <div><span className="sc">Tonight's plate</span><span>Dark from {fmtTime(night0.darkStart)} to {fmtTime(night0.darkEnd)} over Almaty.</span></div>
          </div>
        </div>
        <div className="auth__side">
          <header className="auth__top">
            <Link to="/" className="nav__brand" aria-label="Zenith, home"><Wordmark /></Link>
            <button type="button" className="nv-toggle" aria-pressed={night} onClick={toggleNightVision} title="Shortcut: N"><span className="nv-toggle__dot" aria-hidden="true" />Night vision</button>
          </header>
          <div className="auth__main">{children}</div>
        </div>
      </div>
    </AuthSkyContext.Provider>
  );
}
