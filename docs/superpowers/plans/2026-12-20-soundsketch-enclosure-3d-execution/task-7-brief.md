### Task 7: Part sets

**Files:**
- Create: `tools/cad/part-set.ts`, `docs/soundsketch/enclosure/parts-digikey.json`
- Test: `tests/cad/part-set.test.ts`

**Interfaces:**
- Produces: `interface PartSet { name: string; board: Record<string, { model: string; source: "generated" | "vendor" | "kicad" }>; panel: { hole: number; role: string; model: string }[]; note: string }`; `loadPartSet(file: string, boardRefs: readonly string[], holes: readonly TemplateHole[]): PartSet`.

`parts-digikey.json` maps POT1-6, SW1-3, LED1-2, J2/J4/J5/J9, J6/J7 and the Daisy Seed (as a board entry on J6/J7) to models from Tasks 3-5, and each panel hole (footswitches 6-7, DC jack 14) to its model, per `docs/soundsketch/bom/`. Parts that keep KiCad's own library model (the SMD parts) are `source: "kicad"`. Adding a set is adding a file.

- [ ] **Step 1: Write the failing tests**: `refuses a board ref the board does not have`; `refuses a model name no registry knows`; `refuses a template hole index that does not exist`; `the Digi-Key set loads against the SoundSketch board and template`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** "CAD: part sets; the SoundSketch Digi-Key set".

