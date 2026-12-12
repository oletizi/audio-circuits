Review: engine edge-margin patch (h7 Seed bench board plan, Task 10, controller ruling R31) - you are the independent task reviewer.

Inputs (read all three):
- Requirements: .superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-edge-patch-dispatch.md (and the diagnosis it cites,
  task-10-edge-report.md)
- Implementer report: .superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-edge-patch-report.md
- Review package (commits, stat, full diff 4ea66863..4dc1b852): .superpowers/sdd/2026-12-07-h7-seed-bench-board/review-4ea66863..4dc1b852.diff
The engine source is under .tools/krt (patched build); read it to check the patch and the sites the report lists.

Give two verdicts: SPEC COMPLIANCE and TASK QUALITY. Classify findings Critical / Important / Minor, each with file:line and a
concrete failure scenario.

Binding requirements to hold it to:
- The engine uses board_edge_clearance, never the part-to-part clearance, wherever it keeps a part's courtyard off the board
  edge on the placer path this repository runs (place_seed.py, place_optimize.py and what they call); part-to-part clearance
  behaviour unchanged. Check the report's list of sites for completeness yourself; weigh its two left-alone sites
  (fanout_clearance.py:276, grade_pad_legality's pad-copper count) on their merits.
- The patch is committed, named in krt.pin, applied by tools/krt/acquire.ts like the first patch, recorded in the stamp
  identity, refusing loudly if it no longer applies.
- The box version's behaviour is unchanged (its --clearance 0.25, edge clearance 0.5); no box file edited
  (`git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype docs/h7-seed-prototype`).
- No approved criteria file edited (floorplan-intent.json, placement-rules.json, placement-policy.json, route-fab-floor.txt,
  h7-seed-bench.kicad_dru, APPROVAL.md under drafted/h7-seed-bench/h7-seed-bench/).
- The changed test tests/pcb/settled-geometry.test.ts: is the change a faithful follow of the engine change, or did it weaken a
  check that still matters?
- The new test fails on the unpatched engine and passes on the patched one (the report claims this; check the test could fail).
- Concern 1 of the report (the seat landing exactly at 0.5 mm, the bottom of the band, with rounding): assess the risk.
- No fallbacks or defaults: refusals name what is missing, where to fix it, and why it is not defaulted. TypeScript: no any,
  no `as` casts (as const allowed), no @ts-ignore, relative .ts imports, files under 500 lines.

You may read any file and run read-only commands and tests. Do not edit, commit or push anything. Do not stop or touch the
running proof process (pid 72886) or its scratch directory. Do not spawn subagents. No `#` inside Bash heredocs or multi-line
quoted arguments; no sed writes; no memory files. The .tools/krt git remote URL contains a credential: never print it (no
`git remote -v` there).

Write your full review with the Write tool to .superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-edge-patch-review.md and
return only the two verdicts and the count of findings by severity.
