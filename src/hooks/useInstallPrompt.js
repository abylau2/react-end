import { useCallback, useEffect, useState } from 'react';

/** Captures the browser's install prompt so the app can offer "Install" at a good moment. */
export function useInstallPrompt() {
  const [event, setEvent] = useState(null);
  const [installed, setInstalled] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(display-mode: standalone)').matches);
  useEffect(() => {
    const onPrompt = (e) => { e.preventDefault(); setEvent(e); };
    const onInstalled = () => { setInstalled(true); setEvent(null); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
  }, []);
  const install = useCallback(async () => {
    if (!event) return false;
    event.prompt();
    const { outcome } = await event.userChoice;
    setEvent(null);
    return outcome === 'accepted';
  }, [event]);
  return { canInstall: Boolean(event) && !installed, installed, install };
}
