### Task 2: Reading a STEP under KiCad's transform, and checking a footprint's model

**Files:**
- Create: `tools/cad/py/step_geometry.py`, `tools/cad/geometry.ts`, `tools/cad/check-model.ts`, `cad/models/expectations.json`
- Test: `tests/cad/geometry.test.ts`, `tests/cad/kicad-reference.test.ts`, `tests/cad/check-model.test.ts`

**Interfaces:**
- Consumes: `runCadJson`.
- Produces:
  - `interface Transform { offset: Vec3; rotate: Vec3; scale: Vec3 }`, `type Vec3 = readonly [number, number, number]`, `IDENTITY`.
  - `runGeometry(step: string, t?: Transform): Geometry` where `Geometry = { bbox: [x0,y0,z0,x1,y1,z1]; levels: Level[]; narrowFaces: {x,y,z}[] }`, `Level = { z; x0; y0; x1; y1; faces; broadFaces }`, in footprint coordinates (footprint y = −model y).
  - `interface DimCheck { axis: "x" | "y" | "z"; end: "min" | "max" | "size"; mm: number; cite: string }`; `checkDims(g: Geometry, checks: readonly DimCheck[], tolMm?: number): string[]` (failures; default tolerance 0.05 mm, stated in the message);
  - `checkModel(footprintPath: string, modelPath: string, t: Transform, expect?: Expectation): ModelCheck` where `ModelCheck = { ok: boolean; failures: string[] }` and `Expectation = { seat_mm: number; datums: { z_mm: number; what: string }[]; note: string }` read from `cad/models/expectations.json` by footprint name.

Transform order, as KiCad applies it: scale; then the negated rotation angles about X, then Y, then Z; then the offset; footprint Y is the negation of model Y. A pin is a cluster of faces under 2.5 mm across that reaches the board; a broad face is at least 3 mm in X and Y.

- [ ] **Step 1: Write the failing tests.**
  - `geometry.test.ts`: generate a 10×6×4 box with CadQuery in the test (via a `tools/cad/py/fixture_box.py` that writes a STEP to a given path); `runGeometry` reports `bbox` `[−5,−3,0,5,3,4]` within 0.01; with `rotate [0,0,90]` the X and Y extents swap.
  - `kicad-reference.test.ts`: an asymmetric fixture model on a one-footprint board, exported with `kicad-cli pcb export step` under rotations about each axis and one combined; `runGeometry` on the source model with the same `Transform` matches the exported part's bounding box within 0.05 mm. `kicad-cli` comes from `defaultKicadCli()` in `lib/kicad/install.ts`.
  - `check-model.test.ts`: a fixture footprint with two THT pads and a model with pins at those pads passes; moving one pin 1 mm fails with a message naming the pad; a model whose seat is 2 mm above the board fails unless `expectations.json` says `seat_mm: 2`.
- [ ] **Step 2: Run** `bun test tests/cad`. Expected: FAIL.
- [ ] **Step 3: Implement** the four files. `check-model` also accepts a library directory and checks every footprint in it.
- [ ] **Step 4: Run** `bun test tests/cad`. Expected: PASS.
- [ ] **Step 5: Commit** "CAD: read STEP geometry under KiCad's transform; check models against footprints".

