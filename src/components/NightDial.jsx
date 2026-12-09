import { useMemo, useState } from 'react';
import { altitude, nightInfo, tonightDate, ALMATY } from '../../shared/astro.js';
import { fmtTime } from '../utils/format.js';

const TARGETS = [
  { id: 'M42', name: 'Orion Nebula', ra: 5.588, dec: -5.39 },
  { id: 'M45', name: 'Pleiades', ra: 3.79, dec: 24.12 },
  { id: 'M31', name: 'Andromeda Galaxy', ra: 0.712, dec: 41.27 },
  { id: 'M13', name: 'Hercules Cluster', ra: 16.695, dec: 36.46 }
];
const W = 640, H = 220, PAD = 28;

/** Drag the time of night and watch one object rise, peak and set. The same maths the catalog uses. */
export default function NightDial() {
  const night = useMemo(() => nightInfo(tonightDate()), []);
  const t0 = night.sunset.getTime(), t1 = night.sunrise.getTime();
  const [pick, setPick] = useState(0);
  const [k, setK] = useState(0.35);
  const o = TARGETS[pick];
  const alt = (t) => altitude(o.ra, o.dec, new Date(t), ALMATY.lat, ALMATY.lon);
  const pts = useMemo(() => Array.from({ length: 61 }, (_, i) => { const t = t0 + (t1 - t0) * (i / 60); return [t, alt(t)]; }), [pick, t0, t1]); // eslint-disable-line react-hooks/exhaustive-deps
  const X = (i) => PAD + (W - 2 * PAD) * (i / 60), Y = (a) => H - PAD - (Math.max(-10, Math.min(90, a)) + 10) / 100 * (H - 2 * PAD);
  const t = t0 + (t1 - t0) * k, a = alt(t);
  const d = pts.map(([, v], i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
  const state = a < 0 ? 'below the horizon' : a < 30 ? 'low, hazy and hard to see' : 'high enough for a good look';
  return (
    <div className="dial">
      <div className="dial__tabs" role="group" aria-label="Object">
        {TARGETS.map((x, i) => <button key={x.id} type="button" aria-pressed={i === pick} onClick={() => setPick(i)}><span className="mnum">{x.id}</span> {x.name}</button>)}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="dial__svg" role="img" aria-label={`Altitude of ${o.name} through tonight`}>
        <line x1={PAD} x2={W - PAD} y1={Y(0)} y2={Y(0)} className="dial__h" />
        <line x1={PAD} x2={W - PAD} y1={Y(30)} y2={Y(30)} className="dial__30" />
        <text x={W - PAD} y={Y(30) - 6} textAnchor="end" className="dial__lbl">30°</text>
        <path d={d} className="dial__curve" key={pick} pathLength="1" />
        <line x1={PAD + (W - 2 * PAD) * k} x2={PAD + (W - 2 * PAD) * k} y1="8" y2={H - 8} className="dial__now" />
        <circle cx={PAD + (W - 2 * PAD) * k} cy={Y(a)} r="6" className="dial__dot" />
      </svg>
      <input type="range" min="0" max="1" step="0.002" value={k} onChange={(e) => setK(+e.target.value)} className="dial__range" aria-label="Time of night" aria-valuetext={fmtTime(new Date(t))} />
      <p className="dial__read"><b className="num">{fmtTime(new Date(t))}</b> {o.name} is <b className="num">{Math.max(0, Math.round(a))}°</b> up: {state}.</p>
    </div>
  );
}
