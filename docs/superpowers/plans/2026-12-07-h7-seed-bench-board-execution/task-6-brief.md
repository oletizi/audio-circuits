### Task 6: An enclosure-free mechanical profile in the shared tooling

The checks assume a box today:
- `layoutData` requires `box` (`tools/pcb/layout-data.ts:48-54, 103-113`);
- `layoutCheckInputs` always builds `boxRules` (`layout-check-inputs.ts:49-53`);
- `faceRoom` judges against the panel and the back plate (`height-check.ts:51-80`);
- `seedFindings` judges the Seed against the back plate (`height-pairs.ts:161-184`);
- `inputSet` binds `box` (`input-set.ts:129-140`);
- `renderBoard` draws no view without one (`render-board.ts:55-56`).

**Files:**
- Modify: `tools/pcb/layout-data.ts`, `height-rules.ts`, `height-check.ts`, `height-pairs.ts`, `volume-check.ts`, `layout-check-inputs.ts`, `run-checks-layout.ts`, `input-set.ts`, `box-view.ts`, `render-board.ts`.
- Create: `tools/pcb/face-check.ts`.
- Create: `tests/fixtures/pcb/box-profile-golden/`: before any code change, the box profile's results on two boards. (a) pt2399-core's routed fixture with `tests/fixtures/pcb/layout-checks/pt2399-layout-data.json`. (b) A scratch copy of the prototype's committed board with its layout data. Captured: `heightsFit`, `volumesClear` and `notFittedKept` findings, and `inputSet`'s role names and sha256s.
- Create: `tests/fixtures/pcb/layout-checks/bench-layout-data.json` (test figures, stated as such in that directory's NOTES).
- Test: `tests/pcb/mechanical-profile.test.ts`, `tests/pcb/face-check.test.ts`.

**Interfaces:**
- Produces:
  - `type LayoutData = BoxLayoutData | BenchLayoutData`. Both carry `volumes`, `outlines`, `heights` and `population`. `BoxLayoutData` has `box: LayoutBox` as today. `BenchLayoutData` has `bench: BenchFrame`, where `interface BenchFrame { thickness: number; tolerance: number; fittedFace: "top"; source: string }`. CR-BENCH-PROFILE-SHAPE governs which is which.
  - `interface FrameRules { undersideZ: number; tolerance: number }` and `interface EnclosureRules { inside; panelZ; lipTopZ; rimZ; backPlateZ; lipBandWidth }`, split from today's `BoxRules`.
  - `type MechanicalProfile = { kind: "box"; frame: FrameRules; enclosure: EnclosureRules } | { kind: "bench"; frame: FrameRules; fittedFace: "top" }`, from `profileRules(data: LayoutData, where: string): MechanicalProfile`.
  - `heightsFit(boardPath, rules, profile, volumes, options)` and `volumesClear(boardPath, volumes, rules, profile, options)` take the profile in place of `BoxRules`.
  - Under `bench`:
    - no face-room finding is made, and the check's detail names what was not judged: "face rooms (no enclosure, G333)";
    - pot bodies, lead over body, the Seed's bottom-side parts and every volume are judged as before, in the frame's z;
    - `throughPanel`, `openFits`, `referenceFit` and `hungBoards` must be empty or the heights refuse, naming the key ("an enclosure notion under the bench profile");
    - `heights.seed` must carry `side: "top" | "bottom"`. A top-side Seed is judged against the board's top-face parts under its plan, and has no back-plate finding.
  - `partsOnFace(boardPath: string, refs: readonly string[], face: "top"): string[]` in `face-check.ts`.
  - `layoutChecks(ctx)` returns the six box checks unchanged under `box`. Under `bench` it returns: anchors-unmoved, kept-parts, heights, volumes, `faces` (the seed-default fitted parts, every model part not in `notFitted["seed-default"]` nor in an unchosen option), policy, model-parity-drc.
  - `inputSet` binds the role `bench-frame` in place of `box` under `bench`.
  - `renderBoard` draws the bench view (outline, holes, the Seed's outline, volumes, courtyards) under `bench`.

- [ ] **Step 1:** Write `tests/fixtures/pcb/box-profile-golden/` from the unmodified code, with a committed script `tests/pcb/box-profile-golden.ts` that writes it. Commit the golden before any change: "PCB tooling: box-profile golden results before the bench profile". Push.
- [ ] **Step 2:** Write the failing tests:
  - `mechanical-profile.test.ts`, the spec's three named tests:
    - `a bench fixture with no enclosure data passes`: pt2399's routed fixture under `bench-layout-data.json`; the verdicts pass and the details name the judgements not made;
    - `a fixture with a body or access obstruction still fails`: a tall part moved under the bench Seed's plan fails heights (its bottom-side parts); a part moved into an access volume fails volumes;
    - `the box profile's results are unchanged`: equal to the golden, both boards;
  - and the refusals:
    - `layout data with both box and bench, or neither, is refused`;
    - `a bench heights record with throughPanel entries is refused`;
    - `a bench Seed record without side is refused`;
  - `face-check.test.ts`: `a fitted part on B.Cu fails the face check; an unfitted SMD codec part there passes` (Review Focus 5).

  Run them and expect FAIL.
- [ ] **Step 3:** Implement. Run the new tests and every existing `tests/pcb` test, and expect PASS with no existing test edited.
- [ ] **Step 4:** Full checks. Commit "PCB tooling: an enclosure-free mechanical profile and a face check; box results unchanged" and push.

