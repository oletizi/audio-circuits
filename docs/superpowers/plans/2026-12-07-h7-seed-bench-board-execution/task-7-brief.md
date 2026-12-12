### Task 7: The bench board populated, the Seed pair and the bench layout data

**Files:**
- Create in `drafted/h7-seed-bench/h7-seed-bench/`:
  - `h7-seed-bench.kicad_pro` with the fab standard and net classes (power nets in `Power`), as the prototype's project is held by `tools/pcb/fab-standard.ts`;
  - `h7-seed-bench.kicad_pcb`, populated by `make pcb-update` from the approved schematic;
  - `fp-lib-table` naming `h7_seed_bench`;
  - `pcb-board.json`: `basename`, `fabFloor`, `projectLibraries`, `model`, `modelBoard: "bench"`, `geometry`, `geometryBoard: "bench"`, `layoutData`, `pourSubject` (GND, 3V3_PROTO, U1);
  - `Makefile`;
  - `model-partition.json`.
- Create: `circuits/h7-seed-bench/layout/`:
  - `seed.ts`: the Seed's Rev7 geometry, transcribed with citations from `docs/h7-seed-prototype/seed-measurements.md` and its STEP figures, NOT imported;
  - `seat.ts`;
  - `heights.ts`: the entries for every footprint on the bench board, each copied with its source from the fork's `layout/heights.ts`, plus the junctions (a fitted TSW header's height, fetched), the test pads and the loops;
  - `volumes.ts`;
  - `layout-data.ts`;
  - `model-boards.ts`: as `circuits/h7-seed-prototype/layout/model-boards.ts:21-37`, partition `{ bench: every ref }`, board-only `MountingHole_3.2mm_M3`.
- Test: `tests/circuits/h7-seed-bench-seed.test.ts`, `tests/circuits/h7-seed-bench-board.test.ts`.

**Interfaces:**
- Produces:
  - `benchSocketPoses(j1: SocketPose): { J1: SocketPose; J2: SocketPose }`;
  - `checkBenchSocketPair(pair: SocketPair, where: string): void`. It refuses unless both sockets are on F.Cu, the rows are parallel and 15.24 apart, J1 pad 1 is across from J2 pad 20, and J2's row is counter-clockwise (CR-BENCH-SEED-HANDEDNESS). Each refusal names the pads' positions.
  - `BENCH_SEATED = { zPcbBottom: 8.52, zBottomParts: 6.55, source }`.
  - `benchSeedVolumes(j1: SocketPose): readonly MechanicalVolume[]`, three volumes, each permitting J1 and J2 only:
    - the Seed's body and its bottom-side parts;
    - the straight USB Type-C plug in front of the Seed's receptacle (the largest body per the USB Type-C specification, as the prototype's `straightUsbPlugVolume` cites);
    - the 2 × 5 1.27 mm cable connector over the debug header, to the cited body height.
  - `benchLayoutData(j1: SocketPose): BenchLayoutData`, with `bench: { thickness: 1.6, tolerance: 1.0, fittedFace: "top", source }` and the volumes from `benchSeedVolumes(j1)`. It is a function of the pose, so every size-dependent input comes from one place (Task 8 assembles `LAYOUT_DATA_SOURCE` from it).

- [ ] **Step 1:** Write the failing tests:
  - `h7-seed-bench-seed.test.ts`:
    - `contract pins 1 and 40 land where the Seed's own pins 1 and 40 do, plugged chip side up`;
    - `the prototype's underside handedness, moved to the top face, is refused` (Review Focus 3);
    - `rows 15.00 apart are refused`;
    - `BENCH_SEATED derives 8.52 and 6.55 from the socket's cited figures`;
    - `each volume cites a fetched source and permits only J1 and J2`;
  - `h7-seed-bench-board.test.ts`:
    - `the board agrees with the model` (`boardAgainstModel`: empty mismatch lists, every pad netted);
    - `DRC parity with the schematic is clean (unrouted)`;
    - `the fab standard holds on the .kicad_pro`;
    - `the layout data loads as the bench profile`.

  Run them and expect FAIL.
- [ ] **Step 2:** Implement. `make -C drafted/h7-seed-bench/h7-seed-bench pcb-update`, then `pcb-model-check` and `pcb-model-partition`. Run the tests and expect PASS. Record CR-BENCH-FRAME and CR-BENCH-SEED-HANDEDNESS, with the handedness derivation written out step by step.
- [ ] **Step 3:** Full checks. Commit "h7 Seed bench board: board populated from its pages; the Seed pair and the bench layout data" and push.

