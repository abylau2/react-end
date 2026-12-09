// A working planisphere for Almaty, drawn on canvas.
// The star disc turns with local sidereal time. The fixed cover has a window cut along the real horizon
// for latitude 43.24°N, plus a dashed 30° altitude ring (the app's "worth observing" line).
// Drag the disc to turn the sky forward or back in time; the date ring on the disc lines up with the
// local-time ring on the frame, exactly like the cardboard original.
import { lst } from '../../../shared/astro.js';
import { STARS, FIGURES, NAMED } from './brightStars.js';
import { startLoop } from './renderLoop.js';

const D2R = Math.PI / 180;
const LABEL_NUDGE = { pollux: [6, 9], castor: [6, -7] };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SIDEREAL = 1.0027379;

export class PlanisphereEngine {
  constructor({ site, objects = [], onChange, onSelect, onHover } = {}) {
    this.site = site; this.objects = objects; this.onChange = onChange; this.onSelect = onSelect; this.onHover = onHover;
    this.offset = -9; this.target = 0; this.introStart = performance.now();
    this.reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (this.reduce) this.offset = 0;
    let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    this.field = Array.from({ length: 520 }, () => ({ ra: rnd() * 24, dec: Math.asin(rnd() * 1.8 - .8) / D2R, m: 4.2 + rnd() * 1.8, p: rnd() * 6.28 }));
    this.horizon = this.ring(0);
    this.ring30 = this.ring(30);
    this.mets = []; this.nextMet = performance.now() + 3000;
  }
  // Alt-azimuth ring expressed as [HA hours, dec] points around the full azimuth circle.
  ring(altDeg) {
    const phi = this.site.lat * D2R, alt = altDeg * D2R, pts = [];
    for (let A = 0; A <= 360; A += 3) {
      const a = A * D2R;
      const sd = Math.sin(phi) * Math.sin(alt) + Math.cos(phi) * Math.cos(alt) * Math.cos(a);
      const dec = Math.asin(sd);
      let ch = (Math.sin(alt) - Math.sin(phi) * sd) / (Math.cos(phi) * Math.cos(dec));
      ch = Math.max(-1, Math.min(1, ch));
      let H = Math.acos(ch) / D2R / 15;
      if (A < 180) H = -H;
      pts.push([H, dec / D2R]);
    }
    return pts;
  }
  mount(canvas) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    // full rate only while the wheel is moving; at rest it barely changes, so redraw a few times a second
    this.stop = startLoop(canvas, (now) => { if (this.cv) this.draw(now); }, () => (this.drag || this.intro !== false || this.mets.length || this.hover || Math.abs(this.target - this.offset) > 1e-3 ? 0 : 8));
  }
  destroy() { if (this.stop) this.stop(); this.cv = null; }
  shownDate() { return new Date(Date.now() + this.offset * 3600e3); }
  nudge(hours) { this.target += hours; this.intro = false; }
  now() { this.target = 0; this.intro = false; }
  // ---- drag ----
  pointerDown(x, y) {
    this.drag = { a: Math.atan2(y - this.cy, x - this.cx), base: this.target };
  }
  pointerMove(x, y) {
    this.mx = x; this.my = y;
    if (this.drag) {
      let d = Math.atan2(y - this.cy, x - this.cx) - this.drag.a;
      if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
      // the sky turns counter-clockwise as time runs, so a clockwise drag goes back in time
      this.drag.base += (-d / (2 * Math.PI)) * 24 / SIDEREAL;
      this.drag.a += d;
      this.target = this.drag.base; this.offset = this.target; this.intro = false;
      return null;
    }
    const hit = this.hitTest(x, y);
    this.hover = hit;
    return hit;
  }
  pointerUp(x, y, moved) {
    const wasDrag = this.drag; this.drag = null;
    if (!moved) { const hit = this.hitTest(x, y); if (hit && this.onSelect) this.onSelect(hit); }
    return wasDrag;
  }
  hitTest(x, y) {
    let best = null, bd = 14;
    for (const o of this.visibleObjs || []) { const d = Math.hypot(o.x - x, o.y - y); if (d < bd) { bd = d; best = o; } }
    return best;
  }
  // ---- projection ----
  proj(haH, dec) {
    const r = (90 - dec) / 135 * this.Rd, a = haH * 15 * D2R;
    return [this.cx + r * Math.sin(a), this.cy + r * Math.cos(a)];
  }
  altOf(ra, dec, L) {
    const phi = this.site.lat * D2R, H = (L - ra) * 15 * D2R, d = dec * D2R;
    return Math.asin(Math.sin(phi) * Math.sin(d) + Math.cos(phi) * Math.cos(d) * Math.cos(H)) / D2R;
  }
  draw(now) {
    const el = this.cv, ctx = this.ctx, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = el.clientWidth, H = el.clientHeight;
    if (!W || !H) return;
    if (el.width !== Math.round(W * dpr)) { el.width = Math.round(W * dpr); el.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const R = Math.min(W, H) / 2 - 4; this.cx = W / 2; this.cy = H / 2; this.Rd = R * .78;
    // ease toward target; intro spin on first view
    if (!this.drag) {
      if (this.intro !== false && !this.reduce) {
        const k = Math.min(1, (now - this.introStart) / 2600); const e = 1 - Math.pow(1 - k, 4);
        this.offset = -9 * (1 - e) + this.target * e; if (k >= 1) this.intro = false;
      } else this.offset += (this.target - this.offset) * (this.reduce ? 1 : .14);
    }
    this.R = R;
    const { cx, cy, Rd } = this, [zx, zy] = this.proj(0, this.site.lat);
    const date = this.shownDate(), L = lst(date, this.site.lon);
    const key = W + 'x' + H + '@' + dpr;
    if (this.key !== key) { this.key = key; this.discLayer = this.layer(dpr, (c) => this.paintDisc(c, R)); this.coverLayer = this.layer(dpr, (c) => this.paintCover(c, R)); }
    // the star wheel is painted once and turned; objects are drawn live because their colour depends on altitude
    ctx.save(); ctx.translate(this.cx, this.cy); ctx.rotate(-L * 15 * D2R); ctx.drawImage(this.discLayer, -this.cx, -this.cy, W, H); ctx.restore();
    this.paintObjects(ctx, L, R);
    const vis = this.visibleObjs;
    // star names stay upright, so they are drawn live rather than turned with the wheel
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, Rd * 1.03, 0, Math.PI * 2); ctx.clip();
    ctx.font = '500 10px "IBM Plex Sans", system-ui, sans-serif'; ctx.fillStyle = 'rgba(198,206,250,.6)';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    for (const k of NAMED) { const [ra, dec] = STARS[k]; const [x, y] = this.proj(L - ra, dec); const [dx, dy] = LABEL_NUDGE[k] || [6, -5]; ctx.fillText(k[0].toUpperCase() + k.slice(1), x + dx, y + dy); }
    ctx.restore();
    // meteors inside the window
    if (!this.reduce && now > this.nextMet) {
      this.nextMet = now + 5000 + Math.random() * 6000;
      const a = Math.random() * Math.PI * 2; this.mets.push({ x: zx + Math.cos(a) * Rd * .25, y: zy + Math.sin(a) * Rd * .2, a: a + 2.4, t0: now });
    }
    this.mets = this.mets.filter((m) => now - m.t0 < 700);
    for (const m of this.mets) {
      const k = (now - m.t0) / 700, len = 60 * Math.sin(k * Math.PI), dx = Math.cos(m.a), dy = Math.sin(m.a);
      const hx = m.x + dx * k * 120, hy = m.y + dy * k * 120;
      const g = ctx.createLinearGradient(hx, hy, hx - dx * len, hy - dy * len); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - dx * len, hy - dy * len); ctx.stroke();
    }
    ctx.drawImage(this.coverLayer, 0, 0, W, H);
    // pointer: current local time on the frame
    ctx.save();
    const loc = new Date(date.getTime() + this.site.tzOffsetMin * 6e4), lh = loc.getUTCHours() + loc.getUTCMinutes() / 60, pa = lh * 15 * D2R;
    ctx.fillStyle = '#a5b1f2'; ctx.beginPath(); const pr = R * .9 - 1;
    ctx.moveTo(cx + pr * Math.sin(pa), cy + pr * Math.cos(pa)); ctx.lineTo(cx + (pr + 10) * Math.sin(pa + .03), cy + (pr + 10) * Math.cos(pa + .03)); ctx.lineTo(cx + (pr + 10) * Math.sin(pa - .03), cy + (pr + 10) * Math.cos(pa - .03)); ctx.fill();
    ctx.restore();
    // hover ring
    if (this.hover && !this.drag) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(this.hover.x, this.hover.y, 8, 0, Math.PI * 2); ctx.stroke(); }
    // notify React about the shown time (throttled)
    if (this.onChange && now - (this.lastNotify || 0) > 250) { this.lastNotify = now; this.onChange(date, vis); }
  }
  layer(dpr, paint) {
    const c = document.createElement('canvas'); c.width = this.cv.width; c.height = this.cv.height;
    const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); paint(x); return c;
  }
  paintDisc(ctx, R) {
    const L = 0, t = 0; const { cx, cy, Rd } = this;
    // ---------- rotating disc ----------
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R * .9, 0, Math.PI * 2); ctx.closePath();
    const disc = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * .9);
    disc.addColorStop(0, '#0f1a44'); disc.addColorStop(.75, '#0a1130'); disc.addColorStop(1, '#070b20');
    ctx.fillStyle = disc; ctx.fill(); ctx.clip();
    // RA spokes and declination circles
    ctx.strokeStyle = 'rgba(165,177,242,.08)'; ctx.lineWidth = 1;
    for (const dec of [60, 30, 0, -30]) { ctx.beginPath(); ctx.arc(cx, cy, (90 - dec) / 135 * Rd, 0, Math.PI * 2); ctx.stroke(); }
    for (let h = 0; h < 24; h += 2) { const [x1, y1] = this.proj(L - h, 80), [x2, y2] = this.proj(L - h, -45); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
    // faint field stars
    for (const s of this.field) {
      const [x, y] = this.proj(L - s.ra, s.dec); const a = (.25 + (6 - s.m) * .18) * (this.reduce ? 1 : .8 + .2 * Math.sin(t * 2 + s.p));
      ctx.fillStyle = 'rgba(220,228,255,' + a.toFixed(3) + ')'; ctx.fillRect(x, y, .9, .9);
    }
    // constellation figures
    ctx.strokeStyle = 'rgba(165,177,242,.38)'; ctx.lineWidth = 1;
    for (const [, segs] of FIGURES) {
      ctx.beginPath();
      for (const [a, b] of segs) { const A = STARS[a], B = STARS[b]; const p = this.proj(L - A[0], A[1]), q = this.proj(L - B[0], B[1]); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); }
      ctx.stroke();
    }
    // bright stars
    for (const k in STARS) {
      const [ra, dec, m] = STARS[k]; const [x, y] = this.proj(L - ra, dec);
      const r = Math.max(.8, 3.1 - m * .62) * (this.reduce ? 1 : .9 + .1 * Math.sin(t * 3 + ra * 7));
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.35, 'rgba(210,222,255,.5)'); g.addColorStop(1, 'rgba(210,222,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 3.2, 0, Math.PI * 2); ctx.fill();
    }
    // date ring on the disc edge
    ctx.save();
    const r1 = Rd * 1.035, r2 = R * .9;
    ctx.beginPath(); ctx.arc(cx, cy, r2, 0, Math.PI * 2); ctx.arc(cx, cy, r1, 0, Math.PI * 2, true); ctx.fillStyle = '#0d1336'; ctx.fill('evenodd');
    const year = new Date().getFullYear();
    ctx.strokeStyle = 'rgba(198,206,250,.55)'; ctx.fillStyle = 'rgba(220,226,248,.85)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let d = 0; d < 366; d += 1) {
      const day = new Date(Date.UTC(year, 0, 1 + d, 24 - this.site.tzOffsetMin / 60 - 24, 0)); // local midnight
      if (day.getUTCFullYear() !== year && d > 360) break;
      const ra = lst(day, this.site.lon), a = (L - ra) * 15 * D2R;
      const dom = new Date(day.getTime() + this.site.tzOffsetMin * 6e4).getUTCDate();
      const len = dom === 1 ? 10 : dom % 5 === 0 ? 6 : 3;
      ctx.beginPath(); ctx.moveTo(cx + r1 * Math.sin(a), cy + r1 * Math.cos(a)); ctx.lineTo(cx + (r1 + len) * Math.sin(a), cy + (r1 + len) * Math.cos(a)); ctx.lineWidth = dom === 1 ? 1.4 : .8; ctx.stroke();
      if (dom === 15) {
        const m = new Date(day.getTime() + this.site.tzOffsetMin * 6e4).getUTCMonth(), rr = (r1 + r2) / 2 + 3;
        ctx.save(); ctx.translate(cx + rr * Math.sin(a), cy + rr * Math.cos(a)); ctx.rotate(-a); ctx.font = '600 10px "IBM Plex Sans", system-ui, sans-serif'; ctx.fillText(MONTHS[m], 0, 0); ctx.restore();
      }
    }
    ctx.restore();
  }
  paintObjects(ctx, L, R) {
    const { cx, cy, Rd } = this;
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R * .9, 0, Math.PI * 2); ctx.clip();
    // Messier objects
    const vis = [];
    for (const o of this.objects) {
      const [x, y] = this.proj(L - o.ra, o.dec), alt = this.altOf(o.ra, o.dec, L);
      if (alt < 0) continue;
      const hi = alt >= 30;
      ctx.strokeStyle = hi ? 'rgba(231,169,200,.95)' : 'rgba(231,169,200,.4)'; ctx.lineWidth = hi ? 1.3 : 1;
      ctx.beginPath(); ctx.arc(x, y, hi ? 3.4 : 2.4, 0, Math.PI * 2); ctx.stroke();
      vis.push({ id: o.id, name: o.name, x, y, alt });
    }
    this.visibleObjs = vis;
    ctx.restore();
  }
  paintCover(ctx, R) {
    const { cx, cy, Rd } = this;
    // ---------- fixed cover with the horizon window ----------
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, Rd * 1.03, 0, Math.PI * 2);
    this.horizon.forEach(([h, dec], i) => { const [x, y] = this.proj(h, dec); if (i) ctx.lineTo(x, y); else { ctx.moveTo(x, y); } });
    ctx.closePath();
    const plate = ctx.createLinearGradient(0, cy - R, 0, cy + R); plate.addColorStop(0, '#141b3c'); plate.addColorStop(1, '#0b1028');
    ctx.fillStyle = plate; ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 18; ctx.fill('evenodd');
    ctx.restore();
    // engraving on the cover, above the window
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const ty = cy - Rd * .62;
    ctx.fillStyle = 'rgba(198,206,250,.55)'; ctx.font = '500 ' + Math.round(R * .07) + 'px "IBM Plex Sans", system-ui, sans-serif'; ctx.fillText('Zenith planisphere', cx, ty);
    ctx.fillStyle = 'rgba(198,206,250,.35)'; ctx.font = '400 ' + Math.max(9, Math.round(R * .034)) + 'px "IBM Plex Sans", system-ui, sans-serif';
    ctx.fillText('Almaty, latitude 43° north', cx, ty + R * .075);
    ctx.fillText('Turn the disc to set the date and time', cx, ty + R * .12);
    ctx.restore();
    // window rim
    ctx.save(); ctx.strokeStyle = 'rgba(198,206,250,.55)'; ctx.lineWidth = 1.2; ctx.beginPath();
    this.horizon.forEach(([h, dec], i) => { const [x, y] = this.proj(h, dec); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath(); ctx.stroke();
    // 30° ring
    ctx.setLineDash([3, 5]); ctx.strokeStyle = 'rgba(231,169,200,.5)'; ctx.beginPath();
    this.ring30.forEach(([h, dec], i) => { const [x, y] = this.proj(h, dec); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.stroke(); ctx.setLineDash([]);
    // zenith
    const [zx, zy] = this.proj(0, this.site.lat); ctx.strokeStyle = 'rgba(237,239,247,.6)'; ctx.beginPath(); ctx.moveTo(zx - 5, zy); ctx.lineTo(zx + 5, zy); ctx.moveTo(zx, zy - 5); ctx.lineTo(zx, zy + 5); ctx.stroke();
    // cardinal points just inside the horizon
    ctx.fillStyle = 'rgba(237,239,247,.75)'; ctx.font = '600 11px "IBM Plex Sans", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    [['N', 0], ['E', 30], ['S', 60], ['W', 90]].forEach(([lbl, i]) => { const [h, dec] = this.horizon[i]; const [x, y] = this.proj(h, dec); const k = .9; ctx.fillText(lbl, zx + (x - zx) * k, zy + (y - zy) * k); });
    ctx.fillStyle = 'rgba(231,169,200,.7)'; ctx.font = '500 9px "IBM Plex Sans", system-ui, sans-serif';
    { const [h, dec] = this.ring30[60]; const [x, y] = this.proj(h, dec); ctx.fillText('30°', x, y - 8); }
    ctx.restore();
    // ---------- fixed frame: local-time ring ----------
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.arc(cx, cy, R * .9, 0, Math.PI * 2, true);
    ctx.fillStyle = '#070a1c'; ctx.fill('evenodd');
    ctx.strokeStyle = 'rgba(198,206,250,.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R * .9, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(198,206,250,.75)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let q = 0; q < 96; q++) {
      const hr = q / 4, a = hr * 15 * D2R / SIDEREAL * SIDEREAL; // local solar hour, 0 = midnight at the bottom
      const big = q % 4 === 0, r0 = R * .9, rl = r0 + (big ? 7 : 3);
      ctx.strokeStyle = 'rgba(198,206,250,' + (big ? .6 : .3) + ')';
      ctx.beginPath(); ctx.moveTo(cx + r0 * Math.sin(a), cy + r0 * Math.cos(a)); ctx.lineTo(cx + rl * Math.sin(a), cy + rl * Math.cos(a)); ctx.stroke();
      if (big && hr % 2 === 0) {
        const rr = R * .955; ctx.save(); ctx.translate(cx + rr * Math.sin(a), cy + rr * Math.cos(a)); ctx.rotate(-a);
        ctx.font = '500 10px "IBM Plex Sans", system-ui, sans-serif'; ctx.fillText(String(hr).padStart(2, '0'), 0, 1); ctx.restore();
      }
    }
    ctx.restore();
  }
}
