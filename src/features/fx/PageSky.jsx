import { useEffect, useRef } from 'react';
import { startLoop, bgDpr } from '../sky/renderLoop.js';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import './PageSky.css';

/**
 * Quiet star field behind every inner page. Three depth layers drift against the pointer,
 * stars near the cursor join into a small constellation, and now and then one streaks past.
 */
export default function PageSky() {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const cv = ref.current; if (!cv) return undefined;
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, stars = [], mx = -1, my = -1, px = 0, py = 0, shoot = null, nextShoot = performance.now() + 6000;
    const build = () => {
      dpr = bgDpr(); W = innerWidth; H = innerHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      const n = Math.round(Math.min(150, (W * H) / 9000));
      stars = Array.from({ length: n }, () => {
        const z = Math.random();
        return { x: Math.random() * W, y: Math.random() * H, z: z < .6 ? 0 : z < .9 ? 1 : 2, ph: Math.random() * 6.28, hue: Math.random() < .12 ? '#ffb89c' : Math.random() < .2 ? '#b6c8ff' : '#e6eaf8' };
      });
    };
    const move = (e) => { mx = e.clientX; my = e.clientY; };
    const leave = () => { mx = my = -1; };
    build();
    addEventListener('resize', build);
    if (!reduce) { addEventListener('pointermove', move, { passive: true }); document.addEventListener('pointerleave', leave); }
    const stop = startLoop(cv, (now) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      const tx = mx < 0 ? 0 : (mx / W - .5), ty = my < 0 ? 0 : (my / H - .5);
      px += (tx - px) * .06; py += (ty - py) * .06;
      const pos = [];
      for (const s of stars) {
        const k = (s.z + 1) * 7, x = s.x - px * k, y = s.y - py * k;
        const tw = reduce ? .8 : .55 + .45 * Math.sin(now * .0012 + s.ph);
        ctx.globalAlpha = (s.z === 0 ? .35 : s.z === 1 ? .6 : .9) * tw;
        ctx.fillStyle = s.hue;
        ctx.beginPath(); ctx.arc(x, y, s.z === 2 ? 1.4 : s.z === 1 ? 1 : .7, 0, 6.283); ctx.fill();
        if (s.z && mx >= 0) { const d = Math.hypot(x - mx, y - my); if (d < 170) pos.push([x, y, d]); }
      }
      if (pos.length > 1) {
        pos.sort((a, b) => a[2] - b[2]);
        const p = pos.slice(0, 6);
        ctx.lineWidth = 1; ctx.strokeStyle = '#b9a7ff';
        for (let i = 1; i < p.length; i++) {
          ctx.globalAlpha = .38 * (1 - p[i][2] / 170);
          ctx.beginPath(); ctx.moveTo(p[i - 1][0], p[i - 1][1]); ctx.lineTo(p[i][0], p[i][1]); ctx.stroke();
        }
      }
      if (!reduce) {
        if (!shoot && now > nextShoot) { shoot = { x: Math.random() * W * .8, y: Math.random() * H * .35, t: now }; nextShoot = now + 14000 + Math.random() * 14000; }
        if (shoot) {
          const k = (now - shoot.t) / 900;
          if (k >= 1) shoot = null; else {
            const x = shoot.x + k * 260, y = shoot.y + k * 110, g = ctx.createLinearGradient(x - 90, y - 38, x, y);
            g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.9)');
            ctx.globalAlpha = 1 - k; ctx.strokeStyle = g; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(x - 90, y - 38); ctx.lineTo(x, y); ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
    }, 40);
    return () => { stop(); removeEventListener('resize', build); removeEventListener('pointermove', move); document.removeEventListener('pointerleave', leave); };
  }, [reduce]);
  return <canvas ref={ref} className="page-sky" aria-hidden="true" />;
}
