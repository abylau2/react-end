// Animated hero sky: Orion, real galaxy photographs turning slowly, particle galaxies,
// meteors, a passing satellite, star dust under the pointer and a flash when a star is clicked.
// Plain canvas code kept outside React; the component only mounts it and forwards pointer events.
import { startLoop, bgDpr } from './renderLoop.js';

export class SkyEngine {
  constructor({ onSelect, onDrag, onOpen, reduce } = {}) {
    this.onSelect = onSelect; this.onDrag = onDrag; this.onOpen = onOpen;
    this.joined = new Set(); this.mode = null;
    this.forceReduce = reduce;
  }
  mount(el) {
    this.cv = el;
    this.ctx = el.getContext('2d');
    let s = 11;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const st = [];
    for (let i = 0; i < 1300; i++) {
      let x, y;
      if (i < 600) { const t = rnd(); const g = (rnd() + rnd() + rnd() - 1.5) * 0.2; x = t * 1.2 - 0.1; y = 0.05 + t * 0.6 + g; }
      else { x = rnd() * 1.2 - 0.1; y = rnd() * 1.05 - 0.05; }
      st.push({ x, y, m: Math.pow(rnd(), 3.4), p: rnd() * 6.28, c: rnd() });
    }
    this.stars = st;
    this.named = [
      { id: 'betelgeuse', x: .58, y: .26, r: 1, col: '#FFC9A0', ring: true },
      { id: 'rigel', x: .66, y: .55, r: 1, col: '#C4D8FF', ring: true },
      { x: .70, y: .25, r: .7, col: '#CFE0FF' },
      { x: .62, y: .44, r: .75, col: '#D9E6FF' },
      { x: .635, y: .435, r: .75, col: '#D9E6FF' },
      { x: .65, y: .43, r: .75, col: '#D9E6FF' },
      { x: .60, y: .56, r: .6, col: '#CFE0FF' },
      { x: .68, y: .12, r: .5, col: '#FFF0DC' }
    ];
    this.lines = [[0, 3], [3, 4], [4, 5], [5, 2], [2, 7], [0, 7], [3, 6], [5, 1], [0, 2]];
    this.gal = [
      { id: 'M51', name: 'Whirlpool Galaxy', src: '/objects/m51.jpg', nx: .26, ny: .2, sz: .27, spin: 6e-5, al: .95 },
      { id: 'M101', name: 'Pinwheel Galaxy', src: '/objects/m101.jpg', nx: .87, ny: .17, sz: .21, spin: -5e-5, al: .9 },
      { id: 'M31', name: 'Andromeda Galaxy', src: '/objects/m31.jpg', nx: .95, ny: .44, sz: .36, spin: 0, al: .85 },
      { id: 'M42', name: 'Orion Nebula', src: '/objects/m42.jpg', nx: .635, ny: .5, sz: .17, spin: 0, al: .6, orion: true }
    ];
    this.gal.forEach((g) => {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas'); c.width = c.height = 512;
        const x = c.getContext('2d'); x.drawImage(im, 0, 0, 512, 512);
        x.globalCompositeOperation = 'destination-in';
        const gr = x.createRadialGradient(256, 256, 0, 256, 256, 256);
        gr.addColorStop(0, '#fff'); gr.addColorStop(.55, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = gr; x.fillRect(0, 0, 512, 512); g.sp = c;
      };
      im.src = g.src;
    });
    this.pg = [[.46, .1, 40, .9, .5], [.14, .42, 52, 1.1, -.4], [.84, .55, 44, .8, .9], [.04, .12, 34, .7, .2]].map(([nx, ny, R, inc, rot]) => ({
      nx, ny, R, inc, rot,
      pts: Array.from({ length: 420 }, () => { const t = Math.pow(rnd(), .85); return { rad: t * R, th: Math.floor(rnd() * 2) * Math.PI + t * 5.2 + (rnd() - .5) * .55, t, c: rnd() }; })
    }));
    this.off = { x: 0, y: 0 }; this.offT = { x: 0, y: 0 };
    this.nextSat = performance.now() + 7000;
    this.pos = [];
    this.t0 = performance.now();
    this.nextMeteor = this.t0 + 6000;
    this.reduce = this.forceReduce ?? !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.stop = startLoop(el, (now) => { if (this.cv) this.draw(now, rnd); });
  }
  draw(now, rnd) {
    const el = this.cv, ctx = this.ctx;
    const dpr = bgDpr();
    const W = el.clientWidth, H = el.clientHeight;
    if (!W || !H) return;
    if (el.width !== Math.round(W * dpr) || el.height !== Math.round(H * dpr)) { el.width = Math.round(W * dpr); el.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H); // the night gradient is the canvas's CSS background
    const a = this.reduce ? 0 : (now - this.t0) * 3e-7;
    // ease toward the time the user dragged to; the whole sky slides along the night
    const k = 1 - Math.exp(-Math.min(64, now - (this.lastT || now)) / 110); this.lastT = now;
    this.off.x += (this.offT.x - this.off.x) * k; this.off.y += (this.offT.y - this.off.y) * k;
    if (Math.abs(this.offT.x - this.off.x) < 1e-4 && Math.abs(this.offT.y - this.off.y) < 1e-4) { this.off.x = this.offT.x; this.off.y = this.offT.y; }
    const dx = this.off.x, dy = this.off.y;
    const wrap = (v, lo, span) => ((((v - lo) % span) + span) % span) + lo;
    const wx = (v) => wrap(v + dx, -0.2, 1.4), wy = (v) => wrap(v + dy, -0.2, 1.4);
    const ca = Math.cos(a), sa = Math.sin(a);
    const px = W * .8, py = -H * .1;
    const ox = ((this.px ?? .5) - .5) * -14, oy = ((this.py ?? .5) - .5) * -8;
    const map = (nx, ny) => {
      const x = nx * W - px, y = ny * H - py;
      return [px + x * ca - y * sa + ox, py + x * sa + y * ca + oy];
    };
    // the dim field is drawn once into a layer and turned as a whole; only bright stars twinkle live
    if (!this.layer || this.layerW !== W || this.layerH !== H || this.layerD !== dpr || Math.abs(a - this.layerA) > 6e-4 || this.layerX !== dx || this.layerY !== dy) {
      const L = this.layer || document.createElement('canvas');
      L.width = Math.round(W * dpr); L.height = Math.round(H * dpr);
      const c = L.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      for (const t of this.stars) {
        if (t.m > .32) continue;
        const al = Math.min(1, .25 + t.m * .9);
        c.fillStyle = t.c < .18 ? 'rgba(170,195,255,' + al + ')' : t.c > .86 ? 'rgba(255,214,170,' + al + ')' : 'rgba(255,255,255,' + al + ')';
        const x0 = wx(t.x) * W - px, y0 = wy(t.y) * H - py;
        c.beginPath(); c.arc(px + x0 * ca - y0 * sa, py + x0 * sa + y0 * ca, .45 + t.m * 1.5, 0, 6.283); c.fill();
      }
      this.layer = L; this.layerW = W; this.layerH = H; this.layerD = dpr; this.layerA = a; this.layerX = dx; this.layerY = dy;
    }
    // the layer is re-painted every couple of seconds as the sky turns, so each frame is a plain offset copy
    ctx.drawImage(this.layer, ox, oy, W, H);
    const tw = now * .0018;
    for (const t of this.stars) {
      if (t.m <= .32) continue;
      const [x, y] = map(wx(t.x), wy(t.y));
      if (x < -4 || x > W + 4 || y < -4 || y > H + 4) continue;
      const al = Math.min(1, .25 + t.m * .9 + .12 * Math.sin(tw + t.p));
      ctx.fillStyle = t.c < .18 ? 'rgba(170,195,255,' + al + ')' : t.c > .86 ? 'rgba(255,214,170,' + al + ')' : 'rgba(255,255,255,' + al + ')';
      ctx.beginPath(); ctx.arc(x, y, .45 + t.m * 1.5, 0, 6.283); ctx.fill();
    }
    const mn = Math.min(W, H);
    for (const g of this.pg) {
      const [gx, gy] = map(wx(g.nx), wy(g.ny)), ci = Math.cos(g.inc), cr = Math.cos(g.rot + a), sr = Math.sin(g.rot + a);
      this.glow(ctx, gx, gy, g.R * .9, [[0, 'rgba(255,230,190,.55)'], [.4, 'rgba(255,214,170,.14)'], [1, 'rgba(255,214,170,0)']]);
      const el2 = this.reduce ? 0 : (now - this.t0) * 1.1e-4;
      for (const [lo, hi, col] of [[0, .3, 'rgba(170,200,255,.75)'], [.85, 1.01, 'rgba(255,200,150,.75)'], [.3, .85, 'rgba(235,240,255,.6)']]) {
        ctx.fillStyle = col; ctx.beginPath();
        for (const q of g.pts) {
          if (q.c < lo || q.c >= hi) continue;
          const an = q.th + el2 / (.35 + q.t);
          const lx = Math.cos(an) * q.rad, ly = Math.sin(an) * q.rad * ci;
          ctx.rect(gx + lx * cr - ly * sr, gy + lx * sr + ly * cr, 1.2, 1.2);
        }
        ctx.fill();
      }
    }
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    this.galPos = [];
    for (const g of this.gal) {
      if (!g.sp) continue;
      const [gx, gy] = g.orion ? map(g.nx + dx, g.ny + dy) : map(wrap(g.nx + dx, -0.35, 1.7), wrap(g.ny + dy, -0.35, 1.7)), sz = g.sz * mn;
      this.galPos.push({ g, x: gx, y: gy, r: sz * .3 });
      ctx.save(); ctx.translate(gx, gy); ctx.rotate(a + (this.reduce ? 0 : (now - this.t0) * g.spin));
      ctx.globalAlpha = g.al * (.88 + .12 * Math.sin(now * .0007 + g.nx * 9));
      ctx.drawImage(g.sp, -sz / 2, -sz / 2, sz, sz); ctx.restore();
    }
    ctx.restore();
    const P = this.named.map((n) => map(n.x + dx, n.y + dy));
    this.pos = P;
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(190,205,255,.12)'; ctx.beginPath();
    this.lines.forEach(([i, j], li) => { if (!this.joined.has(li)) { ctx.moveTo(P[i][0], P[i][1]); ctx.lineTo(P[j][0], P[j][1]); } });
    ctx.stroke();
    if (this.joined.size) {
      const done = this.joined.size === this.lines.length;
      if (done && !this.doneAt) { this.doneAt = now; const c = P.reduce((a, q) => [a[0] + q[0] / P.length, a[1] + q[1] / P.length], [0, 0]); this.flash = { x: c[0], y: c[1], t: now, big: true }; }
      if (done && now - this.doneAt > 6000) { this.joined = new Set(); this.doneAt = 0; }
      const glow = done ? .55 + .25 * Math.sin((now - this.doneAt) * .004) : .8;
      ctx.strokeStyle = 'rgba(205,190,255,' + glow + ')'; ctx.lineWidth = done ? 2 : 1.5; ctx.shadowColor = '#b9a7ff'; ctx.shadowBlur = done ? 14 : 6; ctx.beginPath();
      this.lines.forEach(([i, j], li) => { if (this.joined.has(li)) { ctx.moveTo(P[i][0], P[i][1]); ctx.lineTo(P[j][0], P[j][1]); } });
      ctx.stroke(); ctx.shadowBlur = 0;
      const cx = (P[3][0] + P[5][0]) / 2, cy = Math.max(...P.map((q) => q[1])) + 34;
      ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(215,205,255,.95)';
      if (done) { ctx.font = '300 26px "IBM Plex Sans", sans-serif'; ctx.fillText('Orion', cx, cy); ctx.font = '400 13px "IBM Plex Sans", sans-serif'; ctx.fillStyle = 'rgba(200,208,235,.8)'; ctx.fillText('The Hunter. Every line joined.', cx, cy + 20); }
      else { ctx.font = '400 13px "IBM Plex Sans", sans-serif'; ctx.fillText('Orion: ' + this.joined.size + ' of ' + this.lines.length + ' lines joined', cx, cy); }
      ctx.textAlign = 'left';
    }
    if (this.mode === 'trace' && this.tr && this.pos[this.tr.from]) {
      const f = this.pos[this.tr.from];
      ctx.strokeStyle = 'rgba(205,190,255,.8)'; ctx.lineWidth = 1.4; ctx.setLineDash([4, 6]); ctx.lineDashOffset = -now * .02;
      ctx.beginPath(); ctx.moveTo(f[0], f[1]); ctx.lineTo(this.tr.x, this.tr.y); ctx.stroke(); ctx.setLineDash([]);
    }
    this.named.forEach((n, i) => {
      const [x, y] = P[i], R = 8 + n.r * 14;
      const g = ctx.createRadialGradient(x, y, 0, x, y, R);
      g.addColorStop(0, n.col); g.addColorStop(.18, n.col + 'AA'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 1.2 + n.r * 1.3, 0, 6.283); ctx.fill();
      if (n.ring) {
        ctx.strokeStyle = this.hover === i ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.38)';
        ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, 16, 0, 6.283); ctx.stroke();
      }
    });
    if (!this.reduce && !this.sat && now > this.nextSat) { this.sat = { t: now, y: H * (.08 + rnd() * .3) }; this.nextSat = now + 28000; }
    if (this.sat) {
      const k = (now - this.sat.t) / 15000;
      if (k > 1) this.sat = null;
      else { ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(-10 + k * (W + 20), this.sat.y + k * 50, 1.4, 0, 6.283); ctx.fill(); }
    }
    if (!this.reduce && now > this.nextMeteor && !this.met) {
      this.met = { x: W * (.35 + rnd() * .55), y: H * (.04 + rnd() * .2), t: now };
      this.nextMeteor = now + 4500 + rnd() * 4500;
    }
    if (this.met) {
      const age = now - this.met.t;
      if (age > 900) this.met = null;
      else {
        const k = age / 900, x = this.met.x - k * 260, y = this.met.y + k * 120;
        const g = ctx.createLinearGradient(x, y, x + 150, y - 70);
        g.addColorStop(0, 'rgba(255,255,255,' + (1 - k) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 150, y - 70); ctx.stroke();
      }
    }
    if (this.hg != null && this.galPos[this.hg]) {
      const q = this.galPos[this.hg], gx = q.x + q.r + 14, gy = q.y;
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.283); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '600 20px "IBM Plex Sans Condensed", sans-serif'; ctx.fillText(q.g.id, gx, gy - 2);
      ctx.fillStyle = 'rgba(210,218,240,.85)'; ctx.font = '400 14px "IBM Plex Sans", sans-serif'; ctx.fillText(q.g.name, gx, gy + 17);
    }
    if (this.dust && this.dust.length) {
      this.dust = this.dust.filter((d) => now - d.t < 1100);
      for (const d of this.dust) {
        const a2 = now - d.t, k = 1 - a2 / 1100;
        ctx.fillStyle = 'rgba(' + d.c + ',' + (k * .85).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(d.x + d.vx * a2, d.y + d.vy * a2 + a2 * a2 * 1.6e-5, .6 + k * 1.3, 0, 6.283); ctx.fill();
      }
    }
    if (this.flash) {
      const age = now - this.flash.t;
      if (age > 1200) this.flash = null;
      else {
        const k = age / 1200, al = Math.pow(1 - k, 1.6), R = 30 + age * (this.flash.big ? .5 : .28);
        const g = ctx.createRadialGradient(this.flash.x, this.flash.y, 0, this.flash.x, this.flash.y, R);
        g.addColorStop(0, 'rgba(255,255,255,' + al + ')'); g.addColorStop(.3, 'rgba(210,225,255,' + al * .45 + ')'); g.addColorStop(1, 'rgba(180,200,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(this.flash.x, this.flash.y, R, 0, 6.283); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,' + al * .8 + ')'; ctx.lineWidth = 1;
        const L = R * 1.4; ctx.beginPath();
        ctx.moveTo(this.flash.x - L, this.flash.y); ctx.lineTo(this.flash.x + L, this.flash.y);
        ctx.moveTo(this.flash.x, this.flash.y - L); ctx.lineTo(this.flash.x, this.flash.y + L); ctx.stroke();
      }
    }
  }
  /** Slide the sky to another moment of the night: offsets are in fractions of the canvas. */
  setOffset(x, y) { this.offT = { x, y }; }
  hit(e) {
    const r = this.cv.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    let best = -1, bd = 30;
    [0, 1].forEach((i) => { const p = this.pos[i]; if (!p) return; const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = i; } });
    return { x, y, best };
  }
  near(x, y, max) {
    let best = -1, bd = max;
    this.pos.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  galAt(x, y) { return (this.galPos || []).findIndex((q) => Math.hypot(q.x - x, q.y - y) < q.r); }
  onDown(e) {
    const h = this.hit(e);
    const p = h.best >= 0 ? this.pos[h.best] : null;
    this.flash = { x: p ? p[0] : h.x, y: p ? p[1] : h.y, t: performance.now(), big: h.best >= 0 };
    this.down = { x: e.clientX, y: e.clientY, moved: false, ring: h.best };
    const n = this.near(h.x, h.y, 30);
    if (n >= 0) { this.mode = 'trace'; this.tr = { from: n, x: h.x, y: h.y }; } else { this.mode = 'time'; this.onDrag?.('start'); }
    try { this.cv.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
  }
  onUp(e) {
    if (!this.down) return;
    const r = this.cv.getBoundingClientRect();
    if (!this.down.moved && this.down.ring >= 0) this.onSelect?.(this.down.ring);
    if (!this.down.moved) { const gi = this.galAt(e.clientX - r.left, e.clientY - r.top); if (gi >= 0) this.onOpen?.(this.galPos[gi].g.id); }
    if (this.mode === 'time') this.onDrag?.('end');
    this.mode = null; this.tr = null; this.down = null;
  }
  onMove(e) {
    const r = this.cv.getBoundingClientRect();
    this.px = (e.clientX - r.left) / r.width; this.py = (e.clientY - r.top) / r.height;
    const h = this.hit(e);
    this.hover = h.best >= 0 ? h.best : null;
    if (this.down && Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) > 6) this.down.moved = true;
    if (this.mode === 'trace' && this.tr) {
      this.tr.x = h.x; this.tr.y = h.y;
      const n = this.near(h.x, h.y, 26);
      if (n >= 0 && n !== this.tr.from) {
        const li = this.lines.findIndex(([i, j]) => (i === n && j === this.tr.from) || (j === n && i === this.tr.from));
        if (li >= 0) { this.joined.add(li); this.tr.from = n; this.flash = { x: this.pos[n][0], y: this.pos[n][1], t: performance.now(), big: false }; }
      }
    } else if (this.mode === 'time' && this.down) {
      this.onDrag?.('move', (e.clientX - this.down.x) / r.width);
    }
    this.hg = this.mode ? null : (() => { const i = this.galAt(h.x, h.y); return i >= 0 ? i : null; })();
    if (!this.reduce) {
      const D = this.dust = this.dust || [], t = performance.now();
      for (let i = 0; i < 2; i++) { D.push({ x: h.x, y: h.y, vx: (Math.random() - .5) * .05, vy: (Math.random() - .5) * .05, t, c: Math.random() < .3 ? '255,224,170' : '215,228,255' }); }
      if (D.length > 220) D.splice(0, D.length - 220);
    }
    this.cv.style.cursor = h.best >= 0 || this.hg != null ? 'pointer' : this.mode === 'time' ? 'grabbing' : 'grab';
  }
  onLeave() { this.hg = null; }
  glow(ctx, x, y, r, stops) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([o, c]) => g.addColorStop(o, c)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); }
  destroy() {
    if (this.stop) this.stop();
    this.cv = null;
  }
}
