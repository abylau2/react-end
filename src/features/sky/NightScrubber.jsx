import { fmtTime } from '../../utils/format.js';
import { SITE } from '../../services/config.js';
import './NightScrubber.css';

const STEP = 5 * 60000;

/**
 * A strip from sunset to sunrise. Dragging it moves the hero sky through the night.
 * value/onChange are timestamps in ms; `marks` are labelled moments drawn on the strip.
 */
export default function NightScrubber({ night, value, onChange, onReset, changed }) {
  const t0 = night.sunset.getTime(), t1 = night.sunrise.getTime();
  const pct = (t) => ((t - t0) / (t1 - t0)) * 100;
  const hours = [];
  for (let t = Math.ceil(t0 / 3600000) * 3600000; t <= t1; t += 3600000) hours.push(t);
  const dark = night.darkStart && night.darkEnd ? [pct(night.darkStart.getTime()), pct(night.darkEnd.getTime())] : null;
  const moon = night.moonRise && (!night.moonSet || night.moonSet > night.moonRise)
    ? [pct(night.moonRise.getTime()), night.moonSet ? pct(night.moonSet.getTime()) : 100] : null;

  return (
    <div className={`scrub ${changed ? 'is-changed' : ''}`}>
      <div className="scrub__head">
        <label htmlFor="night-scrub" className="scrub__label">Drag through the night</label>
        {changed && <button type="button" className="link scrub__reset" onClick={onReset}>Back to Orion at its highest</button>}
      </div>
      <div className="scrub__track">
        {dark && <span className="scrub__dark" style={{ left: `${dark[0]}%`, width: `${dark[1] - dark[0]}%` }} aria-hidden="true" />}
        {moon && <span className="scrub__moon" style={{ left: `${Math.max(0, moon[0])}%`, width: `${Math.min(100, moon[1]) - Math.max(0, moon[0])}%` }} aria-hidden="true" />}
        {hours.map((t) => (
          <span key={t} className="scrub__hour" style={{ left: `${pct(t)}%` }} aria-hidden="true">
            {Math.round((t / 3600000 + SITE.tzOffsetMin / 60)) % 3 === 0 && <span>{fmtTime(t)}</span>}
          </span>
        ))}
        <span className="scrub__now num" style={{ left: `${pct(value)}%` }} aria-hidden="true">{fmtTime(value)}</span>
        <input
          id="night-scrub" type="range" className="scrub__input"
          min={t0} max={t1} step={STEP} value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-valuetext={fmtTime(value)}
        />
      </div>
    </div>
  );
}
