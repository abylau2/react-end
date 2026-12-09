// Sign-in background: a living sky with slowly turning galaxies,
// and a hyperspace jump played after a successful sign-in.
import { startLoop, bgDpr } from './renderLoop.js';

export class AuthSkyEngine {
  setPointer(px, py) { this.px = px; this.py = py; }
  jump() { this.warp = performance.now(); }
  mount(el) {
    this.cv = el; this.ctx = el.getContext('2d');
    let s = 23; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    this.stars = Array.from({ length: 520 }, () => ({ a: rnd() * 6.283, rad: Math.pow(rnd(), .7), m: Math.pow(rnd(), 3), p: rnd() * 6.28, l: rnd() }));
    this.spr = [
      { src: '/objects/m42.jpg', nx: .3, ny: .45, sz: .9, spin: 0, al: .3, par: 8 },
      { src: '/objects/m51.jpg', nx: .62, ny: .2, sz: .42, spin: 6e-5, al: .95, par: 18 },
      { src: '/objects/m101.jpg', nx: .12, ny: .78, sz: .34, spin: -5e-5, al: .9, par: 26 },
      { src: '/objects/m31.jpg', nx: .9, ny: .9, sz: .5, spin: 0, al: .8, par: 14 }
    ];
    this.spr.forEach((g) => {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 512, 512);
        x.globalCompositeOperation = 'destination-in';
        const gr = x.createRadialGradient(256, 256, 0, 256, 256, 256); gr.addColorStop(0, '#fff'); gr.addColorStop(.55, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = gr; x.fillRect(0, 0, 512, 512); g.sp = c;
      };
      im.src = g.src;
    });
    this.mets = []; this.t0 = performance.now(); this.nextMet = this.t0 + 1500;
    const ready = () => { this.fontReady = true; };
    if (document.fonts && document.fonts.load) { document.fonts.load('300 100px "IBM Plex Sans"').then(ready, ready); setTimeout(ready, 2000); } else ready();
    this.reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.stop = startLoop(el, (now) => { if (this.cv) this.draw(now); }, () => (this.warp ? 0 : 30));
  }
  draw(now) {
    const el = this.cv, ctx = this.ctx, dpr = bgDpr(), W = el.clientWidth, H = el.clientHeight;
    if (!W || !H) return;
    if (el.width !== Math.round(W * dpr) || el.height !== Math.round(H * dpr)) { el.width = Math.round(W * dpr); el.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H); // the night gradient is the canvas's CSS background
    const cx = W / 2, cy = H / 2, D = Math.hypot(W, H) / 2, mn = Math.min(W, H);
    const px = (this.px ?? .5) - .5, py = (this.py ?? .5) - .5, t = now - this.t0;
    const wk = this.warp ? now - this.warp : -1;
    const k = wk < 0 ? 0 : Math.min(wk / 1800, 1);
    const rot = this.reduce ? 0 : t * 2.5e-5;
    if (wk < 1800) {
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      for (const g of this.spr) {
        if (!g.sp) continue;
        const sz = g.sz * mn, x = g.nx * W - px * g.par * 2, y = g.ny * H - py * g.par * 2;
        ctx.save(); ctx.translate(x, y); ctx.rotate(this.reduce ? 0 : t * g.spin + (g.spin ? 0 : Math.sin(t * .0003) * .03));
        ctx.globalAlpha = g.al * (.88 + .12 * Math.sin(t * .0008 + g.nx * 7)) * (1 - k); const sc = g.spin ? 1 : 1 + .03 * Math.sin(t * .0005);
        ctx.drawImage(g.sp, -sz * sc / 2, -sz * sc / 2, sz * sc, sz * sc); ctx.restore();
      }
      ctx.restore();
    }
    const buckets = [];
    for (const q of this.stars) {
      const R = q.rad * D;
      if (wk >= 0 && wk < 2600) {
        const f = Math.min(wk / 1800, 1), mul = .3 + q.m;
        const r1 = R * .5 + Math.pow(f, 3) * D * 2.4 * mul, r0 = R * .5 + Math.pow(Math.max(f - .07, 0), 3) * D * 2.4 * mul;
        ctx.strokeStyle = 'rgba(' + (q.l < .3 ? '170,200,255' : '255,255,255') + ',' + Math.min(1, .25 + f * 1.2) + ')'; ctx.lineWidth = .6 + q.m * 1.8;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(q.a) * r0, cy + Math.sin(q.a) * r0); ctx.lineTo(cx + Math.cos(q.a) * r1, cy + Math.sin(q.a) * r1); ctx.stroke();
      } else {
        // batch calm stars into a few paths by colour and brightness step instead of one fill per star
        const a = q.a + rot, x = cx + Math.cos(a) * R - px * (6 + q.l * 30), y = cy + Math.sin(a) * R - py * (6 + q.l * 30);
        if (x < -3 || x > W + 3 || y < -3 || y > H + 3) continue;
        const al = Math.min(1, .2 + q.m * .9 + .15 * Math.sin(t * .002 + q.p)), lv = Math.min(4, Math.floor(al * 5)), col = q.l < .2 ? 0 : q.l > .88 ? 1 : 2;
        const r = .4 + q.m * 1.5;
        (buckets[col * 5 + lv] || (buckets[col * 5 + lv] = [])).push(x, y, r);
      }
    }
    buckets.forEach((arr, i) => {
      if (!arr) return;
      const col = ['170,198,255', '255,214,170', '255,255,255'][Math.floor(i / 5)], lv = i % 5;
      ctx.fillStyle = 'rgba(' + col + ',' + ((lv + .5) / 5).toFixed(2) + ')'; ctx.beginPath();
      for (let k = 0; k < arr.length; k += 3) { const r = arr[k + 2]; if (r < 1) ctx.rect(arr[k] - r, arr[k + 1] - r, r * 2, r * 2); else { ctx.moveTo(arr[k] + r, arr[k + 1]); ctx.arc(arr[k], arr[k + 1], r, 0, 6.283); } }
      ctx.fill();
    });
    if (!this.reduce && wk < 0 && now > this.nextMet) { this.mets.push({ x: W * (.2 + Math.random() * .8), y: H * Math.random() * .4, t: now }); this.nextMet = now + 2200 + Math.random() * 3000; }
    this.mets = this.mets.filter((m) => now - m.t < 800);
    for (const m of this.mets) {
      const f = (now - m.t) / 800, x = m.x - f * 300, y = m.y + f * 140, g = ctx.createLinearGradient(x, y, x + 170, y - 80);
      g.addColorStop(0, 'rgba(255,255,255,' + (1 - f) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 170, y - 80); ctx.stroke();
    }
    this.drawText(ctx, now, W, H, wk);
    if (wk >= 0) {
      const f = Math.min(wk / 1800, 1), tun = ctx.createRadialGradient(cx, cy, 0, cx, cy, D * .8);
      tun.addColorStop(0, 'rgba(200,220,255,' + f * .55 + ')'); tun.addColorStop(1, 'rgba(120,150,255,0)'); ctx.fillStyle = tun; ctx.fillRect(0, 0, W, H);
      let fl = 0; if (wk > 1500 && wk < 1800) fl = (wk - 1500) / 300; else if (wk >= 1800 && wk < 2700) fl = 1 - (wk - 1800) / 900;
      if (fl > 0) { ctx.fillStyle = 'rgba(255,255,255,' + fl + ')'; ctx.fillRect(0, 0, W, H); }
      if (wk >= 2700) this.warp = null;
    }
  }
  setHold(el) { this.hold = el; }
  buildText(r, first) {
    const ow = Math.ceil(r.w), oh = Math.ceil(r.h), off = document.createElement('canvas'); off.width = ow; off.height = oh;
    const c = off.getContext('2d'), txt = 'Look up.', fam = '"IBM Plex Sans", system-ui, sans-serif';
    c.font = '300 100px ' + fam; const m = c.measureText(txt).width;
    const size = Math.min(ow / m * 100, oh / .92);
    c.font = '300 ' + size + 'px ' + fam; c.fillStyle = '#fff'; c.textBaseline = 'alphabetic'; c.fillText(txt, 0, oh - size * .24);
    const data = c.getImageData(0, 0, ow, oh).data;
    let step = Math.max(4, Math.round(size / 46)), pts;
    for (;;) { pts = []; for (let y = 0; y < oh; y += step) for (let x = 0; x < ow; x += step) if (data[(y * ow + x) * 4 + 3] > 140) pts.push([r.x + x + (Math.random() - .5) * step * .5, r.y + y + (Math.random() - .5) * step * .5]); if (pts.length < 2600) break; step++; }
    const W = this.cv.clientWidth, H = this.cv.clientHeight, rd = Math.random;
    const minx = Math.min(...pts.map((p) => p[0])), span = Math.max(1, Math.max(...pts.map((p) => p[0])) - minx);
    this.tpts = pts.map((p) => ({ hx: p[0], hy: p[1], x: first && !this.reduce ? rd() * W : p[0], y: first && !this.reduce ? rd() * H : p[1], vx: 0, vy: 0, d: first ? (p[0] - minx) / span * 1300 + rd() * 500 : 0, s: .7 + Math.pow(rd(), 3) * 1.9, k: rd(), p: rd() * 6.28 }));
    const cell = step * 1.7, grid = {};
    this.tpts.forEach((p, i) => { const k = Math.floor(p.hx / cell) + ',' + Math.floor(p.hy / cell); (grid[k] = grid[k] || []).push(i); });
    this.tpairs = [];
    this.tpts.forEach((p, i) => { const cx = Math.floor(p.hx / cell), cy = Math.floor(p.hy / cell); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of (grid[(cx + a) + ',' + (cy + b)] || [])) if (j > i) { const q = this.tpts[j], d = Math.hypot(p.hx - q.hx, p.hy - q.hy); if (d < step * 1.55) this.tpairs.push([i, j, d]); } });
    if (first) this.tstart = performance.now();
  }
  drawText(ctx, now, W, H, wk) {
    if (!this.hold || !this.fontReady) return;
    const cr = this.cv.getBoundingClientRect(), hr = this.hold.getBoundingClientRect();
    const r = { x: hr.left - cr.left, y: hr.top - cr.top, w: hr.width, h: hr.height };
    if (r.w < 80 || r.h < 40) return;
    const key = [r.x, r.y, r.w, r.h].map(Math.round).join('|');
    if (key !== this.tkey) { this.buildText(r, !this.tpts); this.tkey = key; }
    const P = this.tpts, tt = now - this.tstart, cx = W / 2, cy = H / 2, D = Math.hypot(W, H) / 2;
    const ptx = this.px != null && !this.reduce ? this.px * W : -999, pty = this.py != null ? this.py * H : -999;
    const warping = wk >= 0 && wk < 1800, f = warping ? wk / 1800 : 0;
    for (const p of P) {
      let tx = p.hx, ty = p.hy;
      if (warping) { const dx = p.hx - cx, dy = p.hy - cy, l = Math.hypot(dx, dy) || 1; tx += dx / l * f * f * D * 1.6; ty += dy / l * f * f * D * 1.6; }
      if (tt > p.d) { const k = warping ? .12 : .05; p.vx += (tx - p.x) * k; p.vy += (ty - p.y) * k; }
      const ddx = p.x - ptx, ddy = p.y - pty, dd = Math.hypot(ddx, ddy);
      if (dd < 110 && dd > .1) { const g = Math.pow(1 - dd / 110, 2) * 6; p.vx += ddx / dd * g; p.vy += ddy / dd * g; }
      p.vx *= .84; p.vy *= .84; p.x += p.vx; p.y += p.vy;
    }
    const la = Math.min(Math.max((tt - 1800) / 1200, 0), 1) * .3;
    if (la > .01 && !warping) {
      ctx.strokeStyle = 'rgba(190,225,255,' + la + ')'; ctx.lineWidth = .7; ctx.beginPath();
      for (const [i, j, hd] of this.tpairs) { const a = P[i], b = P[j]; if (Math.hypot(a.x - b.x, a.y - b.y) - hd < 12) { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); } }
      ctx.stroke();
    }
    for (const p of P) {
      const tw = .78 + .22 * Math.sin(now * .003 + p.p), rr = p.s * tw;
      if (p.s > 1.9) { ctx.fillStyle = 'rgba(190,220,255,.18)'; ctx.beginPath(); ctx.arc(p.x, p.y, rr * 3.4, 0, 6.283); ctx.fill(); }
      ctx.fillStyle = p.k < .14 ? '#C6CEFA' : p.k > .9 ? '#FFE3BE' : '#FFFFFF';
      ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, 6.283); ctx.fill();
    }
  }
  destroy() {
    if (this.stop) this.stop();
    this.cv = null;
  }
}
