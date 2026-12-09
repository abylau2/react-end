import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SITE } from '../../services/config.js';
import { MESSIER_LITE } from './messierLite.js';
import { PlanisphereEngine } from './planisphereEngine.js';
import './Planisphere.css';

const OBJECTS = MESSIER_LITE.map(([id, name, ra, dec]) => ({ id, name, ra, dec }));
const fmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: SITE.timeZone });
const dayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: SITE.timeZone });
const clockFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: SITE.timeZone });

/** A planisphere for Almaty: drag the star wheel to any hour, tap a pink ring to open that Messier object. */
export default function Planisphere() {
  const cvRef = useRef(null);
  const engRef = useRef(null);
  const navigate = useNavigate();
  const [shown, setShown] = useState({ date: new Date(), up: [] });
  const [hover, setHover] = useState(null);
  const press = useRef(null);

  useEffect(() => {
    const eng = new PlanisphereEngine({
      site: SITE, objects: OBJECTS,
      onChange: (date, vis) => setShown({ date, up: vis.filter((o) => o.alt >= 30).sort((a, b) => b.alt - a.alt).slice(0, 4) }),
      onSelect: (o) => navigate('/catalog/' + o.id)
    });
    eng.mount(cvRef.current); engRef.current = eng;
    return () => eng.destroy();
  }, [navigate]);

  const pos = (e) => { const r = cvRef.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const down = (e) => { const [x, y] = pos(e); press.current = { x, y, moved: false }; cvRef.current.setPointerCapture?.(e.pointerId); engRef.current.pointerDown(x, y); };
  const move = (e) => {
    const [x, y] = pos(e), p = press.current;
    if (p && Math.hypot(x - p.x, y - p.y) > 4) p.moved = true;
    if (!p) { const hit = engRef.current.pointerMove(x, y); setHover(hit ? { ...hit } : null); return; }
    engRef.current.pointerMove(x, y);
  };
  const up = (e) => { const [x, y] = pos(e); const p = press.current; press.current = null; engRef.current.pointerUp(x, y, p ? p.moved : true); };
  const key = (e) => {
    const step = e.shiftKey ? 2 : 0.25;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); engRef.current.nudge(step); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); engRef.current.nudge(-step); }
    else if (e.key === 'Home') { e.preventDefault(); engRef.current.now(); }
  };
  const offH = (shown.date.getTime() - Date.now()) / 3600e3;
  const label = fmt.format(shown.date);

  return (
    <figure className="plani">
      <div className="plani__wheel">
        <canvas
          ref={cvRef} className={`plani__cv ${hover ? 'is-hot' : ''}`} tabIndex={0} role="slider"
          aria-label="Planisphere for Almaty. Use the arrow keys to turn the sky, Home to return to now."
          aria-valuemin={-24} aria-valuemax={24} aria-valuenow={Math.round(offH * 4) / 4} aria-valuetext={label}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => setHover(null)} onKeyDown={key}
        />
        {hover && <span className="plani__tip" style={{ left: hover.x, top: hover.y }}>{hover.id}<small>{hover.name} · {Math.round(hover.alt)}°</small></span>}
      </div>
      <figcaption className="plani__cap">
        <div className="plani__time">
          <span className="plani__when"><span>{dayFmt.format(shown.date)}</span><span className="plani__clock">{clockFmt.format(shown.date)}</span></span>
          {Math.abs(offH) > 0.05 && <button type="button" className="plani__now" onClick={() => engRef.current.now()}>Back to now</button>}
        </div>
        <p className="plani__up">
          {shown.up.length ? <>High over Almaty: {shown.up.map((o, i) => <span key={o.id}>{i ? ', ' : ''}<b>{o.id}</b></span>)}</> : 'Nothing from the catalog above 30° at this hour.'}
        </p>
        <p className="plani__hint">Turn the wheel. Pink rings are Messier objects; tap one to open it.</p>
      </figcaption>
    </figure>
  );
}
