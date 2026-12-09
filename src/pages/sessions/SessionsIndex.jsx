import { Link, Navigate, useOutletContext } from 'react-router-dom';
import { EmptyState } from '../../components/States.jsx';

export default function SessionsIndex() {
  const { sessions, loading } = useOutletContext();
  if (loading) return <div role="status" aria-label="Loading your session"><div className="skeleton" style={{ height: 14, width: 220 }} /><div className="skeleton" style={{ height: 44, width: '60%', marginTop: 16 }} /><div className="skeleton" style={{ height: 260, marginTop: 28 }} /></div>;
  if (sessions.length && window.matchMedia('(min-width: 900px)').matches) return <Navigate to={`/sessions/${sessions[0].id}`} replace />;
  if (sessions.length) return <p className="muted">Choose a session to see its observing plan.</p>;
  return (
    <EmptyState title="Plan your first night" action={<Link className="btn btn--primary" to="/sessions/new">Create a session</Link>}>
      Create a session for the night you're going out, then add objects from the catalog. Zenith puts them in order of when each one is highest.
    </EmptyState>
  );
}
