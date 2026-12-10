import { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import SessionForm from '../../components/SessionForm.jsx';
import NightPaths from '../../components/NightPaths.jsx';
import Spinner from '../../components/Spinner.jsx';
import { EmptyState, ErrorState } from '../../components/States.jsx';
import { useSessionPlan } from '../../hooks/useSessionPlan.js';
import { useNight } from '../../hooks/useNight.js';
import { useToast } from '../../context/ToastContext.jsx';
import { sessionsService } from '../../services/sessionsService.js';
import { fmtDateStr, fmtMinutes, fmtTime } from '../../utils/format.js';

export default function SessionDetailPage() {
  const { sessionId } = useParams();
  const { sessions, loading: listLoading, update, remove, patchLocal } = useOutletContext();
  const navigate = useNavigate();
  const { notify } = useToast();
  const session = sessions.find((s) => s.id === sessionId);
  const [mode, setMode] = useState('view');
  const [deleting, setDeleting] = useState(false);
  const [active, setActive] = useState(null);
  const plan = useSessionPlan(session ? sessionId : null, { onSessionChange: patchLocal });
  const night = useNight(session?.date);

  useEffect(() => { setMode('view'); }, [sessionId]);

  if (listLoading) return <div role="status" aria-label="Loading session"><div className="skeleton" style={{ height: 48, width: '60%' }} /></div>;
  if (!session) {
    return <EmptyState title="This session doesn't exist" action={<Link className="btn" to="/sessions">Back to your sessions</Link>}>It may have been deleted, or the link is wrong.</EmptyState>;
  }

  const save = async (form) => {
    try {
      await update(session.id, form);
      notify(form.date !== session.date ? 'Changes saved. The plan was recalculated for the new date.' : 'Changes saved.');
      setMode('view');
      plan.reload();
    } catch (err) {
      if (!err.errors) notify(`Couldn't save. ${err.message}`, { kind: 'error' });
      throw err;
    }
  };
  const doDelete = async () => {
    setDeleting(true);
    try {
      await remove(session.id);
      notify(`Deleted "${session.name}".`);
      navigate('/sessions', { replace: true });
    } catch (err) {
      notify(`Couldn't delete. ${err.message}`, { kind: 'error' });
      setDeleting(false);
    }
  };
  const removeTarget = async (t) => {
    try { await plan.remove(t.objectId); notify(`Removed ${t.name} from this session.`); } catch (e) { notify(e.message, { kind: 'error' }); }
  };
  const toggleObserved = async (t) => {
    try {
      const s = await plan.markObserved(t);
      notify(s === 'observed' ? `${t.name} is in your observing log.` : `${t.name} is back on the plan.`);
    } catch (e) { notify(e.message, { kind: 'error' }); }
  };
  const done = plan.targets.filter((t) => t.status === 'observed').length;
  const pathItems = plan.targets.map((t) => ({ id: t.objectId, name: t.name, image: t.image, ra: t.ra, dec: t.dec, href: `/catalog/${t.objectId}` }));

  return (
    <div className="session-panel">
      <div className="session-panel__head">
        <div>
          <p className="session-panel__meta num">{fmtDateStr(session.date)}, from {session.startTime}{session.location ? `, ${session.location}` : ''}</p>
          <h2 className="session-panel__title">{session.name}</h2>
          {night.sunset && (
            <div className="session-conds num">
              <div><span className="sc">Dark</span><span>{fmtTime(night.darkStart)} to {fmtTime(night.darkEnd)}</span></div>
              <div><span className="sc">Moon</span><span><svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.5" fill="none" stroke="currentColor" strokeWidth=".8" opacity=".6" /><path d={`M9 1.5a7.5 7.5 0 0 1 0 15a${(7.5 * Math.abs(1 - 2 * night.moonIllumination)).toFixed(2)} 7.5 0 0 ${night.moonIllumination > 0.5 ? 1 : 0} 0-15Z`} fill="currentColor" /></svg>{Math.round(night.moonIllumination * 100)}% lit</span></div>
              <div><span className="sc">Sunset</span><span>{fmtTime(night.sunset)}</span></div>
            </div>
          )}
          {session.notes && <p className="session-panel__notes">{session.notes}</p>}
        </div>
        {mode === 'view' && (
          <div className="session-panel__actions">
            <button type="button" className="btn btn--small" onClick={() => setMode('edit')}>Edit the night</button>
            <button type="button" className="btn--ghost-danger" onClick={() => setMode('delete')}>Delete</button>
          </div>
        )}
      </div>

      {mode === 'delete' && (
        <div className="notice notice--error session-confirm" role="alertdialog" aria-labelledby="del-q">
          <span id="del-q" style={{ flex: '1 1 260px' }}>Delete "{session.name}"? Its observing plan is removed too. This can't be undone.</span>
          <button type="button" className="btn btn--small btn--danger" onClick={doDelete} disabled={deleting}>{deleting && <Spinner />}Delete session</button>
          <button type="button" className="btn btn--small" onClick={() => setMode('view')} disabled={deleting}>Keep it</button>
        </div>
      )}
      {mode === 'edit' && (
        <div className="session-edit">
          <h3 className="session-edit__title">Edit session</h3>
          <SessionForm initial={session} today={sessionsService.today()} onSubmit={save} onCancel={() => setMode('view')} submitLabel="Save changes" />
        </div>
      )}

      <div className="plan">
        <div className="plan__head">
          <h3 className="plan__title">Order of the night</h3>
          <p className="muted">{plan.targets.length ? `${fmtMinutes(session.plannedMinutes || 0)} of viewing above 30°. The lavender stretch is each one's best hour.` : ''}</p>
        </div>
        {plan.loading ? (
          <div role="status" aria-label="Loading plan">{[0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 64, marginTop: 10 }} />)}</div>
        ) : plan.error ? (
          <ErrorState error={plan.error} onRetry={plan.reload} title="The plan didn't load" />
        ) : plan.targets.length === 0 ? (
          <EmptyState title="This session has no objects yet" action={<Link className="btn btn--primary" to="/catalog?visible=1&sort=magnitude">Find objects for tonight</Link>}>
            Open any object in the catalog and choose Add to session. Zenith works out when it is highest that night and slots it into the order.
          </EmptyState>
        ) : (
          <>
            <NightPaths items={pathItems} night={night} onActive={setActive} label={`${plan.targets.length} objects crossing the sky on ${fmtDateStr(session.date)}`} />
            <div className="plan__head plan__head--log">
              <h3 className="plan__title">The log</h3>
              <p className="muted">{done} of {plan.targets.length} seen</p>
            </div>
            <ol className="plan__list">
              {plan.targets.map((t) => (
                <li key={t.objectId} className={`plan__row ${t.status === 'observed' ? 'is-done' : ''} ${active === t.objectId ? 'is-active' : ''}`}>
                  <Link to={`/catalog/${t.objectId}`} className="plan__obj">
                    <span className="plan__thumb">{t.image && <img src={t.image} alt="" loading="lazy" />}</span>
                    <span>
                      <span className="plan__name"><span className="mnum">{t.objectId.replace(/^M(\d)/, 'M $1')}</span> {t.name !== t.objectId && <span className="plan__sub">{t.name}</span>}</span>
                    </span>
                  </Link>
                  <span className="plan__peak num">{fmtTime(t.peakTime)}</span>
                  <span className="plan__alt num">{t.low ? 'Stays low' : `${t.peakAlt}°`}{t.moonUp ? ', moonlit' : ''}</span>
                  <button type="button" className="plan__tick" aria-pressed={t.status === 'observed'} onClick={() => toggleObserved(t)} aria-label={t.status === 'observed' ? `${t.name} is seen. Undo` : `Mark ${t.name} as seen`}>
                    <svg viewBox="0 0 22 22" aria-hidden="true"><rect x="1.5" y="3.5" width="17" height="17" /><path className="plan__check" d="M4 12l5 5L21 1" /></svg>
                  </button>
                  <button type="button" className="link plan__remove" aria-label={`Remove ${t.name} from this session`} onClick={() => removeTarget(t)}>Remove</button>
                </li>
              ))}
            </ol>
            <Link className="link plan__add" to="/catalog?visible=1&sort=magnitude">Add objects from the catalogue</Link>
          </>
        )}
      </div>
    </div>
  );
}
