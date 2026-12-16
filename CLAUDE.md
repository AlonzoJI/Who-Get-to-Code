# Project

A published, interactive resource website for my ESPHE 3206 (School & Society) Applied Project at Ohio State. The title is "Who Gets to Be a Computer Scientist." The audience is high school Computer Science teachers and school counselors. Due Dec 11, 2026.

# Argument

More high schools offer Computer Science than ever before but the students who take it and stick with it still mostly look the same. Since 2023 the programs built to widen that pipeline have been rolled back in courts, in federal agencies, in Ohio law and in tech companies. The site tracks OUTCOMES (who enrolls, who gets into which college, who gets hired) and asks what the rollback is doing to them.

# Outcomes pipeline (the spine of the site)

1. School offers Computer Science
2. Student enrolls in a Computer Science class
3. Student takes an AP Computer Science exam
4. Student enrolls in college and in which kind of college
5. Student earns a Computer Science degree
6. Graduate gets hired in tech and what they earn

# Hard rules

- NEVER invent numbers. Every figure must be real, cited and dated
- Data rule (changed Dec 13, 2026). The site has NO incomplete placeholders. Every figure is one of three kinds:
  (a) Verified. A published number confirmed at its URL.
  (b) Proxy. A published number that measures something close, with a `proxy` note saying what it measures instead.
  (c) Estimate. A number calculated from published inputs using a stated assumption. It gets a visible "Estimate" badge, an `estimate` field with the method and assumption in one plain sentence, its inputs cited with URLs (`inputs`), and `verified: false`. It is never shown as verified data, and the Methods page explains every estimate.
  A proxy or estimate is never compared with the baseline as if it were the same measure.
  No record may be left null with a "Placeholder data" badge. The only exception is the four ColorStack chapter numbers in `data/about.json`: a tile shows a number only when the chapter's own public site states it (with that URL and date) or the author supplies it. An author-supplied tile has `author_record: true` and `verified: false`, shows a "Chapter records" label and its source as the author's chapter records, and is never counted as verified or used in a chart (the e-board and events tiles, Dec 14, 2026). Never make up a number about the author's chapter.
- Curated data starts in /data as JSON or CSV, which is the seed data a script loads into MongoDB. Every record, in a file or in the database, has source, year, url and a verified true/false flag
- An estimate renders with a visible "Estimate" badge; a proxy renders with its "Proxy" note (see the data rule above)
- Every chart shows its source and year directly under it
- Present the rollback debate fairly. Each policy section includes a short card on what supporters of the change argue, with a cited source, next to what the outcome data shows
- Do not write my personal story or reflection copy. Leave marked placeholders
- Every section ends with a "From class" card that ties it to a course reading (I will give you the pairings in each part)

# Hard rules for the database and contributions (added Nov 21, 2026)

- The MongoDB connection string lives only in the `MONGODB_URI` environment variable. Never commit it. `.env` is gitignored and `.env.example` shows the variable names with no real values
- Every submission is saved with `status: "pending"`. Nothing a visitor submits appears on the site until I approve it
- Never collect student names or any information that could identify a student
- Any count under 10 is never shown publicly, so small schools cannot be identified
- Contact emails are stored for follow-up only and are never shown on the site or returned by any public API
- Every form says clearly how the answers will be used and asks for consent to publish
- All earlier hard rules still apply. Never invent numbers, and every figure keeps source, year, url and verified

# Tech

Vite frontend (plain HTML, CSS and JS) plus a small backend of Vercel serverless functions in `/api`, using the official MongoDB Node.js driver against MongoDB Atlas (free tier). MongoDB was chosen because the data comes in many different shapes. Deploys on Vercel. D3 or Observable Plot for charts. Responsive, keyboard accessible and readable contrast.

# Contributors

Besides the main audience, two groups can contribute:
- K-12 Computer Science educators can share what they see in their schools
- STEM outreach leaders can list their programs

# Structure & conventions (agreed Nov 20, 2026)

- Vite multi-page site. Every `.html` in the repo root is a page. Run with `corepack pnpm dev`, build with `corepack pnpm build` (output in `dist/`, relative paths).
- Shared markup lives in `partials/` (head, nav, foot). Pages use HTML comment markers that `vite.config.js` replaces at build time using `lib/render.js`:
  `<!-- @head -->`, `<!-- @nav -->`, `<!-- @foot -->`, `<!-- @stats <data-file> -->`, `<!-- @citations <data-file> -->`, `<!-- @pipeline -->`, `<!-- @fromclass <reading-id> -->`.
  `<body data-page="...">` sets the active nav link.
- Data records (`/data/*.json`) use: `id, stage, metric, group, value, unit, display, caption, data_year, year, source, source_short, url, verified, accessed, notes`. A record with an `estimate` sentence renders the "Estimate" badge; a record with a `proxy` sentence renders the "Proxy" note. `verified: false` without an `estimate` (or `value: null`) is no longer allowed outside the hidden ColorStack tiles. `notes` holds the exact quote from the source plus caveats.
- `data/pipeline.json` drives the representation chart on the home page (`src/pipeline/diagram.js`, logic in `src/pipeline/representation.js`, tested with `corepack pnpm test`). It holds a `baseline` (all public high school students) and six `stages`. Each record's `value` is a group's share of that stage's population, in percent, from that stage's own dataset; stages are never multiplied or chained. Every group-stage has a verified, proxy or estimate record, unless no source reports that group at that stage: then the records are left out and the stage lists it in `no_source` (dimension, optional period, one short `text`), which the card, panels, table and Methods page show as one line. A figure that only copies the baseline, an earlier period or another stage by construction is not allowed. Proxies and estimates are never set against the baseline. `derived: true` marks a share computed from more than one published figure (hollow point). Stages with `has_periods: true` (only stage 04) hold `before` and `after` sets; others hold `current`. Stage 1 `inputs` are the published access rates behind the derived stage 1 shares and the `@student-access` chart. `<!-- @pipeline-table -->` renders the table version.
- `data/rollback.json` drives the timeline on `rollback.html` (`<!-- @timeline -->`, `src/rollback.js`). Each event has `happened`, `stages`, `affects`, `sources`, a `supporters` block (verbatim quote + source, or a plain statement that no reason was given) and an `outcome` block (`verified: false` shows the badge). `notes` records caveats and anything the source does not say. Check every fact against its URL before adding an event.
- Simple bar charts are built at build time from `data/<file>.json` → `charts[]` with `<!-- @chart <file> <chart-id> -->` (a styled `<table>`, so screen readers and no-JS readers get the numbers) and `<!-- @chart-citations <file> -->` for the technical version. Styles in `src/styles/charts.css`. Use Observable Plot only for charts that need more than bars.
- Bar charts take `max` and `ticks` for count scales (e.g. "25 of 27"). A data file can also hold `stats[]` (rendered by `<!-- @stats <file> -->`) and a `debate` block (`<!-- @debate <file> -->`): a supporters quote beside outcome text whose `{record-id}` slots fill from verified records, so numbers never live in the HTML.
- Illustrative animations (no verified flow numbers) must carry the "Illustrative, not data" badge (`.badge-illus`) and say so in text; see the cascade explainer (`src/college/cascade.js`, `data/college.json` → `cascade`, markers `@cascade-intro` / `@cascade-foot`). Qualitative research findings go in a file's `research[]` and print in the technical version via `@chart-citations`.
- Any list in a data file shaped like `studies[]` can render as numbered cards with `<!-- @cards <file> <key> -->` (notes via `@card-notes`); a `programs` block renders as a placeholder table with `<!-- @programs <file> -->`. Stage pages double as section pages: stage 04 = College placements, stage 06 = Workforce.
- `sources.html` (Methods and sources) builds its figure table and counts from every file in `/data` (`collectFigures` in `lib/render.js`; add new data files to `FIGURE_PAGES`). The bibliography lives in `data/bibliography.json` as APA 7 strings; `tests/bibliography.test.js` fails if any URL in `/data` has no entry, so add a reference whenever you add a source.
- Deploys to Vercel (`vercel.json`: pnpm install --frozen-lockfile, pnpm build, output `dist`; functions in `/api`). `MONGODB_URI` is set in Vercel project settings and in a local `.env`, never in code. `corepack pnpm placeholders` prints every placeholder visible on the site (should be none), the author's hidden writing spots (HTML comments `<!-- AUTHOR-WRITING id="..." : ... -->`) and hidden records; add `-- --all` to also list every estimate and proxy.
- Database layer (Nov 22, 2026): `lib/mongodb.js` (one reused client, `attachDatabasePool`), `lib/schema.js` ($jsonSchema validators that require core fields and allow extras; verified datapoints must have a year and source url; indexes), `lib/seed-data.js` (pure builders from /data), `scripts/seed.js` (`corepack pnpm seed`, replaces each document whole on `sourceFile+recordId` and source `key`, so reruns never duplicate, and deletes datapoints and sources no longer in /data; never touches submissions). Database name comes from `MONGODB_DB`, default `who-gets-to-code`. Read-only routes: `api/datapoints.js` (stage, group, state, year; zod-validated) and `api/sources.js` (type, page). `tests/db.test.js` runs all of this against mongodb-memory-server.
- Charts are still rendered from /data at build time (the fallback, and what no-JS readers get). `src/data-client.js` fetches `/api/datapoints` once per page (4s timeout) and updates bar charts, stat tiles and the pipeline diagram by `recordId`; any API failure leaves the /data version in place. The Methods page table stays build-time.
- Never run the seed or any write against Atlas without the author asking; a local `.env` with a real `MONGODB_URI` exists.
- Accessibility baseline (Nov 21, 2026): axe-core reports zero WCAG 2.1 AA violations on all pages in dark, light and 375px views. Every page has one H1 and no skipped heading levels; horizontally scrolling tables are focusable regions.
- Research studies render as numbered cards from `data/<file>.json` → `studies[]` with `<!-- @studies <file> -->` and `<!-- @study-notes <file> -->`. Each study has a one-sentence `finding` written from its abstract, an APA 7 `apa` string (`*text*` = italics), `url`, `stages` and `notes`.
- The nav holds eight links and only just fits the 1188px content width; adding another link needs shorter labels or a different nav pattern.
- "From class" pairings live in `data/readings.json`; stage pages and their order in `data/pages.json`.
- Design tokens in `src/styles/tokens.css` (dark default, `:root.light` overrides). Text contrast: use `--t2` (.58 dark, .66 light) or brighter for any readable text; `--t-dim` only for large text; `--t3`/`--t4` are decorative only. Form control borders use `--ctl` and link underlines use `--link-line` (both 3:1 or better in both themes, Dec 15, 2026).
- Charts read colors from `src/chart-theme.js` and re-render on the `themechange` window event.
- `styleguide.html` shows every component; check it after design changes.
- Educator form (M3): `share.html` (step form, `src/classroom/form.js`, reuses the self-check step card) posts to `POST /api/submissions/educator`; `from-the-classroom.html` (`src/classroom/results.js`) reads the public `GET` summary. Answer options live once in `lib/educator-form.js` (shared by server and browser); validation, HTML stripping, the stored document and the summary are in `lib/educator.js` and tested in `tests/educator*.test.js`. The summary hides any count under 10 (and the total until 10 approved), adds a second hidden cell on one-answer charts, and never reads `contactEmail`. Both pages use `data-page="for-schools"` because the nav is full.
- Review submissions locally with `corepack pnpm educator:review` (list, `approve <id> [--quote "..."]`, `unfeature <id>`, `reject <id>`). A featured quote must be copied word for word from the response. Rate limit is shared with the outreach form (`lib/rate-limit.js`, hashed IPs, one-hour TTL); honeypot field is `homepage`.
- STEM outreach directory (M4): `outreach.html` (`src/outreach/directory.js` + `form.js`, styles in `src/styles/outreach.css`). The form markup is built at build time by `<!-- @outreach-form -->` (`lib/outreach-form.js`). Choices, filter rules (`matchesFilters`, where a state filter also matches nationwide `US` programs) and the suppressed funding summary live once in `lib/outreach-options.js`, shared by server and browser. Validation and the public allowlist (`PUBLIC_FIELDS`) are in `lib/outreach.js`. `POST /api/submissions/outreach` accepts JSON or a plain form post (303 back to `#submitted` / `#submit-error`); `GET /api/outreach` returns approved listings only, never contact details or the funding answer. Review with `corepack pnpm outreach:review` (list [status], `approve <id>`, `reject <id>`). Tests in `tests/outreach.test.js`.
- `corepack pnpm dev` serves `/api/*` through a dev middleware in `vite.config.js` (reads `MONGODB_*` and `RATE_LIMIT_SALT` from `.env`), so forms work locally without `vercel dev`.
- Both contribution routes share one set of helpers: `lib/submissions.js` (HTML stripping, honeypot field `homepage`, body parsing and 20 KB limit, 10 attempts per hour, issue shape `{path, field, message}`), `lib/rate-limit.js` (hashed-IP attempts in the `rateLimits` collection, TTL one hour) and `lib/shared-options.js` (states, `MIN_PUBLIC_COUNT = 10`, label helpers; safe in the browser). All collections, validators and indexes, including `rateLimits`, live only in `lib/schema.js`.
- Admin (`/admin` → `admin.html`, rewritten in `vercel.json` and in dev): sign in with `ADMIN_PASSWORD` (env only, 12+ characters, never in client code). `lib/admin-auth.js` issues an HMAC-signed `wgc_admin` cookie (HttpOnly, SameSite=Strict, Secure off localhost, Path=/api/admin, 8 hours; key derived from the password, so changing it signs everyone out), checks same-origin on writes, and limits login to 5 tries an hour. Routes: `api/admin/login.js` (POST sign in, DELETE sign out), `session.js`, `pending.js` (the only place contact info is returned), `moderate.js`, `export.js` (approved submissions as a JSON download). Approve, reject and edit live once in `lib/moderation.js` (editable free-text fields only, quote card from "What has worked" or "What changed"), used by the admin page and both review scripts, and every action is written to `moderationLog`. `public/robots.txt` disallows `/admin` and `/api/`. Tests: `tests/admin.test.js`.
- Methods page (Nov 22, 2026): sections on the two kinds of data (verified published statistics vs self-reported community submissions, not a representative sample) and a privacy note written from what the code actually does; update both if a form or summary changes. The figure table and counts are rebuilt in the browser from `GET /api/datapoints` (`src/methods/figures.js`, `rowsFromDatapoints` in `lib/render.js`) with a "Verified: Yes/No" column, falling back to the /data build. `lib/rate-limit.js` records each attempt first and then counts, so simultaneous bursts can't exceed the limit; `tests/api-matrix.test.js` covers every route with good input, missing fields, HTML and bursts.
