import { useRegisterSW } from 'virtual:pwa-register/react';
import { useInstallPrompt } from '../hooks/useInstallPrompt.js';
import { useEffect, useState } from 'react';
import { storage } from '../services/storage.js';

/** "New version available" (cache invalidation) and "Install Zenith" prompts. */
export default function PwaPrompts() {
  const { needRefresh: [needRefresh, setNeedRefresh], offlineReady: [offlineReady, setOfflineReady], updateServiceWorker } = useRegisterSW();
  const { canInstall, install } = useInstallPrompt();
  const [hideInstall, setHideInstall] = useState(false);
  // the offline note is shown once ever, not on every visit
  const [seenOffline] = useState(() => storage.get('offlineNoted', false));
  const closeOffline = () => setOfflineReady(false);
  useEffect(() => { if (offlineReady) storage.set('offlineNoted', true); }, [offlineReady]);

  return (
    <div className="pwa-prompts" aria-live="polite">
      {needRefresh && (
        <div className="pwa-card" role="status">
          <span>A new version of Zenith is ready.</span>
          <button type="button" className="btn btn--small btn--primary" onClick={() => updateServiceWorker(true)}>Reload</button>
          <button type="button" className="icon-btn" aria-label="Later" onClick={() => setNeedRefresh(false)}>×</button>
        </div>
      )}
      {offlineReady && !needRefresh && !seenOffline && (
        <div className="pwa-card" role="status">
          <span>Zenith is saved on this device and works offline.</span>
          <button type="button" className="icon-btn" aria-label="Dismiss" onClick={closeOffline}>×</button>
        </div>
      )}
      {canInstall && !hideInstall && (
        <div className="pwa-card">
          <span>Install Zenith to open it from your home screen, even without a signal.</span>
          <button type="button" className="btn btn--small" onClick={install}>Install</button>
          <button type="button" className="link" onClick={() => setHideInstall(true)}>Not now</button>
        </div>
      )}
    </div>
  );
}
