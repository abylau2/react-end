// GET /api/objects/:id — full record for one Messier object, 404 when the id is unknown.
import { getObject } from '../_lib/catalog.js';
import { respond } from '../_lib/http.js';

export default function handler(req, res) {
  if (req.method !== 'GET') { res.statusCode = 405; return res.end(); }
  respond(res, () => getObject(req.query.id), { cache: 'public, max-age=3600, s-maxage=86400' });
}
