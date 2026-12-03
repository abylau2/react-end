import { useState } from 'react';
import { isFirebaseConfigured } from '../services/config.js';

/** Visible only when Firebase keys are missing, so nobody mistakes demo storage for the real thing. */
export default function DemoBanner() {
  const [hidden, setHidden] = useState(false);
  if (isFirebaseConfigured || hidden) return null;
  return (
    <div className="demo-banner" role="note">
      <span>Demo mode: Firebase isn't connected yet, so accounts and sessions are saved in this browser only.</span>
      <button type="button" className="icon-btn" aria-label="Hide demo notice" onClick={() => setHidden(true)}>×</button>
    </div>
  );
}
