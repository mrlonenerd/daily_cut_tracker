---
name: do-phase
description: Implement a requested project phase after user approval.
---

When invoked with a phase number:

1. Read `docs/PLANS.md` and `docs/DESIGN.md`.
2. Identify the requested phase and verify all dependencies are complete. Stop and report any blockers.
3. Present a short implementation and testing plan.
4. Wait for explicit user approval before making changes.
5. Create or switch to a dedicated phase branch.
6. Implement only the requested phase and write tests.
7. Run all tests and required checks.
8. Mark the phase done in `docs/PLANS.md` only if everything passes. Otherwise stop and report failures.
9. Commit the completed phase changes.
10. Run `$log-task` after the commit.

If anything is unclear, ask the user. Never guess.
