import { Link, useRouteError } from 'react-router-dom';

/** Last-resort error screen, for example when a lazy page can't be downloaded offline. */
export default function RouteError() {
  const err = useRouteError();
  const offline = typeof navigator !== 'undefined' && !navigator.onLine;
  return (
    <div className="container page">
      <h1 className="page-title">{offline ? "You're offline" : 'Something went wrong'}</h1>
      <p className="lede">{offline ? "This page hasn't been saved on this device yet. It will open when you reconnect." : err?.message || 'An unexpected error happened.'}</p>
      <div className="state__actions" style={{ marginTop: 28 }}>
        <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>Reload</button>
        {offline ? <Link className="link" to="/offline">What still works offline</Link> : <Link className="link" to="/">Back to tonight's sky</Link>}
      </div>
    </div>
  );
}
