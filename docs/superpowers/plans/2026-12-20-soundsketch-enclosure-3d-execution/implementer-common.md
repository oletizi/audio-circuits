# How to work (every task)

Read, in order: your task brief (your requirements, with exact values to use verbatim); constraints.md in this directory (binding); the spec only where the brief points at it.

Before you begin: if anything in the brief is unclear, ask now (reply NEEDS_CONTEXT with the question).

Your job:
1. Implement exactly what the task specifies, TDD: write the failing test, run it and see it fail for the expected reason, implement, see it pass.
2. While iterating run the focused test; before committing run `bun test tests/cad` and `bun run typecheck` once.
3. Commit and push (constraints.md has the message rules).
4. Self-review your diff: completeness, YAGNI, existing patterns, tests that verify behaviour, pristine output. Fix what you find.
5. Report.

Work from /Users/orion/work/audio-circuits-work/guitar-ml.

What exists from earlier tasks:
- tools/cad/env.ts: `cadEnvDir()`, `requireCad(dir?)`, `runCadJson(script, args)` (runs tools/cad/py/<script> in .tools/cad, last stdout line parsed as JSON). The CAD environment is built (`make cad`). The first cadquery import in a fresh process can take ~45 s; give CAD-running tests a generous timeout (the Task 1 test uses 120 s).
- lib/kicad/install.ts: `defaultKicadCli()`.

You do not dispatch subagents: no helpers, never a reviewer. Review is the controller's job.

Follow the plan's file structure; one responsibility per file. A file heading past 500 lines, or past the plan's intent: report DONE_WITH_CONCERNS rather than splitting on your own.

When in over your head, stop: report BLOCKED or NEEDS_CONTEXT with specifics.

After review findings (if resumed): fix, re-run the covering tests, append a fix report (what changed, command, output) to your report file, reply with the same short status.

Report: write the full report to the report file named in your dispatch: what you implemented; tests and results; TDD evidence (RED command, failing output, why expected; GREEN command, passing output); files changed; self-review findings; concerns. Then reply with ONLY (under 15 lines): Status (DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT); commits (short SHA + subject); one-line test summary; concerns; report path. If BLOCKED or NEEDS_CONTEXT, put the specifics in the reply.
