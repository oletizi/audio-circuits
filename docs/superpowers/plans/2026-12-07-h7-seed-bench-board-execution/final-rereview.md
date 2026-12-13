Final-review fix wave: scoped re-review (h7 Seed bench board plan)
=================================================================

Scope: `final-fix-brief.md` items 1-10, against `review-52b47901..485cc684.diff` (execution-record copies skimmed). Read-only;
nothing committed. No subagents.

## Verdicts

1. **I-1, engine patches' reach: ADDRESSED.**
   - Makefiles that include `make/pcb.mk` (git ls-files, grep): the root `Makefile` (an aggregate, no `pcb-board.json`),
     `circuits/pt2399-core/Makefile`, `drafted/h7-seed-bench/h7-seed-bench/Makefile`,
     `drafted/h7-seed-prototype/h7-seed-prototype/Makefile`. The only `pcb-board.json` files in the tree are those three
     boards'. krt.pin's new header and CR-BENCH-ENGINE-REACH name exactly those three, plus "any board added later".
   - `grep -c '^patch ' krt.pin` = 10; the entry lists the same ten names.
   - `tools/pcb/run-layout.ts:202` appends `--fab-overrides config.fabFloor` on route passes; `board-config.ts:95`
     `REQUIRED_KEYS` includes `fabFloor`; all three boards' `route-fab-floor.txt` have `track_width = 0.25`.
   - The corrected CR-BENCH-ENGINE-STRAPS sentence (was decisions.md:576) is struck and replaced with what is true:
     the "no --fab-overrides routes as before" case holds of the engine but of no board here; every routing board
     gets 0.25 mm straps where it got 0.2. Consistent with the code above.
   - CR-BENCH-ENGINE-REACH records the departure as a departure, quotes the Global Constraint, says the box effect is
     unmeasured (R33a MEASURED-ABSENT, both runs stalled) and pt2399-core unmeasured, and that the owner is to be told
     when the branch is offered. See Minor N-1 on its wording.
2. **Deferred fix-now items: ADDRESSED.** decisions.md OUTLINE-SEARCH figures struck with 161.2 / 165 / 49; CRITERIA-FRACTIONS
   carries a SUPERSEDED note; the drc-rules comment states the 140 mm cause as history; geometry test header and title
   updated (assertions unchanged, test passes); `pwr-flag-homes.ts:7` now says the bench's root nets. 161.2 and 165 confirmed
   by re-running (below). The drc-rules comment's "no washer-rule finding on the unmoved committed board" was not
   independently re-measured here; the drc-rules test passes.
3. **m-1, zone-fit refusals: ADDRESSED.** `alongEdge`, `anchorOutside` (was the inner `outside`) and `resolvedZones` (was the
   blocks read in `zoneFindings`) refuse by name through `oneRing` / a missing `blocks` check; each has a test with a
   positive case. `bun drafted/h7-seed-bench/h7-seed-bench/proposed-compact/measure-first-fit.ts` prints first fit
   161.2 mm, binding controls_north (44.84 needed, 44.82 available), first step 165; the zone-fit test prints the same.
   The `bodyGrown` widening (ring of fewer than 3 points now refused) changes no committed result: first fit unchanged,
   zone-fit tests pass. zone-fit.ts is 326 lines.
4. **m-3: ADDRESSED.** `git log -1 -- docs/h7-seed-prototype/bring-up.md` is `f1ee5f6c`; the blob at HEAD, `62f46517` and
   `f1ee5f6c` is `c475e865` in all three; `git diff --quiet f1ee5f6c -- docs/h7-seed-prototype/bring-up.md` exits 0. The edit
   is in prose outside the generated regions; the bring-up test passes.
5. **m-4: ADDRESSED.** CR-BENCH-USB-PANEL-WORDING recorded; no page or usb-rule region change in the diff.
6. **m-5: ADDRESSED.** `circuits/h7-seed-bench/blocks/power.ts:78` is `part("u_va", "ic", { ..., "3": VA }, ...` - the citation
   now names it. Replay sha256 confirmation is the fixer's (not re-run here); the change is to a `source` string.
7. **m-6: ADDRESSED.** `git log -S JUNCTION_ROTATION` on zone-fit.ts shows the constant removed in `e121d403`; `6a2454b6` is an
   ancestor of `e121d403` and its stat does not include zone-fit.ts. The new comment says so.
8. **m-7: ADDRESSED.** bring-up.md section 8 names J19 and Q1/Q3/Q4/Q5; the approved board's TO-92_Inline footprints are exactly
   Q1, Q3, Q4, Q5; `docs/standards/pcbway-fab-rules.md` carries 0.254 mm. Fab package untouched.
9. **m-8: ADDRESSED, reproduced.** kicad-cli (10.0.5) `pcb drc --severity-all` on a scratch copy of
   `runs/17/final/h7-seed-bench.kicad_pcb` (sha256 3942d13a..., matching LAYOUT-APPROVAL.md:39) with the committed .kicad_pro,
   .kicad_dru and fp-lib-table: 0 errors, 0 unconnected; warnings silk_overlap 199, silk_over_copper 39,
   silk_edge_clearance 6, track_dangling 1. `KICAD_PER_TYPE_CAP = 199` (tools/pcb/run-checks.ts:218). The table matches; it
   states the cap and gives counts with no judgement. Like the fixer, this run reports no lib_footprint_issues.
10. **m-9: ADDRESSED.** The doc comment now names both exports; `draw-draft.ts` loops over the libraries writing one
    sym-lib-table row each (lines 259-276).

## Tests

`bun test --timeout 60000` on zone-fit, geometry, drc-rules, fab-package-committed, bring-up: 43 pass, 0 fail.
Box version: `git diff --quiet 62f46517 485cc684 -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype docs/h7-seed-prototype` exits 0.

## New breakage in the fix diff

No Critical. No Important.

- **N-1 (Minor): new prose gives the owner a gender.** `docs/h7-seed-bench/decisions.md`, CR-BENCH-ENGINE-REACH: "he has not been
  asked about a shared engine change. He is to be told in the message that offers the branch, and his answer, if he gives
  one, goes in docs/known-gaps.md in his words." New text, so against this session's they/them convention. The fixer's report
  (copied into the execution record) also says "that he is to be told"; that is a record copy and lower stakes.
- Note, not a defect: the root `Makefile` also includes `make/pcb.mk`; krt.pin's "every board whose Makefile includes
  make/pcb.mk" is still right, since the root has no `pcb-board.json` and is not a board.
