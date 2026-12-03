import { SITE } from '../services/config.js';

const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: SITE.timeZone });
const dayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: SITE.timeZone });
const longDayFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: SITE.timeZone });

export const fmtTime = (d) => (d ? timeFmt.format(new Date(d)) : '—');
export const fmtDay = (d) => (d ? dayFmt.format(new Date(d)) : '—');
export const fmtLongDay = (d) => (d ? longDayFmt.format(new Date(d)) : '—');
/** "Wed 3 Dec" for a YYYY-MM-DD string, read as a local calendar date */
export const fmtDateStr = (s) => (s ? dayFmt.format(new Date(s + 'T12:00:00+05:00')) : '—');

export function fmtDistance(ly) {
  if (!ly) return 'Unknown';
  if (ly >= 1e6) return (ly / 1e6).toFixed(ly >= 1e7 ? 0 : 1) + ' million light-years';
  return Math.round(ly / 10) * 10 >= 1000 ? Math.round(ly).toLocaleString('en-US') + ' light-years' : ly + ' light-years';
}
export function fmtSize(size) {
  if (!size) return 'Unknown';
  const [a, b] = size;
  const f = (x) => (x >= 60 ? (x / 60).toFixed(1) + '°' : (x < 10 ? x.toFixed(1) : Math.round(x)) + '′');
  return b && Math.abs(a - b) > 0.2 ? `${f(a)} × ${f(b)}` : f(a);
}
export const fmtMag = (m) => (m === null || m === undefined ? 'Unknown' : m.toFixed(1));
export function fmtRa(h) {
  const hh = Math.floor(h), mm = Math.floor((h - hh) * 60), ss = Math.round(((h - hh) * 60 - mm) * 60);
  return `${hh}h ${String(mm).padStart(2, '0')}m ${String(ss % 60).padStart(2, '0')}s`;
}
export function fmtDec(d) {
  const s = d < 0 ? '−' : '+', a = Math.abs(d), deg = Math.floor(a), min = Math.round((a - deg) * 60);
  return `${s}${deg}° ${String(min % 60).padStart(2, '0')}′`;
}
export function fmtMinutes(min) {
  const h = Math.floor(min / 60), m = min % 60;
  return h ? `${h} h${m ? ' ' + String(m).padStart(2, '0') + ' min' : ''}` : `${m} min`;
}
export const TYPE_LABELS = { galaxy: 'Galaxies', globular: 'Globular clusters', open: 'Open clusters', nebula: 'Nebulae', planetary: 'Planetary nebulae', other: 'Other' };
export const SEASON_LABELS = { winter: 'Winter', spring: 'Spring', summer: 'Summer', autumn: 'Autumn' };
export const displayName = (o) => o?.name || o?.id || '';
