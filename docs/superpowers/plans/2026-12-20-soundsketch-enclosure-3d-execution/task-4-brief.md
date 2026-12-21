### Task 4: Datasheet-built models for the board-mounted parts

**Files:**
- Create: `tools/cad/generated.ts`, `tools/cad/py/gen/<part>.py` per part, `cad/models/generated/<part>.step` (committed output)
- Modify: `make/cad.mk` (`cad-models:` also regenerates)
- Test: `tests/cad/generated.test.ts`

**Interfaces:**
- Consumes: `DimCheck`, `checkDims`, `runGeometry` (Task 2).
- Produces: `interface GeneratedModel { name: string; file: string; generator: string; exact: string[]; approximate: string[]; omitted: string[]; checks: DimCheck[] }`; `GENERATED: readonly GeneratedModel[]`; `checkGenerated(m: GeneratedModel): string[]` (failures; tolerance 0.05 mm).

Parts, each from the datasheet of the part on `docs/soundsketch/bom/` (Digi-Key set): **Alpha RV16AF-41-15R1-B10K** pot (Alpha 16 mm metal shaft series datasheet, RV16AF-41 outline; origin on the shaft axis at the board surface); **Dailywell 1MS3T2B1M1QES** toggle (Dailywell 1M series); **5 mm and 3 mm round LEDs** (Tayda A-7956 and A-261 listings or their datasheets); **Sullins PPTC201LFBN-RC** socket; **Davies 1510-style knob** (Tayda A-7156 dimensions). Every generator's docstring and its `GeneratedModel` entry list exact (with page), approximate and omitted features. Footprints that will carry these models get an `expectations.json` entry where the seat is not 0 (the pot rides on its legs).

- [ ] **Step 1: Write the failing tests**: one `test.each(GENERATED)` asserting `checkGenerated(m)` is empty and every check has a non-empty `cite`; one asserting every entry has non-empty `exact` and that `omitted` is an array (possibly empty, but present); one asserting each committed `.step` regenerates byte-identical or within geometry tolerance from its generator.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the registry and generators; run `make cad-models`.
- [ ] **Step 4: Run** `bun test tests/cad/generated.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** "CAD: datasheet-built models for SoundSketch's board-mounted parts".

