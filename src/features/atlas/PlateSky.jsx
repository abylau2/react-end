import { useEffect, useMemo, useRef, useState } from 'react';
import FlyLink from '../fly/FlyLink.jsx';
import { PLATE, LABELS, MARKS, STAR_POS, STAR_INFO } from './plateData.js';
import { MESSIER_LITE } from '../sky/messierLite.js';
import { objectNight, altitude } from '../../../shared/astro.js';
import { SITE } from '../../services/config.js';
import { fmtTime } from '../../utils/format.js';
import './PlateSky.css';

// real photographs laid on the plate where the objects are; left/top/size in percent of the plate width
const LIVE = [
  { src: '/objects/m31.jpg', l: 80, t: 10, s: 25, spin: 240 },
  { src: '/objects/m51.jpg', l: 5.3, t: 24, s: 13, spin: -180 },
  { src: '/objects/m45.jpg', l: 70.9, t: 7.1, s: 9.9 },
  { src: '/objects/m42.jpg', l: 48.8, t: 65.4, s: 7 },
  { src: '/objects/m1.jpg', l: 50.6, t: 21.4, s: 3.4 }
];
const RA = [['9h', 8], ['8h', 22.3], ['7h', 35.1], ['6h', 47], ['5h', 58.9], ['4h', 71.2], ['3h', 84.6]];
const DEC = [['+20°', 16], ['+10°', 37.9], ['0°', 59], ['−10°', 80.4]];
const TWINKLE = ['betelgeuse', 'rigel', 'aldebaran', 'procyon', 'pollux'];
const LITE = Object.fromEntries(MESSIER_LITE.map(([id, name, ra, dec]) => [id, { id, name, ra, dec }]));

function riseAndPeak(ra, dec, night) {
  const from = night.sunset.getTime(), to = night.sunrise.getTime();
  let rise = null, prev = null, peak = { t: from, a: -90 };
  for (let t = from - 4 * 3600000; t <= to; t += 5 * 60000) {
    const a = altitude(ra, dec, new Date(t), SITE.lat, SITE.lon);
    if (prev !== null && prev < 0 && a >= 0 && rise === null) rise = t;
    if (t >= from && a > peak.a) peak = { t, a };
    prev = a;
  }
  return { rise, peak };
}

/**
 * Tonight's southern sky as an engraved atlas plate. A live layer of real photographs, twinkling stars and
 * meteors sits on top; every named star opens a card, every red mark shows its object under the glass and
 * opens its page. CSS animations only, paused while the plate is off screen.
 */
export default function PlateSky({ night, children }) {
  const ref = useRef(null);
  const [inView, setInView] = useState(true);
  const [star, setStar] = useState(null);
  const [glass, setGlass] = useState('M42');
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: '60px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  const glassInfo = useMemo(() => {
    const o = LITE[glass.replace(' ', '')];
    if (!o || !night?.sunset) return null;
    const v = objectNight(o, night, SITE, 30);
    return { ...o, peak: v.peakTime, alt: v.peakAlt };
  }, [glass, night]);

  const card = useMemo(() => {
    if (!star || !night?.sunset) return null;
    const [name, bayer, ra, dec, color, line, ly] = STAR_INFO[star];
    const { rise, peak } = riseAndPeak(ra, dec, night);
    const year = new Date().getFullYear() - Math.round(ly);
    return { name, bayer, color, line, light: `The light you see tonight left it around ${year < 0 ? `${-year} BC` : year}.`, rise: rise && rise > night.sunset.getTime() ? `Rises ${fmtTime(rise)}` : 'Up at dusk', high: `Highest ${fmtTime(peak.t)}, ${Math.round(peak.a)}° up` };
  }, [star, night]);

  const [gx, gy] = MARKS[glass.replace(' ', '')] || MARKS.M42;
  const glassLeft = gx > 66;
  const [sx, sy] = star ? STAR_POS[star] : [0, 0];

  return (
    <div className={`plate ${inView ? '' : 'is-paused'}`} ref={ref}>
      <div className="plate__ticks plate__ticks--top" aria-hidden="true" />
      <div className="plate__ticks plate__ticks--bottom" aria-hidden="true" />
      <div className="plate__sky">
      <div className="plate__art" style={{ aspectRatio: `${PLATE.w} / ${PLATE.h}` }}>
        <img className="plate__chart" src={PLATE.src} width={PLATE.w} height={PLATE.h} alt="Engraved chart of tonight's southern sky over Almaty: Orion above the Alatau ridge, with Taurus, Gemini, the Milky Way and Messier objects marked" fetchpriority="high" />
        <div className="plate__neb" aria-hidden="true" />
        <div className="plate__live" aria-hidden="true">
          {LIVE.map((g) => (
            <img key={g.src} className={`plate__photo ${g.spin ? 'is-spin' : ''}`} src={g.src} alt="" decoding="async"
              style={{ left: `${g.l}%`, top: `${g.t}%`, width: `${g.s}%`, animationDuration: g.spin ? `${Math.abs(g.spin)}s` : undefined, animationDirection: g.spin < 0 ? 'reverse' : undefined }} />
          ))}
          {TWINKLE.map((k, i) => <span key={k} className="plate__tw" style={{ left: `${STAR_POS[k][0]}%`, top: `${STAR_POS[k][1]}%`, animationDelay: `${-i * 0.7}s` }} />)}
          <span className="plate__meteor" style={{ left: '14%', top: '6%' }} />
          <span className="plate__meteor" style={{ left: '58%', top: '-2%', animationDelay: '-3.1s', animationDuration: '9s' }} />
          <span className="plate__meteor" style={{ left: '32%', top: '17%', animationDelay: '-5.4s', animationDuration: '11s' }} />
        </div>

        {RA.map(([t, x]) => <span key={t} className="plate__coord plate__coord--ra" style={{ left: `${x}%` }} aria-hidden="true">{t}</span>)}
        {DEC.map(([t, y]) => <span key={t} className="plate__coord plate__coord--dec" style={{ top: `${y}%` }} aria-hidden="true">{t}</span>)}
        {LABELS.map((l) => (
          <span key={l.t} className={`plate__label plate__label--${l.k} plate__label--${l.a}`} style={{ left: `${l.x}%`, top: `${l.y}%` }} aria-hidden="true">{l.t}</span>
        ))}

        {Object.entries(MARKS).map(([id, [x, y]]) => {
          const o = LITE[id];
          return (
            <FlyLink key={id} object={{ id, name: o?.name, image: `/objects/${id.toLowerCase()}.jpg` }} className="plate__mark" style={{ left: `${x}%`, top: `${y}%` }}
              onMouseEnter={() => setGlass(id)} onFocus={() => setGlass(id)} aria-label={`${id}${o?.name && o.name !== id ? `, ${o.name}` : ''}: open its plate`} />
          );
        })}

        {glassInfo && (
          <div className={`plate__glass ${glassLeft ? 'is-left' : ''}`} style={{ left: `${gx}%`, top: `${gy}%` }} aria-live="polite">
            <span className="plate__lens" key={glass}><img src={`/objects/${glass.toLowerCase()}.jpg`} alt="" /></span>
            <span className="plate__handle" aria-hidden="true" />
            <span className="plate__glass-cap"><span className="mnum">{glassInfo.id.replace('M', 'M ')}</span>{glassInfo.name !== glassInfo.id ? ` ${glassInfo.name}` : ''}. Highest at {fmtTime(glassInfo.peak)}, {glassInfo.alt}° up.</span>
          </div>
        )}

        {Object.keys(STAR_POS).map((k) => (
          <button key={k} type="button" className={`plate__star ${star === k ? 'is-on' : ''}`} style={{ left: `${STAR_POS[k][0]}%`, top: `${STAR_POS[k][1]}%` }}
            aria-label={`${STAR_INFO[k][0]}, show details`} aria-expanded={star === k} onClick={() => setStar((s) => (s === k ? null : k))} />
        ))}

        {card && (
          <div className="plate__card" key={star} style={{ left: `min(${sx}% + 26px, 100% - 316px)`, top: sy > 40 ? `calc(${sy}% - 250px)` : `calc(${sy}% + 26px)` }}>
            <div className="plate__card-in">
              <div className="plate__card-head"><span className="sc plate__bayer">{card.bayer}</span>
                <button type="button" className="icon-btn" aria-label="Close" onClick={() => setStar(null)}><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.3" /></svg></button></div>
              <div className="plate__card-name"><span className="plate__dot" style={{ background: card.color, boxShadow: `0 0 12px 3px ${card.color}88` }} /><h2>{card.name}</h2></div>
              <p>{card.line}</p>
              <p className="plate__card-light">{card.light}</p>
              <div className="plate__card-foot num"><span>{card.rise}</span><span>{card.high}</span></div>
            </div>
          </div>
        )}
      </div>
        {children}
      </div>
    </div>
  );
}
