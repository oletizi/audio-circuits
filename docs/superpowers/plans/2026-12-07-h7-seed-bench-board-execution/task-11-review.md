Task 11 review: fab package for the approved layout (363f63de..bd677b39)

Reviewer: independent task reviewer. Read at HEAD: CLAUDE.md, CONSTITUTION.md, the brief, the implementer report, the review diff, drafted/h7-seed-bench/h7-seed-bench/LAYOUT-APPROVAL.md, tools/pcb/fab-export.ts, fab-export-cli.ts, layout-approval.ts, run-checks.ts, run-checks-layout.ts, run-stage.ts, drc.ts, make/pcb.mk, tests/pcb/fab-export.test.ts and fab-export-fixture.ts.

Verdicts
- Spec compliance: PASS (✅)
- Code quality: PASS, with one Important and six Minor findings below
- Counts: Critical 0, Important 1, Minor 6

What I ran (confirmed by this reviewer, not relayed)
- `bun test tests/pcb/fab-export.test.ts`: 6 pass.
- `bun run typecheck`: clean.
- Box guard `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype docs/h7-seed-prototype`: clean at HEAD. The commit touches none of those paths. The working-tree change to drafted/h7-seed-prototype/.../h7-seed-prototype.kicad_pro was there at session start and is not in the commit; I did not find what made it, and nothing in Task 11 writes there (the fixture only reads that directory's placement-policy.json).
- Unzipped the committed fab/h7-seed-bench-fab.zip into scratch: 11 entries. All 10 manifest sha256s match the bytes in the zip. The inner MANIFEST.txt is byte-identical to fab/MANIFEST.txt. The manifest's board sha256 3942d13a... equals both runs/17/final/h7-seed-bench.kicad_pcb on disk and the record's kicad-pcb row. The X2 file functions are Copper L1 Top, Copper L2 Bot, Soldermask Top/Bot, Legend Top/Bot, Profile NP. There is no paste, position or BOM file. NPTH holds T1C3.200 (the M3 holes). PTH has 9 tools and 4 G85 slots. The B.Cu Gerber carries the pour as one G36/G37 region. The .d356 has 1165 records. The zip entry times are 1980-01-01. KiCad is 10.0.5.
- runs/17/run.json: verdict pass, all 20 checks pass (12 run-time and 8 layout).
- Scratch mutations of tools/pcb/fab-export.ts, each reverted from a backup copy; `git diff --quiet` confirmed the restore, and no fab-export-stage-* directory was left in the OS temp dir:
  - A: `fs.mkdirSync(<dir>/fab)` put before verify. These fail: "sha256 differs", "kicad_pro/policy/layout-data edit" and "DRC-clean policy violation". "no approval record" still passes, which is correct because the refusal comes before the mutated line.
  - B: verify refusal disabled (`differs.length > 999`). These fail: "sha256 differs" and the edit test.
  - C1: only the `volumes` role filtered out of `differs`. The edit test fails ("promise resolved"). So the layout-data leg is guarded by itself, and not only by the kicad-pro leg that runs first in its loop.
  - C2: only the `policy` role filtered out. The edit test fails.
  - D: profile-check refusal disabled (`standing.length > 999`). "refuses a DRC-clean policy violation" fails.

Answers to the six questions

1. Brief tests: all six exist under the brief's names, and each one can fail.
   - The four refusal tests failed under the mutations above.
   - "no approval record": by reasoning. Without the existence check in `approvedBoard`, `readLayoutApproval` throws "<file> does not exist; ...", which does not match /no LAYOUT-APPROVAL\.md beside the board/. If the export fell back to the directory's own board, the promise would resolve. Either way the test fails.
   - "lists every layer": asserts the exact sorted entry list. So an extra paste layer, a missing layer or a missing drill file fails it. It also checks each sha against the zip bytes and that the NPTH file is not empty.
   - "price break": asserts 150 x 100 from KiCad stats, the "exceeds by 50 x 0" line, and three pure cases of `priceBreakLine`.
   - The code-before-tests order (report concern 1) is answered by these mutations: the guards are each pinned.

2. "Creating nothing": the implementation is correct. Nothing under the board directory is written before tools/pcb/fab-export.ts:229. The zip is built in scratch and copied, so `zip` never appends to an earlier archive. A refusal anywhere earlier leaves an existing fab/ untouched. The tests check this only against a fresh fixture, though; see m-1. The real h7 board now has a committed fab/, and nothing ties that package to the record; see I-1.

3. Bun module cache (concern 2): the concern is real, but no current caller is exposed to it.
   - verify and layoutChecks both run inside one `exportFab` call, so they read the same cached module, which is consistent.
   - The CLI is a fresh process for each export.
   - The only other in-process caller that calls `verifyLayoutApproval` several times is tests/pcb/layout-approval.test.ts:44-77. It edits file roles (the board, the policy JSON, run.json, renders), which are read with `fs` and not imported, so it does not rely on a re-import seeing an edit.
   - The fab-export tests are sound: each fixture is a fresh directory and the record is written in a child process, so the test process's first import of layout-data.ts comes after the edit.
   - The limit is recorded in the fixture's module comment and in the report. It is not recorded beside `verifyLayoutApproval`, which is where a future long-lived caller would look; see m-5.

4. Manifest and layers: they match the brief. The manifest has each file's sha256, the width and height in mm, and the price-break line, in the brief's wording ("100 x 100 mm price break: exceeds by 65 x 8").
   - Layers: `fabLayers` takes every `*.Cu` in the board's layer table plus F/B.Mask, F/B.SilkS and Edge.Cuts. It refuses if any of those is missing. For this two-layer board the result is F.Cu and B.Cu plus the five fixed layers, which is all of them.
   - Both Excellon files are required, and any stray drill output refuses.
   - The IPC-D-356 netlist is present.
   - The manifest also binds the board's path and sha256 and lists the checks, which goes beyond the brief.

5. layoutChecks only (concern 4): consistent with the brief.
   - The brief's Interfaces section names `layoutChecks` (Task 6) as the consumed interface.
   - In this codebase a board's "profile" is the bench or box layout profile. `layoutCheckNames` (tools/pcb/run-checks-layout.ts:158-161) returns `BENCH_LAYOUT_CHECKS` (tools/pcb/run-checks.ts:47) for this board, and that is the eight checks that were run.
   - The run-time checks are defined at run-checks.ts:246-266 and listed at :277. Several of them need engine artifacts that a standalone board does not have.
   - `model-parity-drc` re-runs a whole-board KiCad DRC under the routed policy, so DRC is re-run on the exported board, not only inherited from the run.
   - What is missing is that nothing reads the bound run.json; see m-2.

6. Other findings are below.

Findings

Important

I-1. The committed fab package is a derived artifact that nothing compares against its record.
- Where: drafted/h7-seed-bench/h7-seed-bench/fab/MANIFEST.txt:2-3 and h7-seed-bench-fab.zip; no test.
- Problem: the manifest states "every row verified unchanged before export" and names the board's sha256. If LAYOUT-APPROVAL.md is later re-recorded for another candidate, or any bound input changes, the committed zip and manifest stay as they are. A refusal correctly writes nothing, so the old package survives too. No check notices.
- Rule: CLAUDE.md says "Derived artifacts are regenerated every run and compared by content", and a check that cannot run must not look like a pass.
- Why the usual fix does not apply: byte regeneration is not possible, because of the Gerber and drill CreationDate lines (concern 3).
- Fix: a cheap content check is possible. Add a test over the committed board directory that asserts:
  - the manifest's board sha256 equals the record's current kicad-pcb sha256;
  - `verifyLayoutApproval` returns empty;
  - every manifest sha256 matches the zip's entry bytes.
- The figures this test would compare today all agree; I checked them by hand, but no test re-runs that comparison.

Minor

m-1. The "creating nothing" tests run only on a board directory with no earlier fab/.
- Where: tests/pcb/fab-export.test.ts:29-36.
- Problem: `listing()` (fab-export-fixture.ts:131-133) compares names, not bytes. On a directory that already held fab/<basename>-fab.zip, a refusal that overwrote the zip or manifest would leave the listing unchanged. The `existsSync(fab) === false` assertion would then fail for the wrong reason. So the case the real board is now in (a committed fab/) is not covered.
- Fix: add one refusal case with a pre-existing fab/ whose files are compared by sha256 before and after.

m-2. The run-time checks are trusted implicitly.
- Where: tools/pcb/fab-export.ts:207-220.
- Problem: the approval binds runs/17/run.json's bytes, but exportFab never reads it. A record that bound a run whose verdict is "fail" or "incomplete" would still export, provided the eight layout checks pass. That is safe today only because the owner was shown a passing attempt; I verified that run.json has verdict pass with 20 of 20 checks passing.
- The manifest's `checks:` line lists only the eight that were re-run, and a reader can take it for the whole set.
- Fix: read the bound run.json, refuse unless its verdict is "pass", and name both sets in the manifest. The run-time set should be labelled as read from run.json, not run again.

m-3. `kicad-pcb` row refusals are untested.
- Where: fab-export.ts:84 and :86 (no kicad-pcb row; row names a missing file). This is the controller's binding constraint.
- If line 86 were removed, `verifyLayoutApproval` would still refuse (kicad-pcb differs).
- If line 84 were removed, `row.path` would throw a TypeError that says nothing about the reason.
- Fix: neither message is pinned by a test, so add one test for each.

m-4. The board that is plotted and the board that DRC checked can differ in their zone fills.
- Where: fab-export.ts:118 compared with tools/pcb/drc.ts:196.
- `model-parity-drc` runs DRC with `--refill-zones`, without saving. The Gerbers plot the stored fills, with no `--check-zones` (concern 5).
- Plotting the stored fills is defensible, because they are what the approved bytes and renders carry. But no check asserts that the stored fill equals a fresh refill. So the DRC pass is about a refilled board, not exactly the plotted copper.
- Fix: say this in the module comment, or compare stored and refilled fills.

m-5. The module-cache limit is recorded in the test fixture, not where a caller would meet it.
- Where: tools/pcb/layout-approval.ts:101-102.
- Fix: one sentence on `verifyLayoutApproval` saying that a module role is read through `import()` and served from Bun's cache after the first call in a process.

m-6. Small code-level points.
- fab-export.ts:123 `plots[0] ?? ""`: a fallback after the length check. It is unreachable, but it is the shape the project forbids. Use an explicit throw or a destructure with a refusal.
- fab-export.ts:225 hashes `board` after the export, not the staged bytes that were plotted. If the file changed after staging, the manifest's sha would describe a board that was not exported. Hash the staged copy, or hash once before staging and compare.
- fab-export.ts:83 and :93-99: a malformed record (concern 6) and a layer-table refusal throw without the "REFUSED, nothing written" prefix. Both still happen before anything under the board directory is written.
- fab-export.ts:172-176 `priceBreakLine`: an axis over 100 mm by less than 0.00005 prints as "exceeds by 0 x 0", because `figure` rounds to 4 places. Not reachable with KiCad's stats precision on this board.
- The manifest does not bind LAYOUT-APPROVAL.md's own sha256, so a package cannot be traced to the exact record text it was gated on.

Checked and found sound
- Approval is verified before any write. The stage is a scratch mkdtemp made after verify and removed in `finally`.
- `stageBoard` copies the approved board byte for byte (tools/pcb/run-stage.ts:45). `runDrc` does not pass `--save-board` (drc.ts:35-36), so the exported bytes are the approved bytes.
- Gerbers and drill both use absolute origins, so they register.
- Bare board: no paste, position or BOM file. The exact-entry test pins this.
- TypeScript:
  - no `any`, no `as` cast and no ts-ignore in the four new files;
  - `Reflect.get` is used for untyped JSON instead of a cast;
  - imports are relative `.ts`;
  - the largest file is 239 lines.
- make/pcb.mk: `pcb-fab` is added to .PHONY and the board's Makefile includes pcb.mk. I did not run the target, because it would overwrite the committed zip with new CreationDates; the committed zip is self-consistent, as above.
- The box version is unchanged.
