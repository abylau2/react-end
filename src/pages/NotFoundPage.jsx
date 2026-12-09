import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { mountBlackHole } from '../features/fx/blackHole.js';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  const cv = useRef(null);
  useEffect(() => mountBlackHole(cv.current), []);
  return (
    <div className="lost">
      <canvas ref={cv} className="lost__sky" aria-hidden="true" />
      <div className="container lost__copy">
        <p className="lost__code num">404</p>
        <h1 className="page-title">This page fell past the event horizon</h1>
        <p className="lede">Nothing comes back from here, not even the link you followed. Move the pointer and watch the stars bend around it, then head home.</p>
        <div className="state__actions" style={{ marginTop: 28 }}>
          <Link className="btn btn--primary" to="/">Back to tonight's sky</Link>
          <Link className="link" to="/catalog">Browse the catalog</Link>
        </div>
      </div>
    </div>
  );
}
