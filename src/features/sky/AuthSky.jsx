import { createContext, useContext, useMemo, useState } from 'react';
import Wordmark from '../../components/Wordmark.jsx';
import { Link } from 'react-router-dom';
import { nightInfo, tonightDate } from '../../../shared/astro.js';
import { fmtTime } from '../../utils/format.js';
import { toggleNightVision, useNightVision } from '../fx/nightVision.js';

const night0 = nightInfo(tonightDate());
// more of the deep sky floating over the plate: real photographs, placed clear of the form
const EXTRA = [
  { src: '/objects/m45.jpg', l: '38%', t: '3%', w: '15%' },
  { src: '/objects/m42.jpg', l: '56%', t: '52%', w: '14%', d: '-3s' },
  { src: '/objects/m8.jpg', l: '72%', t: '66%', w: '17%', d: '-6s' },
  { src: '/objects/m27.jpg', l: '3%', t: '46%', w: '11%', d: '-2s' },
  { src: '/objects/m13.jpg', l: '80%', t: '36%', w: '12%', d: '-8s' },
  { src: '/objects/m57.jpg', l: '27%', t: '30%', w: '6%', d: '-4s' },
  { src: '/objects/m33.jpg', l: '16%', t: '74%', w: '13%', spin: true },
  { src: '/objects/m1.jpg', l: '62%', t: '20%', w: '7%', d: '-5s' },
  { src: '/objects/m104.jpg', l: '42%', t: '84%', w: '12%', d: '-7s' }
];
const TWINKLE = [['22%', '12%'], ['48%', '40%'], ['66%', '9%'], ['34%', '62%'], ['88%', '22%'], ['9%', '33%'], ['54%', '82%']];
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
          {EXTRA.map((o) => <img key={o.src} className={`auth__obj ${o.spin ? 'is-spin' : 'is-drift'}`} src={o.src} alt="" style={{ left: o.l, top: o.t, width: o.w, animationDelay: o.d }} />)}
          {TWINKLE.map(([l, t], i) => <span key={i} className="auth__tw" style={{ left: l, top: t, animationDelay: `${-i * 0.6}s` }} />)}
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
