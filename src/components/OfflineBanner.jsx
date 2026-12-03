import { useEffect, useRef, useState } from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';

/** Short message when the connection drops or comes back. */
export default function OfflineBanner() {
  const online = useOnlineStatus();
  const [msg, setMsg] = useState(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; if (online) return undefined; }
    setMsg(online ? 'Back online.' : "You're offline. Saved pages, sessions and favorites still work.");
    if (!online) return undefined;
    const t = setTimeout(() => setMsg(null), 3500);
    return () => clearTimeout(t);
  }, [online]);
  if (!msg) return null;
  return <div className={`net-banner ${online ? 'is-on' : 'is-off'}`} role="status">{msg}</div>;
}
