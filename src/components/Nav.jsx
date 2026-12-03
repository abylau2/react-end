import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';
import './Nav.css';

const LINKS = [
  { to: '/', label: 'Tonight', end: true },
  { to: '/catalog', label: 'Catalog' },
  { to: '/sessions', label: 'Sessions' },
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/about', label: 'About' }
];

export default function Nav({ overlay = false }) {
  const { user, isReady } = useAuth();
  const online = useOnlineStatus();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const initials = (user?.displayName || user?.email || '?').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <header className={`nav ${overlay ? 'nav--overlay' : ''}`}>
      <div className="nav__inner">
        <Link to="/" className="nav__brand" aria-label="Zenith, home">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4" /></svg>
          Zenith
        </Link>
        <button type="button" className="nav__toggle icon-btn" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen((o) => !o)}>
          <span className="sr-only">Menu</span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">{open ? <path d="M5 5l14 14M19 5L5 19" /> : <path d="M3 7h18M3 12h18M3 17h18" />}</svg>
        </button>
        <nav id="main-nav" aria-label="Main" className={`nav__links ${open ? 'is-open' : ''}`} onClick={() => setOpen(false)}>
          {LINKS.map((l) => <NavLink key={l.to} to={l.to} end={l.end}>{l.label}</NavLink>)}
        </nav>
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
