// Runs a route written against the web standard Request and Response inside
// Express. The routes in server/routes/ keep that shape so every check they
// make (same origin, cookie, body limits, honeypot, rate limit) reads the
// request exactly as before; Express does the routing and the outer body cap.

// The public URL of the request. app.js sets "trust proxy", so on Vercel this
// reads x-forwarded-proto and x-forwarded-host and matches what the browser sent.
export function requestUrl(req) {
  return `${req.protocol}://${req.host}${req.originalUrl}`;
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
