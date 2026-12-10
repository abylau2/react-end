import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import centaurus from '../features/atlas/centaurus.svg?raw';
import './AboutPage.css';

const HISTORY = [
  ['1758', 'm1', 'Charles Messier, hunting a comet, finds a fuzzy patch in Taurus that never moves. It becomes M 1.'],
  ['1774', 'm42', 'He publishes his first list of 45 objects, so other comet hunters stop mistaking them for comets.'],
  ['1781', 'm57', 'The final list of 103 objects appears in the Connaissance des Temps.'],
  ['1921 to 1966', 'm104', 'Later astronomers add M 104 to M 110 from his notes and those of his colleague Méchain.']
];

export default function AboutPage() {
  useDocumentTitle('About');
  return (
    <div className="about">
      <section className="container about-hero">
        <img className="about-hero__gx" src="/objects/m31.jpg" alt="" aria-hidden="true" />
        <span className="about-hero__mt" aria-hidden="true" /><span className="about-hero__mt about-hero__mt--2" aria-hidden="true" />
        <div className="about-hero__text">
          <p className="eyebrow">Preface to the atlas</p>
          <h1 className="about-hero__title"><em>A sky</em> chart that knows what time it is where you stand</h1>
          <p className="lede">Zenith tells you which of the 110 Messier objects you can see tonight, when each one is at its best, and keeps a log of everything you find. It is laid out like the atlas Messier would have wanted on a cold night: a plate for every object, and the hour written beside it.</p>
        </div>
      </section>

      <section className="container about-history">
        <h2 className="section-title">How the list came to be</h2>
        <ol>
          {HISTORY.map(([year, img, text]) => (
            <li key={year}>
              <span className="about-history__head"><img src={`/objects/${img}.jpg`} alt="" loading="lazy" /><span className="about-history__year">{year}</span></span>
              <span>{text}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="container about-maker">
        <div className="about-maker__plate"><div dangerouslySetInnerHTML={{ __html: centaurus }} /></div>
        <div className="about-maker__text">
          <p className="eyebrow about-maker__sig"><svg width="16" height="16" viewBox="-8 -8 16 16" aria-hidden="true"><path d="M0-8L1.2-1.2 8 0 1.2 1.2 0 8-1.2 1.2-8 0-1.2-1.2Z" fill="currentColor" /></svg>Made by Centaurus</p>
          <h2 className="about-maker__title">Signed with a constellation Almaty never fully sees</h2>
          <p>Zenith is made by Abylai, who signs as Centaurus. Its brightest star, Alpha Centauri, is the nearest star system to the Sun, 4.37 light-years away. The light you would see from it tonight set out in 2022.</p>
          <p>From Almaty it never rises. Everything below the red line on the plate stays under the horizon all year, and Omega Centauri, the richest star cluster in the sky, misses it by less than a degree. Only the centaur's head clears the ridge: Menkent climbs about 10° on spring nights.</p>
          <p className="about-maker__close">So the maker's stars are the one plate this atlas can't show you tonight.</p>
        </div>
      </section>

      <section className="container about-colophon">
        <div>
          <h2 className="sc">Colophon</h2>
          <p>Headings are set in IM Fell, the types John Fell gathered for Oxford in the 1670s, revived for screens by Igino Marini; the text in EB Garamond. Charts are drawn from real star positions for the night they show. Engraved and signed by Centaurus, Almaty, 2026.</p>
        </div>
        <div>
          <h2 className="sc">Credits</h2>
          <dl>
            <dt>Object photographs</dt><dd>Stellarium nebula textures; each photographer is credited on the object's page</dd>
            <dt>Positions</dt><dd>Stellarium deep-sky catalogue, J2000</dd>
            <dt>Built with</dt><dd>React, React Router, Firebase, Vercel functions and a service worker</dd>
          </dl>
        </div>
      </section>
      <div className="container about-cta">
        <Link className="btn btn--primary" to="/">See tonight's sky</Link>
        <Link className="link" to="/signup">Create an account</Link>
      </div>
    </div>
  );
}
