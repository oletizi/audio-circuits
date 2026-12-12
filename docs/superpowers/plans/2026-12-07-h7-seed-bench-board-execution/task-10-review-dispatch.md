Task 10 Stage A review (h7 Seed bench board plan) - you are the independent task reviewer.

Inputs (read all three):
- Brief (requirements): .superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-brief.md
- Controller dispatch with resolutions R-a..R-e and the binding constraints: .superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-dispatch.md
- Implementer report: .superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-report.md
- Review package (commit list, stat, full diff de322b6d..7fc3a572): .superpowers/sdd/2026-12-07-h7-seed-bench-board/review-de322b6d..7fc3a572.diff

SCOPE: Step 1 of the brief only (the tooling and its tests), as committed in 7fc3a572. Steps 2-3 (the search, now running
detached; do not stop it, do not touch drafted/h7-seed-bench/h7-seed-bench/size-search* or size-search.log) are out of scope.

Give two verdicts: SPEC COMPLIANCE (does the commit do what the brief's Step 1 and Interfaces require, with R-a..R-e) and
TASK QUALITY. Classify findings Critical / Important / Minor, each with file:line and a concrete failure scenario.

The binding requirements to hold it to (from the brief and spec):
- A candidate is one coherent input bundle: every size-dependent input comes from one (W, H) through CANDIDATE_INPUTS_FOR_SIZE;
  criteria files and APPROVAL.md copied byte-identical; the approval record never edited.
- searchOutline resumes only a record whose identity equals the candidate's current candidateIdentity; a mismatching record is
  discarded, re-run and logged; a directory existing is never enough.
- outlineCandidates: height = panelSide, depth ascends in stepMm steps from ceil(lowerBound / panelSide) rounded up to the
  step, up to and including maxDepth (406.4 mm); refuses a lowerBound whose first depth exceeds maxDepth, naming both figures.
- preflightLayout is the runner's own pre-engine half (runLayout calls it first); no copy of it in tests.
- verifyLayoutApproval returns each role whose sha256 differs, kicad-pcb, run.json and renders included.
- The box version's behaviour through tools/pcb must be unchanged.
- No fallbacks or defaults: refusals name what is missing, where to fix it, and why it is not defaulted.
- TypeScript: no any, no `as` casts (as const allowed), no @ts-ignore, relative .ts imports, files under 500 lines.

The implementer's own concerns 1-4 and departures are in its report; weigh each on its merits.

You may read any file and run read-only commands and tests. Do not edit, commit or push anything. Do not spawn subagents.
No `#` inside Bash heredocs or multi-line quoted arguments; no sed writes. No memory files.

Write your full review with the Write tool to .superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-review.md and return
only the two verdicts and the count of findings by severity.
