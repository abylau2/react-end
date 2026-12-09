// Turns a flat astrophoto into layers: the stars are lifted out of the picture and put on
// three planes at different depths, the gaps they leave are filled from the sky around them,
// and the planes slide against each other as the pointer moves. At rest it looks like the photo.
import { startLoop } from '../sky/renderLoop.js';

const N = 512;

function analyse(img) {
  const c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, N, N);
  const base = x.getImageData(0, 0, N, N), d = base.data;
  const L = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) L[i] = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255;
  // local sky brightness: a 17×17 box average from an integral image
  const I = new Float64Array((N + 1) * (N + 1));
  for (let y = 0; y < N; y++) { let row = 0; for (let x2 = 0; x2 < N; x2++) { row += L[y * N + x2]; I[(y + 1) * (N + 1) + x2 + 1] = I[y * (N + 1) + x2 + 1] + row; } }
  const R = 8;
  const bgAt = (px, py) => {
    const x0 = Math.max(0, px - R), y0 = Math.max(0, py - R), x1 = Math.min(N, px + R + 1), y1 = Math.min(N, py + R + 1);
    return (I[y1 * (N + 1) + x1] - I[y0 * (N + 1) + x1] - I[y1 * (N + 1) + x0] + I[y0 * (N + 1) + x0]) / ((x1 - x0) * (y1 - y0));
  };
  const stars = [];
  for (let y = 3; y < N - 3; y++) {
    for (let x2 = 3; x2 < N - 3; x2++) {
      const v = L[y * N + x2];
      if (v < 0.22) continue;
      let peak = true;
      for (let dy = -2; dy <= 2 && peak; dy++) for (let dx = -2; dx <= 2; dx++) if ((dx || dy) && L[(y + dy) * N + x2 + dx] > v) { peak = false; break; }
      if (!peak) continue;
      const bg = bgAt(x2, y);
      if (v - bg < 0.12 || bg > 0.42) continue;
      let r = 1; while (r < 7 && L[y * N + Math.min(N - 1, x2 + r)] - bg > (v - bg) * 0.3) r++;
      stars.push({ x: x2, y, v, bg, r });
    }
  }
  stars.sort((a, b) => b.v - b.bg - (a.v - a.bg));
  stars.length = Math.min(stars.length, 320);
  // three depth planes; brighter, larger stars sit nearer
  const planes = [0, 1, 2].map(() => new ImageData(N, N));
  stars.forEach((s, i) => {
    const near = (s.v - s.bg) * 0.7 + Math.min(1, s.r / 5) * 0.3 + ((i * 0.618) % 1 - 0.5) * 0.35;
    const p = near > 0.55 ? 2 : near > 0.32 ? 1 : 0;
    const out = planes[p].data, Rr = Math.min(14, s.r * 2 + 2);
    // fill colour: average of a ring just outside the star
    let rr = 0, gg = 0, bb = 0, n = 0;
    for (let a = 0; a < 24; a++) {
      const px = Math.round(s.x + Math.cos(a / 24 * 6.283) * (Rr + 2)), py = Math.round(s.y + Math.sin(a / 24 * 6.283) * (Rr + 2));
      if (px < 0 || py < 0 || px >= N || py >= N) continue;
      const k = (py * N + px) * 4; rr += d[k]; gg += d[k + 1]; bb += d[k + 2]; n++;
    }
    if (!n) return;
    rr /= n; gg /= n; bb /= n;
    const Lr = (0.299 * rr + 0.587 * gg + 0.114 * bb) / 255;
    for (let dy = -Rr; dy <= Rr; dy++) {
      for (let dx = -Rr; dx <= Rr; dx++) {
        const px = s.x + dx, py = s.y + dy;
        if (px < 0 || py < 0 || px >= N || py >= N || dx * dx + dy * dy > Rr * Rr) continue;
        const j = py * N + px, k = j * 4;
        const fall = 1 - Math.max(0, (Math.sqrt(dx * dx + dy * dy) - Rr * 0.6) / (Rr * 0.4));
        const w = Math.max(0, Math.min(1, ((L[j] - Lr) / Math.max(0.05, s.v - Lr)) * 1.6)) * fall;
        if (w <= 0.08) continue;
        // un-mix: the photo pixel = sky fill × (1 − w) + star × w, so the lifted star carries no sky with it
        if (out[k + 3] < w * 255) {
          out[k] = Math.min(255, Math.max(0, (d[k] - rr * (1 - w)) / w));
          out[k + 1] = Math.min(255, Math.max(0, (d[k + 1] - gg * (1 - w)) / w));
          out[k + 2] = Math.min(255, Math.max(0, (d[k + 2] - bb * (1 - w)) / w));
          out[k + 3] = w * 255;
        }
        d[k] = d[k] * (1 - w) + rr * w; d[k + 1] = d[k + 1] * (1 - w) + gg * w; d[k + 2] = d[k + 2] * (1 - w) + bb * w;
      }
    }
  });
  const toCanvas = (data) => { const cv = document.createElement('canvas'); cv.width = cv.height = N; cv.getContext('2d').putImageData(data, 0, 0); return cv; };
  return { base: toCanvas(base), planes: planes.map(toCanvas), count: stars.length };
}

export class DepthPhoto {
  constructor(canvas, src, { onReady } = {}) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.p = { x: 0, y: 0 }; this.t = { x: 0, y: 0 }; this.lastMove = 0;
    this.reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      // analysis takes ~30 ms; give the page its first paint first
      const go = () => { if (!this.cv) return; try { this.layers = analyse(img); } catch { return; } if (this.layers.count < 6) return; onReady?.(); this.stop = startLoop(canvas, (now) => this.draw(now), () => (now() - this.lastMove < 1500 ? 0 : 30)); };
      const now = () => performance.now();
      (window.requestIdleCallback || ((f) => setTimeout(f, 200)))(go, { timeout: 600 });
    };
    img.src = src;
  }
  point(nx, ny) { this.t = { x: Math.max(-1, Math.min(1, nx)), y: Math.max(-1, Math.min(1, ny)) }; this.lastMove = performance.now(); }
  draw(now) {
    const cv = this.cv; if (!cv || !this.layers) return;
    const W = cv.clientWidth, dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!W) return;
    if (cv.width !== Math.round(W * dpr)) { cv.width = cv.height = Math.round(W * dpr); }
    const ctx = this.ctx; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // with no pointer for a while the view drifts on its own, slowly
    let tx = this.t.x, ty = this.t.y;
    if (!this.reduce && now - this.lastMove > 2500) { const s = now * 0.00035; tx = Math.sin(s) * 0.55; ty = Math.sin(s * 1.37 + 1) * 0.4; }
    const k = 1 - Math.exp(-16 / 140);
    this.p.x += (tx - this.p.x) * k; this.p.y += (ty - this.p.y) * k;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, W, W);
    ctx.drawImage(this.layers.base, 0, 0, W, W);
    const amp = W * 0.02;
    this.layers.planes.forEach((pl, i) => {
      const depth = [0.25, 0.6, 1][i];
      ctx.drawImage(pl, -this.p.x * amp * depth, -this.p.y * amp * depth, W, W);
    });
    this.cv.parentElement?.style.setProperty('--px', this.p.x.toFixed(3));
    this.cv.parentElement?.style.setProperty('--py', this.p.y.toFixed(3));
  }
  destroy() { this.stop?.(); this.cv = null; }
}
