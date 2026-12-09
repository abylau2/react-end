import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Eyepiece from '../components/Eyepiece.jsx';
import Spinner from '../components/Spinner.jsx';
import { EmptyState } from '../components/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useUserData } from '../context/UserDataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useSessions } from '../hooks/useSessions.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { fmtLongDay, fmtTime, fmtSize, fmtMinutes } from '../utils/format.js';
import './ProfilePage.css';

const num = (id) => Number(String(id).replace(/\D/g, ''));

function LogRow({ o }) {
  const { updateObservation, removeObservation } = useUserData();
  const { notify } = useToast();
  const [editing, setEditing] = useState(false);
  const [notes, setNotes] = useState(o.notes || '');
  const [busy, setBusy] = useState(false);
  const d = new Date(o.observedAt);
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await updateObservation(o.objectId, { notes: notes.trim().slice(0, 300) }); setEditing(false); notify('Note saved.'); }
    catch (err) { notify(`Couldn't save the note. ${err.message}`, { kind: 'error' }); }
    finally { setBusy(false); }
  };
  return (
    <li className="log__row">
      <div className="log__date num"><span className="log__day">{d.toLocaleString('en-GB', { day: 'numeric', timeZone: 'Asia/Almaty' })}</span><span className="muted">{d.toLocaleString('en-GB', { month: 'short', year: 'numeric', timeZone: 'Asia/Almaty' })}, {fmtTime(d)}</span></div>
      <Link to={`/catalog/${o.objectId}`} className="log__obj">
        <Eyepiece object={{ ...o, id: o.objectId }} size={88} />
        <span><span className="log__name">{o.name}</span><span className="muted">{o.objectId}</span></span>
      </Link>
      <div className="log__note">
        {editing ? (
          <form onSubmit={save} className="log__form">
            <label className="sr-only" htmlFor={`note-${o.objectId}`}>Note for {o.name}</label>
            <textarea id={`note-${o.objectId}`} className="field__input" rows={2} maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} autoFocus />
            <div className="log__form-actions">
              <button type="submit" className="btn btn--small btn--primary" disabled={busy}>{busy && <Spinner />}Save note</button>
              <button type="button" className="btn btn--small" onClick={() => { setEditing(false); setNotes(o.notes || ''); }}>Cancel</button>
            </div>
          </form>
        ) : (
          <>
            <p className={o.notes ? 'log__text' : 'muted'}>{o.notes || 'No note yet.'}</p>
            <div className="log__actions">
              <button type="button" className="link" onClick={() => setEditing(true)}>{o.notes ? 'Edit note' : 'Add a note'}</button>
              <button type="button" className="link" onClick={async () => { try { await removeObservation(o.objectId); notify(`Removed ${o.name} from your log.`); } catch (e) { notify(e.message, { kind: 'error' }); } }}>Remove</button>
            </div>
          </>
        )}
      </div>
    </li>
  );
}

export default function ProfilePage() {
  useDocumentTitle('Profile');
  const { user, mode, signOut, updateName } = useAuth();
  const { favorites, observations, toggleFavorite, status } = useUserData();
  const { sessions } = useSessions();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [editName, setEditName] = useState(false);
  const [name, setName] = useState(user.displayName || '');
  const [savingName, setSavingName] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const order = useMemo(() => observations.slice().sort((a, b) => a.observedAt.localeCompare(b.observedAt)), [observations]);
  const rank = useMemo(() => Object.fromEntries(order.map((o, i) => [num(o.objectId), i])), [order]);
  const favs = useMemo(() => favorites.slice().sort((a, b) => (a.ra ?? 0) - (b.ra ?? 0)), [favorites]);
  const log = useMemo(() => order.slice().reverse(), [order]);
  const minutes = sessions.reduce((s, x) => s + (x.plannedMinutes || 0), 0);

  const saveName = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) return notify('Use at least 2 characters for your name.', { kind: 'error' });
    setSavingName(true);
    try { await updateName(name); setEditName(false); notify('Name updated.'); } catch (err) { notify(err.message, { kind: 'error' }); } finally { setSavingName(false); }
  };
  const doSignOut = async () => {
    setSigningOut(true);
    await signOut();
    navigate('/', { replace: true });
  };

  return (
    <div className="container page">
      <section className="prof-head">
        <div className="prof-head__id">
          {editName ? (
            <form className="prof-name-form" onSubmit={saveName}>
              <label className="field__label" htmlFor="prof-name">Your name</label>
              <input id="prof-name" className="field__input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoFocus />
              <div className="log__form-actions">
                <button className="btn btn--small btn--primary" type="submit" disabled={savingName}>{savingName && <Spinner />}Save name</button>
                <button className="btn btn--small" type="button" onClick={() => { setEditName(false); setName(user.displayName || ''); }}>Cancel</button>
              </div>
            </form>
          ) : (
            <>
              <p className="prof-head__kicker">Observing log of</p>
              <h1 className="prof-head__name">{user.displayName}</h1>
            </>
          )}
          <p className="prof-head__story">
            Observing from Almaty, 43.24° N{user.createdAt ? `, since ${fmtLongDay(user.createdAt)}` : ''}.{' '}
            <span className="num">{sessions.length} {sessions.length === 1 ? 'session' : 'sessions'}</span> planned with <span className="num">{fmtMinutes(minutes)}</span> of viewing time.{' '}
            <span className="muted">Signed in as {user.email}; {mode === 'firebase' ? 'your log is synced to your account' : 'your log is kept in this browser (demo mode)'}.</span>
          </p>
          <div className="prof-head__actions">
            {!editName && <button type="button" className="btn" onClick={() => setEditName(true)}>Edit name</button>}
            <button type="button" className="link" onClick={doSignOut} disabled={signingOut}>{signingOut ? 'Signing out' : 'Sign out'}</button>
          </div>
        </div>
        <div className="prof-index">
          <div className="prof-index__head"><h2 className="prof-h2">The Messier list</h2><span className="num muted">{observations.length} of 110 found</span></div>
          <div className="prof-index__grid num" role="img" aria-label={`Messier list: ${observations.length} of 110 objects found`}>
            {Array.from({ length: 110 }, (_, i) => {
              const n = i + 1, k = rank[n];
              return <span key={n} className={k === undefined ? '' : 'is-on'} style={k === undefined ? undefined : { animationDelay: `${0.3 + k * 0.08}s` }} title={`M${n}${k === undefined ? ', not found yet' : ', found ' + (k + 1) + ' of ' + order.length}`}>{n}</span>;
            })}
          </div>
          <p className="muted prof-index__note">Lit numbers are in your log, lighting up in the order you found them.</p>
        </div>
      </section>

      <section className="prof-section">
        <div className="prof-section__head">
          <h2 className="section-title">Favorites, at true size</h2>
          <p className="muted">Each circle grows with how much sky the object covers, and they run in the order they cross the meridian.</p>
        </div>
        {status === 'loading' ? <Spinner label="Loading favorites" /> : favs.length === 0 ? (
          <EmptyState title="No favorites yet" action={<Link className="btn" to="/catalog">Open the catalog</Link>}>Tap the heart on any object in the catalog to keep it here.</EmptyState>
        ) : (
          <ul className="favs">
            {favs.map((f) => {
              const arc = f.size ? f.size[0] : 4;
              const d = Math.round(Math.min(240, 72 + Math.sqrt(arc) * 13));
              return (
                <li key={f.objectId} className="favs__item">
                  <Link to={`/catalog/${f.objectId}`} aria-label={`Open ${f.name}`}><Eyepiece object={{ ...f, id: f.objectId }} size={d} /></Link>
                  <div className="favs__label"><span className="favs__name">{f.name}</span><span className="muted num">{f.objectId}, {fmtSize(f.size)} across</span></div>
                  <button type="button" className="favs__remove icon-btn" aria-label={`Remove ${f.name} from favorites`} onClick={async () => { try { await toggleFavorite({ id: f.objectId, name: f.name }); notify(`Removed ${f.name} from favorites.`); } catch (e) { notify(e.message, { kind: 'error' }); } }}>×</button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="prof-section">
        <h2 className="section-title">Observing log</h2>
        <p className="muted" style={{ marginTop: 8 }}>Newest first. Objects land here when you mark them observed in a session or on their page.</p>
        {log.length === 0 ? (
          <EmptyState title="Nothing logged yet" action={<Link className="btn" to="/sessions">Open your sessions</Link>}>Plan a session, go outside, and mark each object as you find it.</EmptyState>
        ) : <ol className="log">{log.map((o) => <LogRow key={o.objectId} o={o} />)}</ol>}
      </section>
    </div>
  );
}
