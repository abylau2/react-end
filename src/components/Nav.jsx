import { useLayoutEffect, useRef, useState } from 'react';
import NowClock from './NowClock.jsx';
import Wordmark from './Wordmark.jsx';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';
import { toggleNightVision, useNightVision } from '../features/fx/nightVision.js';
import './Nav.css';

const LINKS = [
  { to: '/', label: 'Tonight', end: true },
  { to: '/catalog', label: 'Catalogue' },
  { to: '/sessions', label: 'Sessions' },
  { to: '/dashboard', label: 'Logbook' },
  { to: '/about', label: 'About' }
];

export default function Nav({ overlay = false }) {
  const { user, isReady } = useAuth();
  const online = useOnlineStatus();
  const [open, setOpen] = useState(false);
  const night = useNightVision();
  const { pathname } = useLocation();
  const linksRef = useRef(null);
  // a single underline that glides to the active tab
  useLayoutEffect(() => {
    const el = linksRef.current;
    if (!el) return;
    const place = () => {
      const a = el.querySelector('a.active');
      el.style.setProperty('--ind-x', a ? `${a.offsetLeft}px` : '0px');
      el.style.setProperty('--ind-w', a ? `${a.offsetWidth}px` : '0px');
      el.classList.toggle('has-ind', !!a);
    };
    place();
    document.fonts?.ready.then(place);
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [pathname]);
  const initials = (user?.displayName || user?.email || '?').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <header className={`nav ${overlay ? 'nav--overlay' : ''}`}>
      <div className="nav__inner">
        <Link to="/" className="nav__brand" aria-label="Zenith, home">
          <Wordmark />
        </Link>
        <button type="button" className="nav__toggle icon-btn" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen((o) => !o)}>
          <span className="sr-only">Menu</span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">{open ? <path d="M5 5l14 14M19 5L5 19" /> : <path d="M3 7h18M3 12h18M3 17h18" />}</svg>
        </button>
        <nav ref={linksRef} id="main-nav" aria-label="Main" className={`nav__links ${open ? 'is-open' : ''}`} onClick={() => setOpen(false)}>
          {LINKS.map((l) => <NavLink key={l.to} to={l.to} end={l.end}>{l.label}</NavLink>)}
        </nav>
        <NowClock />
        <button type="button" className="nv-toggle" aria-pressed={night} aria-label="Night vision" onClick={toggleNightVision} title="Red light keeps your eyes dark-adapted at the telescope. Shortcut: N">
          <span className="nv-toggle__dot" aria-hidden="true" />
          <svg className="nv-toggle__eye" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="3" fill="#ff3b1f" stroke="none" /></svg>
          <span className="nav__status-text">Night vision</span>
        </button>
        <div className="nav__status" role="status" title={online ? 'Online' : 'Offline: showing saved data'}>
          <span className={`nav__dot ${online ? 'is-on' : 'is-off'}`} aria-hidden="true" />
          <span className="nav__status-text">{online ? 'Online' : 'Offline'}</span>
        </div>
        {!isReady ? (
          <span className="nav__avatar skeleton" aria-hidden="true" />
        ) : user ? (
          <Link to="/profile" className="nav__user" aria-current={pathname === '/profile' ? 'page' : undefined} aria-label={`Your profile, signed in as ${user.email}`}>
            <span className="nav__avatar">{initials}</span>
            <span className="nav__name">{user.displayName?.split(' ')[0]}</span>
          </Link>
        ) : (
          <Link to="/login" state={{ from: pathname }} className="btn btn--small">Log in</Link>
        )}
      </div>
    </header>
  );
}
