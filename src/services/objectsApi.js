// Catalog resource: GET /api/objects (list) and GET /api/objects/:id (details).
// Responses are kept in a short-lived memory cache and identical in-flight requests are shared,
// so re-rendering or navigating back never repeats a request for unchanged parameters.
import { getJson } from './apiClient.js';

const TTL_MS = 60_000;
const cache = new Map();
const inflight = new Map();

/**
 * @typedef {Object} CatalogQuery
 * @property {string} [q]              free-text search: name, number, NGC, constellation
 * @property {string[]} [types]        galaxy | globular | open | nebula | planetary | other
 * @property {string} [constellation]
 * @property {string} [season]         winter | spring | summer | autumn
 * @property {number} [magMax]         brightest allowed limit, e.g. 8
 * @property {number} [sizeMin]        minimum apparent size in arcminutes
 * @property {boolean} [visible]       only objects above minAlt during tonight's dark hours
 * @property {string} [night]          YYYY-MM-DD, defaults to tonight on the server
 * @property {'number'|'name'|'magnitude'|'size'|'distance'} [sort]
 * @property {'asc'|'desc'} [order]
 * @property {number} [page]
 * @property {number} [limit]
 */

export function buildListUrl(query = {}) {
  const p = new URLSearchParams();
  const set = (k, v) => { if (v !== undefined && v !== null && v !== '' && v !== false) p.set(k, String(v)); };
  set('q', query.q);
  if (query.types?.length) p.set('type', query.types.join(','));
  set('constellation', query.constellation);
  set('season', query.season);
  set('magMax', query.magMax);
  set('sizeMin', query.sizeMin);
  if (query.visible) {
    p.set('visible', '1');
    set('night', query.night);
    set('lat', query.lat);
    set('lon', query.lon);
    set('tz', query.tz);
    set('minAlt', query.minAlt);
  }
  set('sort', query.sort);
  set('order', query.order);
  set('page', query.page);
  set('limit', query.limit);
  const s = p.toString();
  return '/api/objects' + (s ? '?' + s : '');
}

function cached(url, signal) {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < TTL_MS) return Promise.resolve(hit.body);
  if (!inflight.has(url)) {
    const req = getJson(url)
      .then((body) => { cache.set(url, { at: Date.now(), body }); return body; })
      .finally(() => inflight.delete(url));
    inflight.set(url, req);
  }
  const shared = inflight.get(url);
  if (!signal) return shared;
  // Each caller can abandon the shared request without cancelling it for others.
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
    if (signal.aborted) return onAbort();
    signal.addEventListener('abort', onAbort, { once: true });
    shared.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort));
  });
}

/** @returns {Promise<{data: object[], meta: {page:number,limit:number,total:number,totalPages:number}, facets: object}>} */
export function listObjects(query, { signal } = {}) {
  return cached(buildListUrl(query), signal);
}

/** @returns {Promise<object>} the full object record */
export function getObject(id, { signal } = {}) {
  return cached('/api/objects/' + encodeURIComponent(id), signal).then((b) => b.data);
}

export function getCatalogStats({ signal } = {}) {
  return cached('/api/stats', signal).then((b) => b.data);
}

/** Drop cached catalog answers, for example after the user taps Retry. */
export function clearCatalogCache() {
  cache.clear();
}
