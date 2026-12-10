import { memo, useState } from 'react';
import FavoriteButton from './FavoriteButton.jsx';
import FlyLink from '../features/fly/FlyLink.jsx';
import AtlasSymbol from './AtlasSymbol.jsx';
import { fmtMag, fmtSize, fmtTime } from '../utils/format.js';
import './ObjectCard.css';

const ROMAN = [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
export const roman = (n) => { let s = ''; for (const [v, c] of ROMAN) while (n >= v) { s += c; n -= v; } return s; };
const spaced = (id) => id.replace(/^M(\d)/, 'M $1');

/**
 * A catalogue plate: the photograph printed in the colours of the night. Hovering focuses it like an
 * eyepiece: a ring draws itself, the plate dims, and the photograph comes into focus in colour.
 */
function ObjectCard({ object: o, observed }) {
  const [broken, setBroken] = useState(false);
  const photo = o.image && !broken;
  return (
    <article className="pcard">
      <FlyLink object={o} className="pcard__link">
        <span className="pcard__top"><span className="sc">Plate {roman(o.number)}</span><span className="pcard__kind"><AtlasSymbol type={o.type} size={14} filled={observed} />{o.typeLabel}</span></span>
        <span className="pcard__frame">
          <span className="pcard__win">
            {photo ? (
              <>
                <img className="pcard__base" src={o.image} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} />
                <img className="pcard__pos" src={o.image} alt="" loading="lazy" decoding="async" />
              </>
            ) : <span className="pcard__none"><AtlasSymbol type={o.type} size={56} /></span>}
            <svg className="pcard__ring" viewBox="0 0 100 100" aria-hidden="true">
              <circle className="pcard__rr" cx="50" cy="50" r="41" transform="rotate(-90 50 50)" />
              <circle className="pcard__tk" cx="50" cy="50" r="45" />
            </svg>
          </span>
          {observed && <span className="pcard__seen"><svg width="16" height="14" viewBox="0 0 18 16" aria-hidden="true"><path d="M1 9l5 5L17 1" /></svg>Seen</span>}
        </span>
        <span className="pcard__title"><span className="mnum pcard__num">{spaced(o.id)}</span>{o.name && o.name !== o.id && <span className="pcard__name">{o.name}</span>}</span>
        <span className="pcard__facts">{o.constellation}. Magnitude {fmtMag(o.magnitude)}{o.size ? `, ${fmtSize(o.size)} across` : ''}.</span>
        {o.tonight
          ? <span className="pcard__tonight num"><span>Highest at {fmtTime(o.tonight.peakTime)}, {o.tonight.peakAlt}° up</span></span>
          : null}
      </FlyLink>
      <FavoriteButton object={o} className="pcard__fav" />
    </article>
  );
}

export default memo(ObjectCard);
