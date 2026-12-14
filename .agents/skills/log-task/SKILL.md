---
name: log-task
description: Record task evidence after each task commit in the cut tracker project.
---

Skip evidence-only commits to prevent loops.

After the task commit, append one row to `evidence/LOG.md`.

| Date | Stage | What we did | Surface | Model | Reasoning effort | Why this effort | Commit hash |
|------|-------|-------------|---------|-------|------------------|-----------------|-------------|

- Create the file with this header if missing. Preserve all existing entries.
- Keep the summary short and specific. Use YYYY-MM-DD for dates.
- Stage must be exactly one of Setup, Understand, Plan, Design, Build, Test, Review, Deploy, or Automate.
- Surface must be CLI, IDE, or cloud.
- Give a short, task-based justification for the effort level.
- Get the original task commit hash from Git.
- Save the user's original prompt verbatim in `evidence/prompts/<date>-<commit-hash>.md`. Preserve wording, spelling, and formatting.
- If any value is unknown or uncertain, ask the user. Never guess.
- Commit only this task's log update and prompt under `evidence/` with the message `evidence: log #<entry-number>`. Use the new row's position among data rows as its number.
- Stop. Never run `$log-task` for an evidence commit.
