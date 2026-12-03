// GET /api/stats — catalog-wide counts used by the dashboard.
import { getStats } from './_lib/catalog.js';
import { respond } from './_lib/http.js';

export default function handler(req, res) {
  respond(res, () => getStats(), { cache: 'public, max-age=3600, s-maxage=86400' });
}
