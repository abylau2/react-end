import { Link } from 'react-router-dom';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';
import { useUserData } from '../context/UserDataContext.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

/** Dedicated offline page; failing data requests also show the same message through ErrorState. */
export default function OfflinePage() {
  useDocumentTitle('Offline');
  const online = useOnlineStatus();
  const { favorites, observations } = useUserData();
  return (
    <div className="container page">
      <h1 className="page-title">{online ? "You're back online" : "You're offline"}</h1>
      <p className="lede">{online ? 'Everything works again.' : 'Zenith kept the pages you opened, your favorites and your log on this device. New catalog searches need a connection.'}</p>
      <dl className="facts" style={{ maxWidth: 520, marginTop: 32 }}>
        <div><dt>Favorites on this device</dt><dd>{favorites.length}</dd></div>
        <div><dt>Objects in your log</dt><dd>{observations.length}</dd></div>
      </dl>
      <div className="state__actions" style={{ marginTop: 32 }}>
        <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>Try again</button>
        <Link className="link" to="/sessions">Open saved sessions</Link>
      </div>
    </div>
  );
}
