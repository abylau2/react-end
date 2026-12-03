import { memo } from 'react';
import { Link } from 'react-router-dom';
import Eyepiece from './Eyepiece.jsx';
import FavoriteButton from './FavoriteButton.jsx';
import { fmtMag, fmtTime } from '../utils/format.js';

function ObjectCard({ object, observed }) {
  return (
    <article className="obj-card">
      <Link to={`/catalog/${object.id}`} className="obj-card__link">
        <Eyepiece object={object} className="obj-card__ep" alt="" />
        <span className="obj-card__name">{object.name || object.id}</span>
        <span className="obj-card__meta">{object.name ? `${object.id}, ` : ''}{object.constellation}</span>
      </Link>
      <div className="obj-card__foot num">
        <span>{object.typeLabel}, mag {fmtMag(object.magnitude)}</span>
        {object.tonight
          ? <span className="obj-card__up">Highest {fmtTime(object.tonight.peakTime)}</span>
          : observed ? <span className="obj-card__seen">Observed</span> : null}
      </div>
      <FavoriteButton object={object} className="obj-card__fav" />
    </article>
  );
}

export default memo(ObjectCard);
