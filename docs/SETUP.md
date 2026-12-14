# Local development

Use Node 22 and PostgreSQL 17. Create an empty local database such as `cut_tracker` and use a role with access to it. Copy `.env.example` to `.env` and update both connection URLs. The example values are placeholders for local development. The runtime URL serves the app and the direct URL runs migrations. Keep your local credentials in the ignored `.env`.

Run `npm ci`, `npm run migrate` and `npm run dev` from the repository root. Open http://127.0.0.1:5173 and look for “API and database connected.” The health endpoint is at http://127.0.0.1:3001/api/health.

Run `npm run lint`, `npm test` and `npm run build` from the root. For the browser smoke test, install Chromium with `npx playwright install chromium`, stop any running dev servers, then run `npm run test:e2e` with PostgreSQL running. The smoke test starts both apps.

Phase 1 initializes Drizzle's migration bookkeeping. Application tables start in Phase 2.
