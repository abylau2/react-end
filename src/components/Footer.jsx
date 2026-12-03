import { Link } from 'react-router-dom';
import { SITE } from '../services/config.js';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <p>Zenith, a Messier observing planner. Observing site: {SITE.name}, {SITE.lat.toFixed(2)}° N {SITE.lon.toFixed(2)}° E.</p>
        <p><Link className="link" to="/about">About and image credits</Link></p>
      </div>
    </footer>
  );
}
