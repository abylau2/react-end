import { API_BASE_URL } from './config.js';

export class ApiError extends Error {
  constructor(message, { status = 0, offline = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.offline = offline;
  }
}

/** GET JSON from the catalog API, turning network and HTTP failures into ApiError. */
export async function getJson(path, { signal } = {}) {
  let res;
  try {
    res = await fetch(API_BASE_URL + path, { signal, headers: { Accept: 'application/json' } });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    throw new ApiError(offline ? 'You are offline and this page has not been saved yet.' : 'The catalog could not be reached.', { offline });
  }
  let body = null;
  try {
    body = await res.json();
  } catch {
    /* empty or invalid body */
  }
  if (!res.ok) {
    throw new ApiError(body?.error?.message || `Request failed with status ${res.status}`, { status: res.status });
  }
  return body;
}
