import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { altitude } from '../../shared/astro.js';
import { SITE } from '../services/config.js';
import { fmtTime } from '../utils/format.js';
import { useReducedMotion } from '../hooks/useReducedMotion.js';
import './NightPaths.css';

const STEP = 5 * 60000;
let _s = 11;
const _r = () => ((_s = (_s * 16807) % 2147483647) / 2147483647);
const STARS = Array.from({ length: 110 }, () => [Math.round(_r() * 1200), Math.round(_r() * 250), [0.5, 0.7, 0.9][Math.floor(_r() * 3)]]);

/** A jagged ridge line along the bottom, seeded so it never changes between renders. */
function ridgePath(W, base) {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pts = [];
  for (let x = 0; x <= W + 40; x += [26, 34, 42][Math.floor(rnd() * 3)]) {
    pts.push([x, base - 4 - rnd() * 20 - 14 * Math.exp(-(((x - W * 0.22) / 120) ** 2)) - 18 * Math.exp(-(((x - W * 0.8) / 140) ** 2))]);
  }
  return pts;
}

/**
 * Objects crossing tonight's sky. Each object's altitude through the night is an arc; the best part of it
 * is drawn in lavender. A playhead runs through the night and every object floats along its own arc as a
 * soft photograph, swelling at its highest point. Motion is written straight to the DOM (transform only)
 * from one animation frame loop, which stops when the chart is off screen, the tab is hidden, or the
 * visitor prefers reduced motion.
 *
 * variant "many": several objects, labels at their peaks. variant "single": one object over the Alatau
 * ridge, with plain-language moments (clears the ridge, best view, sinks into the haze, sets).
 */
export default function NightPaths({ items, night, variant = 'many', minAlt = 30, loopSeconds = 14, onActive, label, sky = false }) {
  const single = variant === 'single';
  const scenic = single || sky;
  const W = 1200, H = single ? 340 : sky ? 300 : 270;
  const base = single ? 280 : sky ? 258 : H - 8;
  const reduce = useReducedMotion();
  const wrapRef = useRef(null);
  const moverRefs = useRef([]);
  const headRef = useRef(null), headLabelRef = useRef(null);
  const activeRef = useRef(null);
  const onActiveRef = useRef(onActive);
  onActiveRef.current = onActive;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(id); }, []);

  const geo = useMemo(() => {
    if (!night?.sunset || !night?.sunrise || !items?.length) return null;
    const t0 = night.sunset.getTime(), t1 = night.sunrise.getTime();
    const n = Math.floor((t1 - t0) / STEP) + 1;
    const tracks = items.map((o) => {
      const alts = new Float32Array(n);
      let peak = 0;
      for (let i = 0; i < n; i++) {
        alts[i] = altitude(o.ra, o.dec, new Date(t0 + i * STEP), SITE.lat, SITE.lon);
        if (alts[i] > alts[peak]) peak = i;
      }
      return { o, alts, peak };
    });
    const maxAlt = single ? Math.max(50, tracks[0].alts[tracks[0].peak] + 22) : Math.max(40, ...tracks.map((t) => t.alts[t.peak])) + (sky ? 22 : 8);
    const X = (i) => (i / (n - 1)) * W;
    const Y = (a) => base - (Math.max(a, single ? -6 : 0) / maxAlt) * (base - (single ? 30 : 34));
    const paths = tracks.map((tr) => {
      const pts = [];
      for (let i = 0; i < n; i++) if (single || tr.alts[i] > 0) pts.push(`${X(i).toFixed(1)} ${Y(tr.alts[i]).toFixed(1)}`);
      let best = [];
      for (let i = 0; i < n; i++) {
        const inBest = single ? tr.alts[i] >= minAlt : Math.abs(i - tr.peak) <= 12 && tr.alts[i] > 0;
        if (inBest) best.push(`${X(i).toFixed(1)} ${Y(tr.alts[i]).toFixed(1)}`);
      }
      return { arc: pts.length ? 'M' + pts.join(' L') : '', best: best.length > 1 ? 'M' + best.join(' L') : '' };
    });
    const hours = [];
    for (let t = Math.ceil(t0 / 3600000) * 3600000; t <= t1; t += 3600000) {
      const h = new Date(t).getUTCHours() + SITE.tzOffsetMin / 60;
      if (Math.round(h) % 2 === 0) hours.push({ x: ((t - t0) / (t1 - t0)) * 100, label: `${(Math.round(h) + 24) % 24}h` });
    }
    const ridge = scenic ? ridgePath(W, base) : null;
    return { t0, t1, n, tracks, paths, X, Y, hours, ridge, maxAlt };
  }, [items, night, single, base, minAlt]);

  // single-object moments in plain words
  const moments = useMemo(() => {
    if (!single || !geo) return null;
    const { alts, peak } = geo.tracks[0];
    const at = (i) => geo.t0 + i * STEP;
    const cross = (th, dir) => { for (let i = 1; i < geo.n; i++) if (dir > 0 ? alts[i - 1] < th && alts[i] >= th : alts[i - 1] >= th && alts[i] < th) return i; return null; };
    return { rise: cross(5, 1), up: cross(minAlt, 1), down: cross(minAlt, -1), set: cross(0, -1), peak, at };
  }, [single, geo, minAlt]);

  useEffect(() => {
    if (!geo) return undefined;
    const wrap = wrapRef.current;
    let size = { w: wrap.clientWidth, h: wrap.clientHeight };
    const ro = new ResizeObserver(() => { size = { w: wrap.clientWidth, h: wrap.clientHeight }; if (stillIndex !== null) paint(stillIndex); });
    ro.observe(wrap);
    const paint = (fi) => {
      const i = Math.min(geo.n - 1, Math.max(0, fi)), i0 = Math.floor(i), f = i - i0, i1 = Math.min(geo.n - 1, i0 + 1);
      const px = (i / (geo.n - 1)) * size.w;
      let best = null, bestG = 0;
      geo.tracks.forEach((tr, k) => {
        const el = moverRefs.current[k];
        if (!el) return;
        const a = tr.alts[i0] * (1 - f) + tr.alts[i1] * f;
        const g = Math.exp(-(((i - tr.peak) / 12) ** 2));
        if (g > bestG && a > 0) { bestG = g; best = tr.o.id; }
        const s = single ? 0.55 + Math.max(a, 0) / 60 : 0.45 + Math.max(a, 0) / 220 + g * 0.55;
        const op = a <= 0 ? 0 : Math.min(1, a / 8) * (single ? (a < minAlt ? 0.75 : 1) : 0.55 + 0.45 * g);
        const py = (geo.Y(a) / H) * size.h;
        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%) scale(${s.toFixed(3)})`;
        el.style.opacity = op.toFixed(2);
        const tag = el.querySelector('.np__tag');
        if (tag) tag.textContent = `${fmtTime(geo.t0 + i * STEP)}, ${Math.max(0, Math.round(a))}°`;
      });
      if (headRef.current) headRef.current.style.transform = `translate3d(${px.toFixed(1)}px, 0, 0)`;
      if (headLabelRef.current) headLabelRef.current.textContent = fmtTime(geo.t0 + i * STEP);
      const act = bestG > 0.5 ? best : null;
      if (act !== activeRef.current) { activeRef.current = act; onActiveRef.current?.(act); }
    };
    // still frame: now if it is night, otherwise the first object's best moment
    const nowMs = Date.now();
    const nowI = nowMs > geo.t0 && nowMs < geo.t1 ? (nowMs - geo.t0) / STEP : geo.tracks[0].peak;
    let stillIndex = reduce ? nowI : null;
    if (reduce) { paint(nowI); return () => ro.disconnect(); }

    let raf = 0, visible = false, last = 0, phase = nowI / (geo.n - 1);
    const loop = (ts) => {
      if (last) phase = (phase + (ts - last) / (loopSeconds * 1000)) % 1;
      last = ts;
      paint(phase * (geo.n - 1));
      raf = requestAnimationFrame(loop);
    };
    const run = () => { if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } };
    const stop = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; } };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? run() : stop(); }, { rootMargin: '80px' });
    io.observe(wrap);
    const vis = () => (document.hidden ? stop() : run());
    document.addEventListener('visibilitychange', vis);
    paint(nowI);
    return () => { stop(); io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', vis); };
  }, [geo, reduce, loopSeconds, single, minAlt, H]);

  if (!geo) return null;
  const inNight = now > geo.t0 && now < geo.t1;
  const nowX = inNight ? ((now - geo.t0) / (geo.t1 - geo.t0)) * W : null;
  const pctX = (i) => `${((i / (geo.n - 1)) * 100).toFixed(2)}%`;
  const pctY = (a) => `${((geo.Y(a) / H) * 100).toFixed(2)}%`;
  const ridgeD = geo.ridge ? `M0 ${H} L${geo.ridge.map(([x, y]) => `${x} ${y.toFixed(1)}`).join(' L')} L${W} ${H} Z` : null;
  const nowAlt = single && inNight ? Math.round(altitude(items[0].ra, items[0].dec, new Date(now), SITE.lat, SITE.lon)) : null;

  return (
    <figure className={`np np--${variant} ${sky ? 'np--sky' : ''}`} aria-label={label}>
      <div className="np__plot" ref={wrapRef} style={{ aspectRatio: `${W} / ${H}` }}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="np__svg" aria-hidden="true">
          <defs>
            <linearGradient id={`np-sky-${variant}`} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="#1e2a66" /><stop offset=".1" stopColor="#090d24" /><stop offset=".5" stopColor="#03040a" /><stop offset=".9" stopColor="#090d24" /><stop offset="1" stopColor="#22306e" />
            </linearGradient>
            <linearGradient id="np-haze" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#9aa2cc" stopOpacity="0" /><stop offset="1" stopColor="#9aa2cc" stopOpacity=".18" /></linearGradient>
            <pattern id="np-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><line x1="0" y1="0" x2="0" y2="6" stroke="#d4d9f2" strokeWidth=".9" opacity=".6" /></pattern>
          </defs>
          {scenic && <rect width={W} height={base} fill={`url(#np-sky-${variant})`} />}
          {scenic && STARS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#dfe4ff" opacity={0.3 + (i % 3) * 0.25} />)}
          {geo.hours.map((h) => <path key={h.x} d={`M${(h.x / 100) * W} 0V${base}`} stroke="#d4d9f2" strokeWidth=".5" opacity=".08" vectorEffect="non-scaling-stroke" />)}
          {single && <rect y={geo.Y(minAlt)} width={W} height={base - geo.Y(minAlt)} fill="url(#np-haze)" />}
          {single && <path d={`M0 ${geo.Y(minAlt)}H${W}`} stroke="#9aa2cc" strokeDasharray="5 6" opacity=".7" vectorEffect="non-scaling-stroke" />}
          {geo.paths.map((p, k) => (
            <g key={geo.tracks[k].o.id}>
              <path className="np__arc" d={p.arc} fill="none" stroke="#d4d9f2" strokeWidth="1" strokeDasharray={single ? '2 5' : undefined} opacity={single ? 0.8 : 0.35} pathLength="1" vectorEffect="non-scaling-stroke" />
              {p.best && <path className="np__arc np__arc--best" d={p.best} fill="none" stroke="#aab3ff" strokeWidth={single ? 2.6 : 2.2} strokeLinecap="round" pathLength="1" vectorEffect="non-scaling-stroke" />}
            </g>
          ))}
          {nowX !== null && <path d={`M${nowX} 0V${base}`} stroke="var(--now)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />}
          {ridgeD && <><path d={ridgeD} fill="#03040a" /><path d={ridgeD} fill="url(#np-hatch)" opacity=".5" /></>}
          {!scenic && <path d={`M0 ${base}H${W}`} stroke="#d4d9f2" opacity=".45" vectorEffect="non-scaling-stroke" />}
        </svg>

        {!single && geo.tracks.map((tr, k) => {
          const left = (tr.peak / (geo.n - 1)) > 0.8;
          const content = <><span className="mnum np__id">{tr.o.id}</span> <span className="np__time num">{fmtTime(geo.t0 + tr.peak * STEP)}</span></>;
          const style = { left: pctX(tr.peak), top: pctY(tr.alts[tr.peak]), transform: `translate(${left ? '-100%' : k % 2 ? '0' : '-50%'}, -150%)` };
          return tr.o.href
            ? <Link key={tr.o.id} to={tr.o.href} className="np__peak" style={style}>{content}</Link>
            : <span key={tr.o.id} className="np__peak" style={style}>{content}</span>;
        })}

        {single && moments && (
          <>
            {moments.up !== null && moments.down !== null && (
              <span className="np__note np__note--accent" style={{ left: `${(((moments.up + moments.down) / 2) / (geo.n - 1)) * 100}%`, top: '3%', transform: 'translateX(-50%)' }}>
                Telescope window, {fmtTime(moments.at(moments.up))} to {fmtTime(moments.at(moments.down))}
              </span>
            )}
            <span className="np__note" style={{ left: pctX(moments.peak), top: pctY(geo.tracks[0].alts[moments.peak]), transform: 'translate(calc(-100% - 40px), -50%)' }}>
              Best view {fmtTime(moments.at(moments.peak))}, {Math.round(geo.tracks[0].alts[moments.peak])}° up
            </span>
            {moments.rise !== null && <span className="np__note" style={{ left: pctX(moments.rise), top: pctY(5), transform: 'translate(-20%, -150%)' }}>Clears the ridge {fmtTime(moments.at(moments.rise))}</span>}
            {moments.down !== null && <span className="np__note" style={{ left: pctX(moments.down), top: pctY(minAlt), transform: 'translate(14px, -50%)' }}>Sinks into the haze {fmtTime(moments.at(moments.down))}</span>}
            {moments.set !== null && <span className="np__note np__note--muted" style={{ left: pctX(moments.set), top: pctY(3), transform: 'translate(-90%, -160%)' }}>Sets behind the hills {fmtTime(moments.at(moments.set))}</span>}
            <span className="np__note np__note--muted" style={{ left: '1%', top: pctY(minAlt), transform: 'translateY(6px)' }}>Below {minAlt}°, city haze</span>
          </>
        )}

        {nowX !== null && (
          <span className="np__now num" style={{ left: `${(nowX / W) * 100}%` }}>
            Now {fmtTime(now)}{nowAlt !== null ? `, ${Math.max(0, nowAlt)}° up` : ''}
          </span>
        )}

        {!reduce && <span className="np__head" ref={headRef} aria-hidden="true"><span ref={headLabelRef} className="np__head-label num" /></span>}

        {geo.tracks.map((tr, k) => (
          <span key={tr.o.id} className="np__mover" ref={(el) => { moverRefs.current[k] = el; }} aria-hidden="true">
            {tr.o.image ? <img src={tr.o.image} alt="" decoding="async" /> : <span className="np__glow" />}
            {single && <span className="np__tag num" />}
          </span>
        ))}

        <div className="np__hours num" aria-hidden="true">{geo.hours.map((h) => <span key={h.x} style={{ left: `${h.x}%` }}>{h.label}</span>)}</div>
      </div>
    </figure>
  );
}
