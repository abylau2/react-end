import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <div className="container page">
      <h1 className="page-title">Nothing at this address</h1>
      <p className="lede">The link may be mistyped, or the page moved. Head back to the sky or the catalog.</p>
      <div className="state__actions" style={{ marginTop: 28 }}>
        <Link className="btn btn--primary" to="/">Go to tonight's sky</Link>
        <Link className="link" to="/catalog">Browse the catalog</Link>
      </div>
    </div>
  );
}
