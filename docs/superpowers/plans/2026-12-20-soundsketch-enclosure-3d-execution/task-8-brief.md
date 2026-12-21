### Task 8: Placing the board and panel parts; the assembly STEP

**Files:**
- Create: `tools/cad/place.ts`, `tools/cad/py/assemble.py`, `tools/cad/assemble.ts`
- Test: `tests/cad/place.test.ts`, `tests/cad/assemble.test.ts`

**Interfaces:**
- Consumes: `parseTaydaTemplate`, `EnclosureSpec`, `buildEnclosure`, `PartSet`, `vendorModelPath`, `GENERATED`, `defaultKicadCli`.
- Produces:
  - `mountingSide(ref: string, footprintLayer: "F" | "B", hole: TemplateHole | null, faceSide: "F" | "B"): { side: "F" | "B"; differsFromLayer: boolean }`;
  - `boardPose(spec: EnclosureSpec, jackHoles: TemplateHole[], jackAxisHeightMm: number): Transform` (board in enclosure frame);
  - `applyModels(pcbText: string, set: PartSet): { text: string; unmodelled: string[] }` (render-only copy; never writes the fork's file);
  - `assemble(set: PartSet, out: string): { step: string; bodies: { name: string; ref: string | null }[]; unmodelled: string[]; layerOverrides: string[]; forkCommit: string }`.

Rules from the spec: the board's face side is the side its pots are on (B.Cu here); a THT part whose hole is on side A sits on the face side whatever its footprint layer, and is listed in `layerOverrides`. The board's position comes from the jacks: each NMJ6HCD2's front face on its side wall's inner face and its axis on the side hole's axis (axis height from Neutrik's drawing, cited in the part set or vendor manifest). Panel parts sit on their template holes, seated per their model's origin. Bodies are named `<ref>` or `<role>@hole<n>`, so Onshape shows them by name. `forkCommit` is `git -C .tools/soundsketch rev-parse HEAD`.

- [ ] **Step 1: Write the failing tests**: `mountingSide` puts SW1 (F.Cu footprint, hole on A, face B) on B with `differsFromLayer: true`; `boardPose` from two side holes at a known height gives that height ± 0.01; `applyModels` reports a footprint with no model and no entry in `unmodelled`; `assemble` on the Digi-Key set writes a STEP whose bodies include every POT, SW, J and the three panel roles, and `unmodelled` lists every footprint without a model.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS. Open the STEP's body list and confirm the names.
- [ ] **Step 5: Commit** "CAD: place the SoundSketch board and panel parts; assembly STEP".

