import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Eyepiece from './Eyepiece.jsx';
import { fmtTime } from '../utils/format.js';

const W = 1200, H = 520, L = 90, R = 1170, T = 60, B = 450;

/**
 * Each object sits at its highest point of the night: across is the clock, up is altitude.
 * Faint arcs show the whole path; hovering an object highlights its own.
 * items: [{ object, night: objectNight result }]
 */
export default function TonightChart({ items, night }) {
  const [hover, setHover] = useState(null);
  const geo = useMemo(() => {
    const t0 = night.sunset.getTime(), t1 = night.sunrise.getTime();
    const X = (t) => L + ((t - t0) / (t1 - t0)) * (R - L);
    const Y = (a) => B - (Math.max(a, 0) / 90) * (B - T);
    const ticks = [];
    for (let t = Math.ceil(t0 / 7200000) * 7200000; t <= t1; t += 7200000) ticks.push({ x: X(t), label: fmtTime(t) });
    const moonFrom = night.moonRise ? X(night.moonRise.getTime()) : null;
    const moonTo = night.moonSet && night.moonRise && night.moonSet > night.moonRise ? X(night.moonSet.getTime()) : R;
    const placed = [];
    const nodes = items.map(({ object, night: v }) => {
      const d = Math.round(Math.min(104, 58 + Math.sqrt(object.size ? object.size[0] : 4) * 4));
      const x = X(v.peakTime.getTime()), y = Y(v.peakAlt);
      // Labels go right unless near the edge or about to hit a neighbour; then left, then below.
      let side = x > R - 260 ? 'left' : 'right';
      if (side === 'right' && items.some((o) => o.object.id !== object.id && (() => { const ox = X(o.night.peakTime.getTime()), oy = Y(o.night.peakAlt); return ox > x && ox - x < 330 && Math.abs(oy - y) < 90; })())) side = placed.some((p) => x - p.x < 330 && x > p.x && Math.abs(p.y - y) < 90) ? 'below' : 'left';
      placed.push({ x, y });
      const arc = v.samples.map((s, i) => `${i ? 'L' : 'M'}${X(s.t).toFixed(1)} ${Y(s.alt).toFixed(1)}`).join(' ');
      return { object, v, d, x, y, side, arc };
    });
    return { X, Y, ticks, moonFrom, moonTo, nodes };
  }, [items, night]);

  const byPeak = [...geo.nodes].sort((a, b) => a.v.peakTime - b.v.peakTime);
  return (
    <>
    <ol className="tchart-list">
      {byPeak.map((n) => (
        <li key={n.object.id}>
          <Link to={`/catalog/${n.object.id}`} className="tchart-list__row">
            <span className="tchart-list__time num">{fmtTime(n.v.peakTime)}</span>
            <Eyepiece object={n.object} style={{ width: 56, height: 56 }} />
            <span className="tchart__label tchart-list__label">
              <span className="tchart__name">{n.object.name || n.object.id}</span>
              <span className="tchart__peak num">{n.object.id}, {n.v.peakAlt}° up at its highest</span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
    <div className="tchart-scroll">
      <div className="tchart" style={{ aspectRatio: `${W} / ${H}` }}>
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className="tchart__svg">
          {geo.moonFrom !== null && geo.moonTo > geo.moonFrom && (
            <>
              <rect x={geo.moonFrom} y={T} width={geo.moonTo - geo.moonFrom} height={B - T} fill="rgba(237,239,247,.045)" />
              <text x={geo.moonFrom + 10} y={T - 10} fontSize="13" fill="#98A2C3">Moon up from {fmtTime(night.moonRise)}</text>
            </>
          )}
          {[[0, 'rgba(152,162,195,.35)', null, 'Horizon'], [30, 'rgba(231,169,200,.55)', '4 5', '30°'], [60, 'rgba(152,162,195,.14)', null, '60°']].map(([a, c, dash, label]) => (
            <g key={a}><line x1={L} x2={R} y1={geo.Y(a)} y2={geo.Y(a)} stroke={c} strokeDasharray={dash || undefined} /><text x={L - 8} y={geo.Y(a) + 4} textAnchor="end" fontSize="12" fill="#98A2C3">{label}</text></g>
          ))}
          {geo.ticks.map((t) => <text key={t.x} x={t.x} y={B + 32} textAnchor="middle" fontSize="13" fill="#98A2C3">{t.label}</text>)}
          {geo.nodes.map((n) => (
            <path key={n.object.id} d={n.arc} fill="none" stroke="#A5B1F2" strokeWidth={hover === n.object.id ? 2 : 1.2} strokeOpacity={hover ? (hover === n.object.id ? 0.95 : 0.12) : 0.3} style={{ transition: 'stroke-opacity .3s' }} />
          ))}
        </svg>
        {geo.nodes.map((n) => (
          <Link
            key={n.object.id}
            to={`/catalog/${n.object.id}`}
            className={`tchart__node tchart__node--${n.side}`}
            style={{ left: `${(n.x / W) * 100}%`, top: `${(n.y / H) * 100}%`, width: `${(n.d / W) * 100}%` }}
            onPointerEnter={() => setHover(n.object.id)}
            onPointerLeave={() => setHover(null)}
            onFocus={() => setHover(n.object.id)}
            onBlur={() => setHover(null)}
            aria-label={`${n.object.name || n.object.id}, highest at ${fmtTime(n.v.peakTime)}, ${n.v.peakAlt} degrees. Open details.`}
          >
            <Eyepiece object={n.object} style={{ width: '100%', height: 'auto', aspectRatio: '1' }} />
            <span className="tchart__label">
              <span className="tchart__name">{n.object.name || n.object.id}</span>
              <span className="tchart__peak num">{n.object.id}, highest at {fmtTime(n.v.peakTime)}, {n.v.peakAlt}°</span>
            </span>
          </Link>
        ))}
      </div>
    </div>
    </>
  );
}
