import { useEffect, useRef, useState } from 'react';
import './ConstellationTrail.css';

/**
 * A constellation drawn down the page as you scroll: a star beside each section heading,
 * one across the page between sections, joined by a line that grows with the scroll.
 * `rootRef` is the element whose `.section-title` headings it links; it draws behind them.
 */
export default function ConstellationTrail({ rootRef }) {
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
      const heads = [...root.querySelectorAll('.section-title')];
      if (heads.length < 2) return;
      const W = box.width, pts = [];
      // the constellation stays in the left margin, so it never crosses text or charts
      const edge = heads[0].getBoundingClientRect().left - box.left;
      const xs = [edge * 0.22, edge * 0.62, edge * 0.35, edge * 0.7];
      heads.forEach((h, i) => {
        const r = h.getBoundingClientRect();
        const y = r.top - box.top + r.height / 2;
        pts.push({ x: edge * 0.55, y, big: true, head: i });
        const next = heads[i + 1]?.getBoundingClientRect();
        const end = next ? next.top - box.top + next.height / 2 : box.height - 40;
        const n = next ? 3 : 1;
        for (let k = 1; k <= n; k++) pts.push({ x: xs[(i + k) % 4], y: y + ((end - y) * k) / (n + 1) + ((k * 37) % 23) - 11 });
      });
      setGeo({ W, H: box.height, pts });
    };
    measure();
    const ro = new ResizeObserver(measure); ro.observe(root);
    return () => ro.disconnect();
  }, [rootRef]);

  // reveal the line up to just below the middle of the screen
  useEffect(() => {
    if (!geo) return undefined;
    const path = pathRef.current, svg = svgRef.current, total = path.getTotalLength();
    const lens = [0];
    for (let i = 1; i < geo.pts.length; i++) lens.push(lens[i - 1] + Math.hypot(geo.pts[i].x - geo.pts[i - 1].x, geo.pts[i].y - geo.pts[i - 1].y));
    const dots = [...svg.querySelectorAll('.trail__star')];
    const root = rootRef.current, heads = [...root.querySelectorAll('.section-title')];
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
        if (geo.pts[i].head !== undefined) heads[geo.pts[i].head]?.classList.toggle('is-lit', lit);
      });
    };
    path.style.strokeDasharray = String(total);
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { root.classList.remove('has-trail'); cancelAnimationFrame(raf); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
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
