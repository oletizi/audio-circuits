Engine strap-width fix (h7 Seed bench board plan, Task 10, controller ruling R29) - read this first.

THE DEFECT. The pinned autorouter KiCadRoutingTools (krt.pin: tag v0.21.3, commit 749cfa83; built under .tools/krt by
tools/krt/acquire.ts via `make krt`) lays ground straps narrower than the board's fab track floor. route.py's in-run plane
finalize calls repair_planes without min_track_width (route.py around lines 4082 and 4167), so region joins use
routing_defaults.REPAIR_MIN_TRACK_WIDTH = 0.2 mm, and plane_region_connector tries the narrowest width first. route.py is
given `--fab-overrides <route-fab-floor.txt>` (track_width floor 0.25 mm on the bench) and honours it for signal routing but
not for these straps. On the bench board's seed-2 proof run this produced 174 /GND segments at 0.2 mm, failing KiCad DRC
track_width and the routed-survey check. Evidence: the "Fix round 4" section of
.superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-report.md (items 5b), and a scratch proof-run directory it names.

THE GOAL. The engine as this repository runs it must never lay copper below the board's fab track floor, straps included.
1. First check (git ls-remote / the upstream repository's tags and its route.py, read-only network access to the public
   repo is fine) whether a newer upstream release already passes the floor to repair_planes. If one does, re-pin krt.pin
   to it (dereferenced commit, per the file's own comment), rebuild with `make krt`, re-run `make krt-preflight`, and
   report what else changed between the two releases that could affect runs.
2. If none does, add a committed, reproducible patch: the patch file in the repository, applied by tools/krt/acquire.ts
   after checkout, recorded in the stamp so a build without it is detectable, refusing loudly if it no longer applies.
   Minimal change: route.py passes the fab track floor it already has to repair_planes' min_track_width. Test it.
3. Prove it: re-run the runner's post-placement steps on seed 2's placed board with `run-layout-cli --from-placement`
   (added in commit 8f29012b; see tools/pcb/run-layout-cli.ts and tests/pcb/run-layout-from-placement.test.ts) in a
   scratch directory, nohup if long, and report the narrowest /GND track, the track_width DRC count, and every check's
   status. Seed 2's placement is at drafted/h7-seed-bench/h7-seed-bench/size-search/150x108/runs/2/placement/.

DO NOT: file an upstream issue or PR, or push anything to the upstream repository (outward-facing; the owner has not been
asked). Edit the approved criteria (floorplan-intent.json, placement-rules.json, placement-policy.json, route-fab-floor.txt,
h7-seed-bench.kicad_dru, APPROVAL.md in drafted/h7-seed-bench/h7-seed-bench/). Touch footprints or net classes (another
agent is preparing an owner question about five footprints; leave them alone). Start the size search. Edit the box version
(circuits/h7-seed-prototype, drafted/h7-seed-prototype, boards/h7-seed-prototype, docs/h7-seed-prototype; check with
`git diff --quiet 62f46517 HEAD -- <those four>`), and NEVER touch
drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pro. Edit docs/known-gaps.md.

CONSTRAINTS: TypeScript with no any, no `as` casts (as const allowed), no @ts-ignore, relative .ts imports, files under 500
lines, no fallbacks or defaults (refusals name what is missing, where to fix it, why it is not defaulted). Commit and push
early with explicit paths (`git commit -F <msgfile> -- <paths>`); no git hooks, never --no-verify; no AI attribution in
commits. No `#` inside Bash heredocs or multi-line quoted arguments (write files with the Write tool); no sed writes; prefer
script files to long one-liners; long runs with `nohup <cmd> > <log> 2>&1 &`. Never type a control-character escape into a
tool parameter. No memory files. Do not spawn subagents. Never say "production-ready". The krt git remote URL on disk
contains a credential: never print, log, commit or quote it. Run `bun test tests/pcb tests/krt` (if tests/krt exists) and
classify any failure beyond the 3 known box failures (anchors-check "anchors survive the run", run-layout R30, input-set
"declares every role") by running it alone; `bun run typecheck` clean. Record the decision in
docs/h7-seed-bench/decisions.md as CR-BENCH-ENGINE-STRAPS.

REPORT: Write the full report with the Write tool to
.superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-engine-report.md and return only status, commits, a one-line test
summary and concerns.
