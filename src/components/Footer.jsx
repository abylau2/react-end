import { Link } from 'react-router-dom';
import { SITE, isFirebaseConfigured } from '../services/config.js';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <p>Zenith, a Messier observing planner. Observing site: {SITE.name}, {SITE.lat.toFixed(2)}° N {SITE.lon.toFixed(2)}° E.</p>
        {!isFirebaseConfigured && <p className="footer__demo">Demo mode: accounts and sessions are kept in this browser only.</p>}
        <p><Link className="link" to="/about">About and image credits</Link></p>
      </div>
    </footer>
  );
}
