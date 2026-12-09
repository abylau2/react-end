import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import SessionForm from '../../components/SessionForm.jsx';
import Eyepiece from '../../components/Eyepiece.jsx';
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
  const plan = useSessionPlan(session ? sessionId : null, { onSessionChange: patchLocal });
  const night = useNight(session?.date);

  useEffect(() => { setMode('view'); }, [sessionId]);

  const span = night.sunrise && night.sunset ? night.sunrise - night.sunset : 1;
  const pos = useCallback((t) => `${Math.max(0, Math.min(100, ((new Date(t) - night.sunset) / span) * 100))}%`, [night, span]);
  const axis = useMemo(() => {
    if (!night.sunset) return [];
    const out = [];
    for (let t = Math.ceil(night.sunset / 10800000) * 10800000; t < night.sunrise; t += 10800000) out.push({ t, left: pos(t) });
    return out;
  }, [night, pos]);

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
  const moonLeft = night.moonRise ? pos(night.moonRise) : null;
  const done = plan.targets.filter((t) => t.status === 'observed').length;

  return (
    <div className="session-panel">
      <div className="session-panel__head">
        <div>
          <p className="session-panel__meta num">
            {fmtDateStr(session.date)}, from {session.startTime}{session.location ? `, ${session.location}` : ''}.{' '}
            {night.sunset ? `Sunset ${fmtTime(night.sunset)}, dark ${fmtTime(night.darkStart)} to ${fmtTime(night.darkEnd)}, Moon ${Math.round(night.moonIllumination * 100)}% lit.` : ''}
          </p>
          <h2 className="session-panel__title">{session.name}</h2>
          {session.notes && <p className="session-panel__notes">{session.notes}</p>}
        </div>
        {mode === 'view' && (
          <div className="session-panel__actions">
            <button type="button" className="btn btn--small" onClick={() => setMode('edit')}>Edit session</button>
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
          <h3 className="plan__title">Observing order</h3>
          <p className="muted">
            {plan.targets.length ? `${done} of ${plan.targets.length} seen, ${fmtMinutes(session.plannedMinutes || 0)} of viewing above 30°. Tick each one off as you find it.` : ''}
          </p>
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
            <div className="plan__axis num" aria-hidden="true">{axis.map((a) => <span key={a.t} style={{ left: a.left }}>{fmtTime(a.t)}</span>)}</div>
            <ol className="plan__list">
              {plan.targets.map((t, i) => (
                <li key={t.objectId} className={`plan__row ${t.status === 'observed' ? 'is-done' : ''}`}>
                  <button type="button" className="plan__tick" aria-pressed={t.status === 'observed'} onClick={() => toggleObserved(t)} aria-label={t.status === 'observed' ? `${t.name} is observed. Undo` : `Mark ${t.name} as observed`}>
                    <span className="num">{i + 1}</span>
                    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10.5l3.2 3.2L15 7" /></svg>
                  </button>
                  <Link to={`/catalog/${t.objectId}`} className="plan__obj">
                    <Eyepiece object={{ ...t, id: t.objectId }} size={48} small animate={false} />
                    <span>
                      <span className="plan__name">{t.name}</span>
                      <span className="plan__peak num">Highest {fmtTime(t.peakTime)}, {t.peakAlt}°</span>
                    </span>
                  </Link>
                  <span className="plan__bar" role="img" aria-label={t.low ? `${t.name} stays below 30°` : `Above 30° from ${fmtTime(t.aboveFrom)} to ${fmtTime(t.aboveTo)}`}>
                    {moonLeft && <span className="plan__moon" style={{ left: moonLeft }} />}
                    {t.low ? <span className="plan__low">Stays low</span> : <span className="plan__fill" style={{ left: pos(t.aboveFrom), width: `calc(${pos(t.aboveTo)} - ${pos(t.aboveFrom)})`, animationDelay: `${i * 0.08}s` }} />}
                  </span>
                  <span className="plan__flags">{t.moonUp && <span className="plan__flag" title="The Moon is up when this object is highest">Moonlight</span>}</span>
                  <button type="button" className="link plan__remove" aria-label={`Remove ${t.name} from this session`} onClick={() => removeTarget(t)}>Remove</button>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  );
}
