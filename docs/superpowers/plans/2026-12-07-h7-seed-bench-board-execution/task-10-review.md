Task 10 Stage A review (h7 Seed bench board plan) - independent task reviewer

Scope: Step 1 of the brief (tooling and tests) as committed in 7fc3a572, against the brief's Step 1 and Interfaces,
the dispatch's resolutions R-a..R-e and its binding constraints. Steps 2-3 (the running search, pid 85692, and its
outputs) were not touched.

VERDICTS
- SPEC COMPLIANCE: PASS. Every Interface the brief names exists with the required behaviour; every test the brief
  names exists under that name and passes; R-a, R-b, R-c, R-e are handled as the dispatch asks, R-d is correctly carried
  forward. The five stated departures are each justified and none weakens a requirement.
- TASK QUALITY: APPROVED WITH FIXES. Two Important findings, both about a gate that can report success over something
  it did not check; neither invalidates the Stage A commit, but I-1 bears directly on the search now running and should
  be fixed (or ruled on) before Stage B trusts size-search.json.

Findings: Critical 0, Important 2, Minor 7.

WHAT I RAN (read-only)
- bun test tests/pcb/size-search.test.ts tests/pcb/layout-approval.test.ts tests/pcb/size-search-integration.test.ts:
  14 pass, 0 fail, 301 expect() calls.
- bun run typecheck: clean.
- bun test tests/pcb/run-layout.test.ts tests/pcb/approval-custom-rules.test.ts: 10 pass, 2 fail; the 2 are the
  dispatch's known box failures at de322b6d (R30 "the seed input locks J1 and J2..." and "the input set > the h7 Seed
  prototype's board declares every role"). The box's end-to-end runner test passes through the refactored runLayout.
- Grep of the added lines for `as <Type>`, `any`, ts-ignore/ts-expect-error: none. All new files under 500 lines
  (largest: tools/pcb/run-layout.ts 256, tests/pcb/size-search-integration.test.ts 214). Imports relative with .ts.
- size-search.log tail and ps on 85692 (alive, "RUN 150x108 seed 1"); not otherwise touched.

REQUIREMENT BY REQUIREMENT
- Coherent candidate (CANDIDATE_INPUTS_FOR_SIZE, one (W,H)): tools/pcb/candidate.ts:53-77,133-181. Geometry and layout
  data come from one call at (W,H), are written to candidate-inputs.json, served by the generated candidate-inputs.ts
  (getters re-read the JSON, so no module-cache staleness), named by the staged pcb-board.json, and written onto the
  staged board by writeBoardGeometry. The integration test checks Edge.Cuts, mounting holes, locked anchors (x, y, side,
  rotation), checkBenchSocketPair, and every washer rule area (none stale) on BOTH the staged board and preflight's seed
  input, at 150x108 and 165x108. Satisfied.
- Criteria and APPROVAL.md byte-identical, record never edited: candidate.ts:140-153 copies with copyFileSync; the
  integration test compares all five criteria and APPROVAL.md byte for byte and shows a one-byte edit of each is refused
  by name. Satisfied. Library tables are the stated departure (KIPRJMOD rewritten as stageBoard already does); no
  approval row or input role hashes them. Accepted.
- Refuse a geometry module without CANDIDATE_INPUTS_FOR_SIZE: candidate.ts:58-66, before anything is written; tested
  including that the candidate dir does not exist afterwards. Satisfied.
- searchOutline resumes only on identity: size-search.ts:118-128; DISCARD logged and the size's copied manifests
  removed; test covers mismatch (re-run, logged, record replaced) and match (no engine call). Satisfied, subject to I-1.
- candidateIdentity: size-search.ts:52-56, sha256 of canonical (sorted) role->sha256 map. Matches the brief.
- outlineCandidates: tools/pcb/outline-candidates.ts:14-32. height = panelSide; first depth ceil(lb/ps) to the step
  (r6 guards float noise so 148.3*108/108 does not round to 155); inclusive of maxDepth with tolerance; refusal names
  the needed depth and the maximum ("410 mm ... 406.4 mm"). Satisfied. One rounding (m6): outline-size.ts now calls it.
- preflightLayout is the runner's own pre-engine half: run-layout.ts:258-270; runLayout (299-312) calls it per seed and
  then the engine half; tests use preflightLayout and RunOptions.engineHalf, no copy of the runner. Satisfied.
- verifyLayoutApproval returns differing roles incl. kicad-pcb, run.json, renders: layout-approval.ts:88-99; tested for
  kicad-pcb, policy, run.json and a render. Satisfied, subject to I-2.
- Box behaviour unchanged: the diff of runLayout preserves order (engine loaded, approval verified, every seed checked
  before any seed dir is written; per seed: input set, then rmSync/mkdir, then prepareSeedInput). Differences: approval
  and input set are now recomputed per seed rather than once per batch; run.json content is otherwise the same shape.
  The box's end-to-end runner test passes and the box's four trees are unchanged (git diff 62f46517 per the report).
  Satisfied.
- R-a: OUTLINE_SEARCH.bench.lowerBound computes firstFitDepth on the committed intent and board at every launch
  (board-geometry.ts:41-54); the launched log shows 148.3 -> 150x108. Satisfied.
- R-b: .kicad_dru copied with the criteria; integration test proves the staged customRules path, the kicad-dru role
  path, byte-identity in the seed input, and that a marker rule in the candidate's copy reaches kicad-cli DRC on a board
  staged by the runner's own stageBoard. Satisfied.
- R-c: zone-fit is imported by no tools/pcb module; firstFitDepth takes no width; widthFloor's test now reads the
  committed board's Edge.Cuts. Shown not to matter for the search. Satisfied.
- R-d carried, R-e respected.

IMPORTANT

I-1. A refused seed is persisted as done and resumed forever, and an environmental failure walks the whole envelope
     and exits 0. tools/pcb/size-search.ts:122-124 and 137-145; tools/pcb/size-search-cli.ts:14,74-75.
     searchOutline catches any throw from runLayout and records { verdict: "refused" }. On resume, `done =
     prior.seeds.filter(...)` keeps refused seeds, so they are never re-run while the identity is unchanged; identity
     covers only input-set roles, so fixing the environment does not change it.
     Failure scenario: during the running search, the pinned engine checkout is missing or a kicad-cli/python call dies
     (disk full, a killed subprocess, an engine-load error from loadEngine, which runLayout calls per seed). Every seed at
     150x108 is recorded "refused", the search moves to 155x108, and so on through all 52 sizes in minutes, then prints
     DONE and exits 0. Relaunching after the environment is fixed RESUMES every one of those refusals and runs nothing:
     size-search.json then claims no size from 150 to 405 passes, a conclusion no engine run produced. A transient
     refusal on one seed at the true minimum size likewise makes the search skip past that size permanently.
     This is a skipped check that looks like a completed one (CLAUDE.md "A skipped check must never look like a passing
     one"). Fix direction (implementer's choice): do not resume a "refused" seed (re-run it on relaunch), and/or stop the
     search loudly when every seed at a size refuses for a reason that is not a check (a thrown error, as opposed to a
     run.json with verdict incomplete), and make the CLI's exit code distinguish "found a passing size" / "envelope
     exhausted on engine verdicts" / "stopped on refusals". The implementer's concern 2 notes the recording but not the
     resume consequence.

I-2. verifyLayoutApproval passes an approval that binds no board. tools/pcb/layout-approval.ts:47-60 and 88-99.
     readLayoutApproval silently skips every line that does not match ROW, and requires only that one row matched;
     verifyLayoutApproval checks only the rows present plus the input-set roles. Nothing requires a `kicad-pcb` row, a
     `run.json` row, or any render row.
     Failure scenario: the controller records the owner's words in LAYOUT-APPROVAL.md and, editing by hand, the kicad-pcb
     row's hash loses its backticks or a character (63 hex digits), or the row is dropped when the table is pasted. The
     line no longer matches ROW and is skipped; the input-set rows still match; verifyLayoutApproval returns []. Any
     board in runs/<seed>/ - including one edited after the verdict - then verifies as approved, which is exactly what
     the brief's "a candidate edited after approval is refused, naming kicad-pcb" is meant to prevent. Fix direction:
     require kicad-pcb and run.json rows (refuse by name when absent), and refuse a table line that starts like a row
     but does not parse rather than skipping it.

MINOR

m-1. candidateIdentity omits the seed-input board and the engine. size-search.ts:52-56 (implementer's concern 1). The
     committed .kicad_pcb that every candidate is staged from (footprints, courtyards, J19's fix) and the pinned engine
     commit are not roles, so changing either between launches resumes records made from the old one. Compliant with the
     brief's definition; worth a controller ruling before Stage B (e.g. fold seedInputBoard's sha256 and the engine
     commit into the identity), since a board edit during a long search is plausible.

m-2. Resuming with a narrower --seeds drops records. size-search.ts:123,129-131. `done` keeps only seeds in the current
     list and the record is rewritten with only those, so relaunching `--seeds 1,2` after a 1..4 run deletes seeds 3-4
     from size-search.json while their run.json copies remain under size-search-records/. Records and copies then
     disagree.

m-3. The "two sizes end to end" rule counts sizes tried, not engine runs. size-search-cli.ts:64-68. If 150x108's seeds
     all refuse or stop early and 155x108 passes, records.length is 2 and no second size is run, though the engine ran
     end to end at one size only. Step 2 requires two distinct sizes run end to end.

m-4. size-search.json is rewritten in place after every seed (size-search.ts:86-89). A kill during the write leaves a
     truncated file and the next launch refuses at JSON.parse (loudly, so not silent), losing the resume. Write to a
     temporary file and rename.

m-5. readSizeRecords coerces `failing` entries with String (size-search.ts:68): a malformed entry becomes
     "[object Object]" instead of being refused, contrary to "refuse rather than guess".

m-6. Some refusals do not say where to fix or why not defaulted: candidate.ts:134 ("... is not a size"),
     size-search.ts:108-109, 139, outline-size.ts:111. And outlineLowerBound's refusal lost its context: the old message
     named the courtyard areas and G336; the new one from outlineCandidates names only figures (outline-size.ts:126-131).

m-7. Untested seams. The CLI (OUTLINE_SEARCH lookup, its refusal, the two-sizes rule) and OUTLINE_SEARCH.lowerBound have
     no test; size-search.test.ts:48,81 types 148.3 rather than taking it from OUTLINE_SEARCH.bench.lowerBound, so a
     change to the computed first fit would not reach these tests. The RED evidence is a missing-module RED produced
     after implementation (the implementer says so), not a behavioural RED.

IMPLEMENTER'S CONCERNS AND DEPARTURES, WEIGHED
- Concern 1 (identity omits the committed board): agreed, m-1.
- Concern 2 (refusals recorded and the search moves on): agreed and more serious than stated, I-1, because of resume.
- Concern 3 (absolute paths in copied run.json): consistent with every run.json; no finding.
- Concern 4 (duration unknown): not a defect.
- Concern 5 (size-search.log at repo root): Stage B housekeeping; no finding.
- Departures 1-5 (library tables, async verifyLayoutApproval, optional options arguments, OUTLINE_SEARCH export,
  layout-approval writer): each justified; none weakens a requirement. Departure 4 keeps the board's figures out of the
  generic tool, which is the right direction.
