# IIM LUCKNOW STUDENT AFFAIRS PORTAL — existing native Site

Public URL: https://iiml-approved-campus-portal-anand.bs-ai-ba-off-1495.chatgpt.site

Public homepage/services need no owner account or workspace invitation. Visitors use their own supported ChatGPT sign-in for private actions. New demo students enrol automatically with student permissions only; explicit restrictions remain. Only the owner authorizes officers. Direct Google OAuth is not separately configured; Google may be offered through ChatGPT's supported sign-in screen.

The hosted application uses a JavaScript Worker, persistent D1 and private R2. It does not need the owner's laptop. The original React/TypeScript, FastAPI and PostgreSQL project remains preserved in CampusConnect. Never confuse the runtimes or reset/import an existing database without approval.

The existing green dashboard, exact logo, banner, navigation and request workflow are preserved. There are 15 enquiry categories, scoped officers, assignment/public replies/private notes, timelines/close/reopen, notifications, private uploads, announcement expiry/read state, synthetic events, opted-in appointments, feedback, service configuration and owner audit. No official institutional integration is claimed.

Help & FAQ includes cited guide retrieval, an authorized request-status tool, browser dictation/read-aloud and optional Gemini/OpenAI/Sarvam adapters. Remote providers require server-only credentials and explicit enablement. A fallback or mock is never claimed to be a live provider result. No paid billing is enabled.

Browser HTML, CSS and JavaScript are in `frontend/src/`. Image assets are in `frontend/public/images/`. The Worker API is in `backend/worker/`. Run the build from the repository root to bundle them into the Sites deployment artifact.

Validation:
- npm.cmd test
- node scripts/evaluate-assistant.mjs
- npm.cmd run build
- npm.cmd run validate

### Playwright API and browser tests

Use Node.js 22.13 or newer. From the repository root, run:

```sh
npm ci
npx playwright install chromium
npm run test:e2e
```

Playwright builds the portal and starts the loopback preview on port 8770 with a synthetic identity and an in-memory database initialized from `backend/drizzle/`. The suite checks API health, saves and retrieves a test request, and navigates from the homepage to a service in Chromium.

Open the HTML report with `npx playwright show-report`. To use a compatible system Chromium, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its executable before running the suite.

Local synthetic QA: node scripts/preview.mjs, loopback port 8770. Its fake owner identity and in-memory SQLite/R2 are not part of production. Stop it after QA.

After `npm ci` and `npm run build`, run `node scripts/preview.mjs` and open
[Swagger UI](http://127.0.0.1:8770/docs). Use **Try it out** to run either public
GET operation against the preview. The [API inventory](docs/API_DOCUMENTATION.md)
also lists protected operations.

Schema changes are additive, generated with npm.cmd run db:generate and committed under `backend/drizzle/`. Do not modify applied migrations or drop live tables.

See docs/FINAL-DELIVERY-2026-11-20.md, docs/CLASSROOM-RESEARCH-AND-DEMO.md, docs/evidence/assistant-evaluation.json and backend/db/schema.ts. Older dated reports describe historical versions and may contain superseded approval rules; this README and the latest delivery report take priority.

Never commit .env.local, runtime credentials, local databases or private exports. Records backups exclude R2 object bytes, which need a separate backup. Sites source publication does not overwrite or force-push the original private GitHub repository.
