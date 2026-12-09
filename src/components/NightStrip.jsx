import { useEffect, useMemo, useState } from 'react';
import { fmtTime } from '../utils/format.js';
import { altitude } from '../../shared/astro.js';
import { SITE } from '../services/config.js';

const W = 560, H = 120;

/**
 * One object's height through the night as a small strip: the 30° line, moonlight shaded,
 * its highest point, and a red line at the current time while it is night.
 */
export default function NightStrip({ object, vis, night }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(id); }, []);
  const g = useMemo(() => {
    const s = vis.samples;
    if (!s?.length) return null;
    const t0 = s[0].t, t1 = s[s.length - 1].t;
    const X = (t) => ((t - t0) / (t1 - t0)) * W, Y = (a) => H - (Math.max(a, 0) / 90) * H;
    const line = s.map((p, i) => `${i ? 'L' : 'M'}${X(p.t).toFixed(1)} ${Y(p.alt).toFixed(1)}`).join(' ');
    const ticks = [];
    for (let t = Math.ceil(t0 / 10800000) * 10800000; t <= t1; t += 10800000) ticks.push({ x: (X(t) / W) * 100, label: fmtTime(t) });
    const moonFrom = night.moonRise ? Math.max(t0, night.moonRise.getTime()) : null;
    const moonTo = night.moonSet && night.moonSet.getTime() > (moonFrom || t0) ? night.moonSet.getTime() : t1;
    return { t0, t1, X, Y, line, area: `${line} L${W} ${H} L0 ${H} Z`, ticks, moon: moonFrom && moonFrom < t1 ? [X(moonFrom), X(moonTo)] : null };
  }, [vis, night]);
  if (!g) return null;
  const inNight = now > g.t0 && now < g.t1;
  const nowAlt = inNight ? Math.round(altitude(object.ra, object.dec, new Date(now), SITE.lat, SITE.lon)) : null;
  const nowPct = inNight ? (g.X(now) / W) * 100 : null;
  return (
    <div className="nstrip">
      <div className="nstrip__plot">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="nstrip__svg" role="img"
          aria-label={`Height of ${object.id} through the night: highest ${vis.peakAlt}° at ${fmtTime(vis.peakTime)}.`}>
          {g.moon && <rect x={g.moon[0]} y="0" width={Math.max(0, g.moon[1] - g.moon[0])} height={H} fill="rgba(237,239,247,.05)" />}
          <line x1="0" x2={W} y1={g.Y(30)} y2={g.Y(30)} stroke="rgba(231,169,200,.45)" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" />
          <path d={g.area} fill="rgba(165,177,242,.13)" />
          <path d={g.line} fill="none" stroke="#a5b1f2" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="nstrip__axis" style={{ top: `${(g.Y(30) / H) * 100}%` }}>30°</span>
        <span className="nstrip__peak" style={{ left: `${(g.X(new Date(vis.peakTime).getTime()) / W) * 100}%`, top: `${(g.Y(vis.peakAlt) / H) * 100}%` }}>
          <span className="nstrip__peak-dot" /><span className="nstrip__peak-text num">{vis.peakAlt}° at {fmtTime(vis.peakTime)}</span>
        </span>
        {inNight && (
          <span className="nstrip__now" style={{ left: `${nowPct}%` }}>
            <span className="nstrip__now-text num">Now, {nowAlt > 0 ? `${nowAlt}° up` : 'below the horizon'}</span>
          </span>
        )}
      </div>
      <div className="nstrip__ticks num" aria-hidden="true">{g.ticks.map((t) => <span key={t.x} style={{ left: `${t.x}%` }}>{t.label}</span>)}</div>
      {g.moon && <p className="nstrip__note">The pale band is moonlight, {Math.round(night.moonIllumination * 100)}% lit.</p>}
    </div>
  );
}
