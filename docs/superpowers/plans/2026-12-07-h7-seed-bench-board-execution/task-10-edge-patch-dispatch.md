Engine edge-margin fix (h7 Seed bench board plan, Task 10, controller ruling R31) - read this first.

THE DEFECT (diagnosed in .superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-edge-report.md - read it; the
controller verified the line). The pinned placer's quench sets its usable board area by
`margin = max(clearance, board_edge_clearance)` (.tools/krt/py_placer/placement/quench.py:424). `--clearance` is the
part-to-part gap: on the bench it is 2.0 (G315, the owner's 2 mm finger spacing between parts, required by the approved
placement-policy.json). Using it as the part-to-board-edge margin seats every edge part (J22-J37) with its courtyard
exactly 2.0 mm in, while the approved floorplan-intent.json edge_connectors require 0.5..1.5 mm (overhang 0, max_setback
1.5, graded at the board's 0.5 edge clearance). The two acceptable ranges never meet, at any outline size, so the size
search was stopped (controller, pid 36342; nothing running now). The same margin also takes 1.5 mm a side from the room
the parts have.

RULING R31: G315's 2 mm is between parts, not between a part and the board edge; the board's own edge clearance
(min_copper_edge_clearance, 0.5 on the bench) governs the edge. Fix the engine, not the criteria. No approved file
changes.

THE GOAL. The engine as this repository runs it uses board_edge_clearance - never the part-to-part clearance - wherever it
keeps a part's courtyard off the board edge.
1. Check (read-only network access to the public upstream repo is fine; the report task-10-engine-report.md section 1
   shows how the last check was done) whether any newer upstream release already separates the two. If one does, say so
   and STOP before re-pinning: report back, because a re-pin moves every other engine behaviour too.
2. Otherwise add a second committed patch beside tools/krt/patches/route-finalize-strap-floor.patch, listed in krt.pin as
   a `patch` line with a comment saying why, applied by tools/krt/acquire.ts exactly as the first one is (it already
   supports several; the stamp identity then names both). Minimal change. FIND EVERY PLACE the engine's placer path
   (place_seed.py and what it calls, place_optimize.py, the edge-seat code in seeder.py the report cites around lines 808
   and 1019, edge_seat_ok, and any legality/usable-area gate) derives an edge margin from `clearance`; list each with
   file:line in your report, and say for each whether you changed it and why. Do not change how part-to-part clearance
   works.
3. The box version runs the same engine: show its behaviour is unchanged. Its placer gets --clearance 0.25 and its board
   edge clearance is 0.5, so max() and the patched value agree (0.5) - verify those figures from its files and say so;
   if any changed site would differ for the box, STOP and report.
4. Tests (tests/krt): the patch applies and the committed krt.pin names it; a test that fails on the unpatched engine
   and passes on the patched one, e.g. the engine's own edge-seat gate accepting a 0.5..1.5 mm courtyard setback at
   clearance 2.0 and edge clearance 0.5 (the diagnosis measured this both ways - reuse its method).
5. `make krt`, `make krt-preflight`; re-record build/krt/invocations.json if the identity changes it, as 3a9969e3 did.
6. Prove it: run the layout for ONE candidate, 160x108 seed 1, in a scratch directory (not under the size-search
   directory), with the committed runner (see how size-search.ts stages a candidate and invokes run-layout-cli; nohup;
   it takes a few hours of CPU - one process only). Report: every junction J22-J37's courtyard-to-edge distance measured
   with pcbnew, the edge_connector and legality finding counts, the unseated count, and every check's status - compared
   with 155x108 seed 1 in drafted/h7-seed-bench/h7-seed-bench/size-search/155x108/runs/1. You may return DONE with the proof
   run LAUNCHED (log path, pid) if it outlasts you; say so plainly.
7. Record the decision in docs/h7-seed-bench/decisions.md as CR-BENCH-ENGINE-EDGE-MARGIN.

DO NOT: edit the approved criteria (floorplan-intent.json, placement-rules.json, placement-policy.json,
route-fab-floor.txt, h7-seed-bench.kicad_dru, APPROVAL.md in drafted/h7-seed-bench/h7-seed-bench/); edit
docs/known-gaps.md; file an upstream issue or PR or push anything upstream; start the size search; touch
drafted/h7-seed-bench/h7-seed-bench/size-search* (leave the stopped search's files as they are). Never edit the box
version (circuits/h7-seed-prototype, drafted/h7-seed-prototype, boards/h7-seed-prototype, docs/h7-seed-prototype; check
with `git diff --quiet 62f46517 HEAD -- <those four>` before every commit) and NEVER touch
drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pro. The .tools/krt git remote URL contains a
credential: never print, log, commit or quote it (do not run `git remote -v` there).

CONSTRAINTS: TypeScript with no any, no `as` casts (as const allowed), no @ts-ignore, relative .ts imports, files under
500 lines, no fallbacks or defaults (refusals name what is missing, where to fix it, why it is not defaulted). Commit and
push early with explicit paths (`git commit -F <msgfile> -- <paths>`); no git hooks, never --no-verify; no AI attribution
in commits (no Co-Authored-By, no Claude lines). No `#` inside Bash heredocs or multi-line quoted arguments (write files
with the Write tool); no sed writes; prefer script files; long runs `nohup <cmd> > <log> 2>&1 &`. Never type a
control-character escape into a tool parameter. No memory files. Do not spawn subagents. Never say "production-ready".
Run `bun test tests/pcb tests/krt` and classify any failure beyond the 3 known box failures (anchors-check "anchors
survive the run", run-layout R30, input-set "declares every role") by running it alone; `bun run typecheck` clean.

REPORT: Write the full report with the Write tool to
.superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-edge-patch-report.md and return only status, commits, a one-line
test summary, the proof run's figures (or its log path and pid) and concerns.
