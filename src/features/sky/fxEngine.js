// Two simulations for the home page: Betelgeuse going supernova, and the Sun with spots and flares.
export class FxEngine {
  constructor({ onPhase } = {}) {
    this.onPhase = onPhase;
    this.mode = 'nova';
  }
  setMode(mode) {
    this.mode = mode;
    this.cap = '';
  }
  reset() {
    this.nova = null;
    this.cap = '';
  }
  flare() {
    this.flares.push({ a: Math.random() * 6.283, t0: performance.now() });
  }
  mount(el) {
    this.fx = el; this.fctx = el.getContext('2d');
    let s = 5; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    this.fstars = Array.from({ length: 220 }, () => ({ x: rnd(), y: rnd(), m: rnd(), p: rnd() * 6.28 }));
    this.fb = Array.from({ length: 16 }, () => ({ a: rnd() * 6.28, r: rnd(), p: rnd() * 6.28 }));
    this.spots = [{ lon: .3, lat: .35, r: .07 }, { lon: 1.7, lat: -.25, r: .05 }, { lon: 2.5, lat: .1, r: .04 }];
    this.parts = null; this.flares = []; this.nextFlare = performance.now() + 2500; this.cap = 'idle';
    const loop = (now) => { if (!this.fx) return; this.drawFx(now); this.fraf = requestAnimationFrame(loop); };
    this.fraf = requestAnimationFrame(loop);
  }
  fxMode() { return this.mode || 'nova'; }
  setCap(c) { if (this.cap !== c) { this.cap = c; if (this.onPhase) this.onPhase(c); } }
  drawFx(now) {
    const el = this.fx, ctx = this.fctx, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = el.clientWidth, H = el.clientHeight; if (!W || !H) return;
    if (el.width !== Math.round(W * dpr) || el.height !== Math.round(H * dpr)) { el.width = Math.round(W * dpr); el.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#03050C'; ctx.fillRect(0, 0, W, H);
    for (const t of this.fstars) { ctx.fillStyle = 'rgba(255,255,255,' + (.15 + t.m * .5 + .1 * Math.sin(now * .0015 + t.p)).toFixed(3) + ')'; ctx.fillRect(t.x * W, t.y * H, 1 + t.m, 1 + t.m); }
    const cx = W / 2, cy = H * .44;
    if (this.fxMode() === 'nova') this.drawNova(ctx, now, W, H, cx, cy); else this.drawSun(ctx, now, W, H, cx, cy);
  }
  drawNova(ctx, now, W, H, cx, cy) {
    const R0 = Math.min(W, H) * .15, n = this.nova, t = n ? now - n.t0 : -1;
    if (t < 500) {
      let R = R0 * (1 + .04 * Math.sin(now * .0016)), hot = 0;
      if (t >= 0) { const k = t / 500; R = R0 * (1 - k * .94); hot = k; }
      const sh = t >= 0 ? (Math.random() - .5) * 4 * hot : 0;
      this.glow(ctx, cx + sh, cy, R0 * 3.2, [[0, hot ? 'rgba(180,210,255,' + (.2 + hot * .4) + ')' : 'rgba(255,90,40,.3)'], [1, 'rgba(0,0,0,0)']]);
      ctx.save(); ctx.beginPath(); ctx.arc(cx + sh, cy, R, 0, 6.283); ctx.clip();
      this.glow(ctx, cx + sh, cy, R, hot ? [[0, '#FFFFFF'], [.6, '#BFD6FF'], [1, '#6E9BFF']] : [[0, '#FFD9A8'], [.55, '#FF7A33'], [1, '#A82410']]);
      if (!hot) this.fb.forEach((b, i) => { const a = b.a + now * 4e-5 * (1 + i % 3), rr = b.r * R * .8; this.glow(ctx, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, R * .3, [[0, 'rgba(255,214,140,.35)'], [1, 'rgba(255,214,140,0)']]); });
      ctx.restore();
      this.setCap(t < 0 ? 'idle' : 'collapse');
      return;
    }
    const u = t - 500, max = Math.max(W, H);
    const flash = Math.pow(Math.max(0, 1 - u / 1400), 2);
    const r = Math.min(u * .34, max), al = Math.max(0, 1 - u / 9000);
    if (u > 2200) { const g = Math.min((u - 2200) / 3500, 1) * Math.max(.35, al); this.glow(ctx, cx - R0 * .6, cy - R0 * .3, R0 * 4.2 * (.6 + g * .4), [[0, 'rgba(255,90,170,' + (.26 * g) + ')'], [1, 'rgba(255,90,170,0)']]); this.glow(ctx, cx + R0 * .8, cy + R0 * .4, R0 * 3.6 * (.6 + g * .4), [[0, 'rgba(80,200,255,' + (.2 * g) + ')'], [1, 'rgba(80,200,255,0)']]); }
    if (r > 4) { const g = ctx.createRadialGradient(cx, cy, r * .6, cx, cy, r); g.addColorStop(0, 'rgba(120,190,255,0)'); g.addColorStop(.8, 'rgba(120,190,255,' + .16 * al + ')'); g.addColorStop(1, 'rgba(255,255,255,' + .55 * al + ')'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fill(); }
    for (const p of this.parts) { const d = p.v * u; ctx.fillStyle = 'rgba(' + p.c + ',' + (al * p.b).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(cx + Math.cos(p.a) * d, cy + Math.sin(p.a) * d, p.s, 0, 6.283); ctx.fill(); }
    this.glow(ctx, cx, cy, R0 * .9, [[0, 'rgba(255,255,255,.95)'], [.15, 'rgba(190,215,255,.6)'], [1, 'rgba(120,160,255,0)']]);
    if (flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + flash.toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
    this.setCap(u < 2000 ? 'blast' : 'after');
  }
  drawSun(ctx, now, W, H, cx, cy) {
    const Rs = Math.min(W, H) * .26;
    this.glow(ctx, cx, cy, Rs * 2.3, [[.4, 'rgba(255,170,70,.42)'], [.7, 'rgba(255,120,40,.12)'], [1, 'rgba(255,120,40,0)']]);
    if (now > this.nextFlare) { this.flares.push({ a: Math.random() * 6.28, t0: now }); this.nextFlare = now + 8000; }
    this.flares = this.flares.filter((f) => now - f.t0 < 4200);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, Rs, 0, 6.283); ctx.clip();
    this.glow(ctx, cx, cy, Rs, [[0, '#FFF6D0'], [.6, '#FFC24A'], [.92, '#F08A1E'], [1, '#B8480C']]);
    this.fb.forEach((b, i) => { for (let j = 0; j < 14; j++) { const a = b.a + j * .45 + now * 1.2e-5, rr = (b.r * .5 + j / 28) * Rs; const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * .97; ctx.fillStyle = (i + j) % 2 ? 'rgba(255,244,196,' + (.1 + .08 * Math.sin(now * .002 + b.p + j)).toFixed(3) + ')' : 'rgba(190,80,16,.11)'; ctx.beginPath(); ctx.arc(x, y, Rs * (.04 + (j % 4) * .012), 0, 6.283); ctx.fill(); } });
    for (const sp of this.spots) { const lon = sp.lon + now * 4e-5, vis = Math.cos(lon); if (vis < .05) continue; const x = cx + Math.sin(lon) * Math.cos(sp.lat) * Rs, y = cy - Math.sin(sp.lat) * Rs; ctx.fillStyle = 'rgba(70,24,6,.85)'; ctx.beginPath(); ctx.ellipse(x, y, Rs * sp.r * vis, Rs * sp.r, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = 'rgba(120,50,12,.35)'; ctx.beginPath(); ctx.ellipse(x, y, Rs * sp.r * 1.8 * vis, Rs * sp.r * 1.8, 0, 0, 6.283); ctx.fill(); }
    ctx.restore();
    ctx.lineCap = 'round';
    [.5, 2.2, 4.1].forEach((a, i) => { const hgt = 1.18 + .08 * Math.sin(now * .0008 + i * 2); this.arch(ctx, cx, cy, Rs, a, .1, hgt, 'rgba(255,130,70,.55)', 2.5); });
    for (const f of this.flares) {
      const age = now - f.t0, k = Math.min(age / 1400, 1), fade = Math.max(0, 1 - Math.max(0, age - 1400) / 2800);
      this.arch(ctx, cx, cy, Rs, f.a, .14, 1.05 + k * .55, 'rgba(255,240,200,' + fade + ')', 4);
      this.glow(ctx, cx + Math.cos(f.a) * Rs, cy + Math.sin(f.a) * Rs, Rs * .35, [[0, 'rgba(255,255,230,' + .8 * fade + ')'], [1, 'rgba(255,200,100,0)']]);
      for (let j = 0; j < 26; j++) { const ang = f.a + (j - 13) * .012, d = Rs + age * (.04 + (j % 7) * .014); ctx.fillStyle = 'rgba(255,214,150,' + (fade * .8).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * d, cy + Math.sin(ang) * d + age * age * 1.2e-5, 1.6, 0, 6.283); ctx.fill(); }
    }
    this.setCap('sun');
  }
  arch(ctx, cx, cy, Rs, a, span, h, col, w) {
    const p = (ang, rr) => [cx + Math.cos(ang) * Rs * rr, cy + Math.sin(ang) * Rs * rr];
    const A = p(a - span, 1), B = p(a + span, 1), C = p(a, h * 1.35);
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.shadowColor = col; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.quadraticCurveTo(C[0], C[1], B[0], B[1]); ctx.stroke(); ctx.shadowBlur = 0;
  }
  onFxDown(e) {
    if (this.fxMode() === 'sun') {
      const r = this.fx.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height * .44;
      this.flares.push({ a: Math.atan2(y, x), t0: performance.now() });
    }
  }
  boom() {
    const rnd = Math.random;
    this.parts = Array.from({ length: 320 }, () => ({ a: rnd() * 6.283, v: .04 + rnd() * .22, s: .8 + rnd() * 2.2, b: .4 + rnd() * .6, c: ['255,160,90', '160,200,255', '255,255,255', '255,110,160'][Math.floor(rnd() * 4)] }));
    this.nova = { t0: performance.now() };
  }
  glow(ctx, x, y, r, stops) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([o, c]) => g.addColorStop(o, c)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); }
  destroy() {
    if (this.fraf) cancelAnimationFrame(this.fraf);
    this.fx = null;
  }
}
