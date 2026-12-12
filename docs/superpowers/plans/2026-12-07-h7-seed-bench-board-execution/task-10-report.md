Task 10 report - Stage A (h7 Seed bench board plan)

STATUS: DONE for Stage A. Step 1 implemented, tests green, committed and pushed. Step 2's search LAUNCHED detached; not waited on.

COMMITS
- 7fc3a572 "PCB tooling: coherent size-search candidates, layout preflight and layout approval records" (pushed to origin feature/digital-pedal-platform).
  Box check before commit: `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype docs/h7-seed-prototype` exit 0.
  The owner's uncommitted drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pro is untouched and uncommitted (explicit-path commit).

THE LAUNCHED SEARCH (Step 2)
- Command (from the repo root): `nohup bun tools/pcb/size-search-cli.ts drafted/h7-seed-bench/h7-seed-bench --seeds 1,2,3,4 > size-search.log 2>&1 &`
- Log: /Users/orion/work/audio-circuits-work/digital-pedal-platform/size-search.log (repo root, untracked; the brief's relative path)
- pid: 85692
- At launch the log reads: lower bound 16016.400 mm^2 = firstFitDepth 148.3 mm x 108 (binding below it: rear_io, its grown courtyards need 1952.2 mm2 and the zone holds 1951.7); candidates 150x108 .. 405x108 in 5 mm steps (52 sizes); "RUN 150x108 seed 1", seeding under way 30 s in.
- Records land in drafted/h7-seed-bench/h7-seed-bench/size-search.json (rewritten after every seed) and size-search-records/<W>x<H>/<seed>/run.json; the staged candidates in size-search/<W>x<H>/ (gitignored).
- Relaunching the same command resumes: a size's record is resumed only if its identity equals the restaged candidate's candidateIdentity; a mismatching record is discarded (logged "DISCARD") and re-run. If the first passing size is the first candidate, the CLI runs the next larger as well (two sizes end to end).

FILES
- Created: tools/pcb/candidate.ts (stageCandidate, candidateInputsFor), tools/pcb/size-search.ts (searchOutline, candidateIdentity, SizeRecord, readSizeRecords), tools/pcb/outline-candidates.ts (outlineCandidates; re-exported from size-search.ts), tools/pcb/size-search-cli.ts, tools/pcb/layout-approval.ts (readLayoutApproval, verifyLayoutApproval, layoutApprovalRows, layoutApprovalTable).
- Modified: tools/pcb/run-layout.ts (preflightLayout, LayoutPreflight, EngineHalf, engineHalfOf, RunOptions.engineHalf; runLayout = preflight, engine half, write run.json), circuits/h7-seed-bench/layout/board-geometry.ts (OUTLINE_SEARCH export), circuits/h7-seed-bench/layout/outline-size.ts (m6; comment), tests/circuits/h7-seed-bench-zone-fit.test.ts (R-c), .gitignore (drafted/*/*/size-search).
- Tests: tests/pcb/size-search.test.ts, tests/pcb/size-search-integration.test.ts, tests/pcb/layout-approval.test.ts, helper tests/pcb/bench-board-copy.ts.
- NOT touched: the five approved criteria files, APPROVAL.md, docs/known-gaps.md, the box version's four trees.

RED EVIDENCE
The three new test files copied into a detached worktree at de322b6d and run there: all three fail -
  error: Cannot find module '../../tools/pcb/layout-approval.ts'
  error: Cannot find module '../../tools/pcb/candidate.ts' (size-search.test.ts)
  error: Cannot find module '../../tools/pcb/candidate.ts' (size-search-integration.test.ts)
  0 pass, 3 fail.
(Honest note: the RED was produced after the implementation was written, by running the tests against HEAD; it is a
missing-module RED, not a behavioural one.)

GREEN EVIDENCE
- bun test tests/pcb/size-search-integration.test.ts: 5 pass, 0 fail (147 expect calls).
- bun test tests/pcb/size-search.test.ts tests/pcb/layout-approval.test.ts: 9 pass, 0 fail.
- bun test tests/circuits/h7-seed-bench-geometry.test.ts tests/circuits/h7-seed-bench-zone-fit.test.ts (with the integration test): 23 pass, 0 fail.
- bun test tests/pcb (whole directory, includes the box runner's end-to-end engine test): 435 pass, 3 fail. The 3 are exactly the dispatch's known box failures at de322b6d: anchors-check "anchors survive the run"; run-layout "controller ruling R30 ... the seed input locks J1 and J2"; input-set "the h7 Seed prototype's board declares every role". Each run alone still fails (R30's message: "refused before writing anything - a footprint placed by hand is not where its recorded pose says" on the prototype board). No new failures. The box runner's end-to-end test ("a run writes a manifest naming every input's sha256") passes through the refactored runLayout.
- bun run typecheck: clean.
- The full repository suite was not run (only tests/pcb and the bench circuit tests named above).

THE TESTS, AS THE BRIEF NAMES THEM
size-search-integration.test.ts (scratch copy of the bench board dir, staged at 150x108 and 165x108, preflightLayout seed 1 on each):
  - the staged board's Edge.Cuts, mounting holes and locked J1/J2 are that size's (checked on the staged board AND the preflight's seed input; pair passes checkBenchSocketPair; every washer rule area is this size's and none stale)
  - the input set's anchors, keep-outs, volumes and bench-frame roles hash that size's candidate inputs (plus heights, population), the size-independent roles equal across sizes, and the two identities differ
  - verifyApproval passes on the staged configuration with the approval record byte-identical (and all five criteria byte-identical)
  - a staged criterion changed by one byte is refused by verifyApproval, naming its file (all five, each restored)
  - R-b (below)
size-search.test.ts: the two candidate tests; the CANDIDATE_INPUTS_FOR_SIZE refusal; "the search stops at the first passing size and records every failing size's failing checks" (stub engine half, table 150 fail / 155 incomplete / 160 pass / 165 pass, seeds 1,2: runs 150, 155, 160 only; records and copied run.json checked); "a record whose identity does not match is re-run, not resumed" (also: a matching record is resumed with no engine call).
layout-approval.test.ts: "a candidate edited after approval is refused, naming kicad-pcb"; "a policy edit with the board bytes unchanged is refused, naming policy"; plus a clean verification and run.json/render edits named.

CONTROLLER RESOLUTIONS
- R-a: the CLI takes lowerBound from the geometry module's new OUTLINE_SEARCH.bench.lowerBound(board, intent) = firstFitDepth(committed intent, committed board's courtyards).depth x 108, computed at every launch, no typed figure (log above: 148.3 -> first candidate 150). m6: outlineLowerBound now calls outlineCandidates and returns its first width; the only rounding is in outlineCandidates (tools/pcb/outline-candidates.ts, split out so the circuit module need not import the runner). The geometry test's bound expectations (80, 85, 90, refusal naming 406.4) pass unchanged.
- R-b: stageCandidate copies <basename>.kicad_dru (as customRules, and also whenever one exists). Proved in the integration test: the staged customRules path and the input set's kicad-dru role are the candidate directory's file; the preflight's seed input carries it byte-identical; and a marker rule appended to the candidate directory's .kicad_dru appears in kicad-cli DRC output on a board staged by the runner's own stageBoard from that candidate (the function the run's placement/final/refill stages use), while the committed board directory's .kicad_dru has no marker.
- R-c: fixed where it is used, and shown not to matter for the search. zone-fit is imported by no tools/pcb module and by no run check (grep: only circuits/h7-seed-bench/layout/{zone-fit,outline-size,board-geometry}.ts and tests), so no check at a staged candidate reads it; the search's lower bound uses firstFitDepth, which takes no board width. The one width-dependent use, widthFloor's anchor-overhang credit in tests/circuits/h7-seed-bench-zone-fit.test.ts, now reads the width from the committed board's own Edge.Cuts instead of OUTLINE_SIZE.
- R-d: carried to Step 3's report (Stage B), not resolved here.
- R-e: the engine is not run in bun test; the stub replaces only the engine half (RunOptions.engineHalf), so staging, approval, preparation and the input set are the runner's own code.

DEPARTURES FROM THE BRIEF, STATED
1. Library tables are NOT byte-identical in a candidate: ${KIPRJMOD} is written out as the board directory (the same rewrite stageBoard already applies to every run stage), because the tables reach the project libraries through ${KIPRJMOD}/../../.. and a candidate is two levels deeper. No input-set role or approval row hashes them.
2. verifyLayoutApproval is async (Promise<readonly string[]>): it recomputes the input set, which loads modules by dynamic import.
3. searchOutline and preflightLayout take an optional trailing options argument (engine-half injection, repoRoot, log) beyond the brief's signatures.
4. The OUTLINE_SEARCH export on the bench geometry module is new (the brief does not name it): a generic tool cannot name the bench's figures (108, 406.4, 5) or its first-fit function, so the board module states them beside CANDIDATE_INPUTS_FOR_SIZE; the CLI refuses by name a module without it.
5. A LAYOUT-APPROVAL.md writer (layoutApprovalRows + layoutApprovalTable) is provided for the controller's Step 4; the record format is `| role | path | sha256 |` with `not-declared` for an undeclared role.

CONCERNS
1. candidateIdentity hashes the input set only (per the brief); the committed .kicad_pcb a candidate is staged from is not an input-set role, so a change to the committed board that leaves the model partition unchanged would not invalidate a size record. Worth a ruling if the board may change during the search.
2. A per-seed refusal inside runLayout (e.g. place_seed.py writing no board) is recorded as verdict "refused" with the message, and the search moves on; a stale approval refuses the whole search up front. "incomplete" runner verdicts are recorded as "refused".
3. The search's run.json copies under size-search-records/ carry this machine's absolute paths, as every run.json does.
4. Search duration is unknown: one pinned-engine run on the prototype board took over 80 minutes; this search is 4 seeds per size and at least two sizes.
5. size-search.log is written at the repo root (the brief's relative path) and is untracked; Stage B should decide whether to commit or delete it.


FIX ROUND 1 (review: task-10-review.md)

STATUS: DONE. Commit ef32c179 "PCB tooling, Task 10 fix round 1: a refused seed is never a judged one; a layout verdict binds its board", pushed. Box check `git diff --quiet 62f46517 HEAD -- <four trees>` exit 0 before the commit. The running search (pid 85692, still at "RUN 150x108 seed 1" after 8 min) and its outputs (size-search.log, size-search.json, size-search/) were not touched. The process runs the code from 7fc3a572, already loaded, so this round's behaviour reaches it only on a relaunch.

I-1, FIXED (tools/pcb/size-search.ts, tools/pcb/size-search-cli.ts)
- On resume only "pass" and "fail" carry over. A seed recorded "refused" (runLayout threw, so no run judged it) is run again, and the RESUME log line names those seeds ("run again: ...").
- When no seed at a size passed and any seed refused, searchOutline throws "SEARCH STOPPED at <W>x<H>: n of m seed(s) refused and none passed ..." and lists each seed's refusal message. It does not move to the next size, and size-search.json keeps those seeds as "refused", never "fail". This is STRICTER than "every seed refused": one refused seed alongside judged fails also stops the search, because a refused seed might have been the passing one. On relaunch only the refused seeds are re-run.
- A runner verdict of "incomplete" (the engine ran end to end and some check refused) is now recorded "fail", with each refused check named "<check> (refused)" in failing. Before this round it was "refused", which under the new rules would have stopped the search and re-run forever.
- CLI exit codes: 0 when a passing size is found; 3 when every size was judged and none passed (the envelope is exhausted); 2 on a refusal or a SEARCH STOPPED, which is printed whole.
- Test (size-search.test.ts, "a refused seed is never resumed as done, and a size no run judged stops the search loudly"), using a stub engine half that throws. Every seed throws at 150 -> the search rejects with SEARCH STOPPED naming 150x108 and each message, 155 is never run, and the record is ["refused","refused"]. One seed throws and the other fails -> the search stops again. Relaunched with the stub fixed -> only the refused seed re-runs, and the search then moves to 155 and passes.

I-2, FIXED (tools/pcb/layout-approval.ts)
- readLayoutApproval refuses any line starting with "|" that is not the header, a separator or a parseable row. The refusal names the file:line and the line itself.
- verifyLayoutApproval reports as differing: a missing kicad-pcb row, a missing run.json row, a missing row for any current input-set role, and the absence of any render row (reported as "render:").
- Tests (layout-approval.test.ts): removing the kicad-pcb, run.json and policy rows reports ["kicad-pcb","policy","run.json"]; removing both render rows reports ["render:"]; a kicad-pcb row with 63 hex digits, or with its backticks lost, is refused by readLayoutApproval.

MINORS
- m-1 (identity omits the seed-input board and the engine commit): LEFT. The identity is the brief's definition, and changing it would discard every record the running search makes when it is relaunched. This needs a controller ruling: fold the seed input board's sha256 and the engine commit into candidateIdentity, or not.
- m-2 (a narrower --seeds drops records): FIXED. Every judged seed of a matching record is kept, whichever seeds the call asks for. The stop and pass decisions look only at the seeds asked for. Not tested by its own test.
- m-3 (the two-sizes rule counts sizes tried): FIXED. After a pass, the CLI runs larger sizes one at a time until two sizes have a seed that went end to end (a pass, or a fail without a "stopped:" entry). The stop-on-refusal rule also means every size recorded before a pass was judged. The CLI is still untested (see m-7).
- m-4 (non-atomic write): FIXED. size-search.json is written to size-search.json.writing and then renamed over.
- m-5 (String coercion of failing): FIXED. A non-string entry refuses, naming its index.
- m-6 (refusal messages): FIXED for stageCandidate's size refusal and searchOutline's argument refusals. outlineLowerBound again names the courtyard areas, G336 and CR-BENCH-OUTLINE-SEARCH, wrapping outlineCandidates' message; the geometry test's /406\.4/ expectation still holds. The "runLayout returned no run" throw was left as it was: it is caught and recorded as a refusal with its message.
- m-7 (untested seams): PARTLY. The candidates test now takes the first fit from OUTLINE_SEARCH.bench.lowerBound on the committed board and intent, asserts 148.3, and builds the candidates from that area. LEFT: the CLI itself (the OUTLINE_SEARCH lookup and its refusal, the exit codes, the two-sizes loop) has no test, because testing it means spawning bun on a scratch board, with a stub engine the CLI cannot take. The RED remains a missing-module RED. This round's new tests were written alongside the fixes and were not run red first.

TESTS (fix round 1)
- bun test tests/pcb/size-search.test.ts: 6 pass, 0 fail.
- bun test tests/pcb/layout-approval.test.ts tests/pcb/size-search-integration.test.ts tests/circuits/h7-seed-bench-geometry.test.ts: 24 pass, 0 fail.
- bun run typecheck: clean.
- The whole of tests/pcb was not re-run this round (run-layout.ts is unchanged since 7fc3a572, where tests/pcb gave 435 pass and 3 known box failures).

CONCERNS (fix round 1)
1. The running search uses 7fc3a572's code. If its seeds refuse, it will record them as "refused" and walk on to larger sizes (the old behaviour), and it may exit 0. A relaunch under ef32c179 re-runs every refused seed, and it stops at the first size where no seed passed and any refused. Any of its records with runner verdict "incomplete" are stored as "refused" and will also be re-run on relaunch.
2. The stop rule is stricter than asked: one refusal with no pass stops the search.
3. m-1 is open and needs a ruling.


FIX ROUND 2 (controller ruling R21; R22 and R23 recorded by the controller)

STATUS: DONE. Commit 7f047280 "PCB tooling, Task 10 fix round 2: a size record's identity binds the committed board and the engine" is pushed. The box version's four trees show no diff against 62f46517 (checked before committing). I did not relaunch the search, and I left size-search/, size-search.json and size-search.log alone.

R21 (m-1), FIXED in tools/pcb/size-search.ts
- `sizeIdentity(set, seedBoardSha256, engineCommit)` is the sha256 of the canonical JSON of three things: { inputs: candidateIdentity(set), seedInputBoard, engineCommit }. searchOutline stores and compares this value as a record's `identity`. `candidateIdentity` is unchanged, so it is still exactly what the brief defines.
- seedInputBoard is the sha256 of the committed `<board-dir>/<basename>.kicad_pcb`, which every candidate is staged from. If that file is missing, the search refuses by name.
- engineCommit is `loadEngine(options.run.repoRoot ?? the repo root).commit`, the same loader the runner uses. It refuses loudly ("Run `make krt`") when there is no stamp or no venv, and also when the invocation record names a different commit. There is no default.
- Test (tests/pcb/size-search.test.ts, "R21: a record made against a different committed board or a different engine commit is discarded and re-run, logged"):
  - A one-byte change to the committed board leads to DISCARD, logged with the old identity; the size is re-run and its identity changes.
  - A repo root whose stamp and invocation record name another commit leads to DISCARD and a re-run, and the identity changes again.
  - A root with no engine makes searchOutline reject with /make krt/, and the engine half is never called.

TESTS
- bun test tests/pcb/size-search.test.ts: 7 pass, 0 fail. bun run typecheck: clean.
- bun test tests/pcb, run in full after the commit: 439 pass, 3 fail. The 3 failures are the known box failures: anchors-check "anchors survive the run", run-layout "controller ruling R30 ... locks J1 and J2", and input-set "the h7 Seed prototype's board declares every role". The same three, each run alone, failed in Stage A. There are no new failures.

CONCERNS (fix round 2)
1. The board half of the identity is the committed board's bytes. A pcb-geometry run on the committed board (Stage B will set OUTLINE_SIZE and run `make pcb-geometry`) changes those bytes. That discards every size record made before it, so Stage B should record the search's sizes before it regenerates the committed board.
2. R22's condition is for Stage B: its report must list every size whose failing list names a "(refused)" check.


FIX ROUND 3 (the pour bug; rulings R24, R25)

STATUS: DONE. Commits:
- 949cbb81 "PCB tooling, Task 10 fix round 3: the pour net from the board, R24 seed verdicts, R25 concurrent seeds"
- dc89df89 "PCB tooling, Task 10 fix round 3: a seed process refusal is carried whole, and tested"

Both are pushed. The box version's four trees show no diff against 62f46517 (checked before each commit). I did not relaunch the search. size-search/, size-search.json, size-search-records/ and size-search.log are untouched.

1. THE POUR BUG (tools/pcb/run-layout.ts)
- The pour net is now `pourNet(config)`. It returns the board's `pourSubject.groundNet` ("/GND" on the bench). The pour layer stays B.Cu.
- THE BOX: its pcb-board.json declares no pourSubject, and its files may not be edited. The only other places its ground net is stated are its own circuit modules (box files) and its board, where the ground net is "/GND", the same as the bench. Deriving the net from the board would change the box's run, and so would refusing it. So the box is a NAMED, EXPLICIT per-board choice in tools/pcb: `POUR_NET_WITHOUT_POUR_SUBJECT = { "h7-seed-prototype": "GND" }`, with a comment saying why. Its run is unchanged by this.
  WARNING FOR THE BOX: "GND" is not on the box board either. A box run therefore stops at the pour, as it always has. Declaring pourSubject in the box's pcb-board.json when the box is resumed fixes it and supersedes the entry, which should then be deleted.
- Any other board without a pourSubject is refused by name, with no default. The refusal happens in preflightLayout, before seeding, so it does not cost hours of place_seed first.
- CONFIRMED: before this round, the runner already recorded "stopped: pour: route_planes.py exited 0" when no board was written; the 150x108 seed-1 run.json shows exactly that. The stop message now names the net. When the pour writes no board it reads: `pour: route_planes.py exited 0, wrote no board; the pour net "<net>" on B.Cu is not on the board (see <pour.log>)`. The "is not on the board" clause is added when route_planes printed "Net '<net>' not found". The box's stop text gains this detail; nothing else about the box run changes.
- Test, tests/pcb/run-layout-pour.test.ts:
  - pourNet returns "/GND" for the bench, "GND" for pt2399-core and "GND" for the box (the named entry), and refuses a board with no pourSubject.
  - "a pour naming a net absent from the board stops the run with that net named": the pinned engine runs on pt2399-core's fixture with groundNet "NO_SUCH_GROUND". stoppedAt names the net, the verdict is fail, and every check is refused.

2. R24 (tools/pcb/size-search.ts `fromRun`)
- A seed is "pass" only on the runner's pass.
- It is "fail" only when something judged it failing: a check with status "fail", or the placement grade's exit 4 ("graded successfully, error-severity violations found"). The controller ruled that 150x108 seed 1 stays "fail" because its grade failed on its merits; this implements that ruling by counting the grade.
- Otherwise it is "refused" (no judgement against it, plus a refused check or a stopped step), and the search stops (SEARCH STOPPED).
- `failing` now lists "placement-grade (exit 4: ...)" first when the grade failed.
- Tests: the seed-1 shape gives fail; the same run with a clean grade gives refused; an incomplete run gives refused; an incomplete run with one failing check gives fail; a pass gives pass.

3. R25 (--jobs)
- size-search-cli requires `--jobs <n>`, with no default. The refusal says it is required, why it has no default, and that each seed runs in its own process. Checked: the CLI with no `--jobs` exits 2 before doing anything.
- In the real search, a size's seeds run at most n at once. Each runs as its own `bun tools/pcb/run-layout-cli.ts <candidate-dir> <seed>` process (`seedInProcess`), because the runner is synchronous throughout (spawnSync), so seeds inside one process cannot overlap. Each process has its own runs/<seed>/ and its own seed-<seed>.log in the candidate directory. A non-zero exit is a refusal that carries every line from "REFUSED:" onward.
- Records are updated with no await between reading and writing, and are written to a temporary file and renamed over. The stop and resume rules are unchanged.
- Tests:
  - With the stub engine half and jobs 2 over seeds 1-4, at most 2 are in flight (measured as exactly 2). All four are recorded; each has its own runs/<seed>/run.json and copied record; no .writing file is left behind; jobs 0 is refused.
  - seedInProcess on a staged candidate with an edited criterion: the child refuses at its approval check and the refusal is carried; no runs/1 is made.
  - Not tested: a real engine run through the subprocess path.

4. THE 150x108 SEED-1 RECORD'S IDENTITY IS UNCHANGED by this round. Nothing in a size's identity changed: the input set, the committed board's bytes and the engine commit are all the same. I measured this by accident: a test's scratch copy picked up the committed size-search.json, and the copy RESUMED that record. So a relaunch resumes seed 1 as "fail", and its failing list keeps the old code's form, with no "placement-grade" entry, since it was written before R24. That scratch-copy leak is fixed: tests/pcb/bench-board-copy.ts no longer copies size-search* files.

TESTS
- tests/pcb/size-search.test.ts: 10 pass. tests/pcb/run-layout-pour.test.ts: 2 pass. The integration and layout-approval tests pass.
- bun run typecheck: clean.
- `bun test tests/pcb` in full after dc89df89: 444 pass, 3 fail. The 3 are the known box failures (anchors-check "anchors survive the run", run-layout R30, input-set "declares every role"). The run after 949cbb81 had a 4th failure, the new seedInProcess test, whose expectation did not match a single-line refusal. It was fixed in dc89df89 by carrying the whole refusal.

CONCERNS (fix round 3)
1. The box keeps a pour net that is not on its board ("GND" against "/GND"), by the rule that its behaviour must not change. That is a known latent defect in the box's runs, stated in the code.
2. Counting placement-grade exit 4 as a judgement means a seed whose placement fails the grade is "fail" even when nothing after the grade ran. A config defect after the grade can therefore hide behind a failed grade, as it did with seed 1. Only a seed with a clean grade exposes it.
3. Running seeds in parallel processes is untested against the real engine. Contention with 4 placers at once is unmeasured.
4. The resumed seed-1 record's failing list predates R24's format.


FIX ROUND 4 (R27, R28, the parity cap, a post-placement proof run)

STATUS: Code is DONE and committed. The proof run found THREE SYSTEMATIC FAILURES that are NOT FIXED. They fail drc-routed, drc-unrouted, model-parity-drc and routed-survey on every candidate at every size, so no seed can pass until they are decided. None of them can be fixed by the runner without editing criteria, footprints or the pinned engine, and none was edited.

Commit: 8f29012b "PCB tooling, Task 10 fix round 4: fab-keeping flags from the policy, back-side pads, runs from a placement", pushed. The box version's four trees show no diff against 62f46517 (checked before the commit). I did not relaunch the search.

1. R27 (tools/pcb/run-layout.ts)
- `FAB_STANDARD_KEEPING_FLAGS = ["--no-fix-drc-settings"]` names the class of flag, not any board. `fabKeepingFlags(policy, operation)` returns each of these flags that the board's approved placement-policy.json lists for an operation, in either `required` or `allowed`.
- Mapping from policy operation to engine script:
  - The pour step runs py_router/route_planes.py under operation `zone-refill`.
  - The route step runs py_router/route.py under operation `route`.
  - The kicad-cli refill also sits under `zone-refill`, but it is not an engine script and does not take the flag, so the flag is never appended to it.
- Both engine scripts accept the flag. I checked this in the engine: both call fix_kicad_drc_settings.add_drc_fix_args, a store_true `--no-fix-drc-settings`; `route_planes.py --help` lists it; route.py line 6281 and route_planes.py line 4662 skip the .kicad_pro writeback when it is set.
- Each flag added to a step is recorded on that step as a deviation naming ruling R27.
- pt2399-core's policy lists the flag nowhere, so its runs are unchanged (tested).
- WHAT CHANGES FOR THE BOX: its policy lists the flag on route and on zone-refill (G327), so a box run's pour argv and route argv now end in `--no-fix-drc-settings`. Both steps carry the R27 deviation note. The engine no longer rewrites the .kicad_pro beside its outputs, so fab-floor-not-relaxed and engine-project-fab-standard can pass on the box where they could not before. Nothing else about the box run changes, and no box test changed result.
  Also still true for the box: its pour net is "GND" and its board's ground net is "/GND" (fix round 3), so a box run still stops at the pour before routing.

2. R28 (tools/pcb/pour-read-pads.ts)
- The reader no longer refuses pads on a B.Cu footprint. MEASURED, not assumed: KiCad saves a flipped footprint with its pads' local positions and angles ALREADY MIRRORED, so the existing rotate-and-move places them correctly.
- The reference is new: tools/pcb/pad-positions.py, run through pcbnew in KiCad's python. It reports each pad's absolute GetPosition, GetOrientationDegrees and GetSize.
- On seed 2's routed board, 229 pads on B.Cu footprints at footprint rotations 0, 90, 180 and -90 all agree with the reader: positions to 3e-14 mm, angles exactly.
- tests/pcb/pour-read-pads-back.test.ts holds it on the committed bench board. KiCad itself (the runner's setOrientations and setSides) turns and then flips five asymmetric SMD footprints onto B.Cu at four distinct rotations: TSSOP-28 U8, SSOP-8 U12, SOT-23-3 U11, SOT-23 Q2 and SOT-23-5 U13. For every one of their pads, the reader's centre, angle and size equal KiCad's.
- A footprint on a layer other than F.Cu or B.Cu is still refused. tests/pcb/pour.test.ts changed from "a back-side footprint is refused" to "a footprint on neither face is refused".
- On the proof run, pour: pass ("regions by layer {B.Cu: 14}").

3. schematic-parity "refused" at KiCad's 199 cap: SOUND, NOT CHANGED.
- On this board KiCad 10.0.5 reports a false net_conflict for every pad on an auto-named net (upstream issue 26065; parity-excuse.ts). That comes from the board's nets, not from placement, so there are always more than 199 and the type is always capped. All 199 shown were excused pad by pad.
- R44 (applyParityCap) makes a capped schematic-parity pass exactly when model-parity-drc passes. model-parity-drc is the full DRC with KiCad parity off, checked against the uncapped model. Otherwise schematic-parity is refused.
- So it CAN pass: on any candidate whose DRC is clean, model-parity-drc passes and schematic-parity passes with it.
- It never decides a seed alone. If model-parity-drc fails, the seed is "fail" through that check. If model-parity-drc is refused, the seed is "refused" under R24, which is correct because then nothing judged the findings past the cap.
- Weakening it would mean letting capped parity pass while the DRC that covers the findings past the cap has not passed. I did not do that.
- On this board it is refused only because model-parity-drc fails, and model-parity-drc fails for the systematic DRC errors in section 5.

4. RunOptions.fromPlacement (tools/pcb/run-layout.ts; run-layout-cli `--from-placement <board> <seed>`)
- The engine half skips seeding and runs grade, pour, route, refill and checks on the given placed board.
- In place of the seeding step, the run records "NOT RUN: the placement was taken from <file> (sha256 ...)".
- It takes exactly one seed and no engineHalf, and refuses otherwise.
- Tested on pt2399-core's placed fixture in tests/pcb/run-layout-from-placement.test.ts. That file also tests fabKeepingFlags for the bench, box and pt2399 policies.

5. THE PROOF RUN: seed 2's placement through the post-placement steps under 8f29012b
- Setup: the bench was staged at 150x108 in scratch, and runs/2/placement/h7-seed-bench.kicad_pcb was copied there (sha256 259f8cce...). Took 22.9 min.
- Record: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/post-placement/150x108/runs/2/run.json
- Log: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/post-placement.log
- The pour and route argv carried `--no-fix-drc-settings`. The routed .kicad_pro kept min_track_width 0.25 and its classes 0.3/0.5.
- Verdict: fail. Every check:
  - PASS:
    - isolated-copper
    - pour (newly measurable, R28)
    - model
    - fab-floor-not-relaxed (fixed by R27)
    - engine-project-fab-standard (fixed by R27)
    - anchors-unmoved
    - volumes
    - faces
    - orientations
  - FAIL, placement-dependent (expected):
    - grade and policy: 117 errors (zone_containment 74, decap 24, edge_connector 16, legality 2, zone_exclusive 1).
    - kept-parts: 178 unjoined pads, which is routing.
    - engine-connected: disconnected pads.
    - heights: J22 placed under the Seed.
    - engine-drc: 203 SEGMENT-BOARD-EDGE, all /GND segments at y 126-185 on a 108-tall board. They connect the 43 parts the placer left out of bounds in the parked block below the board.
  - FAIL, SYSTEMATIC: drc-routed, drc-unrouted, model-parity-drc and routed-survey. Their DRC (kicad-cli, all severities, on the final board): courtyards_overlap 199 (cap), track_width 174, clearance 50, annular_width 32, unconnected 128, plus warnings. Three of those findings are placement-independent:
    a. clearance 50 and annular_width 32 (errors), plus hole_to_hole 14 (warnings), are ALL INSIDE single footprints:
       - J19 (USB-C receptacle): 28 clearance, 20 annular, 14 hole-to-hole.
       - Q1, Q3, Q4, Q5 (TO-92): 4 clearance and 3 annular each.
       - U15 (VSSOP-8): 6 clearance.
       The rules they break are the Power net class's 0.25 mm clearance against 0.22 mm pad gaps, and the board's 0.2 mm minimum annular width against 0.15 mm rings.
       The COMMITTED, UNPLACED bench board already has exactly these 50 + 32 errors and 14 warnings (kicad-cli DRC on drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_pcb).
       So every candidate at every size carries at least 82 error-severity DRC violations, and drc-routed, drc-unrouted and model-parity-drc can never pass.
       Settling it needs a decision on footprints, net classes or DRC rules. Those are criteria and footprint choices (R-d already lists the 0.15 mm rings), so I did not change them. NOT FIXED.
    b. track_width 174 (errors) and routed-survey "narrowest track 0.2 mm, below the 0.25 floor": all 174 are /GND segments at 0.2 mm.
       They come from the ENGINE's in-run plane finalize. route.py calls repair_planes without min_track_width (route.py around lines 4082 and 4167), so the region joins use routing_defaults.REPAIR_MIN_TRACK_WIDTH = 0.2. plane_region_connector tries the narrowest width first.
       route.py passes the --fab-overrides track_width of 0.25 to its signal routing, but not to these straps. repair_planes' own CLI floors --min-track-width at the fab minimum, and route.py's finalize call bypasses that.
       Before R27, route.py hid this by rewriting the project floor down to 0.2. With R27 the floor holds and KiCad reports the 174 straps.
       No route.py flag or environment knob sets the strap width. It needs an engine change in the pinned fork, or a ruling. NOT FIXED.

TESTS
- New: tests/pcb/pour-read-pads-back.test.ts (1) and tests/pcb/run-layout-from-placement.test.ts (3). Changed: tests/pcb/pour.test.ts (1 expectation).
- bun run typecheck: clean.
- `bun test tests/pcb` in full on 8f29012b: 448 pass, 3 fail. The 3 are the known box failures (anchors-check "anchors survive the run", run-layout R30, input-set "declares every role"). No new failures.

CONCERNS (fix round 4)
1. BLOCKING: 5a and 5b mean no seed at any size can pass. Relaunching the search now would spend about 4 h per seed to record "fail" everywhere. 5a needs an owner or controller decision on J19, Q1/Q3/Q4/Q5 and U15 against the Power class clearance and the 0.2 mm annular minimum. 5b needs an engine fix (route.py's finalize honouring the fab track floor), or a ruling.
2. The box now passes `--no-fix-drc-settings` on pour and route (the owner's G327 applied). Its pour net is still wrong.
3. The placer left 43 parts out of bounds in seed 2 (43 in the search run, 49 in seed 1), parked below the board. engine-drc's 203 edge findings come from those parts. This is placement-dependent, but it recurs on both seeds seen so far.
4. fromPlacement is a narrow option. It is not exercised by the size search.
