# Brief: final-review fix wave (h7 Seed bench board plan)

Read .superpowers/sdd/2026-12-07-h7-seed-bench-board/final-review.md in full first. It is the authority for each item
below; the controller's rulings on scope are here.

## Fix

1. **I-1 (engine patches' reach).** Documentation only; no engine or tool behaviour change.
   - A comment in the krt pin file (find `krt.pin` / make/krt.mk) naming every board the ten patches reach (find them:
     every board whose Makefile includes make/pcb.mk / runs through the engine), including h7-seed-prototype and
     pt2399-core.
   - Correct decisions.md:576 (the "exactly as before" sentence) to what is true, citing that every board passes
     `--fab-overrides`.
   - A new decisions.md entry "CR-BENCH-ENGINE-REACH" recording this as a departure from the plan's Global Constraint
     that only tools/pcb is shared, with the boards reached, that the box effect is unmeasured (R33a, both comparison
     runs died; see the ledger), and that the owner is told when the branch is offered.
2. **Deferred fix-now items:** stale lower bound prose in decisions.md 432-437 and 488; the "150 to 140" comment in the
   drc-rules test; the "provisional" header and test title in tests/circuits/h7-seed-bench-geometry.test.ts;
   `repair/tools/pwr-flag-homes.ts:7` comment. Make each say what is true now, reading the current value from code.
3. **m-1:** zone-fit.ts:116, :202, :247 refuse by name as `bodyGrown` does, with a test for each refusal. Confirm
   firstFitDepth on the committed criteria is still 161.2 (proposed-compact/measure-first-fit.ts) and the zone-fit tests
   pass.
4. **m-3:** in docs/h7-seed-bench/bring-up.md, name the git commit of docs/h7-seed-prototype/bring-up.md that the bench
   notes rely on (the current HEAD's blob for that file), so a later edit to the box notes is visible as a divergence.
   If bring-up.md's text is generated, change the generator. Do not edit the box notes.
5. **m-4:** record only: a sentence in decisions.md that the inherited "unplug the panel USB cable" wording on the bench
   pages and in bring-up.md assumes a panel the bench has not got, and that changing page text needs a new page verdict
   from the owner. Do not change page text or bring-up.md's USB rule region.
6. **m-5:** fix the citation in repair/tools/cross-page-drivers.ts:40 to the line `u_va` is on now (read it). If that
   file is part of a page's replay with a recorded sha256, confirm the replay still reaches the page's sha256.
7. **m-6:** correct proposed-compact/measure-first-fit.ts:14's stale comment. Leave render-intent.ts as is.
8. **m-7:** one line in bring-up.md section 8: J19's and the TO-92s' 0.15 mm component rings are below PCBWay's published
   0.254 mm (G339; docs/standards/pcbway-fab-rules.md), so expect it at the fab house's review. Do not regenerate the fab
   package.
9. **m-8:** in bring-up.md section 8, state the approved board's silkscreen DRC warning counts by type (measure them
   with kicad-cli DRC on the board LAYOUT-APPROVAL.md's kicad-pcb row names; say silk_overlap hits KiCad's per-type cap
   if it does), plainly, as counts with no judgement, and that a fab house clips silkscreen printed over pads.
10. **m-9:** fix the doc comment at tools/draught/draw-intent.ts:93-96.

## Leave (controller rulings, recorded): m-2, m-4's page text, m-10, and every item the review marked "can stay".

## Then

- Typecheck. Run the full suite with `bun test --timeout 60000` (nohup if needed). Known failures (16):
  h7-seed-prototype-board (2), -geometry (4), -intent (5), -tall-parts (2); anchors-check "anchors survive the run";
  run-layout R30 "seed input locks J1 and J2"; run-layout "declares every role". Explain any other.
- Verify LAYOUT-APPROVAL.md still verifies clean (tools/pcb/layout-approval.ts) and tests/pcb/fab-package-committed.test.ts
  passes.
- Refresh the execution record copy (docs/superpowers/plans/2026-12-07-h7-seed-bench-board-execution/) with the ledger,
  final-review.md and this brief and your report; no diffs or logs; grep it for credentials and the user's email.
- Commit in coherent pieces with explicit paths; push.

## Hard constraints

- Box version untouched: never edit circuits/h7-seed-prototype, drafted/h7-seed-prototype, boards/h7-seed-prototype,
  docs/h7-seed-prototype; before each commit run
  `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype docs/h7-seed-prototype`.
  NEVER touch or stage drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pro.
- Never edit criteria files (floorplan-intent.json, placement-rules.json, placement-policy.json, route-fab-floor.txt,
  h7-seed-bench.kicad_dru), approval records (APPROVAL.md, LAYOUT-APPROVAL*.md), proposed-compact's JSON/PNG/SVG/CHANGES.md,
  docs/known-gaps.md, fab/, size-search files, runs/, any .kicad_sch page, or the engine. No owner words invented.
- TypeScript: no any, no `as` casts (`as const` allowed), no @ts-ignore; relative .ts imports; files under 500 lines; no
  fallbacks.
- The .tools/krt git remote URL holds a credential: never run `git remote -v` there, never print it.
- No git hooks, never --no-verify. No Claude/AI attribution in commits. No memory files.
- Never put `#` inside Bash heredocs or multi-line quoted args; write files with the Write tool; commit via
  `git commit -F file`. No sed writes. Prefer a script file. No control-character escapes in tool params. The shell is
  zsh: use a bash script with an array for multi-path commits.
- Do not dispatch subagents. Never call anything "production-ready". Do not describe any drawing with the words better,
  best, good, clean, readable, legible. Plain words in bring-up.md (the owner is not an engineer).

## Report

Write it with the Write tool to
/Users/orion/work/audio-circuits-work/digital-pedal-platform/.superpowers/sdd/2026-12-07-h7-seed-bench-board/final-fix-report.md:
each item, what changed, the evidence. Return only: status, commits, a one-line test summary, concerns.
