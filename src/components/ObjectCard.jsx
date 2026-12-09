import { memo } from 'react';
import Eyepiece from './Eyepiece.jsx';
import FavoriteButton from './FavoriteButton.jsx';
import FlyLink from '../features/fly/FlyLink.jsx';
import AtlasSymbol from './AtlasSymbol.jsx';
import { fmtDec, fmtMag, fmtRa, fmtSize, fmtTime } from '../utils/format.js';

const track = (e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5).toFixed(3)); e.currentTarget.style.setProperty('--my', ((e.clientY - r.top) / r.width - .5).toFixed(3)); };

// circle size follows how much sky the object covers (square root, so M57 still shows)
const LO = Math.sqrt(1.2), HI = Math.sqrt(180);
const skySize = (o) => { const s = o.size?.[0]; if (!s) return 0.6; return 0.42 + 0.58 * Math.min(1, Math.max(0, (Math.sqrt(s) - LO) / (HI - LO))); };

function ObjectCard({ object, observed }) {
  return (
    <article className="obj-card">
      <FlyLink object={object} className="obj-card__link" onPointerMove={track}>
        <span className="obj-card__sky" style={{ '--s': skySize(object) }}><Eyepiece object={object} className="obj-card__ep" alt="" /></span>
        <span className="telrad" aria-hidden="true">
          <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="4" /><circle cx="50" cy="50" r="16" /><circle cx="50" cy="50" r="32" /><path d="M50 2v10M50 88v10M2 50h10M88 50h10" /></svg>
          {object.ra != null && <span className="telrad__read">RA {fmtRa(object.ra)} · Dec {fmtDec(object.dec)}</span>}
        </span>
        <span className="obj-card__num mnum">{object.id}</span>
        <span className="obj-card__name">{object.name || object.constellation}</span>
        <span className="obj-card__meta">{object.name ? `${object.constellation}, ` : ''}{fmtSize(object.size)} across</span>
      </FlyLink>
      <div className="obj-card__foot num">
        <span className="obj-card__type"><AtlasSymbol type={object.type} size={14} />{object.typeLabel}, mag {fmtMag(object.magnitude)}</span>
        {object.tonight
          ? <span className="obj-card__up">Highest {fmtTime(object.tonight.peakTime)}</span>
          : observed ? <span className="obj-card__seen">Observed</span> : null}
      </div>
      <FavoriteButton object={object} className="obj-card__fav" />
    </article>
  );
}

export default memo(ObjectCard);
