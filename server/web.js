// Runs a route written against the web standard Request and Response inside
// Express. The routes in server/routes/ keep that shape so every check they
// make (same origin, cookie, body limits, honeypot, rate limit) reads the
// request exactly as before; Express does the routing and the outer body cap.

// The public URL of the request. app.js sets "trust proxy", so on Vercel this
// reads x-forwarded-proto and x-forwarded-host and matches what the browser sent.
// The public URL the browser used. Vercel (and the Vite dev server) forward it
// as one x-forwarded-host and one x-forwarded-proto value. A list of values
// means a client added its own, so it is ignored and the Host header is used.
const single = (value) => {
  const v = [].concat(value ?? []).join(',').trim();
  return v && !v.includes(',') ? v : null;
};
export function requestUrl(req) {
  const host = single(req.headers['x-forwarded-host']) ?? req.headers.host;
  const proto = single(req.headers['x-forwarded-proto']) ?? (req.socket?.encrypted ? 'https' : 'http');
  return `${proto === 'https' ? 'https' : 'http'}://${host}${req.originalUrl}`;
}

export function toRequest(req) {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value != null && !key.startsWith(':')) headers.set(key, [].concat(value).join(', '));
  }
  const hasBody = !['GET', 'HEAD'].includes(req.method) && Buffer.isBuffer(req.body);
  return new Request(requestUrl(req), {
    method: req.method,
    headers,
    body: hasBody ? req.body : undefined,
  });
}

export async function sendResponse(res, response) {
  res.status(response.status);
  for (const [key, value] of response.headers) {
    if (key.toLowerCase() !== 'set-cookie') res.setHeader(key, value);
  }
  const cookies = response.headers.getSetCookie();
  if (cookies.length) res.setHeader('Set-Cookie', cookies);
  res.end(Buffer.from(await response.arrayBuffer()));
}

// web(handler) turns `(request: Request) => Response` into Express middleware.
export const web = (handler) => async (req, res, next) => {
  try {
    await sendResponse(res, await handler(toRequest(req)));
  } catch (err) {
    next(err);
  }
};
