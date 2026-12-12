Task 10: OUTLINE_SIZE 180 x 108, and the pcb-run at that size

Status: DONE_WITH_CONCERNS
Commit: 1749e2be (pushed to feature/digital-pedal-platform)

What changed

- circuits/h7-seed-bench/layout/outline-size.ts: OUTLINE_SIZE is now 180 x 108. The provisional source is replaced with the size search's result: the shortest candidate with a passing run on seeds 1-4, each size's verdicts, the record committed at 094c8be4, the 175-fails / 180-passes bracket, and the monotonicity caveat. The courtyard-area figure (8547.5 mm^2, bound 80) stays in the source because the geometry test re-measures it. The module comment's "Until that search sets OUTLINE_SIZE" now says the search has set it and that the test holds it to size-search.json. The file is 132 lines.
- tests/circuits/h7-seed-bench-geometry.test.ts has a new test that reads size-search.json through readSizeRecords. It checks:
  - every record is at 108 mm, on seeds 1-4, with none refused;
  - OUTLINE_SIZE equals the shortest passing record;
  - every record below that size fails and every record above it passes (monotone);
  - the next step down was recorded and fails;
  - the source quotes the bracket and each passing size's passing seeds.

  The prefix check on the source is updated, the "provisional" test names and comments are renamed, and the courtyard-bound test is kept (>= 80, source contains 8547.5).
- tests/circuits/h7-seed-bench-zone-fit.test.ts: this test asserted OUTLINE_SIZE == ceil(firstFit / 5) * 5, which only held while the size was provisional. It now asserts that OUTLINE_SIZE is at or above that step, a whole number of 5 mm steps from it, and that the intent's zones have no findings at OUTLINE_SIZE.width.
- tests/pcb/size-search.test.ts: `sizes[0].width == OUTLINE_SIZE.width` became `sizes` contains OUTLINE_SIZE. The check that the first candidate is ceil(firstFit / 5) * 5 is unchanged.
- tests/circuits/h7-seed-bench-usb.test.ts reads OUTLINE_SIZE against the committed board. It is unchanged and passes, because the board was rewritten at 180.
- drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_pcb was rewritten by `make pcb-geometry` and committed.
- docs/h7-seed-bench/decisions.md has a new entry, "CR-BENCH-OUTLINE-SEARCH, RESULT", with the figures, the identities' file, the monotonicity caveat and the resume consequence.

Figures verified against size-search.json (git diff against 094c8be4 shows no change to the record)

- 405: passes on seeds 1, 2, 3. Seed 4 fails (drc-routed, schematic-parity refused, engine-connected, model-parity-drc).
- 270: passes on seeds 1, 2, 4. Seed 3 fails on routing.
- 200: passes on seeds 1, 3. Seeds 2 and 4 fail on routing.
- 180: passes on seeds 1, 3, 4. Seed 2 fails (drc-routed, drc-unrouted, schematic-parity refused, engine-connected, model-parity-drc).
- 175: fails on every seed (placement-grade, grade, policy; seed 3 also fails on routing).
- 170: fails on every seed (placement-grade, grade, policy).
- 165: fails on every seed (placement-grade, grade, policy, routing).
- The candidate list is 140 to 405 in 5 mm steps, 54 candidates. The first fit is 137.30 mm, recomputed.

pcb-geometry check

- Edge.Cuts is one polygon, (0,0) (180,0) (180,108) (0,108), so 180 x 108.
- J1 is at (178.571, 46.351, 270, top), J2 at (130.311, 61.591, 90, top) and J19 at (173.9, 73.975, 90, top). All three are locked and match CANDIDATE_INPUTS_FOR_SIZE.bench(180, 108).geometry exactly. Checked with .superpowers/sdd/2026-12-07-h7-seed-bench-board/verify-180.ts (gitignored).

Tests

- `bun run typecheck`: clean.
- Affected tests (geometry, zone-fit, usb, drc-rules, size-search): 42 pass, 0 fail.
- Full suite `bun test --timeout 60000`: 5162 pass, 17 fail, 5179 tests in 469 files. 16 of the failures are the known baseline:
  - h7-seed-prototype-intent: 5
  - h7-seed-prototype-board: 2
  - h7-seed-prototype-geometry: 4
  - h7-seed-prototype-tall-parts: 2
  - anchors-check "anchors survive the run"
  - run-layout R30 "seed input locks J1 and J2"
  - input-set "declares every role"
- The one failure outside the baseline is tests/kicad/footprint-names.test.ts, "every footprint name swept out of the repository resolves in an installed KiCad library". It reports "h7_seed_bench:Junction_ (tests/circuits/h7-seed-bench-intent.test.ts)". The sweep picks up a startsWith prefix string at line 224 of that test file, which was last changed at 14a27cf1, and this change did not touch it. I did not confirm by running HEAD~1 in isolation (that would have meant stashing). Because the sweep result names only an untouched file, it is very likely pre-existing and missing from the baseline list.

pcb-run

- `nohup make -C drafted/h7-seed-bench/h7-seed-bench pcb-run SEEDS="1 2 3 4 5 6 7 8"`, run from the repo root.
- pid 69354 (make). The child is bun tools/pcb/run-layout-cli.ts, pid 69361.
- Log: /Users/orion/work/audio-circuits-work/digital-pedal-platform/.superpowers/sdd/2026-12-07-h7-seed-bench-board/pcb-run-180.log, which shows "RUN  seed 1".
- run-layout-cli.ts runs seeds one after another (a for-await loop) and has no jobs knob, so only one closing pass runs at a time.
- There was no runs/ directory before launch, so no stale run from an earlier size is skipped.

Concerns

1. footprint-names fails outside the baseline, as above. It looks pre-existing, and the fix belongs in the sweep or in that test's prefix string, not in this change.
2. Rewriting the committed board at 180 changes its sha256, which is part of every sizeIdentity. A relaunch of the size search would therefore discard all seven records and re-run them. The committed records stay the evidence. This is recorded in the decisions entry.
3. Lines 432-437 of decisions.md (CR-BENCH-OUTLINE-SEARCH) still say the bound in force is 148.3 mm / 150 mm with 52 candidates, and line 488 of CR-BENCH-CRITERIA-FRACTIONS still says "provisional OUTLINE_SIZE ... 150 x 108". Since G341/G343 the actual figures are 137.3 / 140 and 54 candidates. I left that prose alone and put the current figures in the new RESULT entry; it may want correcting.
4. tests/circuits/h7-seed-bench-drc-rules.test.ts has a comment about the parking rows "since the outline went from 150 to 140 deep". It is now stale, but the test passes at 180, so I did not edit it.
