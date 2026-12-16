// The only Vercel Function. vercel.json rewrites /api/(.*) here, and the
// Express app in server/app.js routes the request by its original path.
import { createApp } from '../server/app.js';

export default createApp();
