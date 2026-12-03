import { HttpError } from './catalog.js';

/** Run a handler and turn its result or error into a JSON response. */
export function respond(res, fn, { cache = 'public, max-age=60, s-maxage=600' } = {}) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    const body = fn();
    res.setHeader('Cache-Control', cache);
    res.statusCode = 200;
    res.end(JSON.stringify(body));
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    res.setHeader('Cache-Control', 'no-store');
    res.statusCode = status;
    res.end(JSON.stringify({ error: { status, message: status === 500 ? 'Server error' : err.message } }));
    if (status === 500) console.error(err);
  }
}
