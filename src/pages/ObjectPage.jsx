import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import Eyepiece from '../components/Eyepiece.jsx';
import AltitudeChart from '../components/AltitudeChart.jsx';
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
import { fmtDistance, fmtSize, fmtMag, fmtRa, fmtDec, fmtTime, fmtDateStr, SEASON_LABELS } from '../utils/format.js';
import './ObjectPage.css';

function Reticle() {
  const ticks = Array.from({ length: 72 }, (_, k) => {
    const a = (k / 72) * Math.PI * 2, r2 = k % 6 === 0 ? 278 : 284;
    return <line key={k} x1={300 + 290 * Math.cos(a)} y1={300 + 290 * Math.sin(a)} x2={300 + r2 * Math.cos(a)} y2={300 + r2 * Math.sin(a)} />;
  });
  return (
    <svg className="obj-hero__reticle" viewBox="0 0 600 600" aria-hidden="true">
      <g stroke="rgba(165,177,242,.5)" strokeWidth="1">{ticks}</g>
      <circle cx="300" cy="300" r="290" fill="none" stroke="rgba(152,162,195,.22)" />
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
      <label className="field__label" htmlFor="add-session">Add to session</label>
      <div className="obj-add__row">
        <select id="add-session" className="field__input" value={sessionId} onChange={(e) => { setSessionId(e.target.value); setResult(null); }}>
          {upcoming.map((s) => <option key={s.id} value={s.id}>{s.name}, {fmtDateStr(s.date)}</option>)}
        </select>
        <button type="submit" className="btn btn--primary" disabled={pending}>{pending && <Spinner />}{pending ? 'Adding' : 'Add to session'}</button>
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
      <div className="container page" role="status" aria-label="Loading object">
        <div className="obj-hero"><div className="skeleton" style={{ aspectRatio: '1', borderRadius: '50%', flex: '1 1 420px', maxWidth: 560 }} /><div style={{ flex: '1 1 420px' }}><div className="skeleton" style={{ height: 72, width: '80%' }} /><div className="skeleton" style={{ height: 220, marginTop: 28 }} /></div></div>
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
    ['Type', obj.typeLabel], ['Constellation', obj.constellation], ['Magnitude', fmtMag(obj.magnitude)],
    ['Apparent size', fmtSize(obj.size)], ['Distance', fmtDistance(obj.distanceLy)], ['Right ascension', fmtRa(obj.ra)],
    ['Declination', fmtDec(obj.dec)], ['Best season', SEASON_LABELS[obj.season]], ['Catalog', obj.ngc || '—'],
    ['Discovered', obj.discoveredBy ? `${obj.discoveredBy}${obj.discoveryYear ? ', ' + obj.discoveryYear : ''}` : 'Unknown']
  ];

  return (
    <div className="container page">
      <Link className="link" to="/catalog">Back to catalog</Link>
      <div className="obj-hero">
        <figure className="obj-hero__figure">
          <div className="obj-hero__view"><Eyepiece object={obj} style={{ width: '100%', height: '100%' }} alt={`Photograph of ${obj.name || obj.id}`} /></div>
          <Reticle />
          {obj.imageCredit && <figcaption className="obj-hero__credit">Image: {obj.imageCredit}</figcaption>}
        </figure>
        <div className="obj-hero__body">
          <div>
            <p className="muted">{obj.id}{obj.ngc ? `, ${obj.ngc}` : ''}</p>
            <h1 className="obj-hero__title">{obj.name || obj.id}</h1>
            <p className="obj-hero__line">
              {vis.visible
                ? `Tonight it clears 30° from ${fmtTime(vis.aboveFrom)} to ${fmtTime(vis.aboveTo)}.`
                : vis.peakAlt > 0 ? `Tonight it only reaches ${vis.peakAlt}°, low for a good view.` : 'It stays below the horizon tonight.'}
            </p>
          </div>
          <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <div className="obj-actions">
            <AddToSession object={obj} />
            <div className="obj-actions__row">
              <FavoriteButton object={obj} variant="button" />
              {user
                ? <button type="button" className="link" aria-pressed={seen} onClick={toggleSeen}>{seen ? 'In your log. Remove' : 'Mark as observed'}</button>
                : null}
            </div>
          </div>
        </div>
      </div>

      <section className="obj-chart">
        <div className="obj-chart__text">
          <h2 className="section-title">Altitude tonight</h2>
          <p className="lede">{vis.peakAlt > 0 ? `Highest at ${fmtTime(vis.peakTime)}, ${vis.peakAlt}° above the horizon.` : 'Below the horizon all night.'}</p>
          <p className="muted" style={{ marginTop: 12, fontSize: 14 }}>Worked out for {SITE.name}, night of {fmtDateStr(night.date)}. Sunset {fmtTime(night.sunset)}, sunrise {fmtTime(night.sunrise)}, Moon {Math.round(night.moonIllumination * 100)}% lit.</p>
        </div>
        <div className="obj-chart__plot">
          <AltitudeChart samples={vis.samples} night={night} peakTime={vis.peakTime} peakAlt={vis.peakAlt} label={`Altitude of ${obj.id} through the night. Peak ${vis.peakAlt} degrees at ${fmtTime(vis.peakTime)}.`} />
        </div>
      </section>
    </div>
  );
}
