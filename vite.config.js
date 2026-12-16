import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import * as render from './lib/render.js';
import { rollbackTimeline, studyDeck } from './lib/render-decks.js';
import { outreachForm } from './lib/outreach-form.js';
import { outreachDirectory, outreachFunding } from './src/outreach/render.js';
import { walkthroughMarker } from './src/walkthrough/render.js';
import { gapPanels } from './src/walkthrough/gap-panels.js';
import { pipelineView } from './src/pipeline/stage-card.js';
import { tourTemplate, tourIsland, guidedPathLink } from './src/tour/render.js';
import { barriersSection } from './src/barriers/render.js';
import { fromClassPages } from './src/barriers/pages.js';
import { buildDatapoints } from './lib/seed-data.js';
import { expectedFingerprints } from './lib/seed-match.js';
import { cleanPageLinks } from './lib/urls.js';

const root = import.meta.dirname;
const readJson = (name) => JSON.parse(readFileSync(resolve(root, 'data', `${name}.json`), 'utf8'));
// Every data file, for pages that summarize the whole site (methods and sources).
const readAllData = () =>
  readdirSync(resolve(root, 'data'))
    .filter((f) => f.endsWith('.json'))
    .map((f) => [f, JSON.parse(readFileSync(resolve(root, 'data', f), 'utf8'))]);
// data/barriers.json is optional; without it the stage cards show no barriers.
const readOptionalJson = (name) => (existsSync(resolve(root, 'data', `${name}.json`)) ? readJson(name) : null);
const readPartial = (name) => readFileSync(resolve(root, 'partials', `${name}.html`), 'utf8');

// Every .html file in the project root is its own page.
const pages = Object.fromEntries(
  readdirSync(root)
    .filter((f) => f.endsWith('.html'))
    .map((f) => [f.replace(/\.html$/, ''), resolve(root, f)])
);

// Markers a page can use:
//   <!-- @head -->  <!-- @nav -->  <!-- @foot -->
//   <!-- @stats <data-file> -->  <!-- @citations <data-file> -->
//   <!-- @pipeline -->  <!-- @pipeline-source -->  <!-- @pipeline-table -->  <!-- @pipeline-headline -->  <!-- @pipeline-cards -->  <!-- @datasets -->  <!-- @timeline -->
//   <!-- @studies <data-file> -->  <!-- @study-notes <data-file> -->
//   <!-- @other-side <data-file> -->  <!-- @other-side-notes <data-file> -->
//   <!-- @cards <data-file> <key> -->  <!-- @card-deck <data-file> <key> <label-prefix> -->  (same cards as slides, lib/slides.js)  <!-- @card-notes <data-file> <key> -->  <!-- @programs <data-file> -->
//   <!-- @figure-summary -->  <!-- @figure-table -->  <!-- @estimates -->  <!-- @bibliography -->
//   <!-- @law-box <data-file> -->  <!-- @data-note <data-file> -->  <!-- @debate <data-file> -->  <!-- @cascade-intro <data-file> -->  <!-- @cascade-foot <data-file> -->
//   <!-- @chart <data-file> <chart-id> -->  <!-- @chart-citations <data-file> -->  <!-- @fromclass <reading-id> -->
//   <!-- @outreach-form -->  (lib/outreach-form.js, choices from lib/outreach-options.js)
//   <!-- @outreach-directory -->  <!-- @outreach-funding -->  (React, src/outreach/render.js, hydrated by directory.js)
//   <!-- @walkthrough toc -->  <!-- @walkthrough intro <n> -->  <!-- @walkthrough step <n> -->  (src/walkthrough/render.js)
//   <!-- @tour -->  <!-- @guided-path <n> -->  (src/tour/render.js)
//   <!-- @barriers -->  (src/barriers/render.js, data/barriers.json)
function sitePartials() {
  return {
    name: 'site-partials',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const pageId = html.match(/<body[^>]*data-page="([^"]+)"/)?.[1] ?? '';
        const nav = readPartial('nav').replace(
          `data-nav="${pageId}"`,
          `data-nav="${pageId}" aria-current="page"`
        );
        return html
          .replace('<!-- @head -->', readPartial('head'))
          .replace('<!-- @nav -->', nav)
          .replace('<!-- @foot -->', readPartial('foot'))
          .replace(/<!-- @stats ([\w-]+) -->/g, (_, file) => {
            const data = readJson(file);
            return render.statGrid(Array.isArray(data) ? data : data.stats, 'Key figures');
          })
          .replace(/<!-- @citations ([\w-]+) -->/g, (_, file) => render.citationList(readJson(file)))
          .replace('<!-- @pipeline -->', () => render.pipelineCards(readJson('pages')))
          .replace('<!-- @pipeline-source -->', () => render.pipelineSource(readJson('pipeline')))
          .replace('<!-- @pipeline-table -->', () => render.representationTable(readJson('pipeline')))
          .replace('<!-- @barriers -->', () => barriersSection(readJson('barriers'), { readingPages: fromClassPages(root) }))
          .replace('<!-- @pipeline-cards -->', () => pipelineView(readJson('pipeline'), readOptionalJson('barriers')))
          .replace('<!-- @pipeline-headline -->', () => render.pipelineHeadline(readJson('pipeline')))
          .replace('<!-- @datasets -->', () => render.datasetsByStage(readJson('pipeline')))
          .replace('<!-- @student-access -->', () => render.studentAccessChart(readJson('pipeline')))
          .replace(/<!-- @chart ([\w-]+) ([\w-]+) -->/g, (_, file, id) =>
            render.barChart(readJson(file).charts.find((c) => c.id === id))
          )
          .replace(/<!-- @cascade-intro ([\w-]+) -->/g, (_, file) => render.cascadeIntro(readJson(file)))
          .replace(/<!-- @cascade-foot ([\w-]+) -->/g, (_, file) => render.cascadeFoot(readJson(file)))
          .replace(/<!-- @other-side ([\w-]+) -->/g, (_, file) => render.otherSide(readJson(file)))
          .replace(/<!-- @other-side-notes ([\w-]+) -->/g, (_, file) => render.otherSideNotes(readJson(file)))
          .replace(/<!-- @data-note ([\w-]+) -->/g, (_, file) => render.dataNote(readJson(file)))
          .replace(/<!-- @cards ([\w-]+) ([\w-]+) -->/g, (_, file, key) =>
            render.studyCards({ studies: readJson(file)[key] }, readJson('pipeline'))
          )
          .replace(/<!-- @card-deck ([\w-]+) ([\w-]+) ([\w-]+) -->/g, (_, file, key, prefix) =>
            studyDeck({ studies: readJson(file)[key] }, readJson('pipeline'), {
              label: { actions: 'Practices for teachers and counselors', companies: 'Changes at tech companies' }[key] ?? key,
              labelPrefix: prefix.replaceAll('-', ' '),
            })
          )
          .replace(/<!-- @card-notes ([\w-]+) ([\w-]+) -->/g, (_, file, key) => render.studyNotes({ studies: readJson(file)[key] }))
          .replace(/<!-- @programs ([\w-]+) -->/g, (_, file) => render.programList(readJson(file)))
          .replace(/<!-- @law-box ([\w-]+) -->/g, (_, file) => render.lawBox(readJson(file)))
          .replace('<!-- @figure-summary -->', () => render.figureSummary(render.collectFigures(readAllData())))
          .replace('<!-- @figure-table -->', () => render.figureTable(render.collectFigures(readAllData())))
          .replace('<!-- @no-source -->', () => render.noSourceList(readJson('pipeline')))
          .replace('<!-- @estimates -->', () => render.estimatesList(render.collectFigures(readAllData())))
          .replace('<!-- @bibliography -->', () => render.bibliography(readJson('bibliography')))
          .replace(/<!-- @debate ([\w-]+) -->/g, (_, file) => render.debateCard(readJson(file)))
          .replace(/<!-- @chart-citations ([\w-]+) -->/g, (_, file) => render.chartCitations(readJson(file)))
          .replace(/<!-- @studies ([\w-]+) -->/g, (_, file) => render.studyCards(readJson(file), readJson('pipeline')))
          .replace(/<!-- @study-notes ([\w-]+) -->/g, (_, file) => render.studyNotes(readJson(file)))
          .replace('<!-- @timeline -->', () => rollbackTimeline(readJson('rollback'), readJson('pipeline')))
          .replace('<!-- @outreach-form -->', () => outreachForm())
          .replace('<!-- @outreach-directory -->', () => outreachDirectory())
          .replace('<!-- @outreach-funding -->', () => outreachFunding())
          .replace(/<!-- @gap-panel (\d) -->/g, (_, n) => gapPanels(readJson('pipeline'), n))
          .replace(/<!-- @walkthrough (toc|intro|step) ?(\d*) -->/g, (_, kind, n) =>
            walkthroughMarker(kind, Number(n), { pages: readJson('pages'), walkthrough: readJson('next-steps').walkthrough })
          )
          .replace('<!-- @tour -->', () =>
            tourTemplate({
              pages: readJson('pages'),
              pipeline: readJson('pipeline'),
              walkthrough: readJson('next-steps').walkthrough,
              rollback: readJson('rollback'),
              homeStats: readJson('home-stats'),
              barriers: readOptionalJson('barriers'),
              readingPages: fromClassPages(root),
            }) + tourIsland()
          )
          .replace(/<!-- @guided-path (\d) -->/g, (_, n) => guidedPathLink(readJson('pages'), Number(n)))
          .replace(/<!-- @fromclass ([\w-]+) -->/g, (_, id) =>
            render.fromClassCard(readJson('readings').find((r) => r.id === id))
          )
          // Clean URLs: any "<page>.html" link left in a page becomes "<page>".
          .replace(/^[\s\S]*$/, (all) => cleanPageLinks(all, Object.keys(pages)));
      },
    },
    // Data and partials aren't imported by JS, so reload the page when they change.
    handleHotUpdate({ file, server }) {
      if (/[\\/](data|partials|lib)[\\/]/.test(file)) server.ws.send({ type: 'full-reload' });
    },
  };
}

// Serves the Express API (server/app.js) from `corepack pnpm dev` and
// `corepack pnpm preview`, the same app Vercel runs as api/index.js, so forms,
// admin and API-backed charts work locally. MONGODB_*, RATE_LIMIT_SALT and
// ADMIN_PASSWORD come from .env unless the shell already sets them.
// Also maps clean URLs to pages the way vercel.json's cleanUrls does:
// /about serves about.html, and /about.html and /about/ redirect to /about.
function apiAndCleanUrls() {
  const pageNames = new Set(Object.keys(pages));
  const loadEnvInto = (mode) => {
    const env = loadEnv(mode, root, ['MONGODB_', 'RATE_LIMIT_', 'ADMIN_']);
    for (const [key, value] of Object.entries(env)) process.env[key] ??= value;
  };
  const middleware = (loadApp) => async (req, res, next) => {
    const url = new URL(req.url, 'http://localhost');
    const { pathname } = url;
    if (pathname.startsWith('/api/') || pathname === '/api') {
      try {
        return (await loadApp())(req, res);
      } catch (err) {
        return next(err);
      }
    }
    // /about.html → 308 /about, like Vercel. /index.html → /.
    const html = /^\/([\w-]+)\.html$/.exec(pathname);
    if (html && pageNames.has(html[1]) && req.method === 'GET') {
      res.statusCode = 308;
      res.setHeader('Location', `${html[1] === 'index' ? '/' : `/${html[1]}`}${url.search}`);
      return res.end();
    }
    // /about/ → 308 /about, like trailingSlash: false.
    const slash = /^\/([\w-]+)\/$/.exec(pathname);
    if (slash && pageNames.has(slash[1]) && req.method === 'GET') {
      res.statusCode = 308;
      res.setHeader('Location', `/${slash[1]}${url.search}`);
      return res.end();
    }
    // /about → about.html
    const clean = /^\/([\w-]+)$/.exec(pathname);
    if (clean && clean[1] !== 'index' && pageNames.has(clean[1])) {
      req.url = `/${clean[1]}.html${url.search}`;
    }
    return next();
  };
  return {
    name: 'api-and-clean-urls',
    configureServer(server) {
      loadEnvInto(server.config.mode);
      // ssrLoadModule picks up edits to server/ and lib/ without a restart; a new
      // module gets a new app.
      const apps = new WeakMap();
      server.middlewares.use(middleware(async () => {
        const mod = await server.ssrLoadModule('/server/app.js');
        if (!apps.has(mod)) apps.set(mod, mod.createApp());
        return apps.get(mod);
      }));
    },
    configurePreviewServer(server) {
      loadEnvInto(server.config.mode);
      let app;
      server.middlewares.use(middleware(async () => (app ??= (await import('./server/app.js')).createApp())));
    },
  };
}

export default defineConfig({
  base: './',
  // What the database must match before live updates may replace the build's numbers (lib/seed-match.js).
  define: { __EXPECTED_DATAPOINTS__: JSON.stringify(expectedFingerprints(buildDatapoints(readAllData()))) },
  plugins: [react(), sitePartials(), apiAndCleanUrls()],
  build: { rollupOptions: { input: pages } },
});
