Routing near the codec (h7 Seed bench board plan, Task 10) - read this first.

WHERE THIS FITS. The outline search (owner decision G340, docs/known-gaps.md) runs the largest candidate, 405 x 108 mm,
first. The placer is now fixed (R33 patches, CR-BENCH-ENGINE-* in docs/h7-seed-bench/decisions.md): at 405 x 108 seed 1
the placement grades with 0 errors and DRC has 0 errors. What still fails is routing alone: 11 unconnected items, all
round the codec U8 and its neighbours. Until a seed passes at 405, no smaller size can, so this is the blocker for the
whole search.

READ FIRST:
- docs/h7-seed-bench/decisions.md: CR-BENCH-ROUTE-ORDER, CR-BENCH-ENGINE-HANDS-OFF, CR-BENCH-ENGINE-BRIDGE-FLOOR and the
  run-fix3 record. The routing is two passes (tools/pcb/route-order.ts, run-layout.ts): fine-pitch parts' nets first,
  then everything else with the first pass's fully connected nets excluded by `!` patterns (ruling R33c); the engine
  never rips an excluded net (R33d).
- .superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-placer-report.md (Fix rounds 2-5) and
  task-10-405-report.md (the original diagnosis; options R1-R3).
- The baseline run: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/placer-fix/run-fix3/runs/1
  (run.json, logs/route-fine-pitch.log, logs/route.log, logs/kept-parts.txt, drc json). It was routed with
  --from-placement on run-fix1's placed board (scratchpad/placer-fix/run-fix1/runs/1); reuse that placed board so routing
  changes are compared on the same placement.

WHAT IS OPEN in run-fix3 (verify each yourself): /GND at three pads (U8.8, C44.2, C71.2, "STILL FLOATING"; U8.8 has a
HANDS-OFF line), /CODEC_OUT_L, Net-(U16A-+IN_A), Net-(U8-DOUT), Net-(U8-LRCK1), Net-(U8-MD/SDA/DEMP), /VOUTL+, /VOUTR+,
/VOUTR-.

THE WORK:
1. Diagnose each open item from the logs and the board: what blocks it (which nets' copper, which pass laid it, whether
   a hands-off exclusion walled it in, grid resolution against the codec's 0.65 mm pad pitch, via room). Measured, with
   log lines and coordinates; say what you measured and what you inferred.
2. Fix it with the least change that a stated reason supports, in this order of preference:
   a. tooling only (route order, which nets each pass takes, when the ground-plane taps happen relative to the
      hands-off exclusions) - no policy or engine change;
   b. routing-program options added to the bench placement-policy.json route.allowed, each with its reason. Owner
      decision G338 permits this (read it in docs/known-gaps.md): the bench policy may list routing-program options the
      plan needs, each with its reason; it removes or loosens no criterion. A finer grid step for the fine-pitch pass
      (option R2) is the expected candidate. Any option that changes clearance, track width, via size, the fab floor or
      relaxes a post-condition is NOT covered: STOP and report instead. Editing placement-policy.json changes its
      sha256: re-bind drafted/h7-seed-bench/h7-seed-bench/APPROVAL.md to the new hash in the same commit, and say in the
      commit and in decisions.md that the edit is under G338 and adds options only;
   c. an engine patch, only for a defect of the engine against its own contract (as R33d/R33e were), checked against
      the latest upstream tag first with `git show <tag>:<path>` (no checkout), committed under tools/krt/patches/ with a
      krt.pin line and comment, applied by tools/krt/acquire.ts, in the stamp identity, refusing loudly if it no longer
      applies, with a test in tests/krt that fails unpatched.
   No placement change: the placement is approved-criteria output, and the criteria are not yours.
3. Proof: routing-only runs (--from-placement on run-fix1's placed board) in fresh directories under
   /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/routing-fix/
   (nohup; at most one router process of yours at a time - two long box placer runs, pids 14952, 71237, 71242, share the
   machine; never touch them). After the routing is fixed for seed 1, run ONE full layout (placement included) of 405x108
   seed 2, staged as tools/pcb/size-search.ts stages a candidate, to show it is not one seed's luck. Report per run:
   unconnected items by net, DRC errors, kept-parts, the IMPROVEMENT GATE lost list, every check's status, and the
   verdict, against run-fix3.
4. Record each change in docs/h7-seed-bench/decisions.md (CR-BENCH-ROUTE-* entries): what, why, measured effect, what it
   changes for the box version (R33a reasoning: the box's own criteria; STOP if a box criterion it met would break), and
   the cost if wrong. The record states failures plainly - a failed check is named as failed.

DO NOT: edit floorplan-intent.json, placement-rules.json, route-fab-floor.txt, h7-seed-bench.kicad_dru, or any part of
placement-policy.json other than adding route.allowed entries under G338; edit docs/known-gaps.md; start the size search
or touch drafted/h7-seed-bench/h7-seed-bench/size-search* (read only); re-pin the engine; file upstream issues or PRs.
Never edit the box version (circuits/h7-seed-prototype, drafted/h7-seed-prototype, boards/h7-seed-prototype,
docs/h7-seed-prototype; check `git diff --quiet 62f46517 HEAD -- <those four>` before every commit) and NEVER touch
drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pro. The .tools/krt git remote URL contains a
credential: never print, log, commit or quote it (no `git remote -v`).

CONSTRAINTS: TypeScript with no any, no `as` casts (as const allowed), no @ts-ignore, relative .ts imports, files under
500 lines; Python patches keep the engine's style; run engine python with -B. No fallbacks or defaults: every refusal
names what is missing, where to fix it and why it is not defaulted; no typed numbers where the board or the floor
supplies one. Commit and push early with explicit paths (`git commit -F <msgfile> -- <paths>`); no git hooks, never
--no-verify; no AI attribution in commits (no Co-Authored-By, no Claude lines). No `#` inside Bash heredocs or multi-line
quoted arguments (write files with the Write tool); NO sed writes (use the Edit tool); prefer script files; long runs
`nohup <cmd> > <log> 2>&1 &`. Never type a control-character escape into a tool parameter. No memory files. Do not spawn
subagents. Never say "production-ready". Run `bun test tests/pcb tests/krt` (--timeout 60000 if the pour tests time out)
and classify any failure beyond the 3 known box failures (anchors-check "anchors survive the run", run-layout R30 "seed
input locks J1 and J2", input-set "declares every role") by running it alone; `bun run typecheck` clean. Re-record
build/krt/invocations.json if the engine identity changes.

REPORT: Write the full report with the Write tool to
.superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-routing-report.md and return only status, commits, a one-line
test summary, each proof run's figures and concerns. You may return with a proof run LAUNCHED (log path, pid) if it
outlasts you; say so plainly.
