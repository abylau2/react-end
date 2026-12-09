import { useEffect, useMemo, useState } from 'react';
import Reveal from './Reveal.jsx';
import Eyepiece from './Eyepiece.jsx';
import FlyLink from '../features/fly/FlyLink.jsx';
import { fmtTime } from '../utils/format.js';

const HUE = { galaxy: '#b9a7ff', globular: '#ffcf8a', open: '#8ecbff', nebula: '#ff8fb8', planetary: '#7be0d0', other: '#cdd3ff' };
const W = 1200, H = 520, L = 90, R = 1170, T = 60, B = 450;

/**
 * Each object sits at its highest point of the night: across is the clock, up is altitude.
 * Faint arcs show the whole path; hovering an object highlights its own.
 * items: [{ object, night: objectNight result }]
 */
export default function TonightChart({ items, night }) {
  const [hover, setHover] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(id); }, []);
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
      const hue = HUE[object.type] || HUE.other;
      const area = `${arc} L${X(v.samples[v.samples.length - 1].t).toFixed(1)} ${B} L${X(v.samples[0].t).toFixed(1)} ${B} Z`;
      return { object, v, d, x, y, side, arc, area, hue };
    });
    return { X, Y, ticks, moonFrom, moonTo, nodes, t0, t1 };
  }, [items, night]);
  const inNight = now >= geo.t0 && now <= geo.t1;
  const nowX = geo.X(now);
  const altAt = (n) => { const ss = n.v.samples; for (let i = 1; i < ss.length; i++) if (ss[i].t >= now) { const k = (now - ss[i - 1].t) / (ss[i].t - ss[i - 1].t || 1); return ss[i - 1].alt + (ss[i].alt - ss[i - 1].alt) * k; } return ss[ss.length - 1].alt; };

  const byPeak = [...geo.nodes].sort((a, b) => a.v.peakTime - b.v.peakTime);
  return (
    <>
    <ol className="tchart-list">
      {byPeak.map((n) => (
        <li key={n.object.id}>
          <FlyLink object={n.object} className="tchart-list__row">
            <span className="tchart-list__time num">{fmtTime(n.v.peakTime)}</span>
            <Eyepiece object={n.object} style={{ width: 56, height: 56 }} />
            <span className="tchart__label tchart-list__label">
              <span className="tchart__name">{n.object.name || n.object.id}</span>
              <span className="tchart__peak num">{n.object.id}, {n.v.peakAlt}° up at its highest</span>
            </span>
          </FlyLink>
        </li>
      ))}
    </ol>
    <Reveal className="tchart-scroll">
      <div className="tchart" style={{ aspectRatio: `${W} / ${H}` }}>
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className="tchart__svg">
          <defs>
            <linearGradient id="tc-sky" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#ff9a6a" stopOpacity=".2" /><stop offset=".18" stopColor="#6a4aa8" stopOpacity=".1" /><stop offset=".5" stopColor="#1a2a7a" stopOpacity=".05" /><stop offset=".85" stopColor="#6a4aa8" stopOpacity=".1" /><stop offset="1" stopColor="#ff9a6a" stopOpacity=".2" /></linearGradient>
            {geo.nodes.map((n) => <linearGradient key={n.object.id} id={`tc-${n.object.id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={n.hue} stopOpacity=".34" /><stop offset="1" stopColor={n.hue} stopOpacity="0" /></linearGradient>)}
          </defs>
          <rect x={L} y={T} width={R - L} height={B - T} fill="url(#tc-sky)" />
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
          {geo.nodes.map((n, i) => (
            <g key={n.object.id} style={{ opacity: hover ? (hover === n.object.id ? 1 : 0.14) : 1, transition: 'opacity .35s' }}>
              <path d={n.area} fill={`url(#tc-${n.object.id})`} className="tchart__area" style={{ animationDelay: `${0.3 + i * 0.12}s` }} />
              <path d={n.arc} fill="none" stroke={n.hue} strokeWidth={hover === n.object.id ? 2.6 : 1.8} pathLength="1" className="tchart__arc" style={{ animationDelay: `${i * 0.12}s`, filter: `drop-shadow(0 0 5px ${n.hue}99)` }} />
              {inNight && <circle cx={nowX} cy={geo.Y(altAt(n))} r="4.5" fill={n.hue} className="tchart__rider" opacity={altAt(n) > 0 ? 1 : 0} />}
            </g>
          ))}
          {inNight && <g><line x1={nowX} x2={nowX} y1={T - 6} y2={B} stroke="#ff6a4d" strokeWidth="1.4" strokeOpacity=".8" strokeDasharray="3 4" /><text x={nowX + 8} y={T - 10} fontSize="13" fill="#ff9d86">Now {fmtTime(now)}</text></g>}
        </svg>
        {geo.nodes.map((n) => (
          <FlyLink
            key={n.object.id}
            object={n.object}
            className={`tchart__node tchart__node--${n.side}`}
            style={{ '--c': n.hue, left: `${(n.x / W) * 100}%`, top: `${(n.y / H) * 100}%`, width: `${(n.d / W) * 100}%` }}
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
          </FlyLink>
        ))}
      </div>
    </Reveal>
    </>
  );
}
