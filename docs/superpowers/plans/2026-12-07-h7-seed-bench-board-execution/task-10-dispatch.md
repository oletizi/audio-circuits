Task 10 dispatch (h7 Seed bench board plan) - read this, then the brief.

WHERE THIS FITS: Tasks 1-9 are done. The bench board is populated, its geometry and layout data exist
(Task 8: circuits/h7-seed-bench/layout/board-geometry.ts exports CANDIDATE_INPUTS_FOR_SIZE = { bench: candidateInputs }),
and its criteria are owner-approved: drafted/h7-seed-bench/h7-seed-bench/APPROVAL.md binds FIVE files by sha256 -
floorplan-intent.json, placement-rules.json, placement-policy.json, route-fab-floor.txt and h7-seed-bench.kicad_dru
(pcb-board.json "customRules"; tools/pcb/approval-record.ts verifies all five). You are the Task 10 implementer.

READ FIRST - your requirements, with exact values to use verbatim:
  .superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-brief.md
Then the spec: docs/superpowers/specs/2026-12-05-h7-seed-bench-board-design.md (read its layout section).

YOUR SCOPE: Steps 1, 2 and 3 of the brief. NOT Step 4 (showing the owner) and not Step 5's verdict commit -
the controller does those. Hand back in two stages:
  Stage A: Step 1 implemented, tests green, committed and pushed; then Step 2's search LAUNCHED detached with nohup
  (it is resumable by identity). Return DONE for Stage A with the log path and pid. Do not wait for the search.
  Stage B (when resumed by the controller later): finish Step 2 (commit records, OUTLINE_SIZE, CR-BENCH-OUTLINE-SEARCH)
  and Step 3 (pcb-run at the found size, nohup), reporting every candidate's numbers.

CONTROLLER RESOLUTIONS OF THE BRIEF:
  R-a. The search's lower bound: the approved intent's first fit is 148.3 mm of depth (tests/circuits/h7-seed-bench-zone-fit.test.ts,
       firstFitDepth; controller ruling R18), so the first candidate is 150 x 108. Pass lowerBound = firstFitDepth(...).depth x 108
       computed by the tool from the committed intent, never a typed figure. The deferred review minor m6 (task-8-review.md:113)
       says outline-size.ts's outlineLowerBound duplicates outlineCandidates' rounding: keep one rounding, in outlineCandidates.
  R-b. Every staged candidate copies the .kicad_dru with the other criteria (it is customRules; verifyApproval needs its row),
       and KiCad DRC in the run must read the staged copy. Prove this in the integration test.
  R-c. Deferred minor n-8: zone-fit reads the width from OUTLINE_SIZE, not from the board outline. At a staged candidate
       the outline is the candidate's; any check that uses zone-fit at a candidate must use the candidate's width. Fix it or
       show it cannot matter, in your report.
  R-d. Carry these to Step 3's report (report, do not resolve): J19's silkscreen past the board edge (DRC warning
       silk_edge_clearance); the 0.05 mm top-face courtyard band inside G312's 3.5 mm washer radius; silkscreen under a
       washer (the .kicad_dru silk_clearance 1.9 rule - report its DRC count); 0.15 mm annular rings vs PCBWay 0.254 mm;
       the DRC parity test pinned at KiCad's 199 cap; no standoff height ruled to clear the 6.1 mm underside parts.
  R-e. The engine is not run in bun test (brief, "Why the engine is not in bun test").

BINDING CONSTRAINTS (all of them, verbatim intent):
- An agent never authors the criteria its own artifact is judged by. Never edit floorplan-intent.json, placement-rules.json,
  placement-policy.json, route-fab-floor.txt, h7-seed-bench.kicad_dru or APPROVAL.md. If one seems wrong, STOP and report.
- Copper is never edited by hand. A failing candidate is reported with its numbers.
- Never edit the box version: circuits/h7-seed-prototype, drafted/h7-seed-prototype, boards/h7-seed-prototype,
  docs/h7-seed-prototype. Check with `git diff --quiet 62f46517 HEAD -- <those four>` before every commit.
  NEVER touch drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pro (the owner's uncommitted edits).
  tools/pcb is shared: your run-layout.ts refactor must not change the box's behaviour.
- Never edit docs/known-gaps.md. Decisions go in docs/h7-seed-bench/decisions.md as CR-BENCH-* entries.
- Test baseline: the full suite has known box failures (about 16; some tests in tests/pcb/pour.test.ts and
  tests/pultec/scaffold-composition.test.ts fail only under load and pass alone). In tests/pcb today, 3 box tests fail at
  HEAD de322b6d: anchors-check "anchors survive the run", run-layout "controller ruling R30 ...", and "the input set > the h7
  Seed prototype's board declares every role". Add no new failures; classify every failure you see, by running it alone.
- TypeScript: no `any`, no `as` casts (`as const` allowed), no @ts-ignore; relative imports with the .ts extension;
  files under 500 lines; no fallbacks or defaults - throw with what is missing, where to fix it, and why it is not defaulted.
  `bun run typecheck` clean.
- Git: commit and push early, with explicit paths (`git commit -F <msgfile> -- <paths>`). No git hooks, never --no-verify.
  No AI attribution in commit messages (no Co-Authored-By, no Claude lines). Do not merge, do not open a PR.
- Shell: never put `#` inside a Bash heredoc or multi-line quoted argument; write the file with the Write tool and
  reference it. Never use sed for writing (read-only sed -n is fine). Prefer a script file over a long one-liner.
  Long runs: `nohup <cmd> > <log> 2>&1 &` as a quick foreground call. Never type a control-character escape into a tool
  parameter; build it in code.
- No memory files (~/.claude/projects/*/memory/). Do not dispatch subagents of any kind, including reviewers.
- Never call a drawing better, best, good, clean, readable or legible. You do not judge renders; list their paths.
- Never say "production-ready".

REPORT: Write your full report with the Write tool to
  .superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-report.md
(status, commits, RED and GREEN test evidence, files, how each resolution R-a..R-e was handled, the launched search's
command, log path and pid, and concerns). Return only: status, commits, a one-line test summary, concerns.
