import { useEffect, useState } from 'react';
import { fmtTime } from '../utils/format.js';
import { useNight } from '../hooks/useNight.js';

/** The time in Almaty and how long the dark lasts, in the red of an observer's torch. */
export default function NowClock() {
  const [now, setNow] = useState(() => Date.now());
  const night = useNight();
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(id); }, []);
  const dark = night.darkStart && night.darkEnd && now >= night.darkStart.getTime() && now < night.darkEnd.getTime();
  const before = night.darkStart && now < night.darkStart.getTime();
  return (
    <span className="now-clock num" title="Time in Almaty">
      Now {fmtTime(now)}{dark ? `, dark until ${fmtTime(night.darkEnd)}` : before ? `, dark from ${fmtTime(night.darkStart)}` : ''}
    </span>
  );
}
