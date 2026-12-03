import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDebounce } from './useDebounce.js';
import { useFetch } from './useFetch.js';
import { listObjects } from '../services/objectsApi.js';
import { SITE } from '../services/config.js';
import { tonightDate } from '../../shared/astro.js';

export const PAGE_SIZES = [12, 24, 48];
export const SORTS = [
  { value: 'number', label: 'Messier number' },
  { value: 'magnitude', label: 'Brightness' },
  { value: 'size', label: 'Apparent size' },
  { value: 'distance', label: 'Distance' },
  { value: 'name', label: 'Name' }
];
const DEFAULTS = { q: '', type: '', constellation: '', season: '', magMax: '', sizeMin: '', visible: '', sort: 'number', order: 'asc', page: '1', limit: '12' };

/**
 * Catalog search state lives in the URL (useSearchParams), so refresh, back/forward and shared links keep it.
 * The search box is debounced before it reaches the URL and the API.
 */
export function useCatalogQuery() {
  const [params, setParams] = useSearchParams();
  const get = useCallback((k) => params.get(k) ?? DEFAULTS[k], [params]);

  const urlQ = get('q');
  const [searchInput, setSearchInput] = useState(urlQ);
  const debouncedQ = useDebounce(searchInput, 350);

  // Back/forward navigation changes the URL: mirror it into the input.
  useEffect(() => { setSearchInput(urlQ); }, [urlQ]);

  const update = useCallback((patch, { resetPage = true } = {}) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(patch).forEach(([k, v]) => {
        const val = Array.isArray(v) ? v.join(',') : v === undefined || v === null ? '' : String(v);
        if (!val || val === DEFAULTS[k]) next.delete(k); else next.set(k, val);
      });
      if (resetPage && !('page' in patch)) next.delete('page');
      return next;
    }, { replace: 'q' in patch });
  }, [setParams]);

  useEffect(() => {
    if (debouncedQ.trim() !== urlQ) update({ q: debouncedQ.trim() });
  }, [debouncedQ]); // eslint-disable-line react-hooks/exhaustive-deps

  const query = useMemo(() => ({
    q: urlQ,
    types: get('type') ? get('type').split(',') : [],
    constellation: get('constellation') || undefined,
    season: get('season') || undefined,
    magMax: get('magMax') ? Number(get('magMax')) : undefined,
    sizeMin: get('sizeMin') ? Number(get('sizeMin')) : undefined,
    visible: get('visible') === '1',
    night: get('visible') === '1' ? tonightDate(new Date(), SITE.tzOffsetMin) : undefined,
    lat: SITE.lat, lon: SITE.lon, tz: SITE.tzOffsetMin,
    sort: get('sort'),
    order: get('order'),
    page: Math.max(1, Number(get('page')) || 1),
    limit: PAGE_SIZES.includes(Number(get('limit'))) ? Number(get('limit')) : 12
  }), [get, urlQ]);

  // A stable key: unchanged filters never trigger a second request.
  const key = JSON.stringify(query);
  const result = useFetch((signal) => listObjects(query, { signal }), [key]);

  const activeCount = ['type', 'constellation', 'season', 'magMax', 'sizeMin', 'visible'].filter((k) => params.get(k)).length + (urlQ ? 1 : 0);
  const reset = useCallback(() => { setSearchInput(''); setParams(new URLSearchParams(), { replace: false }); }, [setParams]);

  return { query, update, reset, searchInput, setSearchInput, activeCount, ...result };
}
