Review: outline search order, largest first then bisect (h7 Seed bench board plan, Task 10, owner decision G340) - you
are the independent task reviewer.

Inputs (read all):
- Requirements: .superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-bisect-dispatch.md, and docs/known-gaps.md G340
  (the owner's decision, the last entry in that file).
- Implementer report: .superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-bisect-report.md
- Review package (commit list, stat, full diff 2f6c2d91..83e9f8c9):
  .superpowers/sdd/2026-12-07-h7-seed-bench-board/review-2f6c2d91..83e9f8c9.diff
Read the changed files whole where the diff is not enough (tools/pcb/size-search.ts, size-search-cli.ts, the new
outline-bisect.ts and size-search-bisect.ts, docs/h7-seed-bench/decisions.md CR-BENCH-OUTLINE-SEARCH and the notes after it).

Give two verdicts: SPEC COMPLIANCE and TASK QUALITY. Classify findings Critical / Important / Minor, each with file:line
and a concrete failure scenario.

Binding requirements to hold it to:
- Largest candidate first. If no seed passes there, the search stops with exit 3 and says plainly that what fails is not
  for want of room, printing each seed's failing checks.
- Otherwise bisection by candidate index: a pass moves the upper end down, a fail moves the lower end up; the answer is
  the smallest passing candidate, at the 5 mm step; at most 1 + ceil(log2 52) sizes for 52 candidates.
- A size where a seed refused (was never judged) is never taken as a pass or a fail: SEARCH STOPPED, exit 2, relaunch
  re-runs the refused seeds.
- Resume by identity unchanged: a relaunch replays recorded verdicts without re-running a judged seed and reaches the same
  next probe. Consider a relaunch after an engine or criteria change (identities differ), after a stop mid-size, and with
  records left from the old ascending search (150x108 and 155x108 exist in size-search.json).
- The "engine ran end to end at at least two sizes" rule is kept.
- No comment or record still states the old ascending order as the method in force (supersede means delete). Check the
  decision record's text against what the code actually computes, including the lower-bound figure and the
  "implementation note" after CR-BENCH-OUTLINE-SEARCH: run `bun tools/pcb/size-search-cli.ts` only if it cannot start a
  layout run - it can, so DO NOT run it; instead read the code path that computes the lower bound
  (the board geometry module's OUTLINE_SEARCH lowerBound, circuits/h7-seed-bench/layout/) and the earlier search log
  .superpowers/sdd/2026-12-07-h7-seed-bench-board/size-search-run3-prior.log (first lines show the bound the tool used).
- Tests: do the new tests exercise the real driver path, or only the pure function? Could they fail? Is the
  "never probes the same index twice" and the bound on probe count actually asserted over every threshold?
- No approved criteria file edited (floorplan-intent.json, placement-rules.json, placement-policy.json,
  route-fab-floor.txt, h7-seed-bench.kicad_dru, APPROVAL.md under drafted/h7-seed-bench/h7-seed-bench/); box version
  unchanged (`git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype docs/h7-seed-prototype`).
- No fallbacks or defaults: refusals name what is missing, where to fix it, and why it is not defaulted. TypeScript: no
  any, no `as` casts (as const allowed), no @ts-ignore, relative .ts imports, files under 500 lines.

The implementer reports 8 pour tests timing out. Context you may use: the machine is under heavy load from another
project's jobs (load average about 25 on 10 cores), which is not this change. You may run the new tests and
tests/pcb/size-search*.test.ts; do not run the whole suite.

You may read any file and run read-only commands. Do not edit, commit or push anything. Do not start the size search or
any layout run. Do not stop or touch pid 72886 or its child, or anything under the session scratchpad. Do not spawn
subagents. No `#` inside Bash heredocs or multi-line quoted arguments; no sed writes; no memory files. The .tools/krt git
remote URL contains a credential: never print it (no `git remote -v` there).

Write your full review with the Write tool to
.superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-bisect-review.md and return only the two verdicts and the count
of findings by severity.
