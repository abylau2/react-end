import { Link, Navigate, useLocation } from 'react-router-dom';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';

/** Error message with a retry button. Shows the offline version when the network is down. */
export function ErrorState({ error, onRetry, title }) {
  const online = useOnlineStatus();
  const location = useLocation();
  const offline = !online || error?.offline;
  // Required data is unreachable without a connection: hand over to the dedicated offline page,
  // which sends the reader back here once the connection returns.
  if (offline) return <Navigate to="/offline" replace state={{ from: location.pathname + location.search }} />;
  return (
    <div className="state" role="alert">
      <h2 className="state__title">{offline ? "You're offline" : title || "That didn't load"}</h2>
      <p className="state__text">
        {offline
          ? 'This page has not been saved on this device yet. Pages you opened before still work, and this one will load when you reconnect.'
          : error?.message || 'Something went wrong while loading. Try again.'}
      </p>
      <div className="state__actions">
        {onRetry && <button type="button" className="btn btn--primary" onClick={onRetry}>Try again</button>}
        <Link className="link" to="/">Back to tonight's sky</Link>
      </div>
    </div>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="state">
      <h2 className="state__title">{title}</h2>
      {children && <p className="state__text">{children}</p>}
      {action && <div className="state__actions">{action}</div>}
    </div>
  );
}

export function PageLoader({ label = 'Loading' }) {
  return (
    <div className="container page" role="status" aria-label={label}>
      <div className="skeleton" style={{ height: 64, width: '45%' }} />
      <div className="skeleton" style={{ height: 18, width: '30%', marginTop: 18 }} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 28, marginTop: 48 }}>
        {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ aspectRatio: '1', borderRadius: '50%' }} />)}
      </div>
    </div>
  );
}
