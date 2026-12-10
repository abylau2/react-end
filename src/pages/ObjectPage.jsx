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

/** The facts about an object as two or three plain sentences instead of a spec table. */
function story(o) {
  const kind = (o.typeLabel || 'object').toLowerCase();
  const parts = [`${article(kind)[0].toUpperCase()}${article(kind).slice(1)} ${kind} in ${o.constellation}, magnitude ${fmtMag(o.magnitude)}`];
  const a = o.size?.[0];
  if (a) {
    const moons = a / 31;
    parts[0] += moons >= 1.5 ? `, about ${Math.round(moons)} full Moons wide` : moons >= 0.6 ? ', about as wide as the full Moon' : `, ${fmtSize(o.size)} across`;
  }
  let out = parts[0] + '.';
  const ly = o.distanceLy, year = new Date().getFullYear();
  if (ly) {
    if (ly < year) out += ` The light reaching you tonight left it ${Math.round(ly).toLocaleString('en')} years ago, around the year ${year - Math.round(ly)}.`;
    else if (ly < 1e6) out += ` The light reaching you tonight left it about ${Math.round(ly / 1000).toLocaleString('en')} thousand years ago.`;
    else out += ` The light reaching you tonight left it about ${(ly / 1e6).toFixed(ly < 1e7 ? 1 : 0)} million years ago.`;
  }
  if (o.discoveredBy) out += ` ${o.discoveredBy} found it${o.discoveryYear ? ` in ${o.discoveryYear}` : ''}.`;
  if (o.ngc) out += ` Also listed as ${o.ngc}.`;
  return out;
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
          {preview?.image ? <img className="ohero__img" src={preview.image} alt="" /> : <div className="ohero__img skeleton" />}
          <div className="ohero__shade" />
          {preview && <div className="ohero__text container"><h1 className="ohero__num mnum">{preview.id.replace(/^M(\d)/, 'M $1')}</h1>{preview.name && preview.name !== preview.id && <p className="ohero__name">{preview.name}</p>}</div>}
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
    ['Magnitude', fmtMag(obj.magnitude)],
    obj.size && ['Size on the sky', fmtSize(obj.size)],
    obj.distanceLy && ['Distance', `${Math.round(obj.distanceLy).toLocaleString('en')} light-years`],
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
        {obj.image
          ? <><img className="ohero__img ohero__kb" src={obj.image} alt={`Photograph of ${obj.name || obj.id}`} /><img className="ohero__bloom" src={obj.image} alt="" aria-hidden="true" /></>
          : <div className="ohero__img ohero__none"><AtlasSymbol type={obj.type} size={120} /></div>}
        <div className="ohero__shade" />
        <span className="ohero__tw" style={{ left: '58%', top: '22%' }} /><span className="ohero__tw" style={{ left: '74%', top: '64%', animationDelay: '-1.2s' }} /><span className="ohero__tw" style={{ left: '86%', top: '30%', animationDelay: '-2.4s' }} /><span className="ohero__tw" style={{ left: '66%', top: '80%', animationDelay: '-.6s' }} />
        <div className="ohero__frame" aria-hidden="true" />
        <span className="ohero__coord num">Right ascension {fmtRa(obj.ra)}, declination {fmtDec(obj.dec)}</span>
        {obj.imageCredit && <span className="ohero__credit">Photograph by {obj.imageCredit}</span>}
        <div className="ohero__text container">
          <div className="ohero__kicker"><span className="sc">Plate {roman(obj.number)}</span><span className="muted"><AtlasSymbol type={obj.type} size={15} filled={seen} /> {obj.typeLabel} in {obj.constellation}</span></div>
          <h1 className="ohero__num mnum">{spacedId}</h1>
          {obj.name && obj.name !== obj.id && <p className="ohero__name">{obj.name}</p>}
        </div>
      </section>

      <div className="container">
        <section className="obj-body">
          <div className="obj-body__main">
            <p className="obj-story">{story(obj)}</p>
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
          </div>
          <dl className="obj-facts">
            {facts.map(([k, v]) => <div key={k}><dt>{k}</dt><span aria-hidden="true" /><dd className="num">{v}</dd></div>)}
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
