import { useEffect, useRef, useState } from 'react';
import Eyepiece from './Eyepiece.jsx';
import { DepthPhoto } from '../features/fx/depthPhoto.js';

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

/**
 * The big eyepiece on an object page; its picture is the target of the fly-in from the catalog.
 * With `depth`, the stars in the photo are lifted onto layers that shift with the pointer.
 */
/** Coordinates written on the rim, like the setting circles of a telescope mount. */
function RingLabels({ id, ra, dec }) {
  const arc = `ring-${id}`;
  return (
    <svg className="scope__ring" viewBox="0 0 600 600" aria-hidden="true">
      <path id={arc} d="M10 300a290 290 0 1 1 580 0" fill="none" />
      <text fontFamily="IBM Plex Sans Condensed, sans-serif" fontSize="15" fill="#98A2C3" letterSpacing="1"><textPath href={`#${arc}`} startOffset="50%" textAnchor="middle" dy="-12">RA {ra}</textPath></text>
      <text x="598" y="292" textAnchor="end" fontFamily="IBM Plex Sans Condensed, sans-serif" fontSize="15" fill="#98A2C3">Dec {dec}</text>
      <line x1="300" y1="30" x2="300" y2="58" stroke="#ff6a4d" strokeWidth="1.5" />
      <text x="300" y="76" textAnchor="middle" fontFamily="IBM Plex Sans, sans-serif" fontSize="12" fill="#ff6a4d">north</text>
    </svg>
  );
}

export default function ObjectScope({ object, credit, alt, depth = false, ra, dec }) {
  const figRef = useRef(null);
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!depth || !object.image) return undefined;
    const engine = new DepthPhoto(canvasRef.current, object.image, { onReady: () => setReady(true) });
    const move = (e) => {
      const r = figRef.current?.getBoundingClientRect();
      if (!r) return;
      engine.point((e.clientX - r.left - r.width / 2) / (r.width * 0.6), (e.clientY - r.top - r.height / 2) / (r.height * 0.6));
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => { window.removeEventListener('pointermove', move); engine.destroy(); };
  }, [depth, object.image]);

  return (
    <figure ref={figRef} className={`obj-hero__figure scope ${ready ? 'has-depth' : ''}`}>
      <div className="obj-hero__view">
        <Eyepiece object={object} style={{ width: '100%', height: '100%' }} alt={alt} />
        {depth && <canvas ref={canvasRef} className="scope__depth" aria-hidden="true" />}
        <span className="scope__glare" aria-hidden="true" />
      </div>
      <Reticle />
      {ra && dec && <RingLabels id={object.id} ra={ra} dec={dec} />}
      {credit && <figcaption className="obj-hero__credit">Image: {credit}</figcaption>}
    </figure>
  );
}
