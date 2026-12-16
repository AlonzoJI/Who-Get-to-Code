// The site's API as one Express app. Vercel runs it as a single function
// (api/index.js), and vite.config.js mounts the same app under `pnpm dev` and
// `pnpm preview`. Each route keeps its own module in server/routes/, written
// against the web standard Request and Response (see server/web.js), and all
// validation, rate limits, admin auth and summaries stay in lib/.
//
//   GET    /api/datapoints              published statistics (zod-validated filters)
//   GET    /api/sources                 bibliography
//   GET    /api/outreach                approved outreach listings, public fields only
//   GET    /api/submissions/educator    public summary, counts under 10 hidden
//   POST   /api/submissions/educator    saved as pending
//   POST   /api/submissions/outreach    JSON or a plain form post, saved as pending
//   POST   /api/admin/login             sign in (DELETE signs out)
//   GET    /api/admin/session | pending | export
//   POST   /api/admin/moderate
import express from 'express';
import { web } from './web.js';
import * as datapoints from './routes/datapoints.js';
import * as sources from './routes/sources.js';
import * as outreach from './routes/outreach.js';
import * as educatorSubmissions from './routes/submissions/educator.js';
import * as outreachSubmissions from './routes/submissions/outreach.js';
import * as login from './routes/admin/login.js';
import * as session from './routes/admin/session.js';
import * as pending from './routes/admin/pending.js';
import * as moderate from './routes/admin/moderate.js';
import * as exportRoute from './routes/admin/export.js';

// Above every route's own limit (20 KB for the forms in lib/submissions.js, 30 KB
// for moderation edits), so each route still answers with its own message.
export const OUTER_BODY_LIMIT = '64kb';

// Path → { METHOD: handler }. Also drives the 405 replies.
export const ROUTES = {
  '/api/datapoints': { GET: datapoints.GET },
  '/api/sources': { GET: sources.GET },
  '/api/outreach': { GET: outreach.GET },
  '/api/submissions/educator': { GET: educatorSubmissions.GET, POST: educatorSubmissions.POST },
  '/api/submissions/outreach': { POST: outreachSubmissions.POST },
  '/api/admin/login': { POST: login.POST, DELETE: login.DELETE },
  '/api/admin/session': { GET: session.GET },
  '/api/admin/pending': { GET: pending.GET },
  '/api/admin/moderate': { POST: moderate.POST },
  '/api/admin/export': { GET: exportRoute.GET },
};

const noStore = (res) => res.set('Cache-Control', 'no-store');

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  // Vercel (and the Vite dev server) sit in front of the app. The public host
  // and protocol are read in server/web.js (requestUrl), which accepts only a
  // single forwarded value, so Express's own proxy trust stays off.
  app.set('trust proxy', false);

  // Bodies arrive as raw bytes. Each route parses its own (JSON or form) with
  // its own limits, exactly as it did as a separate function.
  app.use('/api', express.raw({ type: () => true, limit: OUTER_BODY_LIMIT }));

  const api = express.Router();
  for (const [path, methods] of Object.entries(ROUTES)) {
    const route = api.route(path);
    for (const [method, handler] of Object.entries(methods)) route[method.toLowerCase()](web(handler));
    route.all((req, res) => {
      noStore(res).set('Allow', Object.keys(methods).join(', ')).status(405).json({ error: 'Method not allowed' });
    });
  }
  app.use(api);

  app.use('/api', (req, res) => noStore(res).status(404).json({ error: 'Not found' }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err?.type === 'entity.too.large' || err?.status === 413) {
      return noStore(res).status(413).json({ error: 'Submission is too large' });
    }
    if (err?.status === 400) return noStore(res).status(400).json({ error: 'The request could not be read' });
    console.error('API error:', err?.message);
    return noStore(res).status(500).json({ error: 'Server error' });
  });
  return app;
}

export default createApp;
