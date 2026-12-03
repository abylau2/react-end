// GET /api/objects — paginated, searchable, filterable list of Messier objects.
import { listObjects } from '../_lib/catalog.js';
import { respond } from '../_lib/http.js';

export default function handler(req, res) {
  if (req.method !== 'GET') { res.statusCode = 405; return res.end(); }
  const visible = req.query.visible === '1' || req.query.visible === 'true';
  respond(res, () => listObjects(req.query), { cache: visible ? 'public, max-age=60, s-maxage=300' : 'public, max-age=300, s-maxage=3600' });
}
