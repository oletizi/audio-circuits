Task 11 report: fab package for the approved layout

Status: DONE_WITH_CONCERNS

Commit: bd677b39 "h7 Seed bench board: fab package for the approved layout", pushed to feature/digital-pedal-platform.
The box guard (`git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype docs/h7-seed-prototype`) passed before and after the commit. The prototype .kicad_pro was not staged.

Files
- tools/pcb/fab-export.ts (239 lines): `exportFab(config): Promise<FabPackage>`, `approvedBoard`, `fabLayers`, `boardSize`, `priceBreakLine`.
- tools/pcb/fab-export-cli.ts: `bun tools/pcb/fab-export-cli.ts <board-dir>`. Exit 0 when the package is written, exit 2 on any refusal.
- make/pcb.mk: new target `pcb-fab`, added to .PHONY.
- tests/pcb/fab-export.test.ts: the six tests the brief names.
- tests/pcb/fab-export-fixture.ts: test fixture (see below).
- drafted/h7-seed-bench/h7-seed-bench/fab/h7-seed-bench-fab.zip and fab/MANIFEST.txt, produced by `make -C drafted/h7-seed-bench/h7-seed-bench pcb-fab`.

What exportFab does, in order
1. Reads LAYOUT-APPROVAL.md and takes the board from its `kicad-pcb` row, resolved against the board directory. This follows the controller's ruling. On this board that is runs/17/final/h7-seed-bench.kicad_pcb, not the seed board. It refuses if the record is missing, has no kicad-pcb row, or names a file that does not exist.
2. Runs `verifyLayoutApproval`. If any role differs, it refuses and names the roles. Nothing has been written at this point, not even the scratch stage.
3. Stages the approved board in an OS temp directory (prefix `fab-export-stage-`) with `stageBoard`. Then it runs `layoutChecks` on the staged board. Any check that is not `pass` refuses the package; a `refused` check counts the same as a `fail`. An empty check list also refuses.
4. Exports with kicad-cli:
   - Gerbers, one `pcb export gerbers` call per layer: every `*.Cu` layer in the board's layer table, F/B.Mask, F/B.SilkS and Edge.Cuts. Each file is identified by what its own call added. The `.gbrjob` job file is removed.
   - Drill: `pcb export drill --format excellon --excellon-separate-th --excellon-units mm --drill-origin absolute`. Both -PTH.drl and -NPTH.drl are required, and any other file it writes refuses.
   - `pcb export ipcd356` to `<basename>.d356`.
   - Width and height from `pcb export stats --format json`, which is KiCad's own measurement.
5. Only then writes fab/<basename>-fab.zip and fab/MANIFEST.txt; a copy of the manifest is also inside the zip. The manifest lists:
   - the board path and its sha256;
   - the approval;
   - each check and its status;
   - the size, and the price-break line;
   - each file's sha256, name and what it is.

   Nothing else goes in: no paste layers, no position file, no BOM.

The h7 Seed bench package
- All eight bench-profile checks passed on the approved board: anchors-unmoved, kept-parts, heights, volumes, faces, orientations, policy, model-parity-drc.
- Size: 165 x 108 mm. Manifest line: `100 x 100 mm price break: exceeds by 65 x 8`.
- 11 entries in the zip: seven Gerbers, PTH and NPTH Excellon, h7-seed-bench.d356, and MANIFEST.txt. The NPTH file holds the four 3.2 mm holes.

Tests
- tests/pcb/fab-export.test.ts: 6 pass.
- Full `bun test --timeout 60000`: 5175 pass, 16 fail. The 16 are the baseline set:
  - h7-seed-prototype board / geometry / intent / tall-parts;
  - anchors-check "anchors survive the run";
  - run-layout R30;
  - run-layout "declares every role".
- `bun run typecheck` is clean.

The test fixture (tests/pcb/fab-export-fixture.ts)
- pt2399-core's board directory is staged with `stageRunBoard`, and pt2399-core's routed fixture is placed at runs/1/final/.
- I added these scratch-only stand-ins:
  - the h7 prototype's acceptance predicate, with the rule count set to 5, as policy-check.test.ts does;
  - a model module and a regenerated model-partition.json;
  - a geometry module: the 150 x 100 outline, with J1 as the one anchor at its routed pose;
  - a layout-data module (ptBoxSource with no volume).
- J1 was needed because `anchors-unmoved` refuses a board with no anchors; that was found by running it.
- The DRC-clean policy violation tightens the intent's decaps.max_distance_mm to 0.5 before the record is written, so the record binds that change. The refusal is "policy fail ... decap_distance 9", and model-parity-drc does not appear among the checks that did not pass.
- Each "nothing written" test checks three things after the refusal: the board directory's recursive file listing is unchanged, there is no fab/, and no stage directory was created.

Concerns and deviations
1. TDD order: I wrote the implementation before the tests, so the "run them and expect FAIL" step did not happen in the brief's order. The tests did fail against the first fixture, for real reasons (no anchors declared; the module cache below), before they passed.
2. Bun module cache (measured): in one process, importing a module, rewriting it and re-importing it returns the first value. So a layout-data, geometry or model module edited after `verifyLayoutApproval` has already imported it in the same process is not seen. The CLI is unaffected because it is a fresh process each time. The fixture writes the record in a child process for this reason. If anything ever calls `verifyLayoutApproval` twice in one long-lived process across an edit, it will miss the edit.
3. The package is not byte-reproducible. KiCad puts a creation date in every Gerber (`%TF.CreationDate`) and in the drill headers, so a re-export changes the sha256s. The zip entry times are fixed at 1980-01-01, so the container adds no variance of its own. The committed zip is the one from the `make pcb-fab` run, and its MANIFEST matches it.
4. "Every check of the board's profile" is implemented as `layoutChecks`, per the controller's note. The run-time checks that need the engine's run artifacts (engine-drc, fab-floor-not-relaxed, grade, drc-routed, schematic-parity and the rest) are not re-run. They live in runs/17/run.json, which the approval binds by its sha256.
5. The gerber export does not pass `--check-zones`, so the approved board's stored fills are plotted as they are and nothing is refilled.
6. A malformed LAYOUT-APPROVAL.md table refuses with readLayoutApproval's own message, without the "REFUSED, nothing written" prefix. It still refuses before anything is written.
7. The zip is 490,833 bytes and is committed as a binary.

Fix round 1

Commit: 6c3a9632 "h7 Seed bench board: fab package fix round 1 (review I-1, m-2, m-3)", pushed.

I-1: new tests/pcb/fab-package-committed.test.ts, three tests over the committed package and the real record.
- The manifest's board sha256 equals the record's kicad-pcb sha256.
- `verifyLayoutApproval` on the real LAYOUT-APPROVAL.md returns [].
- Every manifest sha256 equals its zip entry's bytes. The zip holds no entry the manifest does not list, and no listed file is absent. The zip's MANIFEST.txt equals the committed one.
- Each failure message names what differs and says to regenerate with `make -C drafted/h7-seed-bench/h7-seed-bench pcb-fab` and commit the new zip and manifest.
- I checked that the tests can fail, using a manifest backed up first and restored after (cmp confirmed the restore):
  - a changed board sha256 fails the first test and the zip/manifest test;
  - a changed F.Cu sha256 fails the zip test, naming the entry as "differing".

m-2: `approvedRun` in tools/pcb/fab-export.ts reads the run.json that the record's run.json row names.
- It runs after verification and before any stage is made.
- It refuses unless the top-level verdict is "pass". It also refuses when the row is missing or the file does not exist.
- The manifest now carries three separate lines:
  - `run: runs/17/run.json (the run.json row of LAYOUT-APPROVAL.md), verdict pass`;
  - `run checks (read from that run.json, not re-run): ...`, the 20 checks;
  - `profile checks (re-run on the approved board for this export): ...`, the eight.
- The fixture's stand-in run.json now carries verdict "pass" and one stand-in check.
- New test: "refuses an approved run whose verdict is not pass, creating nothing (review m-2)". It rewrites run.json to verdict "fail" before the record is written, so the record still verifies.

m-3: two new tests.
- "refuses a record with no kicad-pcb row, creating nothing".
- "refuses a kicad-pcb row whose file does not exist, creating nothing".

The manifest format changed, so I regenerated the package with `make -C drafted/h7-seed-bench/h7-seed-bench pcb-fab` and committed the new zip and MANIFEST.txt. The figures are unchanged: 165 x 108 mm, "exceeds by 65 x 8", and all eight profile checks pass.

Commands and output
- `bun run typecheck`: `$ tsc --noEmit`, clean.
- `bun test tests/pcb/fab-export.test.ts tests/pcb/fab-package-committed.test.ts --timeout 300000`: 12 pass, 0 fail, "Ran 12 tests across 2 files." This was run after the regeneration, before the commit.
- `bun test tests/pcb/fab-package-committed.test.ts` after `make pcb-fab`: 3 pass, 0 fail.
- Box guard `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype docs/h7-seed-prototype`: clean before and after the commit. The prototype .kicad_pro was not staged.
- tools/pcb/fab-export.ts is now 278 lines.

Concerns
- `approvedRun` lists run checks as `name status`, built with `String()` on whatever the run.json holds. A malformed check entry would print as "undefined undefined" instead of refusing. The verdict is what gates the export.
- The full suite was not re-run this round; only the two fab test files were.
- The minors the coordinator parked (m-1, m-4, m-5, m-6) are untouched.

Fix round 2

Commit: 8d183e8d "h7 Seed bench board: fab package fix round 2 (run.json checks refuse, not fall back)", pushed.

Change
- `approvedRun` in tools/pcb/fab-export.ts now refuses, before anything is written, in these cases:
  - `checks` is missing;
  - `checks` is not an array (the message names its type);
  - `checks` is empty;
  - an entry lacks a string `name` or `status` (the message names the entry's index and JSON value).
- Every message names the run.json path and carries the "REFUSED, nothing written" prefix.
- The "none listed" placeholder on the manifest line is removed.
- Refusing an EMPTY `checks` goes one step past the coordinator's list. I added it because a "pass" over no checks judged nothing, and without that refusal the manifest line would come out empty.

Tests
- New test in tests/pcb/fab-export.test.ts: "refuses an approved run whose checks are missing, not an array, empty or malformed, creating nothing (fix round 2)".
- It has four cases. In each, run.json is written before the record, so the record still verifies and only the checks refuse. Each case asserts the refusal message, an unchanged board-directory listing, no fab/, and no stage directory.

Commands and output
- `bun run typecheck`: `$ tsc --noEmit`, clean.
- `bun test tests/pcb/fab-export.test.ts tests/pcb/fab-package-committed.test.ts --timeout 300000`: 13 pass, 0 fail, "Ran 13 tests across 2 files." This includes the 3 committed-package tests, so the committed package still holds to its record.
- `approvedRun` on the real drafted/h7-seed-bench/h7-seed-bench record: verdict pass, 20 checks. They join to exactly the run-checks text in the committed MANIFEST.txt, so the package was not regenerated.
- Box guard: clean before and after the commit. The prototype .kicad_pro was not staged.
- tools/pcb/fab-export.ts is now 288 lines.

Concerns
- The full suite was not re-run this round; only the two fab test files were.
