### Task 10: Size search, place and route, and the owner's verdict

**Files:**
- Create: `tools/pcb/candidate.ts`, `tools/pcb/size-search.ts`, `tools/pcb/size-search-cli.ts` (`<board-dir> --seeds 1,2,3,4`; writes `<board-dir>/size-search.json`).
- Create: `tools/pcb/layout-approval.ts`.
- Modify: `tools/pcb/run-layout.ts`. Its pre-engine half becomes `preflightLayout`, which `runLayout` calls first, so the test below runs the runner's own code and no copy of it.
- Modify: `.gitignore` (`size-search/` under a board directory).
- Modify: `circuits/h7-seed-bench/layout/outline-size.ts` (the found size and its source).
- Create in `drafted/h7-seed-bench/h7-seed-bench/`:
  - `size-search.json`;
  - `size-search-records/<W>x<H>/<seed>/run.json`;
  - `runs/<seed>/` for the shown candidates (renders and `run.json`);
  - `LAYOUT-APPROVAL.md`.
- Test: `tests/pcb/size-search.test.ts`, `tests/pcb/size-search-integration.test.ts`, `tests/pcb/layout-approval.test.ts`.

**A candidate is one coherent input bundle.** The committed runner does not apply a board's geometry. Its consumers otherwise resolve the board's own configuration:
- `verifyApproval` looks rows up by `path.relative(config.dir, file)` (`approval-record.ts:61`);
- `loadBoardGeometry` reads `BOARD_GEOMETRY_SOURCE` (`geometry-source.ts`);
- `prepareSeedInput` stages the existing board and checks its locks (`run-stage.ts`).

So every size-dependent input of a candidate comes from one (W, H) through `CANDIDATE_INPUTS_FOR_SIZE` (Task 8):
- the geometry actually written to the staged board: Edge.Cuts, the mounting holes, and the socket pair relocated and locked;
- the Seed body, USB and debug volumes, from that candidate's pose;
- all of it bound in that run's input set.

The criteria files are copied byte-identical and the approval record unchanged, beside the staged board under the same names, so `verifyApproval` matches each row by its approved name and sha256. The approval record is never edited.

**Interfaces:**
- Consumes: `runLayout(config, seeds)` (`tools/pcb/run-layout.ts`); `CANDIDATE_INPUTS_FOR_SIZE` (Task 8).
- Produces:
  - `stageCandidate(config: PcbBoardConfig, width: number, height: number, dir: string): Promise<PcbBoardConfig>`. It:
    - copies the project, rules, sheets, library tables, criteria files and `APPROVAL.md` into `dir`, byte-identical;
    - writes `candidate-inputs.json` and a `candidate-inputs.ts` exporting `BOARD_GEOMETRY_SOURCE` and `LAYOUT_DATA_SOURCE` from it;
    - writes the staged `pcb-board.json`, its criteria relative to `dir` and its `geometry` and `layoutData` naming `candidate-inputs.ts`;
    - writes the candidate's geometry onto the staged board with the `pcb-geometry` writer;
    - refuses by name a geometry module without `CANDIDATE_INPUTS_FOR_SIZE`.
  - `preflightLayout(config: PcbBoardConfig, seed: number): Promise<LayoutPreflight>`: approval verification, staging, `prepareSeedInput`, the lock check and the input set. It stops before the placement engine's call. `LayoutPreflight` carries the staged seed input path and the `InputSet`.
  - `candidateIdentity(set: InputSet): string`, the sha256 of the sorted role-to-sha256 map.
  - `outlineCandidates(lowerBound: number, panelSide: number, maxDepth: number, stepMm: number): readonly { width: number; height: number }[]`. `height` is `panelSide`; `width`, the depth, ascends in `stepMm` steps from `ceil(lowerBound / panelSide)` to the next multiple of `stepMm`, up to and including `maxDepth`; `lowerBound` is an area in mm². It refuses a `lowerBound` whose first depth already exceeds `maxDepth`, naming both figures.
  - `searchOutline(config: PcbBoardConfig, candidates, seeds: readonly number[]): Promise<readonly SizeRecord[]>`. Per candidate it stages under `<board-dir>/size-search/<W>x<H>/` with `stageCandidate`, runs `runLayout`, and stops at the first candidate with a passing run.
    - It resumes only a record whose `identity` equals the candidate's current `candidateIdentity`. A record that exists but does not match is discarded and the candidate re-run, and that is logged. A directory existing is never enough.
  - `interface SizeRecord { width; height; identity: string; seeds: readonly { seed: number; verdict: "pass" | "fail" | "refused"; failing: readonly string[] }[] }`.
  - `readLayoutApproval(file: string): LayoutApproval` and `verifyLayoutApproval(config: PcbBoardConfig, approval: LayoutApproval): readonly string[]`. The latter returns each role whose sha256 differs, `kicad-pcb`, `run.json` and the renders included.

**Why the engine is not in `bun test`.** A pinned-engine run on the prototype board ran for more than 80 minutes without finishing. So the integration test runs the real runner through every step up to the engine's own call: configuration, approval verification, staging, outline and anchor writing, locks, volumes, input-set binding and the pre-engine checks. It asserts that all of them describe the same candidate. Running the engine end to end at two sizes is a one-off nohup step (Step 2), with its records committed.

- [ ] **Step 1:** Write the failing tests:
  - `size-search-integration.test.ts`, on a scratch copy of the bench board directory at two distinct sizes, through `stageCandidate` and `preflightLayout`:
    - `the staged board's Edge.Cuts, mounting holes and locked J1/J2 are that size's`, the pair passing `checkBenchSocketPair`;
    - `the input set's anchors, keep-outs, volumes and bench-frame roles hash that size's candidate inputs, and the two sizes' identities differ`;
    - `verifyApproval passes on the staged configuration with the approval record byte-identical`;
    - `a staged criterion changed by one byte is refused by verifyApproval, naming its file`;
  - `size-search.test.ts`:
    - `candidates are 108 mm on the panel side and ascend in depth in 5 mm steps, none past 406.4 mm`;
    - `a lower bound needing more than 406.4 mm of depth is refused, naming both figures`;
    - `a geometry module without CANDIDATE_INPUTS_FOR_SIZE is refused`;
    - `the search stops at the first passing size and records every failing size's failing checks`, with the engine half of `runLayout` replaced by a stub taking a size-to-verdict table;
    - `a record whose identity does not match is re-run, not resumed`;
  - `layout-approval.test.ts`:
    - `a candidate edited after approval is refused, naming kicad-pcb`;
    - `a policy edit with the board bytes unchanged is refused, naming policy`.

  Run them and expect FAIL. Implement. Expect PASS. Commit "PCB tooling: coherent size-search candidates, layout preflight and layout approval records" and push.
- [ ] **Step 2:** Run the search: `nohup bun tools/pcb/size-search-cli.ts drafted/h7-seed-bench/h7-seed-bench --seeds 1,2,3,4 > size-search.log 2>&1 &`. It is resumable by identity. The engine must run end to end at at least two distinct sizes: if the first candidate passes, the next larger is run as well. Commit `size-search.json` and each size's `run.json` under `size-search-records/`. Set `OUTLINE_SIZE` from it with its source, and record CR-BENCH-OUTLINE-SEARCH with the figures.
- [ ] **Step 3:** At that size: `make -C drafted/h7-seed-bench/h7-seed-bench pcb-geometry`, then `pcb-run SEEDS="1 2 3 4 5 6 7 8"` (nohup). A candidate is shown only when every check passes:
  - DRC errors 0;
  - unconnected 0;
  - model mismatches 0;
  - anchors unmoved;
  - kept parts;
  - heights;
  - volumes;
  - faces;
  - the policy.

  A failing candidate is reported with its numbers. Copper is never edited.
- [ ] **Step 4:** Show the owner each passing candidate, one message each: the bench view first, then the other views, then only *"What is your verdict on this layout of the bench board?"* Every passing candidate is shown; none is ranked. Record the owner's words in `LAYOUT-APPROVAL.md` against the full input set, `run.json` and each render's sha256. Changes asked for go back through Task 9's inputs or a re-run. An owner hand-edit is recorded as theirs and re-checked; the checks report and do not refuse, and any waived requirement is named.
- [ ] **Step 5:** Full checks. Commit "h7 Seed bench board: routed candidates and the owner's verdict" and push.

