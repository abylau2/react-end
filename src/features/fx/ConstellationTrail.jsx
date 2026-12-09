import { useEffect, useRef, useState } from 'react';
import './ConstellationTrail.css';

/**
 * A constellation drawn down the left margin of every page as you scroll: a star beside each
 * heading and a few between them, joined by a line that grows with the scroll. Each section
 * heading lights up when the line reaches its star. `rootRef` is the page's <main>.
 */
export default function ConstellationTrail({ rootRef, routeKey }) {
  const [geo, setGeo] = useState(null);
  const pathRef = useRef(null);
  const svgRef = useRef(null);

  // measure where the headings are
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const measure = () => {
      if (window.innerWidth < 1100) { setGeo(null); return; }
      const box = root.getBoundingClientRect();
      const heads = [...root.querySelectorAll('h1, h2')].filter((h) => h.offsetParent && !h.closest('.trail-skip'));
      const cont = root.querySelector('.container');
      if (!heads.length || !cont) { setGeo(null); return; }
      // the constellation stays in the left margin, so it never crosses text or charts
      const edge = cont.getBoundingClientRect().left - box.left + parseFloat(getComputedStyle(cont).paddingLeft);
      if (edge < 56) { setGeo(null); return; }
      const W = box.width, H = box.height, pts = [];
      const xs = [0.22, 0.62, 0.35, 0.7, 0.45].map((k) => edge * k);
      const marks = heads.map((h) => { const r = h.getBoundingClientRect(); return { y: r.top - box.top + Math.min(r.height / 2, 30), el: h }; }).sort((a, b) => a.y - b.y);
      const bottom = H - 120;
      let step = 0;
      marks.forEach((m, i) => {
        if (i && m.y - marks[i - 1].y < 60) return;
        pts.push({ x: edge * 0.55, y: m.y, big: true, el: m.el });
        const end = i + 1 < marks.length ? marks[i + 1].y : bottom;
        const n = Math.max(0, Math.round((end - m.y) / 340) - (i + 1 < marks.length ? 0 : 1));
        for (let k = 1; k <= n; k++) { step++; pts.push({ x: xs[step % 5], y: m.y + ((end - m.y) * k) / (n + 1) + ((step * 37) % 29) - 14 }); }
      });
      if (pts.length < 2) { setGeo(null); return; }
      setGeo({ W, H, pts });
    };
    let raf = 0;
    const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(measure); };
    later();
    const ro = new ResizeObserver(later); ro.observe(root);
    window.addEventListener('resize', later);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('resize', later); };
  }, [rootRef, routeKey]);

  // reveal the line up to just below the middle of the screen
  useEffect(() => {
    if (!geo) return undefined;
    const path = pathRef.current, svg = svgRef.current, total = path.getTotalLength();
    const lens = [0];
    for (let i = 1; i < geo.pts.length; i++) lens.push(lens[i - 1] + Math.hypot(geo.pts[i].x - geo.pts[i - 1].x, geo.pts[i].y - geo.pts[i - 1].y));
    const dots = [...svg.querySelectorAll('.trail__star')];
    const root = rootRef.current;
    geo.pts.forEach((p) => { if (p.el && p.el.tagName === 'H2') p.el.classList.add('trail-head'); });
    root.classList.add('has-trail');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const update = () => {
      raf = 0;
      const top = svg.getBoundingClientRect().top;
      const reach = reduce ? Infinity : window.innerHeight * 0.68 - top;
      let len = 0;
      for (let i = 1; i < geo.pts.length; i++) {
        const a = geo.pts[i - 1], b = geo.pts[i];
        if (reach >= b.y) { len = lens[i]; continue; }
        if (reach > a.y) len = lens[i - 1] + (lens[i] - lens[i - 1]) * ((reach - a.y) / (b.y - a.y));
        break;
      }
      path.style.strokeDashoffset = String(total - len);
      dots.forEach((d, i) => {
        const lit = lens[i] <= len + 1;
        d.classList.toggle('is-lit', lit);
        geo.pts[i].el?.classList.toggle('is-lit', lit);
      });
    };
    path.style.strokeDasharray = String(total);
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { root.classList.remove('has-trail'); geo.pts.forEach((p) => p.el?.classList.remove('trail-head', 'is-lit')); cancelAnimationFrame(raf); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
  }, [geo, rootRef]);

  if (!geo) return null;
  const d = geo.pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  return (
    <svg ref={svgRef} className="trail" width={geo.W} height={geo.H} viewBox={`0 0 ${geo.W} ${geo.H}`} aria-hidden="true">
      <path d={d} className="trail__ghost" />
      <path ref={pathRef} d={d} className="trail__line" />
      {geo.pts.map((p, i) => (
        <g key={i} className={`trail__star ${p.big ? 'trail__star--big' : ''}`} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
          <circle r={p.big ? 18 : 12} className="trail__halo" />
          <circle r={p.big ? 3 : 2.2} className="trail__core" />
        </g>
      ))}
    </svg>
  );
}
