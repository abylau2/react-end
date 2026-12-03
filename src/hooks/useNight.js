import { useMemo } from 'react';
import { nightInfo, tonightDate } from '../../shared/astro.js';
import { SITE } from '../services/config.js';

/** Sun, darkness and Moon times for a night (tonight by default), memoised per date. */
export function useNight(dateStr) {
  const date = dateStr || tonightDate(new Date(), SITE.tzOffsetMin);
  return useMemo(() => nightInfo(date, SITE), [date]);
}
