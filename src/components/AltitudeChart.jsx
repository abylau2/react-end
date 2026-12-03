import { useMemo } from 'react';
import { fmtTime } from '../utils/format.js';

/** Altitude of one object through the night, with the 30° line and moonlight shaded. */
export default function AltitudeChart({ samples, night, peakTime, peakAlt, label }) {
  const L = 48, R = 704, T = 16, B = 248;
  const geo = useMemo(() => {
    if (!samples?.length) return null;
    const t0 = samples[0].t, t1 = samples[samples.length - 1].t;
    const X = (t) => L + ((t - t0) / (t1 - t0)) * (R - L);
    const Y = (a) => B - (Math.max(a, 0) / 90) * (B - T);
    const line = samples.map((s, i) => `${i ? 'L' : 'M'}${X(s.t).toFixed(1)} ${Y(s.alt).toFixed(1)}`).join(' ');
    const ticks = [];
    const firstHour = Math.ceil(t0 / 3600000) * 3600000;
    for (let t = firstHour; t <= t1; t += 2 * 3600000) ticks.push({ x: X(t), label: fmtTime(t) });
    const moonFrom = night.moonRise ? Math.max(t0, night.moonRise.getTime()) : null;
    const moonTo = night.moonSet && night.moonSet.getTime() > (moonFrom || t0) ? night.moonSet.getTime() : t1;
    return { X, Y, line, area: `${line} L${R} ${B} L${L} ${B} Z`, ticks, moon: moonFrom ? [X(moonFrom), X(moonTo)] : null };
  }, [samples, night]);
  if (!geo) return null;
  const px = geo.X(new Date(peakTime).getTime()), py = geo.Y(peakAlt);
  return (
    <svg viewBox="0 0 720 300" role="img" aria-label={label} className="alt-chart">
      {geo.moon && <><rect x={geo.moon[0]} y={T} width={Math.max(0, geo.moon[1] - geo.moon[0])} height={B - T} fill="rgba(237,239,247,.06)" /><text x={geo.moon[0] + 6} y="290" fontSize="12" fill="#98A2C3">Moon up</text></>}
      {[0, 30, 60, 90].map((a) => (
        <g key={a}>
          <line x1={L} x2={R} y1={geo.Y(a)} y2={geo.Y(a)} stroke={a === 30 ? '#E7A9C8' : 'rgba(152,162,195,.18)'} strokeDasharray={a === 30 ? '4 5' : undefined} />
          <text x={L - 8} y={geo.Y(a) + 4} textAnchor="end" fontSize="12" fill={a === 30 ? '#E7A9C8' : '#98A2C3'}>{a}°</text>
        </g>
      ))}
      {geo.ticks.map((t) => <text key={t.x} x={t.x} y="272" textAnchor="middle" fontSize="12" fill="#98A2C3">{t.label}</text>)}
      <path d={geo.area} fill="rgba(165,177,242,.14)" />
      <path d={geo.line} fill="none" stroke="#A5B1F2" strokeWidth="2.5" strokeLinejoin="round" className="alt-chart__line" />
      {peakAlt > 0 && <><circle cx={px} cy={py} r="5" fill="#EDEFF7" /><text x={px} y={py + (py < 40 ? 24 : -12)} textAnchor="middle" fontSize="13" fill="#EDEFF7">{peakAlt}° at {fmtTime(peakTime)}</text></>}
    </svg>
  );
}
