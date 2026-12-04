// S3. The front end calls the API through the Vite proxy, from its own origin, so it needs no CORS
// at all. Only when CORS_ORIGIN names one origin does a request from that exact origin get the
// headers; every other origin gets none: never `*`, never an echo of the request's origin.

const METHODS = 'GET, POST, PUT, PATCH, DELETE';
const HEADERS = 'Authorization, Content-Type';

export function cors(req, res, next) {
  const allowed = req.app.locals.config.corsOrigin;
  if (allowed) res.vary('Origin');
  if (!allowed || req.get('origin') !== allowed) return next();

  res.set('Access-Control-Allow-Origin', allowed);
  if (req.method === 'OPTIONS' && req.get('access-control-request-method')) {
    res.set('Access-Control-Allow-Methods', METHODS);
    res.set('Access-Control-Allow-Headers', HEADERS);
    res.set('Access-Control-Max-Age', '600');
    return res.status(204).end();
  }
  return next();
}
