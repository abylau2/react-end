// 404 background: a black hole that follows the pointer and bends the starfield around it
// (point-mass lensing: every star is pushed out by θE² / r, and a faint mirror image appears inside the ring).
export function mountBlackHole(cv) {
  const ctx = cv.getContext('2d');
  const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let s = 3; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const stars = Array.from({ length: 1400 }, () => ({ x: rnd(), y: rnd(), m: Math.pow(rnd(), 3), c: rnd() }));
  let hx = .62, hy = .45, tx = .62, ty = .45, raf;
  const move = (e) => { const r = cv.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; };
  window.addEventListener('pointermove', move);
  const draw = (now) => {
    raf = requestAnimationFrame(draw);
    const dpr = Math.min(window.devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    hx += (tx - hx) * (reduce ? 1 : .06); hy += (ty - hy) * (reduce ? 1 : .06);
    ctx.fillStyle = '#02030a'; ctx.fillRect(0, 0, W, H);
    const cx = hx * W, cy = hy * H, RE = Math.min(W, H) * .11, t = now / 1000;
    const drift = reduce ? 0 : t * 4;
    for (const q of stars) {
      const x0 = ((q.x * W + drift * (.3 + q.m)) % W), y0 = q.y * H;
      const dx = x0 - cx, dy = y0 - cy, r = Math.hypot(dx, dy) + .001, ux = dx / r, uy = dy / r;
      const b = .4 + q.m * 1.6, col = q.c > .8 ? '255,214,180' : q.c > .6 ? '200,214,255' : '235,238,255';
      // primary image pushed outward, secondary image mirrored inside the Einstein ring
      const r1 = (r + Math.sqrt(r * r + 4 * RE * RE)) / 2, r2 = (r - Math.sqrt(r * r + 4 * RE * RE)) / 2;
      const amp1 = Math.min(4, 1 + RE * RE / (r * r));
      ctx.fillStyle = 'rgba(' + col + ',' + Math.min(1, .35 + q.m).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(cx + ux * r1, cy + uy * r1, b * Math.sqrt(amp1) * .6, 0, Math.PI * 2); ctx.fill();
      if (r < RE * 3) { ctx.globalAlpha = Math.max(0, .55 - r / (RE * 6)); ctx.beginPath(); ctx.arc(cx + ux * r2, cy + uy * r2, b * .5, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
    }
    // photon ring and accretion glow
    const g = ctx.createRadialGradient(cx, cy, RE * .7, cx, cy, RE * 2.4);
    g.addColorStop(0, 'rgba(255,190,140,0)'); g.addColorStop(.18, 'rgba(255,190,140,.55)'); g.addColorStop(.3, 'rgba(240,120,90,.18)'); g.addColorStop(1, 'rgba(120,60,160,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, RE * 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-.35); ctx.scale(1, .28);
    const disk = ctx.createRadialGradient(0, 0, RE * 1.05, 0, 0, RE * 3.2);
    disk.addColorStop(0, 'rgba(255,230,200,.9)'); disk.addColorStop(.25, 'rgba(255,150,90,.55)'); disk.addColorStop(1, 'rgba(160,60,120,0)');
    ctx.fillStyle = disk; ctx.beginPath(); ctx.arc(0, 0, RE * 3.2, 0, Math.PI * 2); ctx.arc(0, 0, RE * 1.02, 0, Math.PI * 2, true); ctx.fill('evenodd');
    ctx.restore();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx, cy, RE * .98, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,190,' + (.55 + .15 * Math.sin(t * 2)).toFixed(2) + ')'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, RE, 0, Math.PI * 2); ctx.stroke();
  };
  raf = requestAnimationFrame(draw);
  return () => { cancelAnimationFrame(raf); window.removeEventListener('pointermove', move); };
}
