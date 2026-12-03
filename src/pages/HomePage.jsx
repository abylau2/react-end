import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import HeroSky from '../features/sky/HeroSky.jsx';
import FxStage from '../features/sky/FxStage.jsx';
import TonightChart from '../components/TonightChart.jsx';
import Eyepiece from '../components/Eyepiece.jsx';
import { useNight } from '../hooks/useNight.js';
import { useFetch } from '../hooks/useFetch.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { listObjects } from '../services/objectsApi.js';
import { SITE } from '../services/config.js';
import { objectNight, altitude } from '../../shared/astro.js';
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

  const headline = useMemo(() => orionHeadline(night), [night]);
  const star = sel !== null ? STARS[sel] : null;
  const total = data?.meta.total;
  const span = night.sunrise && night.sunset ? night.sunrise - night.sunset : 1;
  const moonLeft = night.moonRise ? ((night.moonRise - night.sunset) / span) * 100 : null;

  return (
    <>
      <section className="hero">
        <HeroSky label="Night sky over Almaty with the constellation Orion. Click the ringed stars Betelgeuse or Rigel to read about them." onSelect={(i) => { setSel(i); setSelKey((k) => k + 1); }} />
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
          <dl className="hero__readouts">
            <div><dt>Dark sky</dt><dd className="num">{fmtTime(night.darkStart)} to {fmtTime(night.darkEnd)}</dd></div>
            <div><dt>Moon</dt><dd className="num">{Math.round(night.moonIllumination * 100)}%{night.moonRise ? `, rises ${fmtTime(night.moonRise)}` : night.moonSet ? `, sets ${fmtTime(night.moonSet)}` : ''}</dd></div>
            <div><dt>Above 30°</dt><dd className="num">{total ?? '…'} objects</dd></div>
          </dl>
        </div>
      </section>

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
    </>
  );
}
