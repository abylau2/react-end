import { Link } from 'react-router-dom';
import NightDial from '../components/NightDial.jsx';
import Reveal from '../components/Reveal.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import './AboutPage.css';

const STEPS = [
  ['Your place on Earth', 'Zenith starts from your latitude and longitude. For Almaty that is 43.24° north, 76.89° east.'],
  ['What is overhead right now', 'From the time it works out sidereal time, which says which slice of the sky is crossing the meridian.'],
  ['Height, hour by hour', 'For each object it computes the altitude through the night, the time it peaks, and when it clears 30°.'],
  ['Order and warnings', 'Your session is sorted by peak time. Objects that stay low, or sit in moonlight, are flagged.']
];

const Arc = () => (
  <svg viewBox="0 0 300 200" className="about-fig" aria-hidden="true">
    <circle cx="150" cy="100" r="86" className="about-fig__ring" />
    <path className="about-fig__draw" pathLength="1" d="M30 160 C90 20 210 20 270 160" />
    <line className="about-fig__now" x1="150" y1="10" x2="150" y2="190" />
  </svg>
);
const Kinds = () => (
  <svg viewBox="0 0 300 200" className="about-fig" aria-hidden="true">
    <g className="about-fig__line"><ellipse cx="150" cy="100" rx="70" ry="28" transform="rotate(-20 150 100)" /><circle cx="70" cy="60" r="18" /><rect x="200" y="120" width="34" height="34" /></g>
    <g className="about-fig__dot"><circle cx="70" cy="60" r="3" /><circle cx="217" cy="137" r="3" /></g>
  </svg>
);
const Offline = () => (
  <svg viewBox="0 0 300 200" className="about-fig" aria-hidden="true">
    <rect x="60" y="40" width="180" height="120" rx="10" className="about-fig__ring" />
    <path className="about-fig__draw" pathLength="1" d="M80 130 L120 90 L150 115 L200 70" />
  </svg>
);

const FEATURES = [
  [Arc, 'Tonight, not in general', 'Altitude and rising times are computed for your location and the current minute, so the list is what you can actually point a telescope at.'],
  [Kinds, 'One symbol per kind', 'Galaxies, clusters and nebulae use the symbols of printed star atlases. Tick an object and its symbol fills in.'],
  [Offline, 'Works with no signal', 'Install it once and the catalog, charts and your log open offline, which is where most observing happens.']
];

export default function AboutPage() {
  useDocumentTitle('About');
  return (
    <div className="container page about">
      <h1 className="page-title about__title">A sky chart that knows what time it is where you stand</h1>
      <p className="lede">Zenith tells you which of the 110 Messier objects you can see tonight, when each one is at its best, and keeps a log of everything you find.</p>
      <div className="about__features">
        {FEATURES.map(([Fig, h, p], i) => (
          <Reveal key={h} className={`about-feat ${i % 2 ? 'is-flip' : ''}`}>
            <Fig />
            <div><h2 className="section-title">{h}</h2><p className="muted">{p}</p></div>
          </Reveal>
        ))}
      </div>
      <section className="about__dial">
        <h2 className="section-title">Try it: one object, one night</h2>
        <p className="muted">Drag the time. When the line crosses 30°, the object is high enough to be worth a telescope.</p>
        <NightDial />
      </section>
      <section className="about__steps">
        <h2 className="section-title">How tonight is worked out</h2>
        <ol>
          {STEPS.map(([h, p], i) => (
            <Reveal as="li" key={h} style={{ '--i': i }}>
              <span className="about__n">{i + 1}</span>
              <span><b>{h}</b><span className="muted">{p}</span></span>
            </Reveal>
          ))}
        </ol>
      </section>
      <section className="about__credits">
        <h2 className="section-title">Credits</h2>
        <dl>
          <dt className="muted">Object images</dt><dd>Stellarium nebula textures; each photographer is credited on the object's page</dd>
          <dt className="muted">Positions</dt><dd>Stellarium deep-sky catalog</dd>
          <dt className="muted">Built with</dt><dd>React, React Router, Firebase, Vercel functions and a service worker</dd>
        </dl>
      </section>
      <div className="about__cta">
        <Link className="btn btn--primary" to="/">See tonight's sky</Link>
        <Link className="link" to="/signup">Create an account</Link>
      </div>
    </div>
  );
}
