// Local stand-in for Vercel's function router. Only used by `vite` and `vite preview`;
// in production the files in /api are deployed as serverless functions.
import listHandler from '../api/objects/index.js';
import detailHandler from '../api/objects/[id].js';
import statsHandler from '../api/stats.js';

function route(req, res, next) {
  const url = new URL(req.url, 'http://localhost');
  if (!url.pathname.startsWith('/api/')) return next();
  req.query = Object.fromEntries(url.searchParams);
  if (url.pathname === '/api/objects' || url.pathname === '/api/objects/') return listHandler(req, res);
  const m = url.pathname.match(/^\/api\/objects\/([^/]+)$/);
  if (m) { req.query.id = decodeURIComponent(m[1]); return detailHandler(req, res); }
  if (url.pathname === '/api/stats') return statsHandler(req, res);
  res.statusCode = 404;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ error: { status: 404, message: 'Unknown endpoint' } }));
}

export default function apiDevServer() {
  return {
    name: 'zenith-api-dev-server',
    configureServer(server) { server.middlewares.use(route); },
    configurePreviewServer(server) { server.middlewares.use(route); }
  };
}
