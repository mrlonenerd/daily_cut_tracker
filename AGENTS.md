# Daily Cut Tracker

## Project

A personal fat loss tracker for daily meals, calories, protein,
weight, steps and workouts.

Users log meals in casual text, such as "700g rice, fried egg, 50g chicken".
The app parses the input and calculates kcal and protein.

Support Tamil home and restaurant foods, including idli, dosa,
parotta and biryani.

## Stack

- `apps/web/` — React, Vite, TypeScript, Recharts
- `apps/api/` — Node.js, Fastify, TypeScript, Zod, Drizzle
- PostgreSQL on Neon with pooled runtime connections
- Better Auth in the API, email/password, public signup disabled
- OpenAI Structured Outputs for parsing, food table for nutrition
- Vitest and Playwright, GitHub Actions for CI
- Vercel for web and API functions, paid Render only as an API fallback
- npm workspaces
- `docs/` — plans, design and documentation
- `evidence/` — task logs and prompts
- `.agents/skills/` — project skills

## Commands

| Command | Run |
|---------|-----|
| Install | `npm ci` |
| Dev     | `npm run dev` |
| Test    | `npm test` |
| Test:e2e | `npm run test:e2e` |
| Build   | `npm run build` |
| Lint    | `npm run lint` |
| Migrate | `npm run migrate` |

See [local setup](docs/SETUP.md) for PostgreSQL and browser tests.

## Rules

- Always read `docs/PLANS.md` before working on a phase.
- If something is missing from the docs, ask the user. Never guess.
- Every feature needs tests.
- Run tests and confirm they pass before declaring work done.
- Use `Asia/Kolkata` for all dates and day boundaries.
- Use grams (g) and kilocalories (kcal) consistently.
- Never invent nutrition values or portion weights.
- Never commit API keys, `.env` files or real personal health data.
- If a prompt contains real personal health data, ask the user
  before saving it to evidence.
- Use fictional seed and test data only.
- Keep commits small, one task per commit.
- Only modify files within the current task's scope.
- Avoid unrelated refactoring.

## Skills

Project skills live in `.agents/skills/`.
Read and follow the relevant `SKILL.md` when applicable.

- `do-phase` — Only when explicitly invoked. Plan, wait for approval,
  implement, test, commit and log the requested phase.
- `fix-bug` — When fixing bugs. Reproduce with a failing test first,
  explain the root cause, then fix and verify.
- `add-food` — When adding foods or resolving unknown parser entries.
  Include verified nutrition, sources, aliases and parser tests.
- `log-task` — After every task commit. Record evidence and save the
  original prompt in a separate evidence commit.
  Never trigger logging for evidence-only commits.
