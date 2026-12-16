// Sends web standard Requests through the Express app (server/app.js) on an
// ephemeral port, so API tests exercise the same routing, body cap and headers
// as production. The Request's own origin is passed as x-forwarded-host and
// x-forwarded-proto, the way Vercel forwards the public URL.
import { createApp } from '../server/app.js';

export async function startApp() {
  const server = createApp().listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => server.once('listening', resolve).once('error', reject));
  const { port } = server.address();

  async function send(request) {
    const url = new URL(request.url);
    const headers = new Headers(request.headers);
    headers.set('x-forwarded-host', url.host);
    headers.set('x-forwarded-proto', url.protocol.replace(':', ''));
    const body = ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer();
    return fetch(`http://127.0.0.1:${port}${url.pathname}${url.search}`, {
      method: request.method,
      headers,
      body: body && body.byteLength ? body : undefined,
      redirect: 'manual',
    });
  }

  // Same shape as the old route modules ({ GET, POST, DELETE }), so a test can
  // call `route.POST(request)` and it goes through Express.
  const route = { GET: send, POST: send, DELETE: send };
  const close = () => new Promise((resolve) => { server.closeAllConnections?.(); server.close(resolve); });
  return { send, route, close, port };
}
