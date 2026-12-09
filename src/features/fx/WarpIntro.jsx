import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Wordmark from '../../components/Wordmark.jsx';
import './WarpIntro.css';

const KEY = 'zenith.warped';
const LEN = 2100; // ms until the flash

function shouldPlay() {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    if (window.sessionStorage.getItem(KEY)) return false;
    window.sessionStorage.setItem(KEY, '1');
    return true;
  } catch { return false; }
}

/** First visit in a browser session: a jump to lightspeed that drops you over Almaty. Click or press any key to skip. */
export default function WarpIntro() {
  const [on, setOn] = useState(shouldPlay);
  const [leaving, setLeaving] = useState(false);
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!on) return undefined;
    const cv = canvasRef.current, ctx = cv.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let W = 0, H = 0;
    const size = () => { W = window.innerWidth; H = window.innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); window.addEventListener('resize', size);
    const stars = Array.from({ length: 900 }, () => ({ x: (Math.random() * 2 - 1) * 1.6, y: (Math.random() * 2 - 1) * 1.6, z: Math.random() * 0.95 + 0.05, c: Math.random() }));
    const t0 = performance.now();
    let last = t0, raf = 0, done = false;
    const finish = () => { if (done) return; done = true; setLeaving(true); setTimeout(() => setOn(false), 700); };
    const frame = (now) => {
      const t = now - t0, dt = Math.min(40, now - last); last = now;
      const k = Math.min(1, t / LEN);
      const speed = 0.00004 + Math.pow(k, 3) * 0.0042; // gentle drift, then the jump
      ctx.fillStyle = `rgba(2, 4, 12, ${0.55 - k * 0.35})`; ctx.fillRect(0, 0, W, H);
      const cx = W / 2, cy = H / 2, f = Math.min(W, H) * 0.42;
      ctx.lineCap = 'round';
      for (const s of stars) {
        const z0 = s.z; s.z -= speed * dt;
        if (s.z <= 0.01) { s.x = (Math.random() * 2 - 1) * 1.6; s.y = (Math.random() * 2 - 1) * 1.6; s.z = 1; continue; }
        const x1 = cx + (s.x / s.z) * f, y1 = cy + (s.y / s.z) * f;
        const x0 = cx + (s.x / z0) * f, y0 = cy + (s.y / z0) * f;
        if (x1 < -50 || x1 > W + 50 || y1 < -50 || y1 > H + 50) continue;
        const b = Math.min(1, (1 - s.z) * 1.4);
        ctx.strokeStyle = s.c < 0.2 ? `rgba(255,214,170,${b})` : s.c > 0.75 ? `rgba(170,195,255,${b})` : `rgba(235,240,255,${b})`;
        ctx.lineWidth = 0.6 + (1 - s.z) * 1.8;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 + 0.01, y1); ctx.stroke();
      }
      // a blue-white bloom at the vanishing point grows into the flash
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, f * (0.3 + k * 1.6));
      g.addColorStop(0, `rgba(220,230,255,${Math.pow(k, 4) * 0.9})`); g.addColorStop(1, 'rgba(165,177,242,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (t >= LEN) { finish(); return; }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const skip = () => { cancelAnimationFrame(raf); finish(); };
    window.addEventListener('keydown', skip); window.addEventListener('pointerdown', skip); window.addEventListener('wheel', skip, { passive: true });
    document.documentElement.classList.add('is-warping');
    return () => {
      cancelAnimationFrame(raf); window.removeEventListener('resize', size);
      window.removeEventListener('keydown', skip); window.removeEventListener('pointerdown', skip); window.removeEventListener('wheel', skip);
    };
  }, [on]);

  useEffect(() => { if (leaving) document.documentElement.classList.remove('is-warping'); }, [leaving]);

  if (!on) return null;
  // rendered on <body>: the page underneath is scaled during the jump, which would trap a fixed overlay
  return createPortal(
    <div className={`warp ${leaving ? 'is-leaving' : ''}`} aria-hidden="true">
      <canvas ref={canvasRef} className="warp__canvas" />
      <div className="warp__brand"><Wordmark /></div>
      <span className="warp__skip">Click anywhere to skip</span>
    </div>,
    document.body
  );
}
