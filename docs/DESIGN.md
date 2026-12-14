# Daily Cut Tracker · Design

## Open questions

- Which small, low-cost OpenAI model meets the accuracy and latency goals? Choose using the committed 30-message evaluation in [Phase 4](PLANS.md), then record the model and schema version with each run.

## Stack decisions

Use npm workspaces. Build the mobile-first React client with Vite and TypeScript in `apps/web`. Keep domain logic in the Node.js and TypeScript API in `apps/api`. PostgreSQL owns durable state. No separate worker or cache is needed for a daily log.

| Area | Choice and rationale | Alternatives considered |
| --- | --- | --- |
| HTTP | **Fastify** keeps routes small and supports testing requests in process. | Express needs more conventions for validation. NestJS adds modules and dependency injection for a small set of routes. |
| Database access | **Drizzle** makes composite keys and SQL queries visible in TypeScript. Review generated migrations. | Prisma offers a generated client. Raw SQL gives full control but needs more manual type mapping. |
| Validation | **Zod** validates API input and parsed model output at runtime. Test it against the strict JSON contract below. | TypeBox fits Fastify's JSON Schema approach. Plain JSON Schema with Ajv needs a separate approach to TypeScript types. |
| Tests | **Vitest and Playwright** cover calculations, components, API integration and mobile browser flows. | Jest and Playwright need separate Vite integration. Vitest and Cypress would also work, with a different browser runner. |
| Charts | **Recharts** fits a few React line and bar charts. Show numeric summaries alongside charts. | Chart.js uses canvas and a React wrapper. Visx gives more control than these charts need. |
| Web | **Vercel** serves the Vite build and keeps API calls on the same origin. | Netlify can serve the build but would add another host for this layout. |
| API | **Vercel Functions** keep deployment and session cookies simple. Route the Fastify app through one Node function. | **Paid Render** is a fallback only if measured cold starts, time limits or connection behaviour disrupt logging. Preserve the API paths and proxy from the web origin if moved. |
| PostgreSQL | **Neon** with a pooled runtime connection fits short-lived requests. | Supabase Postgres also works, but its separate auth service would duplicate the chosen library. |
| Authentication | **Better Auth** in Fastify manages email/password and database sessions in Neon. Disable public signup. | Hosted auth adds a second identity system. Custom password and session handling adds unnecessary maintenance. |

## PostgreSQL

Every table below includes `user_id uuid NOT NULL`. It is the primary key of users and a foreign key to users everywhere else. For brevity, **ID** means an additional `id uuid` primary key and a unique constraint on `(user_id, id)`. Every domain reference to an ID uses a composite foreign key including user_id. Unique keys marked U are per user unless labelled global. Fields are required unless marked ?. Use timestamptz for instants, date for local calendar days, and numeric for calculations.

### Identity and preferences

| Table | Columns besides user_id | Keys and rules |
| --- | --- | --- |
| users | name text, email text, email_verified boolean, image text?, is_demo boolean, created_at timestamptz, updated_at timestamptz | PK user_id, global unique normalized email. Map Better Auth's user ID to user_id. |
| accounts | ID, provider_id text, account_id text, password text?, access_token text?, refresh_token text?, id_token text?, scope text?, access_token_expires_at timestamptz?, refresh_token_expires_at timestamptz?, created_at timestamptz, updated_at timestamptz | Global unique (provider_id, account_id). Only credential accounts enabled. Better Auth manages password hashes. |
| sessions | ID, token text, expires_at timestamptz, ip_address text?, user_agent text?, created_at timestamptz, updated_at timestamptz | Global unique token. Index expiry and user_id. |
| user_settings | kcal_target integer, protein_target_g numeric, steps_target integer, step_factor numeric, timezone text | PK user_id. Positive targets and factor. Timezone fixed to Asia/Kolkata. |

Create the user identity in Phase 2. Add library-managed credentials and session support in Phase 7. Compare the [Better Auth schema](https://better-auth.com/docs/concepts/database) with the installed adapter before migration. Better Auth lists verification in its core schema. Omit a standalone verifications table from the app design. Add the adapter-required table only if the configured adapter needs it, with user_id ownership checked before release. Configure UUIDs and field mappings, test required user_id constraints, and avoid generating a second user table. Provision private and demo users administratively. Disable [public signup](https://better-auth.com/docs/reference/options) at the API, including direct requests.

### Food and editable defaults

| Table | Columns besides user_id | Keys and rules |
| --- | --- | --- |
| foods | ID, name text, preparation text, kcal_per_100g numeric, protein_g_per_100g numeric, source text, archived_at timestamptz? | U(name, preparation). Nonnegative nutrition, nonempty source. Separate cooked, bone-in and boneless variants where appropriate. |
| food_aliases | ID, food_id uuid, alias text, normalized text | food_id → foods. U(food_id, normalized). Index (user_id, normalized). Keep Tamil, transliterated and short forms. Multiple matches require clarification. |
| food_portions | ID, food_id uuid, unit text, grams numeric, source text | food_id → foods. U(food_id, unit). Positive verified grams per piece, scoop or other named portion. |
| meal_plans | ID, name text, active boolean | Partial unique index on user_id where active. |
| planned_meals | ID, plan_id uuid, slot text, position integer | plan_id → meal_plans. U(plan_id, slot). |
| planned_meal_items | ID, planned_meal_id uuid, food_id uuid, grams numeric | References planned_meals and foods. Positive edible grams. Index parent meal. |

### Daily history

| Table | Columns besides user_id | Keys and rules |
| --- | --- | --- |
| daily_logs | ID, log_date date, weight_kg numeric?, steps_raw integer?, steps_corrected integer?, step_factor numeric, trained boolean?, cheat_day boolean, kcal_target integer, protein_target_g numeric, steps_target integer | U(log_date) means UNIQUE(user_id, log_date). Weight positive, steps nonnegative and both present or both absent. Cheat flag defaults false. |
| daily_plan_meals | ID, day_id uuid, slot text, planned_kcal numeric, planned_protein_g numeric, items jsonb, status text | day_id → daily_logs. U(day_id, slot) and U(day_id, id). Status pending, eaten or skipped. |
| meals | ID, day_id uuid, daily_plan_meal_id uuid?, slot text?, logged_at timestamptz, updated_at timestamptz | day_id → daily_logs. (user_id, day_id, daily_plan_meal_id) references the matching daily plan row. U(daily_plan_meal_id) when present. Index (user_id, logged_at, id) for last logged meal. |
| meal_items | ID, meal_id uuid, food_id uuid, grams numeric, name_at_log text, kcal_per_100g numeric, protein_g_per_100g numeric, estimated boolean | References meals and foods. Positive edible grams. Index (user_id, meal_id). Nutrition fields are server-copied snapshots. |
| day_changes | ID, day_id uuid, request_id uuid, inverse jsonb?, created_at timestamptz | day_id → daily_logs. U(request_id). Supports retry detection and undo of the latest change without keeping raw chat text. |

### Write rules

1. Resolve dates in Asia/Kolkata on the server. Reads of an unlogged day return a preview. On first write, create or reuse its unique row transactionally and snapshot targets, step factor and planned meals once. A second concurrent write must reuse that row.
2. Store planned kcal and protein totals directly on each day's planned meal. Its compact items snapshot holds food IDs, names, grams and the food-table rates used for those totals. This lets a later tick reproduce the original plan after default edits. Validate ownership before copying IDs. No separate daily plan items or food versions table.
3. Ticking creates one linked meal and copies its items in the same transaction. Unticking reverses only that linked meal. Confirm before discarding an edited linked meal. Skipping removes a pending meal from projections. Restore returns it to pending. Off-plan meals have a null link and never remove, tick or skip a plan row.
4. For new actual items, copy the matching food's rates at logging. A quantity correction retains those rates. Replacing a food copies the replacement's rates. Editing a food never recalculates history. Archive referenced foods instead of deleting them.
5. Use one request UUID per action, including undo. Reuse it on double taps and retries. In one transaction, deduplicate by user and request ID, apply the change once and retain the inverse only for the user's latest change. A duplicate returns the current day without writing again. Undo restores that change once, then clears the inverse. Keep prior request IDs for deduplication.

## API contract

Paths below are relative to `/api`. Examples use fictional inputs, shortened UUIDs and abbreviated responses. D means 2030-01-15 in Asia/Kolkata. The server selects the user and rejects any submitted user_id. Use a fixed server identity locally until Phase 7, then require a session for private routes. Day mutations and parser confirmation carry a request UUID in Idempotency-Key. Return a change ID for undo.

| Method and path | Example request | Example response |
| --- | --- | --- |
| GET /health | No body | 200 `{"ok":true,"db":"up"}` |
| POST /auth/sign-in/email | `{"email":"demo@example.test","password":"<input>"}` | 200 `{"user":{"id":"u1"}}` plus session cookie |
| GET /auth/get-session | Session cookie | 200 `{"user":{"id":"u1"},"session":{"id":"s1"}}` |
| POST /auth/sign-out | `{}` | 200 `{"success":true}`, cookie cleared |
| GET /settings | No body | 200 `{"kcalTarget":1900,"proteinTargetG":177,"stepsTarget":7000,"stepFactor":0.97}` |
| PATCH /settings | `{"stepsTarget":7000}` | 200 `{"stepsTarget":7000}` |
| GET /foods | `?q=idli` | 200 `{"matches":[{"id":"f1","name":"idli"}]}` |
| GET /foods/:id | /foods/f1 | 200 `{"id":"f1","name":"idli","aliases":["இட்லி"]}` plus rates, sources and portions |
| POST /foods | `{"name":"Fixture A","preparation":"test","kcalPer100g":100,"proteinGPer100g":10,"source":"synthetic fixture"}` | 201 `{"id":"f2"}` |
| PATCH /foods/:id | /foods/f2 `{"aliases":["fixture"]}` | 200 `{"id":"f2","aliases":["fixture"]}` |
| GET /plan | No body | 200 `{"plannedKcal":2030,"excessKcal":130}` plus slots and items |
| PUT /plan | `{"slots":[{"slot":"lunch","items":[{"foodId":"f2","grams":150}]}]}` | 200 `{"plannedKcal":150,"excessKcal":0}` |
| GET /days/:date | /days/D | 200 `{"kcalLeft":1750,"proteinLeftG":162}` plus targets, plan, meals and activity |
| PATCH /days/:date | `{"stepsRaw":7220,"weightKg":72,"trained":true,"cheatDay":true}` | 200 `{"stepsRaw":7220,"stepsCorrected":7003,"cheatDay":true}` |
| PATCH /days/:date/plan/:id | `{"status":"eaten"}` | 200 `{"status":"eaten","mealId":"m1"}` |
| POST /days/:date/meals | `{"slot":"snack","items":[{"foodId":"f2","grams":150}]}` | 201 `{"mealId":"m2","kcal":150,"proteinG":15}` |
| PATCH /meals/:id | /meals/m2 `{"itemId":"i2","grams":120}` | 200 `{"mealId":"m2","kcal":120}` |
| DELETE /meals/:id | /meals/m2 | 200 `{"deleted":"m2","changeId":"c4"}` |
| POST /days/:date/undo | `{"changeId":"c4"}` | 200 `{"restored":"m2"}` |
| POST /parser/parse | `{"text":"forgot an egg","selectedDate":"2030-01-15"}` | 200 `{"state":"ready","draft":{"mealId":"m2","add":"egg","count":1}}` |
| POST /parser/confirm | `{"draft":{"mealId":"m2","add":"egg","count":1},"choices":[]}` | 200 `{"mealId":"m2","changeId":"c6"}` |
| GET /days/:date/protein-gap | /days/D/protein-gap | 200 `{"remainingG":47,"projectedGapG":12,"options":[]}` |
| GET /trends | `?from=2030-01-01&to=2030-01-21` | 200 `{"weeks":[{"weighIns":6,"proteinDays":5,"cheatDays":1}]}` plus daily points |
| GET /maintenance | `?asOf=2030-01-21` | 200 `{"kcalPerDay":2330,"days":21,"intakeDays":21,"weighIns":18,"confidence":"medium","stable":false}` plus weekly comparisons |

The synthetic food numbers illustrate arithmetic only. Real records require a user-supplied or verified source. Clients cannot set meal nutrient snapshots, corrected steps or derived totals. Return 422 for invalid quantities, 401 for expired sessions, 404 for inaccessible resources, 409 for unavailable undo and 503 for unavailable dependencies. Example conflict: `{"error":"undo_unavailable","action":"reload_day"}`.

## Screens

| Screen | What appears and what it calls |
| --- | --- |
| Today | GET /days/:date and /days/:date/protein-gap. Date navigation, remaining and projected totals, editable meal list, tick/skip/restore, fasted kg, both step counts, trained and cheat flags. PATCH the day or plan slot. Text bar calls POST /parser/parse and /parser/confirm. Undo posts to /days/:date/undo. |
| Meal editor | GET /foods and /foods/:id. Show portion grams, estimated flag, candidate matches and correction target. POST /days/:date/meals, PATCH or DELETE /meals/:id, or POST /parser/confirm for a clarified draft. |
| My plan | GET /plan, /settings and /foods. Edit default portions, show sums and overage. PUT /plan saves the entire default without changing existing days. |
| Trends | GET /trends and /maintenance. Show daily weight and seven-day mean, kcal, protein, corrected steps, workout counts, cheat markers, adherence, data coverage and stability. Tap a date to open Today. |
| Settings | GET and PATCH /settings. Manage targets and correction factor. GET /foods and /foods/:id, POST /foods, PATCH /foods/:id for sources, variants, aliases and portions. POST /auth/sign-out. |
| Login | GET /auth/get-session and POST /auth/sign-in/email. Private and demo credentials use the same flow. Clearly label demo sessions. No registration screen. |

## Meal parser

Only the API calls OpenAI. Send the message and the minimum context required, without account details, weight history or nutrition. Use [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs) with strict mode and this fixed JSON Schema. Model text and IDs are never executable database instructions.

```json
{
  "type": "object",
  "additionalProperties": false,
  "required": ["intent", "meal", "date_reference", "items"],
  "properties": {
    "intent": {"type": "string", "enum": ["add", "correct", "clarify"]},
    "meal": {"type": ["string", "null"]},
    "date_reference": {"type": ["string", "null"]},
    "items": {
      "type": "array",
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": ["operation", "target", "food", "quantity", "unit", "preparation"],
        "properties": {
          "operation": {"type": "string", "enum": ["add", "replace", "set_quantity", "remove", "set_preparation"]},
          "target": {"type": ["string", "null"]},
          "food": {"type": ["string", "null"]},
          "quantity": {"type": ["number", "null"]},
          "unit": {"type": ["string", "null"]},
          "preparation": {"type": ["string", "null"]}
        }
      }
    }
  }
}
```

Use null for missing facts. Target describes the old item in words. Food describes the new item. “Forgot an egg” has intent correct and operation add. “That was boneless” has intent correct and operation set_preparation. Neither supplies nutrient values.

### Resolution, confirmation and undo

1. Validate the structure and operation combinations with Zod. Reject invalid quantities, unknown operations and extra fields. New messages can only add items. In 4a, defer corrections and explicit date references until 4b.
2. Resolve explicit dates against the current Kolkata date. A named meal alone uses the selected day, defaulting to today. A new entry without a date uses the selected day. An unqualified correction targets the user's most recently logged meal by logged_at, even across midnight. Editing does not reorder it.
3. Explicit references override recency. For “yesterday dinner 2 parotta”, use yesterday's dinner slot. Add a new entry for a clear addition. If replacement versus addition is uncertain, ask. Never fall back to another day when an explicit match is missing.
4. Match correction targets within that meal. One matching chicken item can change preparation. Ask which item when several match. Reconfirm edible grams if the old quantity included bone. “Forgot an egg” adds one verified portion. “Lunch rice was 500g” sets the quantity once. Never change unrelated items.
5. Resolve each food and portion through that user's table. Convert known counts to grams. Ask for missing gram weights, unknown foods or competing matches. Do not partially save a multi-item message. Show estimates explicitly.
6. Parse returns a plain draft without writing. The client sends it back to confirm automatically for clear entries or after the user resolves ambiguities. Treat the returned draft as untrusted. Revalidate its shape, choices, user ownership, date, meal and item matches, quantities, portions and food records. Compute nutrition server-side. Ask again if anything is unclear. Save atomically with the same request ID on retries and show Undo.
7. On timeout, refusal or invalid output, preserve the unsent text locally for retry and offer manual entry. No placeholder meal or fabricated nutrition is saved.

## Calculations

- **Intake.** Sum grams × the item's captured per-100-g value ÷ 100 for kcal and protein separately. Retain precision until display. Show whole kcal and protein to one decimal. Remaining = target minus actual, preserving negative overages. A 2,030 kcal plan against 1,900 warns of 130 kcal excess without editing either value.
- **Projection.** Actual plus pending planned totals only. Show the projected protein gap separately from current remaining protein. At 130 of 177 g, 47 g remain. Offer verified portions within remaining kcal and show when none fit. Never silently substitute or change a plan.
- **Steps.** Round raw × the day's factor once to the nearest whole step. 7,220 × 0.97 gives 7,003. A settings change affects new days. Never correct an already corrected value.
- **Trends.** Use calendar dates, count trained days and show corrected steps. Report days within ±15 g of target against five per week and weigh-ins against six. Include logged cheat days in all calculations and flag them. Missing measurements stay missing.
- **Maintenance.** Require at least 14 days of history. Compute daily seven-day mean weights using recorded weigh-ins. Compare the earliest and latest non-overlapping seven-day windows, at least seven days apart by window end. Weekly loss in kg = (earlier mean − later mean) × 7 ÷ elapsed days between window ends. This makes loss positive and gain negative.
- **Estimate in kcal/day** = mean recorded daily intake over the same history + weekly loss in kg × 7,700 ÷ 7. For example, 2,000 kcal/day and a 0.3 kg weekly loss give 2,330 kcal/day. This is a tracking estimate. Never adjust targets automatically.
- **Confidence.** Show “Not enough data” before 14 days or when intake or either weight window is missing. Otherwise divide days with logged intake by calendar days in the interval, including logged cheat days. Compare unrounded coverage. High requires at least 28 days, at least 85% intake coverage and at least 5 weigh-ins per week. Medium requires at least 14 days and 70% coverage when high does not apply. Low covers all other calculable estimates. Show counts and never treat missing days as zero.
- **Stability.** Recompute weekly estimates as of each comparison date using data available through that date. Require three valid consecutive weekly estimates. Both absolute differences must be strictly below 100 kcal/day before rounding. Missing weeks or differences of exactly 100 break the streak. Stability and confidence are separate.

## Deployment and privacy

Serve the Vite build on Vercel and route /api requests to the [Fastify Vercel Function](https://vercel.com/docs/frameworks/backend/fastify) before the SPA fallback. Keep handlers stateless across invocations. Use a [Neon pooled URL](https://neon.com/docs/connect/connection-pooling) for runtime access and run reviewed migrations separately with a direct connection. Keep the app and database close geographically. Test cold starts and parser latency on a phone before considering the fallback.

Keep DATABASE_URL, DIRECT_DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL, OPENAI_API_KEY and the selected OPENAI_MODEL in the appropriate server or migration environment. No secrets in Vite variables, Git, request logs or PR previews. Use separate non-production data for previews. Restrict session cookies to HTTPS and HTTP-only access in production, check trusted origins and rate-limit login and parser calls.

Derive ownership from the session on every request. Demo data is fictional and isolated. Exclude raw meals, weights, prompts, credentials and model outputs from public logs and CI artifacts. Test database backup and restore before release.

## Verification and automation

- **Vitest** checks arithmetic, historical snapshots, date boundaries, correction selection, plan transitions, duplicate requests, confidence and the exact stability boundary. Component tests cover warnings, clarification, undo and failure recovery.
- **Fastify with test PostgreSQL** verifies migrations, composite keys, concurrent day creation, rollback, cross-user denial and API contracts. Test public signup rejection and private/demo separation.
- **Playwright** exercises a full fictional day, corrections, reload, past dates and account switching. Time the workflow on a Pixel 8 against the two-minute daily target.
- **Parser evaluation** uses 30 labelled messages committed with expected results. Match the user's writing style using fictional context, no weights or personal numbers. Score one pass per complete match of items, quantities, meal, date and correction or clarification. Require at least 26/30 for 85%. Start with a small inexpensive model, compare failures, latency and cost, and choose the lowest-cost candidate meeting the quality and usability goals.
- **GitHub Actions** runs lint and tests with mocked OpenAI calls on every PR. Phase 8 adds Codex review and a protected nightly live evaluation. Open an issue if accuracy is below 85% or the passing count is at least 2 cases below the recorded baseline for the same evaluation set. Report scores, case IDs and run links only. Separate infrastructure failures from accuracy drops and test issue creation with a controlled regression.
