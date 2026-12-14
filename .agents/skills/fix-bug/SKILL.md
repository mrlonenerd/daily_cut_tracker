---
name: fix-bug
description: Use when fixing a bug in the cut tracker project.
---

1. Write a regression test that reproduces the bug.
2. Run it and show the user the failing output.
3. If the bug cannot be reproduced, stop and tell the user.
4. Explain the root cause in 2-3 lines before fixing it.
5. Make the smallest change needed to fix the bug.
6. Run the test again and show the passing output.
7. Run the full test suite to check for regressions.

No unrelated changes or extra refactoring.
If anything is unclear, ask the user. Never guess.
