import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import './fx.css';

/** Observatory dome slit: on every page change the two dome halves part to reveal the new page. */
export default function DomeShutter() {
  const { pathname, state } = useLocation();
  const fly = !!state?.fly;
  const first = useRef(true);
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (fly && document.startViewTransition) return;
    setRun((n) => n + 1);
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!run) return null;
  return (
    <div key={run} className="dome" aria-hidden="true">
      <span className="dome__half dome__half--l" />
      <span className="dome__half dome__half--r" />
      <span className="dome__slit" />
    </div>
  );
}
