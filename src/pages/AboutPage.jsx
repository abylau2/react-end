import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

const STEPS = [
  ['Your place on Earth', 'Zenith starts from your latitude and longitude. For Almaty that is 43.24° north, 76.89° east.'],
  ['What is overhead right now', 'From the time it works out sidereal time, which says which slice of the sky is crossing the meridian.'],
  ['Height, hour by hour', 'For each object it computes the altitude through the night, the time it peaks, and when it clears 30°.'],
  ['Order and warnings', 'Your session is sorted by peak time. Objects that stay low, or sit in moonlight, are flagged.']
];

export default function AboutPage() {
  useDocumentTitle('About');
  return (
    <div className="container page">
      <h1 className="page-title" style={{ maxWidth: '12em' }}>Made for clear nights over Almaty</h1>
      <p className="lede">Zenith tells you which of the 110 Messier objects you can see tonight, when each one is at its best, and keeps a log of everything you find.</p>
      <section style={{ marginTop: 96, maxWidth: 720 }}>
        <h2 className="section-title" style={{ marginBottom: 24 }}>How tonight is worked out</h2>
        <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {STEPS.map(([h, p], i) => (
            <li key={h} style={{ display: 'flex', gap: 24, padding: '22px 0', borderTop: '1px solid var(--line)' }}>
              <span style={{ font: '300 34px/1 var(--display)', color: 'var(--accent)', minWidth: 28 }}>{i + 1}</span>
              <span><span style={{ display: 'block', font: '500 21px/1.2 var(--display)' }}>{h}</span><span className="muted" style={{ display: 'block', marginTop: 6 }}>{p}</span></span>
            </li>
          ))}
        </ol>
      </section>
      <section style={{ marginTop: 96, maxWidth: 720 }}>
        <h2 className="section-title" style={{ marginBottom: 20 }}>Credits</h2>
        <dl style={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: '12px 32px', margin: 0 }}>
          <dt className="muted">Object images</dt><dd style={{ margin: 0 }}>Stellarium nebula textures; each photographer is credited on the object's page</dd>
          <dt className="muted">Positions</dt><dd style={{ margin: 0 }}>Stellarium deep-sky catalog</dd>
          <dt className="muted">Built with</dt><dd style={{ margin: 0 }}>React, React Router, Firebase, Vercel functions and a service worker</dd>
        </dl>
      </section>
      <div style={{ marginTop: 72, display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
        <Link className="btn btn--primary" to="/">See tonight's sky</Link>
        <Link className="link" to="/signup">Create an account</Link>
      </div>
    </div>
  );
}
