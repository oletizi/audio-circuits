### Task 8: Outline, mounting holes and the locked Seed pose

**Files:**
- Create: `circuits/h7-seed-bench/layout/board-geometry.ts`, `layout/outline-size.ts`.
- Test: `tests/circuits/h7-seed-bench-geometry.test.ts`.

**Interfaces:**
- Consumes: `benchSocketPoses`, `checkBenchSocketPair` (Task 7).
- Produces:
  - `OUTLINE_SIZE: { width: number; height: number; source: string }`. Until Task 10 sets it, `source` reads "provisional, for the criteria render" and the size is the search's lower bound from CR-BENCH-OUTLINE-SEARCH.
  - `benchGeometry(width: number, height: number): BoardGeometry`:
    - the rectangle outline with its origin at the top-left corner;
    - MH1-MH4 per CR-BENCH-MOUNTING, as `boardOnlyFootprints`;
    - anchors J1 and J2 at `seedPose(width, height)` (CR-BENCH-SEED-POSE), checked by `checkBenchSocketPair` before return;
    - no keep-outs other than the holes'; no cut-outs.
  - `candidateInputs(width: number, height: number): { geometry: BoardGeometry; layoutData: BenchLayoutData }`, the one source of every size-dependent input: `benchGeometry(width, height)` and `benchLayoutData(seedPose(width, height))`.
  - `BOARD_GEOMETRY_SOURCE` and `LAYOUT_DATA_SOURCE`, each `{ bench: ... }` of `candidateInputs(OUTLINE_SIZE.width, OUTLINE_SIZE.height)`.
  - `CANDIDATE_INPUTS_FOR_SIZE = { bench: candidateInputs }`, which Task 10's search reads.

- [ ] **Step 1:** Write the failing tests:
  - `the Seed's board end is flush with the right edge and its USB end faces it, at three sizes`;
  - `at each size, the Seed volumes' plan is the Seed at that size's pose`;
  - `the pair passes checkBenchSocketPair at every size`;
  - `the holes sit 5.0 from each edge`;
  - `the outline is a closed rectangle of OUTLINE_SIZE`.

  Run them and expect FAIL.
- [ ] **Step 2:** Implement. `make -C drafted/h7-seed-bench/h7-seed-bench pcb-geometry`. Run the tests and expect PASS. Record CR-BENCH-SEED-POSE and CR-BENCH-MOUNTING.
- [ ] **Step 3:** Full checks. Commit "h7 Seed bench board: outline, mounting holes and the Seed pose locked" and push.

