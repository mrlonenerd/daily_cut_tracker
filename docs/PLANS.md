# Daily Cut Tracker · First working version

The first usable milestone is a manual daily log in Phase 3. Phase 7 delivers a private, deployed tracker with a separate demo. Phase 8 automates review and parser evaluation. Allow about one development day per section, including tests. Phases 4a and 4b each get their own day.

## How to use this plan

- Read [the problem statement](PROBLEM.md) for the goals and [AGENTS.md](../AGENTS.md) for project rules. Prepare `docs/DESIGN.md` before invoking `$do-phase` for the first time.
- Track each phase here as **Not started**, **In progress**, **Blocked** or **Done**. Check dependencies, agree on the implementation and tests, then work on a dedicated branch. Stay within the approved scope.
- Each phase needs automated tests for its features. Run lint, tests and the checks below before marking it done. Commit the task, then run `$log-task` once. Evidence-only commits never trigger logging.
- Use Asia/Kolkata for dates and day boundaries. Use grams for food and protein, kcal for energy and kg for body weight. Keep secrets and personal records out of Git. Use fictional seeds and test fixtures.

## Phase 1 — Project setup and pull request checks

**Status:** Done

**Depends on:** No earlier phase

**Goal.** Run both apps from a clean checkout and catch basic regressions on every pull request.

**In scope.** Set up npm workspaces, React with Vite and TypeScript in `apps/web`, Node.js with TypeScript in `apps/api`, PostgreSQL, migrations, environment configuration, lint and tests. Add a basic page, an API health check and GitHub Actions CI. Replace the five command placeholders in `AGENTS.md`.

**Out of scope.** Domain tables, authentication, deployment, Codex review and live parser calls.

**Done when**

- [x] From a clean checkout, the documented install, migrate and dev commands start a working system. The page reaches the API and the API verifies database connectivity.
- [x] Every pull request runs lint and tests without production secrets. The [deliberate assertion failure](https://github.com/mrlonenerd/daily_cut_tracker/actions/runs/49279092891) was reverted on the PR branch, and [CI returned to green](https://github.com/mrlonenerd/daily_cut_tracker/actions/runs/49279859852).
- [x] The branch is pushed and [PR #1](https://github.com/mrlonenerd/daily_cut_tracker/pull/1) is open with green CI.

## Phase 2 — Data, food table and API

**Status:** Not started

**Depends on:** Phase 1

**Goal.** Persist a complete day and calculate totals consistently across all entry methods.

**In scope.** Put `user_id` on every application table from the first migration, including foods and aliases. Scope reads, writes and relationships by user. Use one hardcoded user on the server until Phase 7. Support daily targets, editable meal plans, meal entries, fasted weight, raw and corrected steps, and a trained checkbox. Preserve logged meals when defaults change.

Start with a small verified food table covering everyday foods and Tamil dishes such as idli, dosa, parotta, biryani and mixture. Record nutrition sources, Tamil names, transliterations, short aliases, gram portions and relevant preparation variants. Distinguish bone-in pack weight from edible weight.

**Out of scope.** Login, screens, text parsing, trends and an exhaustive food database.

**Done when**

- [ ] Create, read, edit and delete entries through the API. Totals match hand calculations, survive a restart and stay on the correct side of local midnight.
- [ ] Editing yesterday leaves today unchanged. Editing a plan preserves past logs. Applying the 0.97 factor once to 7,220 raw steps gives about 7,000 corrected steps.
- [ ] Schema checks cover `user_id` on every app table. A second fictional user's records cannot be read, linked or changed through the first user's requests.
- [ ] Every starter food has a source and verified portions. Missing portion weights require clarification.

## Phase 3 — Mobile daily log

**Status:** Not started

**Depends on:** Phase 2

**Goal.** Make a full day usable on a phone before text entry is ready.

**In scope.** Today screen, date navigation, plan checkboxes, manual food entry, edits and deletion. Show consumed and remaining kcal and protein, editable plan defaults, over-target warnings, morning weight, raw and corrected steps, and workout completion.

**Out of scope.** Text input, food suggestions and trend charts.

**Done when**

- [ ] Log a full fictional day on a phone, correct yesterday's dinner and reload. The right entries and totals persist for each day.
- [ ] A 2,030 kcal plan against a 1,900 kcal target warns of a 130 kcal excess. Neither value changes automatically. Editing defaults leaves logged meals intact.
- [ ] Totals update immediately after each change. The screen shows progress toward 177 g protein and 7,000 corrected steps.

## Phase 4a — Parse new meals

**Status:** Not started

**Depends on:** Phase 2 for the parser, Phase 3 for screen integration

**Goal.** Turn casual meal messages into verified food entries without asking the model to calculate nutrition.

**In scope.** Call the OpenAI API from `apps/api` using `OPENAI_API_KEY`. Require a fixed JSON schema for items with food, quantity and unit, plus meal, date reference and correction intent. Represent missing details explicitly. Validate the response on the server. Exclude kcal and protein from the schema. Resolve names, portions and all nutrition through the user's food table. Ask before saving ambiguous foods or quantities. Flag corrections and date references for Phase 4b.

Start the evaluation runner with new-meal cases. Use mocked API responses and fictional fixtures in PR tests. Keep the live evaluation separate.

**Out of scope.** Applying corrections, resolving relative dates, open-ended chat, recipe analysis and guessing portions.

**Done when**

- [ ] “700g rice, fried egg, 50g chicken” identifies three items and asks for any missing details. “2 idli, 1 dosa” uses verified portions. Tamil names and short aliases resolve correctly.
- [ ] The same confirmed foods produce the same totals through manual and text entry. Only the food table supplies nutrition.
- [ ] Unknown foods, malformed output, API failures and correction requests cannot create unintended entries. Manual logging still works.
- [ ] Parse returns a plain draft. Confirm revalidates it on the server. Clear entries save automatically, unclear entries wait for clarification, repeated requests with the same ID save once, and Undo reverses only the last change.
- [ ] The evaluation runner compares structured results with expected results and reports failures by case ID.

## Phase 4b — Corrections, dates and parser evaluation

**Status:** Not started

**Depends on:** Phase 4a and the user's 30 labelled messages for final evaluation

**Goal.** Correct the intended entry without double-counting or changing the wrong day.

**In scope.** Default corrections to the last logged meal. Explicit meal and date references take priority. Resolve dates in Asia/Kolkata. Handle additions, replacements and bone-in versus boneless corrections. Ask when the target or edible portion is unclear.

**Out of scope.** Guessing between multiple matches, unrestricted chat and silently modifying unrelated entries.

**Done when**

- [ ] “Forgot an egg” adds one egg to the last meal. “That was boneless” updates the relevant chicken entry once. “Lunch” overrides the default meal and “yesterday dinner 2 parotta” targets yesterday's dinner.
- [ ] Tests cover midnight, ambiguous references, missing meals and recalculation of only the affected day.
- [ ] Run the live parser against all 30 user-written messages with expected results, covering both 4a and 4b. Supply fixed dates and prior meal context where needed. A message passes only when all expected items, quantities, meal, date and correction or clarification behaviour match. Count each message once.
- [ ] **At least 85% pass, which requires 26 of 30.** Report the score and failing case IDs. Commit the 30 cases and expected results in the user's writing style with fictional context, no weights or personal numbers. Choose the model after evaluation and record the baseline pass count for this set.

## Phase 5 — Protein gap and daily targets

**Status:** Not started

**Depends on:** Phases 2 and 3

**Goal.** Show a likely shortfall while there is still time to adjust dinner.

**In scope.** Show actual remaining kcal and protein separately from a projection including unchecked planned meals. Highlight projected shortfalls. Offer verified portions from the food table that fit the remaining kcal budget.

**Out of scope.** Coaching, automatic meal changes, diet prescriptions and push notifications.

**Done when**

- [ ] At 130 g eaten against 177 g, the screen shows 47 g remaining and whether the remaining plan closes that gap. Checking off a meal never counts it twice.
- [ ] Suggested portions match table values and fit the budget. If nothing fits, the screen says so.

## Phase 6 — Trends and maintenance

**Status:** Not started

**Depends on:** Phase 2

**Goal.** Explain progress using intake and weight trends, with enough context to judge the estimate.

**In scope.** Weight history, seven-day averages, weekly kcal and protein, corrected steps, training frequency, protein consistency and weigh-in adherence. Estimate maintenance from recorded intake and seven-day weight averages over at least 14 days. Show supporting data, confidence and week-to-week stability separately.

**Out of scope.** Automatic target changes, body-fat predictions and goal-date forecasts.

**Done when**

- [ ] Fictional histories match hand-calculated averages. Missing days are never treated as zero. Show days within 15 g of the protein target against a goal of five per week, and weigh-ins against six per week.
- [ ] Insufficient data produces an explanation. With enough data, the estimate shows its basis and confidence. Test synthetic histories at the cutoffs. Require 14 days for an estimate. High requires at least 28 days, 85% intake coverage and 5 weigh-ins per week. Otherwise medium requires at least 14 days and 70% coverage. Other calculable estimates are low.
- [ ] Mark stable only after two consecutive weekly changes of less than 100 kcal/day in absolute value. A change of exactly 100 resets the streak. Aim for stability after three weeks, but wait for three valid weekly estimates before claiming it.

## Phase 7 — Private account, demo and deployment

**Status:** Not started

**Depends on:** Phases 1–6, including both parts of Phase 4

**Goal.** Use the deployed tracker privately on a phone and demonstrate it safely.

**In scope.** Replace the hardcoded user with authenticated identity. Provide a separate demo account with fictional history. Deploy web, API and PostgreSQL with migrations, protected secrets, basic backups and mobile end-to-end tests.

**Out of scope.** Public registration, sharing, coach accounts, native apps and advanced deployment automation.

**Done when**

- [ ] On a Pixel 8, log a representative fictional day including corrections in under two minutes total. The demo shows meals, corrections, protein gaps and trends.
- [ ] Verify the Better Auth adapter schema and include a verification table only if required. Private and demo data stay isolated, including direct API requests. No secrets or real health records are committed or exposed in the demo.
- [ ] Records survive redeployment. Verify migrations, backup recovery and the full mobile workflow.

## Phase 8 — Automated review and nightly evaluation

**Status:** Not started

**Depends on:** Phase 1 for PR review and Phase 4b for nightly evaluation

**Goal.** Catch code issues on pull requests and detect parser regressions between releases.

**In scope.** Run Codex review on pull requests using the Codex GitHub Action alongside the existing lint and test checks. Schedule the live 30-message evaluation nightly using protected credentials and the committed evaluation set. Open a GitHub issue if accuracy is below 85% or at least 2 fewer cases pass than the recorded baseline for the same set.

**Out of scope.** Automatic fixes, automatic merges and publishing private messages.

**Done when**

- [ ] A test PR receives a Codex review and independent lint and test results.
- [ ] A scheduled run evaluates all 30 cases. A controlled drop opens a regression issue with scores, run link and failing IDs only. Test both triggers independently. With 28 baseline passes, 26 triggers an issue and 27 does not. With 26 baseline passes, 25 triggers the accuracy floor.
- [ ] Infrastructure failures are distinguishable from a measured accuracy drop. Logs, artifacts and issues expose no credentials, private prompts or real meal data.

## Parallel work

- Finish Phase 1 before Phase 2. Once the API is ready, Phase 3, the parser work in 4a and Phase 6 can proceed together.
- Phase 5 can run alongside parser work once Phase 3 is ready. Phase 4b follows 4a. The user can prepare the 30 labelled messages during earlier phases.
- Deployment preparation can start early. Release only after Phases 1–6 pass. Phase 8 review setup can start after Phase 1, and nightly evaluation can run alongside deployment once 4b passes.
