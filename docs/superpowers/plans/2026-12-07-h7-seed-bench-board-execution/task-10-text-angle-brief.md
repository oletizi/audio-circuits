# Brief: let the runner set a silkscreen text angle, and let zone-fit read each junction's rotation (G345)

## Where this fits

h7 Seed bench board, plan docs/superpowers/plans/2026-12-07-h7-seed-bench-board.md, Task 10. The owner approved a
compact revision of the board's criteria (docs/known-gaps.md G345; drafted/h7-seed-bench/h7-seed-bench/APPROVAL.md,
last amendment). It is committed at drafted/h7-seed-bench/h7-seed-bench/proposed-compact/ and is NOT yet copied over the
approved files. Read proposed-compact/CHANGES.md and the review at
.superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-compact-review.md (its rotation-blocker section and M-5).

The proposal puts five west-edge junctions (J23 J24 J35 J25 J26) at rotation 0 with `silkscreen_text_angle` 270, in a
second entry of placement-rules.json `orientations.required`. Two things stop that running today:

1. The runner sets a footprint's rotation but not its text angle. tools/pcb/orientation.ts and
   tools/pcb/footprint-orientations.py: setOrientations refuses before seeding when the text angle that rotation produces
   is not the required one (tests/pcb/orientation.test.ts measured J27: at rotation 0 its text is drawn at 0).
2. circuits/h7-seed-bench/layout/zone-fit.ts line 41 fixes `JUNCTION_ROTATION = 270` for every junction, so the
   first-fit model cannot represent the five at rotation 0.

## Your job (TDD: failing test first for each)

1. Make the runner set each required part's silkscreen text (reference, and any other text the orientations check reads;
   find out which by reading the check) to the required `silkscreen_text_angle`, so that a part required at rotation R
   with text angle T leaves the orientations step with rotation R and text T. Read orientation.ts,
   footprint-orientations.py and the orientations check (find it from where run.json's "orientations" check entry is
   written) before deciding where it goes. The approved behaviour must not change: for every part already required at
   270/270, the board written must be byte-identical to what it is today (prove it with a test or a before/after sha256
   of a seeded board on the CURRENT approved criteria).
2. Make zone-fit.ts take each junction's rotation from the rules (placement-rules.json orientations.required) instead of
   the constant, and refuse loudly when a junction has no required rotation. Measure firstFitDepth on the approved
   criteria before and after: it must not move (the approved intent measured 137.3). Then measure it on the proposal
   (proposed-compact/floorplan-intent.json + placement-rules.json) and report the figure and binding condition (the
   drafter measured 161.2, binding controls_north's wire pad groups, with a scratch copy that modelled the rotation;
   say whether yours agrees).
3. Measure, on a board seeded from the proposal (use a scratch copy of the board directory with the proposal's two
   files over the approved ones; do not run the placer's search or the router), whether each of the five junctions'
   reference text at rotation 0 / text 270 overlaps its own pads or courtyard edge. Report the figures. This is a
   measurement, not a fix: if it overlaps, say so and stop there.
4. Run the full test suite with --timeout 60000. Known pre-existing failures (16): h7-seed-prototype-board (2),
   -geometry (4), -intent (5), -tall-parts (2); anchors-check "anchors survive the run"; run-layout R30 "seed input
   locks J1 and J2"; input-set "declares every role". Any other failure is yours to explain.
5. Commit with explicit paths, push.

## Hard constraints

- tools/pcb is shared with the box version (h7-seed-prototype). The box must not change: never edit
  circuits/h7-seed-prototype, drafted/h7-seed-prototype, boards/h7-seed-prototype, docs/h7-seed-prototype; before
  committing run `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype docs/h7-seed-prototype`.
  NEVER touch or stage drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pro (owner's uncommitted edits).
- Do NOT edit any criteria file: drafted/h7-seed-bench/h7-seed-bench/{floorplan-intent.json, placement-rules.json,
  placement-policy.json, route-fab-floor.txt, h7-seed-bench.kicad_dru, APPROVAL.md, LAYOUT-APPROVAL.md}, nothing in
  proposed-compact/, docs/known-gaps.md, size-search.json, size-search-records, runs/. Criteria are never the producing
  agent's.
- Do not change OUTLINE_SIZE. Do not run pcb-run, the size search or the router.
- kicad-cli is at /Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli (prepend that directory to PATH).
- TypeScript: no any, no `as` casts (`as const` allowed), no @ts-ignore; relative imports with .ts extension; files under
  500 lines; no fallbacks or defaults that hide missing data: throw with what is missing and why.
- The .tools/krt git remote URL holds a credential: never run `git remote -v` there, never print it.
- No git hooks, never --no-verify. No Claude/AI attribution in commit messages. No memory files.
- Never put `#` inside Bash heredocs or multi-line quoted args; write files with the Write tool; commit messages via
  `git commit -F file`. No sed writes. Prefer a script file over a long one-liner. Never type control-character escapes
  into tool params. The shell is zsh: a quoted variable holding several paths is ONE argument; use a bash script with an
  array for multi-path commits. Use nohup for anything that may exceed 10 minutes.
- Do not dispatch subagents. Never call anything "production-ready". Do not describe any drawing with the words better,
  best, good, clean, readable, legible.

## Report

Write the full report with the Write tool to
/Users/orion/work/audio-circuits-work/digital-pedal-platform/.superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-text-angle-report.md:
what you changed and where, the byte-identity proof for the approved criteria, firstFitDepth before/after on the
approved criteria and on the proposal with the binding condition, the text-overlap measurement, the test-suite result,
commits. Return only: status (DONE / DONE_WITH_CONCERNS / BLOCKED / NEEDS_CONTEXT), commit hashes, a one-line test
summary, concerns.
