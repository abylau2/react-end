import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import NightPaths from '../components/NightPaths.jsx';
import { roman } from '../components/ObjectCard.jsx';
import AtlasSymbol from '../components/AtlasSymbol.jsx';
import FavoriteButton from '../components/FavoriteButton.jsx';
import Spinner from '../components/Spinner.jsx';
import { ErrorState } from '../components/States.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useNight } from '../hooks/useNight.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useSessions } from '../hooks/useSessions.js';
import { useAddToSession } from '../hooks/useSessionPlan.js';
import { getObject } from '../services/objectsApi.js';
import { sessionsService } from '../services/sessionsService.js';
import { SITE } from '../services/config.js';
import { objectNight } from '../../shared/astro.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useUserData } from '../context/UserDataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { fmtSize, fmtMag, fmtRa, fmtDec, fmtTime, fmtDateStr } from '../utils/format.js';
import './ObjectPage.css';

const article = (w) => (/^[aeiou]/i.test(w) ? 'an' : 'a');

/** Who found it and what it is, in a sentence or two; the numbers live in the readings below. */
function story(o) {
  const kind = (o.typeLabel || 'object').toLowerCase();
  const a = article(kind);
  let out = `${a[0].toUpperCase()}${a.slice(1)} ${kind} in ${o.constellation}.`;
  if (o.discoveredBy) out += ` ${o.discoveredBy} found it${o.discoveryYear ? ` in ${o.discoveryYear}` : ''}${o.discoveredBy.includes('Messier') ? '' : ', and Messier added it to his list'}.`;
  if (o.ngc) out += ` In modern catalogues it is ${o.ngc}.`;
  return out;
}

function magVerdict(m) {
  if (m == null) return '';
  if (m <= 5) return 'Visible to the naked eye from a dark site.';
  if (m <= 7.5) return 'Easy in binoculars, faint to the naked eye.';
  if (m <= 9.5) return 'Binoculars from a dark site; a small telescope shows it well.';
  return 'Needs a telescope and a dark sky.';
}

/** Magnitude on a 0 to 12 scale, with the reach of the eye, binoculars and a small telescope. */
function MagScale({ mag }) {
  const x = (m) => 8 + (Math.min(12, Math.max(0, m)) / 12) * 284;
  return (
    <svg className="rd__svg" viewBox="0 0 300 54" aria-hidden="true">
      <rect x={x(0)} y="20" width={x(6) - x(0)} height="6" className="rd__zone rd__zone--a" />
      <rect x={x(6)} y="20" width={x(9.5) - x(6)} height="6" className="rd__zone rd__zone--b" />
      <rect x={x(9.5)} y="20" width={x(12) - x(9.5)} height="6" className="rd__zone rd__zone--c" />
      {[0, 3, 6, 9, 12].map((m) => <g key={m}><line x1={x(m)} x2={x(m)} y1="28" y2="33" className="rd__tick" /><text x={x(m)} y="47" className="rd__lab">{m}</text></g>)}
      <g className="rd__mark" style={{ transform: `translateX(${x(mag)}px)` }}><path d="M0 18 L-5 9 L5 9 Z" /><line x1="0" x2="0" y1="18" y2="28" /></g>
    </svg>
  );
}

/** The object's outline beside the full Moon, at the same scale. */
function SizeVsMoon({ size }) {
  const [a, b = a] = size;
  const k = 46 / Math.max(31, a);
  return (
    <svg className="rd__svg rd__svg--size" viewBox="0 0 200 104" aria-hidden="true">
      <circle cx="56" cy="52" r={15.5 * k} className="rd__moon" />
      <text x="56" y="102" className="rd__lab">Full Moon</text>
      <ellipse cx="148" cy="52" rx={(a / 2) * k} ry={(b / 2) * k} className="rd__obj" transform="rotate(-24 148 52)" />
      <text x="148" y="102" className="rd__lab">This object</text>
    </svg>
  );
}

/** Distance on a logarithmic line from the nearest clusters to the far galaxies. */
function DistanceLine({ ly }) {
  const lo = 2, hi = 8;
  const x = (v) => 8 + ((Math.log10(v) - lo) / (hi - lo)) * 284;
  const marks = [[1e2, '100'], [1e4, '10 thousand'], [1e6, '1 million'], [1e8, '100 million']];
  return (
    <svg className="rd__svg" viewBox="0 0 300 54" aria-hidden="true">
      <line x1="8" x2="292" y1="23" y2="23" className="rd__base" />
      <line x1="8" x2={x(1e5)} y1="23" y2="23" className="rd__mw" />
      {marks.map(([v, l], i) => <g key={v}><line x1={x(v)} x2={x(v)} y1="28" y2="33" className="rd__tick" /><text x={x(v)} y="47" className="rd__lab" textAnchor={i === 0 ? 'start' : i === marks.length - 1 ? 'end' : 'middle'}>{l}</text></g>)}
      <g className="rd__mark" style={{ transform: `translateX(${x(Math.min(1e8, Math.max(100, ly)))}px)` }}><path d="M0 18 L-5 9 L5 9 Z" /><line x1="0" x2="0" y1="18" y2="28" /></g>
    </svg>
  );
}

function lightAgo(ly) {
  const year = new Date().getFullYear();
  if (ly < year) return `Its light set out around the year ${year - Math.round(ly)}.`;
  if (ly < 1e6) return `Its light set out about ${Math.round(ly / 1000).toLocaleString('en')} thousand years ago.`;
  return `Its light set out about ${(ly / 1e6).toFixed(ly < 1e7 ? 1 : 0)} million years ago.`;
}

function sizeVerdict(a) {
  const r = a / 31;
  if (r >= 1.5) return `About ${Math.round(r)} full Moons across.`;
  if (r >= 0.6) return 'About as wide as the full Moon.';
  if (r >= 0.2) return `About a ${r >= 0.4 ? 'half' : r >= 0.28 ? 'third' : 'quarter'} of the full Moon.`;
  return 'A small speck: use high magnification.';
}

/** Graduated eyepiece ring around the photograph; the outer scale turns slowly. */
function Reticle({ label }) {
  const ticks = [];
  for (let i = 0; i < 360; i += 5) {
    const long = i % 30 === 0;
    const r1 = 236, r2 = long ? 222 : 230, t = (i * Math.PI) / 180;
    ticks.push(<line key={i} x1={260 + r1 * Math.sin(t)} y1={260 - r1 * Math.cos(t)} x2={260 + r2 * Math.sin(t)} y2={260 - r2 * Math.cos(t)} className={long ? 'is-long' : ''} />);
  }
  return (
    <svg className="eye__ring" viewBox="0 0 520 520" aria-hidden="true">
      <defs><path id="eye-arc" d="M260 260 m-248 0 a248 248 0 1 1 496 0 a248 248 0 1 1 -496 0" /></defs>
      <circle cx="260" cy="260" r="214" className="eye__rim" />
      <g className="eye__turn">
        <circle cx="260" cy="260" r="236" className="eye__scale" />
        {ticks}
        <text className="eye__arc"><textPath href="#eye-arc" startOffset="2%">{label}</textPath></text>
      </g>
      {[0, 90, 180, 270].map((d) => <line key={d} x1="260" y1="38" x2="260" y2="56" className="eye__cross" transform={`rotate(${d} 260 260)`} />)}
    </svg>
  );
}

function AddToSession({ object }) {
  const { user } = useAuth();
  const { sessions, loading } = useSessions();
  const { add, pending } = useAddToSession();
  const { notify } = useToast();
  const location = useLocation();
  const [sessionId, setSessionId] = useState('');
  const [result, setResult] = useState(null);
  const today = sessionsService.today();
  const upcoming = useMemo(() => sessions.filter((s) => s.date >= today).sort((a, b) => a.date.localeCompare(b.date)), [sessions, today]);
  useEffect(() => { if (!sessionId && upcoming[0]) setSessionId(upcoming[0].id); }, [upcoming, sessionId]);

  if (!user) {
    return <p className="obj-add__login"><Link className="link" to="/login" state={{ from: location.pathname }}>Log in</Link> to add {object.name || object.id} to an observing session.</p>;
  }
  if (loading) return <p className="muted"><Spinner /> Loading your sessions</p>;
  if (!upcoming.length) {
    return <p className="obj-add__login">You have no upcoming sessions. <Link className="link" to="/sessions/new">Plan one</Link>, then add objects to it.</p>;
  }
  const submit = async (e) => {
    e.preventDefault();
    setResult(null);
    try {
      const r = await add(sessionId, object);
      setResult(r);
      notify(`Added to "${r.session.name}". It is number ${r.position} in the night's order.`);
    } catch (err) {
      notify(err.message, { kind: 'error' });
    }
  };
  return (
    <form className="obj-add" onSubmit={submit}>
      {upcoming.length > 1 && <label className="field__label" htmlFor="add-session">Session</label>}
      <div className="obj-add__row">
        {upcoming.length > 1 && (
          <select id="add-session" className="field__input" value={sessionId} onChange={(e) => { setSessionId(e.target.value); setResult(null); }}>
            {upcoming.map((s) => <option key={s.id} value={s.id}>{s.name}, {fmtDateStr(s.date)}</option>)}
          </select>
        )}
        <button type="submit" className="btn btn--primary" disabled={pending}>
          {pending && <Spinner />}{pending ? 'Adding' : upcoming.length > 1 ? 'Add to this session' : `Add to ${upcoming.find((s) => s.id === sessionId)?.name || 'your session'}`}
        </button>
      </div>
      {result && (
        <p className="obj-add__result" role="status">
          {result.target.low
            ? `It never clears 30° that night, so it is flagged as low. `
            : `Above 30° from ${fmtTime(result.target.aboveFrom)} to ${fmtTime(result.target.aboveTo)}, highest at ${fmtTime(result.target.peakTime)}. `}
          It is number {result.position} of {result.session.targetCount} in the order. <Link className="link" to={`/sessions/${sessionId}`}>Open the session</Link>
        </p>
      )}
    </form>
  );
}

export default function ObjectPage() {
  const { objectId } = useParams();
  const location = useLocation();
  const preview = location.state?.preview?.id === objectId ? location.state.preview : null;
  const night = useNight();
  const { user } = useAuth();
  const { observedIds, logObservation, removeObservation } = useUserData();
  const { notify } = useToast();
  const { data: obj, error, loading, reload } = useFetch((signal) => getObject(objectId, { signal }), [objectId]);
  useDocumentTitle(obj ? obj.name || obj.id : objectId);
  const vis = useMemo(() => (obj ? objectNight(obj, night, SITE, 30) : null), [obj, night]);

  if (error?.status === 404) {
    return (
      <div className="container page obj-missing">
        <span className="ep obj-missing__ep" aria-hidden="true"><span>?</span></span>
        <div>
          <h1 className="page-title">There is no {objectId.toUpperCase()}</h1>
          <p className="lede">The Messier list runs from M1 to M110. Check the number, or search the catalog by name.</p>
          <div className="state__actions" style={{ marginTop: 24 }}><Link className="btn btn--primary" to="/catalog">Search the catalog</Link></div>
        </div>
      </div>
    );
  }
  if (error && !obj) return <div className="container page"><ErrorState error={error} onRetry={reload} /></div>;
  if (loading || !obj) {
    return (
      <div role="status" aria-label="Loading object">
        <div className="container obj-crumbs"><Link className="link" to="/catalog">Catalogue</Link></div>
        <section className="ohero">
          <div className="container ohero__grid">
            <div className="ohero__text">{preview && <><h1 className="ohero__num mnum">{preview.id.replace(/^M(\d)/, 'M $1')}</h1>{preview.name && preview.name !== preview.id && <p className="ohero__name">{preview.name}</p>}</>}</div>
            <figure className="eye"><div className="eye__field">{preview?.image ? <img className="ohero__img eye__img" src={preview.image} alt="" /> : <div className="ohero__img eye__img skeleton" />}<Reticle label="" /></div></figure>
          </div>
        </section>
        <div className="container"><div className="skeleton" style={{ height: 160, marginTop: 48 }} /></div>
      </div>
    );
  }

  const seen = observedIds.has(obj.id);
  const toggleSeen = async () => {
    try {
      if (seen) { await removeObservation(obj.id); notify(`Removed ${obj.name || obj.id} from your log.`); }
      else { await logObservation(obj); notify(`${obj.name || obj.id} is in your observing log.`); }
    } catch (e) { notify(e.message, { kind: 'error' }); }
  };

  const facts = [
    ['Kind', obj.typeLabel],
    ['Constellation', obj.constellation],
    obj.discoveredBy && ['First seen', `${obj.discoveredBy}${obj.discoveryYear ? `, ${obj.discoveryYear}` : ''}`],
    obj.ngc && ['Other name', obj.ngc],
    ['Position', `${fmtRa(obj.ra)}, ${fmtDec(obj.dec)}`]
  ].filter(Boolean);
  const spacedId = obj.id.replace(/^M(\d)/, 'M $1');

  return (
    <div className="obj-page">
      <div className="container obj-crumbs">
        <Link className="link" to="/catalog" viewTransition state={{ fly: true }}>Catalogue</Link>
        <span className="muted">Plate {roman(obj.number)} of CX</span>
        <span className="obj-crumbs__nav">
          {obj.number > 1 && <Link to={`/catalog/M${obj.number - 1}`}>Plate {roman(obj.number - 1)}, M {obj.number - 1}</Link>}
          {obj.number < 110 && <Link to={`/catalog/M${obj.number + 1}`}>Plate {roman(obj.number + 1)}, M {obj.number + 1}</Link>}
        </span>
      </div>

      <section className="ohero">
        <div className="container ohero__grid">
          <div className="ohero__text">
            <div className="ohero__kicker"><span className="sc">Plate {roman(obj.number)}</span><span className="muted"><AtlasSymbol type={obj.type} size={15} filled={seen} /> {obj.typeLabel} in {obj.constellation}</span></div>
            <h1 className="ohero__num mnum">{spacedId}</h1>
            {obj.name && obj.name !== obj.id && <p className="ohero__name">{obj.name}</p>}
            <p className="obj-story">{story(obj)}</p>
          </div>
          <figure className="eye">
            <div className="eye__field">
              {obj.image
                ? <img className="ohero__img eye__img" src={obj.image} alt={`Photograph of ${obj.name || obj.id}`} />
                : <div className="ohero__img eye__img ohero__none"><AtlasSymbol type={obj.type} size={120} /></div>}
              <Reticle label={`Right ascension ${fmtRa(obj.ra)}      Declination ${fmtDec(obj.dec)}      ${obj.ngc || ''}`} />
            </div>
            {obj.imageCredit && <figcaption className="eye__cap">Photograph by {obj.imageCredit}</figcaption>}
          </figure>
        </div>
      </section>

      <div className="container">
        <section className="obj-readings" aria-label="Measurements">
          <div className="rd">
            <h2 className="rd__title">Brightness</h2>
            <p className="rd__val num">{fmtMag(obj.magnitude)}<small>magnitude</small></p>
            <MagScale mag={obj.magnitude} />
            <div className="rd__key"><span><i className="rd__zone--a" />Eye</span><span><i className="rd__zone--b" />Binoculars</span><span><i className="rd__zone--c" />Telescope</span></div>
            <p className="rd__note">{magVerdict(obj.magnitude)}</p>
          </div>
          {obj.size?.[0] > 0 && (
            <div className="rd">
              <h2 className="rd__title">Size on the sky</h2>
              <p className="rd__val num">{fmtSize(obj.size)}</p>
              <SizeVsMoon size={obj.size} />
              <p className="rd__note">{sizeVerdict(obj.size[0])}</p>
            </div>
          )}
          {obj.distanceLy > 0 && (
            <div className="rd">
              <h2 className="rd__title">Distance</h2>
              <p className="rd__val num">{Math.round(obj.distanceLy).toLocaleString('en')}<small>light-years</small></p>
              <DistanceLine ly={obj.distanceLy} />
              <div className="rd__key"><span><i className="rd__mwk" />Inside the Milky Way</span></div>
              <p className="rd__note">{lightAgo(obj.distanceLy)}</p>
            </div>
          )}
        </section>

        <section className="obj-body">
          <div className="obj-actions">
            <AddToSession object={obj} />
            <div className="obj-actions__row">
              {user && (
                <button type="button" className="obj-seen" aria-pressed={seen} onClick={toggleSeen}>
                  <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><rect x="1.5" y="3.5" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.3" />{seen && <path d="M4 12l5 5L21 1" fill="none" stroke="var(--accent)" strokeWidth="2.2" strokeLinecap="round" />}</svg>
                  {seen ? 'In your logbook' : 'Mark as seen'}
                </button>
              )}
              <FavoriteButton object={obj} variant="button" />
            </div>
          </div>
          <dl className="obj-facts">
            {facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="num">{v}</dd></div>)}
          </dl>
        </section>

        <section className="obj-tonight" aria-label="Tonight">
          <div className="obj-tonight__head">
            <h2 className="section-title">Tonight over {SITE.name}</h2>
            <span className="muted">{vis.visible ? 'Its path across the southern sky, from the ridge to the hills' : vis.peakAlt > 0 ? `It only reaches ${vis.peakAlt}° tonight, low for a good view` : 'It stays below the horizon all night'}</span>
          </div>
          {vis.peakAlt > 0
            ? <NightPaths variant="single" items={[{ id: obj.id, name: obj.name, image: obj.image, ra: obj.ra, dec: obj.dec }]} night={night} label={`${obj.id} crossing tonight's sky: highest ${vis.peakAlt}° at ${fmtTime(vis.peakTime)}`} />
            : <p className="lede">Best seen in {obj.season || 'another season'}. Come back then, or pick something that is up tonight.</p>}
        </section>
      </div>
    </div>
  );
}
