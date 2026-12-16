# Who Gets to Be a Computer Scientist

A resource website for high school computer science teachers and school counselors. It follows who takes CS, who finishes and who gets hired, and what the rollback of equity programs since 2023 is doing to those outcomes. Built for the ESPHE 3206 (School & Society) Applied Project at Ohio State.

`REQUIREMENTS.md` maps each item of the Applied Project checklist to the page and data that meet it, and lists what is still open.

## Run it

```sh
corepack pnpm install
corepack pnpm dev        # local site; the Express API (server/app.js) serves /api
corepack pnpm build      # pre-rendered pages in dist/
corepack pnpm preview    # serve dist/ with clean URLs and the same API
```

Copy `.env.example` to `.env` and fill in `MONGODB_URI` to use the forms and the database locally. Never commit `.env`.

## Scripts

| Script | What it does |
| --- | --- |
| `test` | Runs every test file in `tests/`. The database tests need mongodb-memory-server to download a MongoDB binary. |
| `test:unit` | Runs only the tests that need no database (pipeline model, figures, bibliography, self-check model, educator, walkthrough). |
| `placeholders` | Lists every placeholder still on the site. |
| `seed` | Loads `/data` into MongoDB. Run it only on purpose. |
| `educator:review` | Lists, approves or rejects educator submissions. |
| `outreach:review` | Lists, approves or rejects outreach listings. |

Tests work on Node 20 and Node 22.

## Pages

- `index.html` Overview and the six-stage pipeline
- `stage-1-offers.html` to `stage-6-hired.html` One page per stage
- `before-the-classroom.html`, `who-gets-tracked-in.html`, `rollback.html`
- `for-schools.html` Next steps, linking to the outreach directory and the educator form
- `walkthrough.html` Guided path for teachers and counselors with actions at each stage
- `sources.html` Methods, privacy and the full bibliography
- `about.html` ColorStack and why the site exists

Project conventions and hard rules live in `CLAUDE.md`.
