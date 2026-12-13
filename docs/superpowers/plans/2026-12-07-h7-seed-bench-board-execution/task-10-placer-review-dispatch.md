Review: placer patches and routing order (h7 Seed bench board plan, Task 10, controller rulings R33, R33a) - you are the
independent task reviewer.

Inputs (read all):
- Requirements: .superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-placer-dispatch.md, and the diagnosis it rests on,
  task-10-405-report.md (and task-10-upstream-report.md for why there is no re-pin).
- Implementer report: .superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-placer-report.md
- Review package (commits, stat, full diff 64edc9cb..81afbd4a):
  .superpowers/sdd/2026-12-07-h7-seed-bench-board/review-64edc9cb..81afbd4a.diff
- The patched engine under .tools/krt (read the patched seeder, place_seed.py, quench.py, the new decap_seat.py, and the
  grader the decap patch claims to match: floorplan.py, groups.py, chip_boundary.py).
- Proof runs: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/placer-fix/run-step1
  and run-final, against drafted/h7-seed-bench/h7-seed-bench/size-search/405x108/runs/1.

Give two verdicts: SPEC COMPLIANCE and TASK QUALITY. Classify findings Critical / Important / Minor, each with file:line
and a concrete failure scenario.

Hold it to:
- Decaps: every bound decap is seated within decaps.max_distance_mm of the IC the GRADER measures it against (check the
  match to the grader is real - same functions, same inputs - not a re-implementation that can drift); same-rail pairs
  both seated; no bound cap sent to the board-centre stage; decaps seated before the zone pack; a cap that cannot be
  seated is reported loudly by name. Weigh the implementer's concern 5 (on a shared rail a cap is held to the chip the
  grade picks, which may not be the chip the schematic pairs it with): is that a defect of the patch, of the approved
  criterion, or neither? Say which, with evidence from floorplan-intent.json's decap rule text.
- Edge junctions: along-edge position from the declared zone; the 0.5 mm edge seat (R31) unchanged.
- Exclusive zones: a backport of upstream #797 (11baa9f8c) as narrow as it can be; no tolerance inside another block's
  exclusive zone; tolerance in a part's own zone unchanged.
- Search window: whole-zone search at full clearance before reduced clearance; reduced clearance still reported.
- Routing order: the fine-pitch set derived from the board (pad pitch below the floor's via_diameter), refusing by name
  if the floor has no via_diameter; only flags the approved policy allows are passed (check placement-policy.json
  route.allowed / required yourself). Is the two-pass routing a fallback in disguise (a second pass silently papering
  over the first), or a stated order?
- Each patch: committed under tools/krt/patches/, a krt.pin `patch` line with a comment, applied by tools/krt/acquire.ts,
  in the stamp identity, refusing loudly if it no longer applies. Review the acquire.ts change (a file a patch creates
  was left behind by git reset --hard): is the cleanup safe - can it delete anything that is not a patch-created file?
- Tests: each new test fails on the unpatched engine and passes on the patched one - could each actually fail? Are any
  text matches standing in for behaviour?
- R33a, the box: the record says per patch what changes for the box. A box comparison (place_seed + grade, unpatched vs
  patched) may still be running under scratchpad/placer-fix/box-base and box-new; if their grade.json files exist,
  compare them by rule and report any criterion the box met before and fails after. If they do not exist yet, say so.
- No approved criteria file edited (floorplan-intent.json, placement-rules.json, placement-policy.json,
  route-fab-floor.txt, h7-seed-bench.kicad_dru, APPROVAL.md under drafted/h7-seed-bench/h7-seed-bench/); box files
  unchanged (`git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype docs/h7-seed-prototype`).
- No fallbacks or defaults: refusals name what is missing, where to fix it, and why it is not defaulted. TypeScript: no
  any, no `as` casts (as const allowed), no @ts-ignore, relative .ts imports, files under 500 lines.

You may read any file and run read-only commands; you may run the new tests in tests/krt and tests/pcb/route-order.test.ts
only after reading them to confirm they do not modify .tools/krt (run python with -B). Do not run make krt, any layout,
placer or router, or the size search. Do not stop or touch pids 14952 and 16717 (the box comparison). Do not edit,
commit or push anything. Do not spawn subagents. No `#` inside Bash heredocs or multi-line quoted arguments; no sed
writes; no memory files. The .tools/krt git remote URL contains a credential: never print it (no `git remote -v`).

Write your full review with the Write tool to
.superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-placer-review.md and return only the two verdicts and the count of
findings by severity.
