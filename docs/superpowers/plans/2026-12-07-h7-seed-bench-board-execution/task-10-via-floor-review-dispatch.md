Review: engine via-floor patch (h7 Seed bench board plan, Task 10, controller rulings R32, R32a, R32b) - you are the
independent task reviewer.

THE DEFECT. A layout run's routed-survey check failed: five /GND vias were laid at 0.45 mm diameter, 0.2 mm drill, below
the approved fab floor of 0.8 / 0.4 (drafted/h7-seed-bench/h7-seed-bench/route-fab-floor.txt, passed to the router by
--fab-overrides). Cause: the pinned engine's KiCad oracle (.tools/krt/py_router/kicad_oracle.py, unpatched lines ~1864-1865
and ~2137) ladders down to a hard-coded (0.45, 0.2) via when a link fails.
RULINGS. R32: the engine must never lay a via below the fab floor it was given; fix the engine, not the criteria, with a
committed patch like the two before it. R32a: the box version (drafted/h7-seed-prototype) has the same 0.8/0.4 floor and
its placement-policy.json says the floor file "pins the floor to one rung, which also disables escalation", so the change
may alter the box only where the box would otherwise break its own approved floor; no box file is edited. R32b: carry the
patch on the pinned v0.21.3; do not re-pin (upstream v0.23.0, #1170, removes both fallbacks; recorded so a re-pin drops
this patch).

Inputs:
- Implementer report: the R32, R32a and R32b sections at the end of
  .superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-edge-patch-report.md
- Review package (commits, stat, full diff 13515896..9f8e9177):
  .superpowers/sdd/2026-12-07-h7-seed-bench-board/review-13515896..9f8e9177.diff
- The patched engine source under .tools/krt (read it to check the patch in context and look for missed sites).

Give two verdicts: SPEC COMPLIANCE and TASK QUALITY. Classify findings Critical / Important / Minor, each with file:line
and a concrete failure scenario.

Hold it to:
- Every place on the router path this repository runs (route.py and what it calls, the oracle, route_planes.py,
  repair_planes.py) that can lay a via below the fab floor through a hard-coded value is guarded. Check the implementer's
  site list for completeness yourself, including values computed from constants. Track width and clearance sites: say
  whether any can go below the floor file's values.
- The floor is read from what --fab-overrides installed, not defaulted; the refusal when it cannot be resolved names what
  is missing. Consider what happens when fab_floor_for_param returns None (no override file): does the guard silently
  allow the 0.45 rung, and is that right for a run without --fab-overrides?
- Patch committed, named in krt.pin with its comment, applied by tools/krt/acquire.ts like the other two, in the stamp
  identity, refusing loudly if it no longer applies. build/krt/invocations.json re-recorded only in engineCommit.
- The new tests (tests/krt/via-floor-patch.test.ts, via-floor-probe.py): could they fail? Do they fail on the unpatched
  engine? The implementer says the oracle reconnect is not run end to end: is the structural check ("both fallbacks are
  guarded") a check that could catch a wrong guard, or only a text match?
- CR-BENCH-ENGINE-VIA-FLOOR in docs/h7-seed-bench/decisions.md states R32a's box reasoning and R32b's reason, and the
  cost if wrong.
- The implementer reports one `sed -i` use on tests/krt/edge-margin-patch.test.ts: confirm the diff of that file holds
  only the intended change.
- No approved criteria file edited (floorplan-intent.json, placement-rules.json, placement-policy.json,
  route-fab-floor.txt, h7-seed-bench.kicad_dru, APPROVAL.md under drafted/h7-seed-bench/h7-seed-bench/); box unchanged
  (`git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype docs/h7-seed-prototype`).
- No fallbacks or defaults; TypeScript: no any, no `as` casts (as const allowed), no @ts-ignore, relative .ts imports,
  files under 500 lines.

A size search is RUNNING on this engine (pid 2719, four layout runs). Do not stop or touch it, do not run make krt or
anything that rebuilds or modifies .tools/krt, and do not touch drafted/h7-seed-bench/h7-seed-bench/size-search*. You may
read any file, run read-only commands, and run tests/krt/via-floor-patch.test.ts and tests/krt/edge-margin-patch.test.ts
only if they do not modify .tools/krt (read them first; if one would, do not run it and say so). Do not edit, commit or
push anything. Do not spawn subagents. No `#` inside Bash heredocs or multi-line quoted arguments; no sed writes; no
memory files. The .tools/krt git remote URL contains a credential: never print it (no `git remote -v` there).

Write your full review with the Write tool to
.superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-via-floor-review.md and return only the two verdicts and the
count of findings by severity.
