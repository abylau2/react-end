// Low-precision positional astronomy shared by the API and the client.
// Accuracy is about a minute of time for the Sun and about a degree for the Moon,
// which is plenty for planning a visual observing session.

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
const norm360 = (x) => ((x % 360) + 360) % 360;
const norm24 = (x) => ((x % 24) + 24) % 24;

export const ALMATY = { name: 'Almaty', lat: 43.238, lon: 76.889, tzOffsetMin: 300, timeZone: 'Asia/Almaty' };

export function julianDay(date) {
  return date.getTime() / 86400000 + 2440587.5;
}

/** Days since J2000.0 */
function daysJ2000(date) {
  return julianDay(date) - 2451545.0;
}

/** Greenwich mean sidereal time in hours */
export function gmst(date) {
  return norm24(18.697374558 + 24.06570982441908 * daysJ2000(date));
}

/** Local sidereal time in hours */
export function lst(date, lonDeg) {
  return norm24(gmst(date) + lonDeg / 15);
}

/** Altitude in degrees of an object with right ascension (hours) and declination (degrees). */
export function altitude(raH, decDeg, date, latDeg, lonDeg) {
  const ha = (lst(date, lonDeg) - raH) * 15 * RAD;
  const phi = latDeg * RAD;
  const dec = decDeg * RAD;
  const s = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(ha);
  return Math.asin(Math.max(-1, Math.min(1, s))) * DEG;
}

/** Highest altitude an object can ever reach from this latitude */
export function maxAltitude(decDeg, latDeg) {
  return 90 - Math.abs(latDeg - decDeg);
}

/** Apparent Sun position: right ascension in hours, declination in degrees, ecliptic longitude */
export function sunPosition(date) {
  const n = daysJ2000(date);
  const L = norm360(280.46 + 0.9856474 * n);
  const g = norm360(357.528 + 0.9856003 * n) * RAD;
  const lambda = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const eps = (23.439 - 0.0000004 * n) * RAD;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda)) * DEG;
  const dec = Math.asin(Math.sin(eps) * Math.sin(lambda)) * DEG;
  return { ra: norm24(ra / 15), dec, lon: lambda * DEG };
}

/** Approximate Moon position (about 1° accuracy) */
export function moonPosition(date) {
  const d = daysJ2000(date);
  const L = norm360(218.316 + 13.176396 * d);
  const M = norm360(134.963 + 13.064993 * d) * RAD;
  const F = norm360(93.272 + 13.22935 * d) * RAD;
  const lon = (L + 6.289 * Math.sin(M)) * RAD;
  const lat = 5.128 * Math.sin(F) * RAD;
  const eps = 23.439 * RAD;
  const ra = Math.atan2(Math.sin(lon) * Math.cos(eps) - Math.tan(lat) * Math.sin(eps), Math.cos(lon)) * DEG;
  const dec = Math.asin(Math.sin(lat) * Math.cos(eps) + Math.cos(lat) * Math.sin(eps) * Math.sin(lon)) * DEG;
  return { ra: norm24(ra / 15), dec, lon: lon * DEG };
}

/** Fraction of the Moon's disc that is lit, 0..1 */
export function moonIllumination(date) {
  const elong = (moonPosition(date).lon - sunPosition(date).lon) * RAD;
  return (1 - Math.cos(elong)) / 2;
}

/** Local noon (UTC instant) for a YYYY-MM-DD date at a fixed UTC offset in minutes */
export function localNoon(dateStr, tzOffsetMin) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0) - tzOffsetMin * 60000);
}

/** YYYY-MM-DD for "tonight" at the given offset; before 06:00 local it still counts as last night */
export function tonightDate(now = new Date(), tzOffsetMin = ALMATY.tzOffsetMin) {
  const local = new Date(now.getTime() + tzOffsetMin * 60000 - 6 * 3600000);
  return local.toISOString().slice(0, 10);
}

const STEP_MIN = 5;

/**
 * Sunset, astronomical darkness and sunrise for the night that starts on dateStr,
 * plus moonrise/moonset inside that window and the Moon's illumination.
 */
export function nightInfo(dateStr, loc = ALMATY) {
  const start = localNoon(dateStr, loc.tzOffsetMin).getTime();
  let sunset = null, darkStart = null, darkEnd = null, sunrise = null, moonRise = null, moonSet = null;
  let prevSun = null, prevMoon = null;
  for (let t = start; t <= start + 24 * 3600000; t += STEP_MIN * 60000) {
    const dt = new Date(t);
    const s = sunPosition(dt);
    const sa = altitude(s.ra, s.dec, dt, loc.lat, loc.lon);
    const m = moonPosition(dt);
    const ma = altitude(m.ra, m.dec, dt, loc.lat, loc.lon);
    if (prevSun !== null) {
      if (prevSun >= -0.833 && sa < -0.833 && !sunset) sunset = dt;
      if (prevSun >= -18 && sa < -18 && !darkStart) darkStart = dt;
      if (prevSun < -18 && sa >= -18 && darkStart && !darkEnd) darkEnd = dt;
      if (prevSun < -0.833 && sa >= -0.833 && sunset && !sunrise) sunrise = dt;
      if (sunset && !sunrise) {
        if (prevMoon < 0 && ma >= 0 && !moonRise) moonRise = dt;
        if (prevMoon >= 0 && ma < 0 && !moonSet) moonSet = dt;
      }
    }
    prevSun = sa;
    prevMoon = ma;
  }
  const mid = sunset && sunrise ? new Date((sunset.getTime() + sunrise.getTime()) / 2) : new Date(start + 12 * 3600000);
  return {
    date: dateStr,
    sunset, darkStart, darkEnd, sunrise,
    moonRise, moonSet,
    moonIllumination: Math.round(moonIllumination(mid) * 100) / 100
  };
}

/**
 * How an object behaves through one night: altitude samples, its highest point
 * inside the night, and the span it spends above minAlt while the Sun is down.
 */
export function objectNight(obj, night, loc = ALMATY, minAlt = 30) {
  const from = (night.sunset || localNoon(night.date, loc.tzOffsetMin)).getTime();
  const to = (night.sunrise || new Date(from + 12 * 3600000)).getTime();
  const samples = [];
  let peak = { t: from, alt: -90 }, above = null, aboveEnd = null, minutesAbove = 0;
  for (let t = from; t <= to; t += 10 * 60000) {
    const dt = new Date(t);
    const alt = altitude(obj.ra, obj.dec, dt, loc.lat, loc.lon);
    samples.push({ t, alt: Math.round(alt * 10) / 10 });
    if (alt > peak.alt) peak = { t, alt };
    if (alt >= minAlt) {
      if (above === null) above = t;
      aboveEnd = t;
      minutesAbove += 10;
    }
  }
  return {
    samples,
    peakTime: new Date(peak.t),
    peakAlt: Math.round(peak.alt),
    aboveFrom: above === null ? null : new Date(above),
    aboveTo: aboveEnd === null ? null : new Date(aboveEnd),
    minutesAbove,
    visible: minutesAbove > 0
  };
}
