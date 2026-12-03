import { NavLink, Outlet, Link } from 'react-router-dom';
import { useSessions } from '../../hooks/useSessions.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { fmtDateStr, fmtMinutes } from '../../utils/format.js';
import { ErrorState } from '../../components/States.jsx';
import './Sessions.css';

/** Layout for /sessions: the list on the left, the selected session (nested route) on the right. */
export default function SessionsPage() {
  useDocumentTitle('Sessions');
  const api = useSessions();
  const { sessions, loading, error, reload } = api;
  return (
    <div className="container page">
      <div className="sessions-head">
        <h1 className="page-title">Sessions</h1>
        <Link className="btn" to="/sessions/new">New session</Link>
      </div>
      <div className="sessions">
        <nav className="sessions__list" aria-label="Your sessions">
          {loading ? (
            <div role="status" aria-label="Loading your sessions">
              {[0, 1, 2].map((i) => <div key={i} className="sessions__skel"><div className="skeleton" style={{ height: 20, width: '70%' }} /><div className="skeleton" style={{ height: 12, width: '45%', marginTop: 10 }} /></div>)}
            </div>
          ) : error ? (
            <ErrorState error={error} onRetry={reload} title="Your sessions didn't load" />
          ) : sessions.length === 0 ? (
            <p className="sessions__none">No sessions yet. A session is one observing night.</p>
          ) : sessions.map((s) => (
            <NavLink key={s.id} to={`/sessions/${s.id}`} className="sessions__item">
              <span className="sessions__name">{s.name}</span>
              <span className="sessions__meta num">{fmtDateStr(s.date)}, {s.startTime}</span>
              <span className="sessions__meta">{s.targetCount || 0} {s.targetCount === 1 ? 'object' : 'objects'}{s.plannedMinutes ? `, ${fmtMinutes(s.plannedMinutes)} of viewing` : ''}</span>
            </NavLink>
          ))}
        </nav>
        <section className="sessions__detail">
          <Outlet context={api} />
        </section>
      </div>
    </div>
  );
}
