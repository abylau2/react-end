import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PlateSky from '../features/atlas/PlateSky.jsx';
import NightPaths from '../components/NightPaths.jsx';
import ObjectCard from '../components/ObjectCard.jsx';
import { useUserData } from '../context/UserDataContext.jsx';
import { useNight } from '../hooks/useNight.js';
import { useFetch } from '../hooks/useFetch.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { listObjects } from '../services/objectsApi.js';
import { SITE } from '../services/config.js';
import { objectNight, altitude } from '../../shared/astro.js';
import { fmtTime } from '../utils/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import './HomePage.css';

const BETELGEUSE = { ra: 5.919, dec: 7.407 };

/** The first moment of the night Orion's shoulder is clear of the ridge. */
function orionRise(night) {
  if (!night.sunset || !night.sunrise) return null;
  for (let t = night.sunset.getTime(); t < night.sunrise.getTime(); t += 5 * 60000) {
    if (altitude(BETELGEUSE.ra, BETELGEUSE.dec, new Date(t), SITE.lat, SITE.lon) >= 12) return t;
  }
  return null;
}

/** The hours of the night as an almanac scale: darkness, Orion's rise, and a red mark for now. */
function HourScale({ night, rise }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(id); }, []);
  if (!night.sunset || !night.sunrise) return null;
  const t0 = night.sunset.getTime(), t1 = night.sunrise.getTime(), span = t1 - t0;
  const pct = (t) => `${(((t - t0) / span) * 100).toFixed(2)}%`;
  const hours = [];
  for (let t = Math.ceil(t0 / 3600000) * 3600000; t <= t1; t += 3600000) hours.push(t);
  const inNight = now > t0 && now < t1;
  return (
    <div className="hscale" aria-label={`Darkness from ${fmtTime(night.darkStart)} to ${fmtTime(night.darkEnd)}`}>
      <div className="hscale__label"><span className="sc">Hour of the night</span><span className="muted">Sunset {fmtTime(t0)}, sunrise {fmtTime(t1)}</span></div>
      <div className="hscale__track">
        <div className="hscale__line" />
        <div className="hscale__ticks" aria-hidden="true" />
        {night.darkStart && night.darkEnd && <div className="hscale__dark" style={{ left: pct(night.darkStart.getTime()), width: `${((night.darkEnd - night.darkStart) / span) * 100}%` }} />}
        {hours.map((t) => <span key={t} className="hscale__h num" style={{ left: pct(t) }}>{fmtTime(t).slice(0, 2).replace(/^0/, '')}h</span>)}
        {rise && <span className="hscale__rise" style={{ left: pct(rise) }}>Orion rises {fmtTime(rise)}</span>}
        {inNight && <><span className="hscale__now" style={{ left: pct(now) }} /><span className="hscale__now-label num" style={{ left: pct(now) }}>Now {fmtTime(now)}</span></>}
      </div>
    </div>
  );
}

export default function HomePage() {
  useDocumentTitle('Tonight');
  const night = useNight();
  const { user } = useAuth();
  const { observedIds } = useUserData();
  const query = { visible: true, night: night.date, lat: SITE.lat, lon: SITE.lon, tz: SITE.tzOffsetMin, sort: 'magnitude', limit: 24 };
  const { data, error } = useFetch((signal) => listObjects(query, { signal }), [night.date]);
  const rise = useMemo(() => orionRise(night), [night]);
  const total = data?.meta.total;

  const paths = useMemo(() => {
    if (!data) return [];
    const picked = [];
    for (const o of data.data.filter((x) => x.image)) {
      const v = objectNight(o, night, SITE, 30);
      if (night.darkStart && (v.peakTime < night.darkStart - 30 * 60000 || v.peakTime > night.darkEnd)) continue;
      if (picked.every((p) => Math.abs(p.v.peakTime - v.peakTime) > 70 * 60000)) picked.push({ o, v });
      if (picked.length === 5) break;
    }
    return picked.sort((a, b) => a.v.peakTime - b.v.peakTime).map(({ o }) => ({ id: o.id, name: o.name, image: o.image, ra: o.ra, dec: o.dec, href: `/catalog/${o.id}` }));
  }, [data, night]);

  const headline = rise ? (rise === night.sunset?.getTime() ? 'Orion is already over the Alatau ridge' : `Orion clears the Alatau ridge at ${fmtTime(rise)}`) : "Tonight's sky over Almaty";
  const moon = Math.round((night.moonIllumination || 0) * 100);

  return (
    <>
      <section className="container home-plate">
        <PlateSky night={night}>
          <div className="cartouche">
            <div className="cartouche__in">
              <div className="cartouche__top"><span className="sc cartouche__tab">Tabula prima</span><span className="muted">Sky facing south</span></div>
              <h1 className="cartouche__title">{headline}</h1>
              <p className="cartouche__lede">
                {total !== undefined ? `${total} of Messier's 110 objects are above the ridge tonight. ` : ''}
                {night.darkStart ? `Dark from ${fmtTime(night.darkStart)} to ${fmtTime(night.darkEnd)}, ` : ''}with a {moon} per cent Moon.
              </p>
              <div className="cartouche__ctas">
                <Link className="btn btn--primary" to={user ? '/sessions/new' : '/signup'}>Plan tonight's session</Link>
                <Link className="link" to="/catalog?visible=1&sort=magnitude">Open the catalogue</Link>
              </div>
            </div>
          </div>
        </PlateSky>
        <div className="home-plate__foot">
          <HourScale night={night} rise={rise} />
          <p className="home-plate__hint">Tap a named star for its story. Hover a lavender mark to see the object under the glass.</p>
        </div>
      </section>

      <section className="container home-section">
        <div className="home-section__head">
          <div>
            <h2 className="section-title">Tonight, hour by hour</h2>
            <p className="lede">Five of tonight's brightest, each crossing the sky on its own arc. The lavender stretch is its best hour.</p>
          </div>
          <Link className="link" to="/catalog?visible=1">See all {total ?? ''} in the catalogue</Link>
        </div>
        {error ? <p className="notice notice--error">The night chart needs the catalogue, which didn't load. {error.message}</p>
          : paths.length ? <NightPaths sky items={paths} night={night} label="Tonight's brightest objects crossing the sky over Almaty" />
          : <div className="skeleton" style={{ aspectRatio: '1200 / 270' }} aria-label="Loading tonight's chart" role="status" />}
      </section>

      {data && (
        <section className="container home-section home-plates">
          <div className="home-section__head">
            <div>
              <h2 className="section-title">The best plates tonight</h2>
              <p className="lede">The brightest objects above the ridge. Hold the pointer over a plate to bring it into focus.</p>
            </div>
            <Link className="link" to="/catalog?visible=1&sort=magnitude">Open the catalogue</Link>
          </div>
          <div className="home-plates__grid">
            {data.data.filter((o) => o.image).slice(0, 4).map((o) => <ObjectCard key={o.id} object={o} observed={observedIds.has(o.id)} />)}
          </div>
        </section>
      )}

      <section className="container home-end">
        <p>Pick what you want to see, and Zenith puts it in order of when each object is highest.</p>
        <Link className="link" to={user ? '/sessions' : '/signup'}>{user ? 'Open your sessions' : 'Create a free account'}</Link>
      </section>
    </>
  );
}
