import { useEffect, useRef, useState } from 'react';
import Eyepiece from './Eyepiece.jsx';
import './ObjectScope.css';

// An imagined 200 mm Dobsonian with 1200 mm focal length, the most common first big telescope.
const FOCAL = 1200;
const EYEPIECES = [
  { mm: 25, afov: 52, zoom: 1, shift: 0 },
  { mm: 10, afov: 60, zoom: 2.4, shift: 9 }
];

function Reticle() {
  const ticks = Array.from({ length: 72 }, (_, k) => {
    const a = (k / 72) * Math.PI * 2, r2 = k % 6 === 0 ? 278 : 284;
    return <line key={k} x1={300 + 290 * Math.cos(a)} y1={300 + 290 * Math.sin(a)} x2={300 + r2 * Math.cos(a)} y2={300 + r2 * Math.sin(a)} />;
  });
  return (
    <svg className="obj-hero__reticle" viewBox="0 0 600 600" aria-hidden="true">
      <g stroke="rgba(165,177,242,.5)" strokeWidth="1">{ticks}</g>
      <circle cx="300" cy="300" r="290" fill="none" stroke="rgba(152,162,195,.22)" />
    </svg>
  );
}

function fieldNote(object, ep) {
  const mag = Math.round(FOCAL / ep.mm);
  const field = ep.afov / mag; // degrees of sky across the eyepiece
  const fieldTxt = field >= 1 ? `${field.toFixed(1)}°` : `${Math.round(field * 60)}′`;
  const size = object.size?.[0];
  let fit = '';
  if (size) {
    const r = size / 60 / field;
    fit = r > 0.95 ? 'It spills past the edge of the view.' : r > 0.4 ? 'It fills the view with a little dark sky around it.' : r > 0.12 ? 'It sits in the middle with plenty of sky around it.' : 'It is a small spot in the middle of the view.';
  }
  return { mag, text: `${mag}× with a ${ep.mm} mm eyepiece shows ${fieldTxt} of sky. ${fit}` };
}

/**
 * The big eyepiece on an object page. When `live`, the view starts out of focus: drag sideways across it
 * or use the focus slider to bring it sharp, and switch eyepieces to change the magnification.
 */
export default function ObjectScope({ object, live, credit, alt }) {
  const best = 38 + ((object.number || 1) * 37) % 26;
  const [ep, setEp] = useState(0);
  const [focus, setFocus] = useState(best);
  const [touched, setTouched] = useState(false);
  const drag = useRef(null);
  const eyepiece = EYEPIECES[ep];
  const target = best + eyepiece.shift;

  // Once the page has loaded, the view slips out of focus so there is something to do.
  useEffect(() => {
    if (!live) return undefined;
    const id = setTimeout(() => setFocus(Math.min(100, best + 34)), 260);
    return () => clearTimeout(id);
  }, [live, best]);

  const off = Math.abs(focus - target);
  const sharp = off <= 2;
  const blur = Math.min(16, off * 0.4);
  const note = fieldNote(object, eyepiece);

  const onDown = (e) => { if (!live) return; e.preventDefault(); drag.current = { x: e.clientX, f: focus }; e.currentTarget.setPointerCapture(e.pointerId); };
  const onMove = (e) => {
    if (!drag.current) return;
    const w = e.currentTarget.clientWidth || 400;
    setFocus(Math.max(0, Math.min(100, Math.round(drag.current.f + ((e.clientX - drag.current.x) / w) * 70))));
    setTouched(true);
  };
  const onUp = () => { drag.current = null; };

  return (
    <div className={`scope ${live ? 'is-live' : ''} ${sharp ? 'is-sharp' : ''}`}>
      <figure className="obj-hero__figure">
        <div
          className="obj-hero__view"
          style={{ '--blur': `${blur.toFixed(1)}px`, '--zoom': eyepiece.zoom, '--bloat': (1 + off * 0.0025).toFixed(3) }}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        >
          <Eyepiece object={object} style={{ width: '100%', height: '100%' }} alt={alt} />
        </div>
        <Reticle />
        {credit && <figcaption className="obj-hero__credit">Image: {credit}</figcaption>}
      </figure>

      {live && (
        <div className="scope__controls">
          <div className="scope__row">
            <label className="scope__label" htmlFor="scope-focus">Focus</label>
            <input
              id="scope-focus" type="range" min="0" max="100" value={focus} className="scope__knob"
              style={{ '--turn': `${focus * 3}px` }}
              onChange={(e) => { setFocus(Number(e.target.value)); setTouched(true); }}
              aria-valuetext={sharp ? 'In focus' : `${off} steps out of focus`}
            />
          </div>
          <div className="scope__row">
            <span className="scope__label" id="scope-ep">Eyepiece</span>
            <div className="scope__eps" role="radiogroup" aria-labelledby="scope-ep">
              {EYEPIECES.map((x, i) => (
                <button key={x.mm} type="button" role="radio" aria-checked={i === ep} className="scope__ep" onClick={() => setEp(i)}>
                  {x.mm} mm <span>{Math.round(FOCAL / x.mm)}×</span>
                </button>
              ))}
            </div>
          </div>
          <p className="scope__note" aria-live="polite">
            {sharp ? <strong>Sharp. </strong> : touched ? 'Keep turning. ' : 'Drag sideways across the view or use the focus slider to bring it sharp. '}
            {note.text}
          </p>
        </div>
      )}
    </div>
  );
}
