// All-sky chart for the dashboard: the 110 Messier objects on an RA/Dec grid with the Milky Way,
// the part of the sky overhead now, and a trail through logged objects in the order they were found.
const FAM_CODE = { galaxy: 'g', globular: 'c', open: 'o', other: 'o', nebula: 'n', planetary: 'n' };

export class SkyChartEngine {
  constructor({ onCount } = {}) {
    this.onCount = onCount;
    this.MD = [];
    this.ORDER = [];
    this.BY = {};
  }
  /** objects: catalog summaries; order: Messier numbers in the order they were logged */
  setData(objects, order) {
    this.MD = objects.map((o) => [o.number, o.ra, o.dec, o.magnitude ?? 99, FAM_CODE[o.type] || 'o']);
    this.BY = {};
    this.MD.forEach((r) => { this.BY[r[0]] = r; });
    this.ORDER = order.filter((n) => this.BY[n]);
    this.target = this.ORDER.length;
    this.cur = this.reduce ? this.target : 0;
  }
  setTarget(n) { this.target = Math.max(0, Math.min(n, this.ORDER.length)); }
  replay() { this.cur = 0; this.target = this.ORDER.length; }
  setFamily(code) { this.fam = code; }
  mount(el) {
    this.cv = el; this.ctx = el.getContext('2d');
    let s = 77; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const rad = Math.PI / 180, aG = 192.859 * rad, dG = 27.128 * rad, lN = 122.932 * rad;
    this.gal = (l, b) => { const sd = Math.sin(b) * Math.sin(dG) + Math.cos(b) * Math.cos(dG) * Math.cos(lN - l); const d = Math.asin(sd); let a = aG + Math.atan2(Math.cos(b) * Math.sin(lN - l), Math.sin(b) * Math.cos(dG) - Math.cos(b) * Math.sin(dG) * Math.cos(lN - l)); a = ((a / rad / 15) % 24 + 24) % 24; return [a, d / rad]; };
    this.mw = Array.from({ length: 1700 }, () => { const g = (rnd() + rnd() + rnd() - 1.5) * 16; const [a, d] = this.gal(rnd() * 6.283, g * rad); return { a, d, m: rnd(), p: rnd() * 6.28 }; });
    this.band = []; for (let l = 0; l <= 360; l += 2) this.band.push(this.gal(l * rad, 0));
    this.bg = Array.from({ length: 260 }, () => ({ a: rnd() * 24, d: rnd() * 150 - 60, m: rnd(), p: rnd() * 6.28 }));
    this.cur = 0; this.target = this.ORDER.length; this.t0 = performance.now(); this.last = this.t0; this.hi = -1;
    this.reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (this.reduce) this.cur = this.target;
    const loop = (now) => { if (!this.cv) return; this.draw(now); this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
  }
  geo() { const W = this.cv.clientWidth, H = this.cv.clientHeight, L = 44, T = 30, pw = W - L - 28, ph = H - T - 40; return { W, H, L, T, pw, ph, X: (ra) => L + (1 - ra / 24) * pw, Y: (dec) => T + (90 - dec) / 150 * ph }; }
  lst() { const jd = Date.now() / 86400000 + 2440587.5, g = (18.697374558 + 24.06570982441908 * (jd - 2451545.0)) % 24; return (((g + 76.889 / 15) % 24) + 24) % 24; }
  draw(now) {
    const el = this.cv, ctx = this.ctx, dpr = Math.min(window.devicePixelRatio || 1, 2), G = this.geo(), { W, H, L, T, pw, ph, X, Y } = G;
    if (!W || !H) return;
    if (el.width !== Math.round(W * dpr) || el.height !== Math.round(H * dpr)) { el.width = Math.round(W * dpr); el.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bgr = ctx.createLinearGradient(0, 0, 0, H); bgr.addColorStop(0, '#02040C'); bgr.addColorStop(1, '#0A1030'); ctx.fillStyle = bgr; ctx.fillRect(0, 0, W, H);
    const dt = Math.min(now - this.last, 60); this.last = now;
    if (this.cur < this.target) this.cur = Math.min(this.target, this.cur + dt * .0075); else if (this.cur > this.target) this.cur = Math.max(this.target, this.cur - dt * .02);
    const t = now - this.t0, fam = this.fam || null;
    ctx.font = '11px Hanken Grotesk, sans-serif'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(152,162,195,.12)'; ctx.lineWidth = 1; ctx.fillStyle = '#7C88B0';
    for (let d = -60; d <= 90; d += 30) { const y = Y(d); ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(L + pw, y); ctx.stroke(); ctx.textAlign = 'right'; ctx.fillText((d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d) + '°', L - 8, y); }
    for (let h = 0; h <= 24; h += 2) { const x = X(h); ctx.beginPath(); ctx.moveTo(x, T); ctx.lineTo(x, T + ph); ctx.stroke(); ctx.textAlign = 'center'; if (h < 24) ctx.fillText(h + 'h', x, T + ph + 16); }
    const seg = (w, a) => { ctx.strokeStyle = 'rgba(120,140,230,' + a + ')'; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); let px = null; for (const [ra, d] of this.band) { const x = X(ra), y = Y(d); if (px === null || Math.abs(x - px) > pw / 2) ctx.moveTo(x, y); else ctx.lineTo(x, y); px = x; } ctx.stroke(); };
    seg(110, .028); seg(70, .04); seg(36, .05);
    for (const q of this.mw) { const x = X(q.a), y = Y(q.d); if (y < T || y > T + ph) continue; ctx.fillStyle = 'rgba(200,215,255,' + (.12 + q.m * .35 + .08 * Math.sin(t * .0015 + q.p)).toFixed(3) + ')'; ctx.fillRect(x, y, 1.2, 1.2); }
    for (const q of this.bg) { ctx.fillStyle = 'rgba(255,255,255,' + (.1 + q.m * .25).toFixed(3) + ')'; ctx.fillRect(X(q.a), Y(q.d), 1, 1); }
    const ls = this.lst(), lx = X(ls);
    const band = ctx.createLinearGradient(lx - pw / 8, 0, lx + pw / 8, 0); band.addColorStop(0, 'rgba(165,177,242,0)'); band.addColorStop(.5, 'rgba(165,177,242,.09)'); band.addColorStop(1, 'rgba(165,177,242,0)');
    ctx.fillStyle = band; ctx.fillRect(lx - pw / 8, T, pw / 4, ph);
    ctx.strokeStyle = 'rgba(165,177,242,.55)'; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(lx, T); ctx.lineTo(lx, T + ph); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#C6CEFA'; ctx.textAlign = lx > W - 120 ? 'right' : 'left'; ctx.fillText('Overhead now', lx + (lx > W - 120 ? -8 : 8), T + 12);
    const n = Math.floor(this.cur), frac = this.cur - n;
    const done = new Set(this.ORDER.slice(0, n));
    for (const r of this.MD) {
      const x = X(r[1]), y = Y(r[2]), on = done.has(r[0]), dim = fam && r[4] !== fam;
      if (!on || !this.reduce) { }
      if (on) {
        const k = dim ? .3 : 1, ph2 = .75 + .25 * Math.sin(t * .003 + r[0]), R = (fam && !dim ? 20 : 13) * ph2;
        const g = ctx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(190,200,250,' + .7 * k + ')'); g.addColorStop(1, 'rgba(165,177,242,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, 6.283); ctx.fill();
        ctx.fillStyle = 'rgba(235,238,255,' + k + ')'; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 6.283); ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(190,205,255,' + (dim ? .12 : fam ? .7 : .38) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, fam && !dim ? 3.6 : 2.6, 0, 6.283); ctx.stroke();
      }
    }
    ctx.lineWidth = 1.3; ctx.strokeStyle = 'rgba(165,177,242,.55)'; ctx.shadowColor = 'rgba(165,177,242,.8)'; ctx.shadowBlur = 8;
    let px = null, py = null, hx = null, hy = null;
    for (let i = 0; i < Math.min(n + 1, this.ORDER.length); i++) {
      const r = this.BY[this.ORDER[i]], x = X(r[1]), y = Y(r[2]); let ex = x, ey = y;
      if (i === n) { if (px === null) break; ex = px + (x - px) * frac; ey = py + (y - py) * frac; }
      if (px !== null && Math.abs(x - px) < pw / 2) { ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(ex, ey); ctx.stroke(); }
      hx = ex; hy = ey; if (i < n) { px = x; py = y; }
    }
    ctx.shadowBlur = 0;
    if (hx !== null && this.cur < this.target) { const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, 26); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(190,200,250,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, hy, 26, 0, 6.283); ctx.fill(); }
    if (n !== this.shownN) { this.shownN = n; if (this.onCount) this.onCount(n); }
  }
  hit(e) {
    const r = this.cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, G = this.geo();
    let best = -1, bd = 14;
    this.MD.forEach((m, i) => { const d = Math.hypot(G.X(m[1]) - mx, G.Y(m[2]) - my); if (d < bd) { bd = d; best = i; } });
    return { best, mx, my };
  }
  destroy() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.cv = null;
  }
}
export { FAM_CODE };
