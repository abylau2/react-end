// Server-side catalog logic for the Messier API.
// Search, filtering, sorting and pagination all happen here, never in the browser.
import { createRequire } from 'node:module';
import { nightInfo, objectNight, tonightDate, ALMATY } from '../../shared/astro.js';

const require = createRequire(import.meta.url);
const OBJECTS = require('./messier.json');

export const TYPES = ['galaxy', 'globular', 'open', 'nebula', 'planetary', 'other'];
export const SEASONS = ['winter', 'spring', 'summer', 'autumn'];
export const SORT_FIELDS = ['number', 'name', 'magnitude', 'size', 'distance'];
export const CONSTELLATIONS = [...new Set(OBJECTS.map((o) => o.constellation))].sort();

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const num = (v, name, { min = -Infinity, max = Infinity } = {}) => {
  if (v === undefined || v === null || v === '') return undefined;
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) throw new HttpError(400, `Invalid value for "${name}"`);
  return n;
};
const list = (v) => (v ? String(v).split(',').map((s) => s.trim()).filter(Boolean) : []);

/** Validate and normalise query parameters into a typed object. */
export function parseQuery(q) {
  const types = list(q.type);
  for (const t of types) if (!TYPES.includes(t)) throw new HttpError(400, `Unknown type "${t}"`);
  const season = q.season || undefined;
  if (season && !SEASONS.includes(season)) throw new HttpError(400, `Unknown season "${season}"`);
  const constellation = q.constellation || undefined;
  if (constellation && !CONSTELLATIONS.includes(constellation)) throw new HttpError(400, `Unknown constellation "${constellation}"`);
  const sort = q.sort || 'number';
  if (!SORT_FIELDS.includes(sort)) throw new HttpError(400, `Cannot sort by "${sort}"`);
  const order = q.order || 'asc';
  if (!['asc', 'desc'].includes(order)) throw new HttpError(400, 'order must be asc or desc');
  const night = q.night || undefined;
  if (night && !/^\d{4}-\d{2}-\d{2}$/.test(night)) throw new HttpError(400, 'night must be YYYY-MM-DD');
  return {
    q: (q.q || '').trim().slice(0, 80),
    types,
    constellation,
    season,
    magMax: num(q.magMax, 'magMax', { min: -2, max: 20 }),
    sizeMin: num(q.sizeMin, 'sizeMin', { min: 0, max: 1000 }),
    visible: q.visible === '1' || q.visible === 'true',
    minAlt: num(q.minAlt, 'minAlt', { min: 0, max: 89 }) ?? 30,
    lat: num(q.lat, 'lat', { min: -90, max: 90 }) ?? ALMATY.lat,
    lon: num(q.lon, 'lon', { min: -180, max: 180 }) ?? ALMATY.lon,
    tz: num(q.tz, 'tz', { min: -720, max: 840 }) ?? ALMATY.tzOffsetMin,
    night,
    sort,
    order,
    page: Math.floor(num(q.page, 'page', { min: 1, max: 1000 }) ?? 1),
    limit: Math.floor(num(q.limit, 'limit', { min: 1, max: 120 }) ?? 12)
  };
}

const summary = (o) => ({
  id: o.id, number: o.number, name: o.name, type: o.type, typeLabel: o.typeLabel,
  constellation: o.constellation, magnitude: o.magnitude, size: o.size,
  distanceLy: o.distanceLy, season: o.season, ra: o.ra, dec: o.dec, image: o.image
});

const sortKey = {
  number: (o) => o.number,
  name: (o) => (o.name || 'zzz ' + o.id).toLowerCase(),
  magnitude: (o) => o.magnitude ?? 99,
  size: (o) => (o.size ? o.size[0] : 0),
  distance: (o) => o.distanceLy ?? Infinity
};

function matches(o, text) {
  if (!text) return true;
  const t = text.toLowerCase().replace(/\s+/g, ' ');
  const bare = t.replace(/^m\s*/, '');
  if (/^\d+$/.test(bare) && t.length <= 4) return String(o.number) === bare;
  const hay = [o.id, o.name, o.ngc, o.constellation, o.typeLabel, o.discoveredBy].filter(Boolean).join(' ').toLowerCase();
  return t.split(' ').every((w) => hay.includes(w));
}

export function listObjects(rawQuery) {
  const p = parseQuery(rawQuery);
  const loc = { lat: p.lat, lon: p.lon, tzOffsetMin: p.tz };
  const night = p.visible ? nightInfo(p.night || tonightDate(new Date(), p.tz), loc) : null;

  let rows = OBJECTS.filter((o) =>
    matches(o, p.q) &&
    (!p.types.length || p.types.includes(o.type)) &&
    (!p.constellation || o.constellation === p.constellation) &&
    (!p.season || o.season === p.season) &&
    (p.magMax === undefined || (o.magnitude ?? 99) <= p.magMax) &&
    (p.sizeMin === undefined || (o.size ? o.size[0] : 0) >= p.sizeMin)
  );

  let tonight = null;
  if (night) {
    tonight = {};
    rows = rows.filter((o) => {
      const v = objectNight(o, night, loc, p.minAlt);
      if (v.visible) tonight[o.id] = { peakTime: v.peakTime, peakAlt: v.peakAlt, aboveFrom: v.aboveFrom, aboveTo: v.aboveTo };
      return v.visible;
    });
  }

  const key = sortKey[p.sort];
  const dir = p.order === 'desc' ? -1 : 1;
  rows = rows.slice().sort((a, b) => {
    const ka = key(a), kb = key(b);
    return ka < kb ? -dir : ka > kb ? dir : a.number - b.number;
  });

  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / p.limit));
  const page = Math.min(p.page, totalPages);
  const data = rows.slice((page - 1) * p.limit, page * p.limit).map((o) => ({
    ...summary(o),
    ...(tonight ? { tonight: tonight[o.id] } : {})
  }));

  return {
    data,
    meta: { page, limit: p.limit, total, totalPages, sort: p.sort, order: p.order, night: night ? night.date : null },
    facets: { types: TYPES, seasons: SEASONS, constellations: CONSTELLATIONS, sortFields: SORT_FIELDS }
  };
}

export function getObject(id) {
  const key = String(id || '').toUpperCase().replace(/\s+/g, '');
  const o = OBJECTS.find((x) => x.id === key);
  if (!o) throw new HttpError(404, `No object with id "${id}"`);
  return { data: o };
}

export function getStats() {
  const byType = {};
  for (const o of OBJECTS) byType[o.type] = (byType[o.type] || 0) + 1;
  return { data: { total: OBJECTS.length, byType, constellations: CONSTELLATIONS.length } };
}
