import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import ObjectScope from '../components/ObjectScope.jsx';
import NightStrip from '../components/NightStrip.jsx';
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
      <div className="container page" role="status" aria-label="Loading object">
        <Link className="link" to="/catalog">Back to catalog</Link>
        <div className="obj-hero">
          {preview
            ? <ObjectScope object={preview} alt="" />
            : <div className="skeleton" style={{ aspectRatio: '1', borderRadius: '50%', flex: '1 1 420px', maxWidth: 560 }} />}
          <div className="obj-hero__body">
            {preview && <div><p className="muted">{preview.id}</p><h1 className="obj-hero__title">{preview.name || preview.id}</h1></div>}
            <div className="skeleton" style={{ height: preview ? 120 : 72, width: '80%' }} /><div className="skeleton" style={{ height: 220 }} />
          </div>
        </div>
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

  return (
    <div className="container page">
      <Link className="link" to="/catalog" viewTransition state={{ fly: true }}>Back to catalog</Link>
      <div className="obj-hero">
        <ObjectScope key={obj.id} object={obj} depth ra={fmtRa(obj.ra)} dec={fmtDec(obj.dec)} credit={obj.imageCredit} alt={`Photograph of ${obj.name || obj.id}`} />
        <div className="obj-hero__body">
          <div>
            <p className="obj-num mnum" aria-hidden="true">{obj.id}</p>
            <h1 className="obj-hero__title">{obj.name || `${obj.id} in ${obj.constellation}`}</h1>
          </div>
          <p className="obj-story"><AtlasSymbol type={obj.type} size={16} />{story(obj)}</p>
          <section className="nstrip-wrap" aria-label="Tonight">
            <div className="nstrip__head">
              <h2>Tonight over {SITE.name}</h2>
              <span className="muted num" style={{ fontSize: 14 }}>
                {vis.visible ? `Above 30° from ${fmtTime(vis.aboveFrom)} to ${fmtTime(vis.aboveTo)}` : vis.peakAlt > 0 ? `Only reaches ${vis.peakAlt}°, low for a good view` : 'Below the horizon all night'}
              </span>
            </div>
            <NightStrip object={obj} vis={vis} night={night} />
          </section>
          <div className="obj-actions">
            <AddToSession object={obj} />
            <div className="obj-actions__row">
              {user
                ? <button type="button" className="link" aria-pressed={seen} onClick={toggleSeen}>{seen ? 'In your log. Remove' : 'Mark as seen'}</button>
                : null}
              <FavoriteButton object={obj} variant="button" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
