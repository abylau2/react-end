import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import HeroSky from '../features/sky/HeroSky.jsx';
import NightScrubber from '../features/sky/NightScrubber.jsx';
import WarpIntro from '../features/fx/WarpIntro.jsx';
import ConstellationTrail from '../features/fx/ConstellationTrail.jsx';
import FxStage from '../features/sky/FxStage.jsx';
import TonightChart from '../components/TonightChart.jsx';
import Eyepiece from '../components/Eyepiece.jsx';
import { useNight } from '../hooks/useNight.js';
import { useFetch } from '../hooks/useFetch.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { listObjects } from '../services/objectsApi.js';
import { SITE } from '../services/config.js';
import { objectNight, altitude, lst } from '../../shared/astro.js';
import { fmtTime } from '../utils/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import './HomePage.css';

const STARS = [
  { name: 'Betelgeuse', sub: 'Alpha Orionis, red supergiant', facts: [['Distance', 'about 550 light-years'], ['Brightness', 'magnitude 0.0 to 1.6']], light: 'The light you see tonight left it in the 15th century.' },
  { name: 'Rigel', sub: 'Beta Orionis, blue supergiant', facts: [['Distance', 'about 860 light-years'], ['Brightness', 'magnitude 0.13']], light: 'The light you see tonight left it in the 12th century.' }
];
const BETELGEUSE = { ra: 5.919, dec: 7.407 };

function orionHeadline(night) {
  if (!night.sunset || !night.sunrise) return "Tonight's sky over Almaty";
  for (let t = night.sunset.getTime(); t < night.sunrise.getTime(); t += 5 * 60000) {
    const alt = altitude(BETELGEUSE.ra, BETELGEUSE.dec, new Date(t), SITE.lat, SITE.lon);
    if (alt >= 12) return t === night.sunset.getTime() ? 'Orion is already over the Alatau ridge' : `Orion clears the Alatau ridge at ${fmtTime(t)}`;
  }
  return "Tonight's sky over Almaty";
}

// Where Betelgeuse sits in the hero artwork corresponds to Orion at its highest (about 54° up, due south).
const PEAK_ALT = 90 - SITE.lat + BETELGEUSE.dec;
const RIDGE_Y = 0.92, ART_Y = 0.26;

/** Hour angle (h) and altitude (°) of Betelgeuse at a moment. */
function orionAt(t) {
  const d = new Date(t);
  const ha = ((((lst(d, SITE.lon) - BETELGEUSE.ra) % 24) + 36) % 24) - 12;
  return { ha, alt: altitude(BETELGEUSE.ra, BETELGEUSE.dec, d, SITE.lat, SITE.lon) };
}

/** The moment of the night when Orion is highest; the hero artwork shows that moment. */
function orionPeak(night) {
  let best = night.sunset.getTime(), hi = -90;
  for (let t = night.sunset.getTime(); t <= night.sunrise.getTime(); t += 5 * 60000) {
    const a = orionAt(t).alt;
    if (a > hi) { hi = a; best = t; }
  }
  return best;
}

function scrubHeadline(t, peak) {
  const { alt } = orionAt(t), time = fmtTime(t);
  if (alt < 2) return t < peak ? `At ${time} Orion is still below the ridge` : `At ${time} Orion has set behind the ridge`;
  if (alt < 14) return t < peak ? `At ${time} Orion is just clearing the ridge` : `At ${time} Orion is sinking toward the ridge`;
  return `At ${time} Orion stands ${Math.round(alt)}° over Almaty`;
}

export default function HomePage() {
  useDocumentTitle('Tonight');
  const night = useNight();
  const { user } = useAuth();
  const [sel, setSel] = useState(null);
  const [selKey, setSelKey] = useState(0);
  const query = { visible: true, night: night.date, lat: SITE.lat, lon: SITE.lon, tz: SITE.tzOffsetMin, sort: 'magnitude', limit: 24 };
  const { data, error } = useFetch((signal) => listObjects(query, { signal }), [night.date]);

  const chart = useMemo(() => {
    if (!data) return [];
    const withImg = data.data.filter((o) => o.image && o.size && o.size[0] >= 8);
    const picked = [];
    for (const o of withImg) {
      const v = objectNight(o, night, SITE, 30);
      if (night.darkStart && v.peakTime < night.darkStart - 30 * 60000) continue; // skip objects at their best before it is dark
      if (picked.every((p) => Math.abs(p.night.peakTime - v.peakTime) > 75 * 60000)) picked.push({ object: o, night: v });
      if (picked.length === 5) break;
    }
    return picked.sort((a, b) => a.night.peakTime - b.night.peakTime);
  }, [data, night]);

  const peak = useMemo(() => (night.sunset && night.sunrise ? orionPeak(night) : null), [night]);
  const [scrub, setScrub] = useState(null);
  const shownTime = scrub ?? peak;
  const offset = useMemo(() => {
    if (shownTime === null) return { x: 0, y: 0 };
    const { ha, alt } = orionAt(shownTime), p = orionAt(peak);
    const y = RIDGE_Y - (Math.max(alt, -12) / PEAK_ALT) * (RIDGE_Y - ART_Y);
    return { x: (ha - p.ha) * 0.075, y: y - (RIDGE_Y - (p.alt / PEAK_ALT) * (RIDGE_Y - ART_Y)) };
  }, [shownTime, peak]);
  const baseHeadline = useMemo(() => orionHeadline(night), [night]);
  const headline = scrub !== null ? scrubHeadline(scrub, peak) : baseHeadline;
  const restRef = useRef(null);
  const star = sel !== null ? STARS[sel] : null;
  const total = data?.meta.total;
  const span = night.sunrise && night.sunset ? night.sunrise - night.sunset : 1;
  const moonLeft = night.moonRise ? ((night.moonRise - night.sunset) / span) * 100 : null;

  return (
    <>
      <WarpIntro />
      <section className="hero">
        <HeroSky label="Night sky over Almaty with the constellation Orion. Click the ringed stars Betelgeuse or Rigel to read about them." offset={offset} onSelect={(i) => { setSel(i); setSelKey((k) => k + 1); }} />
        <div className="hero__shade" aria-hidden="true" />
        <svg className="hero__ridge" viewBox="0 0 1440 170" preserveAspectRatio="none" aria-hidden="true"><path d="M0 170V118l52-22 40 14 58-40 36 20 44-34 52 30 64-52 42 26 70-46 46 30 60-18 52 34 80-60 38 24 58-36 64 38 50-20 62 42 70-48 44 30 60-26 54 36 76-54 40 22 72-38 60 34 64-12 44 24V170z" fill="#060913" /></svg>
        <div className="container hero__content">
          <div className="hero__row">
            <div className="hero__text">
              <h1 className="hero__title">{headline}</h1>
              <p className="hero__lede">
                {total !== undefined ? `${total} Messier objects climb above 30° tonight.` : 'Working out tonight\'s sky.'} Choose what to point your telescope at and plan the session before the Moon gets in the way.
              </p>
              <div className="hero__ctas">
                <Link className="btn btn--primary" to={user ? '/sessions/new' : '/signup'}>Plan tonight's session</Link>
                <Link className="btn" to="/catalog?visible=1&sort=magnitude">Browse what's up</Link>
              </div>
            </div>
            <div className="hero__aside">
              {star ? (
                <div className="star-card" key={selKey}>
                  <div className="star-card__head">
                    <div><div className="star-card__name">{star.name}</div><div className="star-card__sub">{star.sub}</div></div>
                    <button type="button" className="icon-btn" aria-label="Close star details" onClick={() => setSel(null)}>×</button>
                  </div>
                  <dl className="star-card__facts">{star.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="num">{v}</dd></div>)}</dl>
                  <p className="star-card__light">{star.light}</p>
                </div>
              ) : (
                <p className="hero__hint">Click one of the ringed stars, or anywhere on the sky.</p>
              )}
            </div>
          </div>
          {peak !== null && <NightScrubber night={night} value={shownTime} onChange={setScrub} onReset={() => setScrub(null)} changed={scrub !== null} />}
          <dl className="hero__readouts">
            <div><dt>Dark sky</dt><dd className="num">{fmtTime(night.darkStart)} to {fmtTime(night.darkEnd)}</dd></div>
            <div><dt>Moon</dt><dd className="num">{Math.round(night.moonIllumination * 100)}%{night.moonRise ? `, rises ${fmtTime(night.moonRise)}` : night.moonSet ? `, sets ${fmtTime(night.moonSet)}` : ''}</dd></div>
            <div><dt>Above 30°</dt><dd className="num">{total ?? '…'} objects</dd></div>
          </dl>
        </div>
      </section>

      <div className="home-rest" ref={restRef}>
      <ConstellationTrail rootRef={restRef} />
      <section className="container home-section">
        <div className="home-section__head">
          <div>
            <h2 className="section-title">Tonight, hour by hour</h2>
            <p className="lede">Each object sits at its highest point. Across is the clock, up is the height above the horizon, and the faint arc is its path through the night.</p>
          </div>
          <Link className="link" to="/catalog?visible=1">See all {total ?? ''} in the catalog</Link>
        </div>
        {error ? <p className="notice notice--error">The sky chart needs the catalog, which didn't load. {error.message}</p>
          : chart.length ? <TonightChart items={chart} night={night} />
          : <div className="skeleton" style={{ aspectRatio: '1200 / 520' }} aria-label="Loading tonight's chart" role="status" />}
      </section>

      <FxStage />

      <section className="container home-plan">
        <div className="home-plan__text">
          <h2 className="section-title">One list for the whole night</h2>
          <p className="lede">Pick what you want to see and Zenith puts it in order of when each object is highest over Almaty. The bars show when it clears 30°, and the pale strip is moonlight.</p>
          <Link className="btn" to={user ? '/sessions' : '/signup'}>{user ? 'Open your sessions' : 'Create a free account'}</Link>
        </div>
        <div className="plan-preview">
          <div className="plan-preview__head"><span className="plan-preview__title">Tonight, {SITE.name}</span><span className="muted num">dark from {fmtTime(night.darkStart)}</span></div>
          <ol className="plan-preview__list">
            {chart.slice(0, 4).map(({ object, night: v }, i) => {
              const l = v.aboveFrom ? ((v.aboveFrom - night.sunset) / span) * 100 : 0;
              const w = v.aboveFrom ? ((v.aboveTo - v.aboveFrom) / span) * 100 : 0;
              return (
                <li key={object.id}>
                  <Eyepiece object={object} size={44} small />
                  <span className="plan-preview__name"><span>{object.name || object.id}</span><span className="muted num">Highest {fmtTime(v.peakTime)}</span></span>
                  <span className="plan-preview__bar">
                    {moonLeft !== null && <span className="plan-preview__moon" style={{ left: `${moonLeft}%` }} />}
                    <span className="plan-preview__fill" style={{ left: `${l}%`, width: `${Math.max(w, 1)}%`, animationDelay: `${0.2 + i * 0.15}s` }} />
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
      </div>
    </>
  );
}
