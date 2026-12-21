# SoundSketch 3D Fit Model Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A re-runnable CAD facility that drills a Tayda 125B to SoundSketch's template, places the board and every part, measures how each part meets its hole against published-tolerance limits, and exports one STEP for Onshape.

**Architecture:** TypeScript orchestration under `tools/cad/` (bun) drives Python scripts under `tools/cad/py/` that run in a pinned CadQuery environment at `.tools/cad`. KiCad (`kicad-cli pcb export step`) supplies the board with its library models; generated models are committed under `cad/models/`; manufacturer models are downloaded by checksum into `.tools/cad-models/`. SoundSketch's inputs (part sets, enclosure rules) live under `docs/soundsketch/enclosure/`.

**Tech Stack:** bun + TypeScript, CadQuery on OpenCascade (Python 3.13, exact lock), KiCad 10 `kicad-cli`.

**Spec:** `docs/superpowers/specs/2026-12-20-soundsketch-enclosure-3d-design.md`

## Global Constraints

- **No reference to any private repository**, in code, comments, docs, commit messages or test data: no paths, branch names, commit ids, "ported from" notes. The owner's existing CAD code is source material the controller supplies at dispatch; what lands here is this repository's own code.
- Every model and limit cites a public source: a manufacturer datasheet or drawing, KiCad's libraries, a published standard, or this repository.
- Third-party STEP files are **never committed**: downloaded from the manufacturer URL into `.tools/cad-models/` (gitignored), verified by sha256.
- Imports are explicit relative paths with the `.ts` extension (`CLAUDE.md`, "Imports").
- Code files at most 500 lines. No fallbacks or defaults for missing data: throw, naming what is missing, where to fix it, and why it is not defaulted.
- Tests live under `tests/` (bunfig `root = "tests"`). A test that needs the CAD environment, KiCad or `.tools/soundsketch` **fails** with the make target to run; it never skips.
- The fork's `Soundsketch.kicad_pcb` is never edited. Models are applied to a render-only copy.
- No acceptance limit is authored by the implementer. Limits are published tolerances (cited) or values in `enclosure.json` that the owner confirmed. A check with no limit reports "no limit", never a pass.
- Commit and push after each task. No AI attribution in commit messages. No `#` inside Bash heredocs or multi-line quoted arguments; write commit messages to a file and use `git commit -F`. No `sed` for writing.
- The execution record goes to `docs/superpowers/plans/2026-12-20-soundsketch-enclosure-3d-execution/`, committed (`CLAUDE.md`).

## Review Focus

1. **A manufacturer URL that has moved or a file that changed** must fail the fetch with the URL, the expected and actual sha256, and the manifest line to update; never fall back to a cached or different file. (Task 3)
2. **A board footprint with no model and no part-set entry** must appear in the report as unmodelled with its reference, not vanish from the assembly. (Task 8)
3. **A malformed template line** (four fields missing, unknown side letter, non-numeric diameter) must be refused with its line number. (Task 6)
4. **A vendor model whose origin is not where its manifest says** (some distributors' models sit offset from the footprint origin) must fail the model's dimension checks rather than place the part off its hole. (Tasks 3, 4)
5. **A stale fork checkout**: the report must name the fork commit the board came from, so two reports from different board revisions cannot be confused. (Task 10)

---

## File Structure

| Path | Responsibility |
| --- | --- |
| `cad.lock` | Exact `pip freeze` of the CAD environment |
| `make/cad.mk` | `make cad`, `make cad-models`, `make soundsketch-enclosure` entry points |
| `tools/cad/acquire.ts` | Build `.tools/cad` from `cad.lock`, stamped with its sha256 |
| `tools/cad/env.ts` | `requireCad`, `runCadJson`: find the environment, run a script, parse JSON |
| `tools/cad/geometry.ts` + `py/step_geometry.py` | Read a STEP: bounding box, horizontal levels, pin ends, under a KiCad model transform |
| `tools/cad/check-model.ts` | A footprint's model against its pads, seat and datums |
| `tools/cad/vendor.ts` + `cad/models/vendor.json` | Manufacturer model manifest and checksum-verified fetch |
| `tools/cad/generated.ts` + `cad/models/generated/*.py, *.step` | Datasheet-built models and their cited dimension checks |
| `tools/cad/simple.ts` + `py/simple_body.py` | One-solid companions for Onshape |
| `tools/cad/template.ts` | Parse a Tayda Box Tool template |
| `cad/enclosures/tayda-125B.json` + `py/enclosure.py` | 125B dimensions (cited) and the drilled-enclosure generator |
| `tools/cad/part-set.ts` | Load a part set: board refs and template holes to models |
| `tools/cad/place.ts` + `py/assemble.py` | Board frame, mounting side, board position, panel placement; assembly STEP |
| `tools/cad/tolerance.ts` + `cad/tolerances.json` | Published tolerances and worst-case stack-ups |
| `tools/cad/fit.ts` + `py/fit_check.py` | Measure the fit; judge against limits |
| `tools/cad/report.ts` | `fit-report.md` |
| `tools/cad/render.ts` | Contact sheet of the assembly |
| `tools/soundsketch/enclosure.ts` | `bun tools/soundsketch/enclosure.ts <part-set>`: the whole run |
| `docs/soundsketch/enclosure/` | Part sets, `enclosure.json`, committed report |
| `docs/cad.md` | How to set up and run the facility |

---

### Task 1: The pinned CAD environment

**Files:**
- Create: `cad.lock`, `make/cad.mk`, `tools/cad/acquire.ts`, `tools/cad/env.ts`
- Modify: `Makefile` (include `make/cad.mk`), `.gitignore` (already ignores `.tools/`; confirm)
- Test: `tests/cad/env.test.ts`

**Interfaces:**
- Produces: `cadEnvDir(): string` (`CAD_ENV` or `<repo>/.tools/cad`); `requireCad(dir?: string): { dir: string; python: string; lockSha: string }`; `runCadJson(script: string, args: readonly string[]): unknown` (runs `tools/cad/py/<script>`, strips `PYTHONHOME`/`PYTHONPATH`, parses the last stdout line as JSON, throws with the stderr tail on non-zero exit).

`cad.lock` pins `cadquery==2.8.0` and `cadquery-ocp==7.9.3.1.1` with their full dependency freeze, plus `pillow` for contact sheets. Interpreter: Python 3.13 (`CAD_PYTHON`, default `/opt/homebrew/bin/python3.13` on darwin via a per-platform candidate list like `lib/kicad/install.ts`; refuse naming `CAD_PYTHON` if absent).

- [ ] **Step 1: Write the failing tests** in `tests/cad/env.test.ts`:
  - `requireCad refuses a missing environment and names make cad`: `expect(() => requireCad(tmpdir)).toThrow(/make cad/)`.
  - `requireCad refuses an environment stamped from another lock`: a tmp dir with `.venv/bin/python` and a `.cad-built` stamp of `"0".repeat(64)` → `toThrow(/different cad.lock/)`.
  - `the built environment imports cadquery`: `runCadJson("probe.py", [])` returns `{ cadquery: "2.8.0" }` (create `tools/cad/py/probe.py` printing that JSON).
- [ ] **Step 2: Run** `bun test tests/cad/env.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement** `tools/cad/acquire.ts` (venv from `CAD_PYTHON`, `pip install --no-deps -r cad.lock`, stamp written only after success, unchanged stamp is a no-op, changed lock rebuilds from scratch), `tools/cad/env.ts`, `make/cad.mk` with `cad:` running `bun tools/cad/acquire.ts`.
- [ ] **Step 4: Run** `make cad && bun test tests/cad/env.test.ts`. Expected: PASS; a second `make cad` prints "already built".
- [ ] **Step 5: Commit** "CAD environment: CadQuery pinned in cad.lock, built by make cad".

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

### Task 3: Manufacturer models, fetched by checksum

**Files:**
- Create: `cad/models/vendor.json`, `tools/cad/vendor.ts`
- Modify: `make/cad.mk` (`cad-models:` runs `bun tools/cad/vendor.ts --all`), `.gitignore` (`.tools/` already covers `.tools/cad-models/`; confirm)
- Test: `tests/cad/vendor.test.ts`

**Interfaces:**
- Consumes: `Transform`, `DimCheck`, `checkDims`, `runGeometry` (Task 2).
- Produces: `interface VendorModel { name: string; mpn: string; manufacturer: string; url: string; sha256: string; fetched: string; terms: string; transform: Transform; checks: DimCheck[] }`; `loadVendorManifest(file?: string): VendorModel[]`; `vendorModelPath(name: string): string` (fetches if absent; verifies sha256 on every call; throws on mismatch with URL, expected, actual, and "update cad/models/vendor.json").

Entries, each with the manufacturer's public URL, found and fetched in this task: **Neutrik NMJ6HCD2** (neutrik.com product page download), **Electrosmith Daisy Seed** (the 3D model linked from Electrosmith's Seed documentation; record which Seed revision it models), **Hammond 1590N1** (hammfg.com). `terms` is what the download page shows, verbatim, or `"none shown"`. Each entry's `checks` hold at least the overall body size from the part's datasheet, so an offset origin fails (Review Focus 4).

**The Daisy Seed entry's checks are the Seed3's**, from Electrosmith's Seed3 datasheet: board outline, header row positions and pin length below the board. If Electrosmith's downloadable model is of an earlier Seed and fails them, it is not used; a Seed3 model is generated in Task 4 from the datasheet instead, and the manifest entry says why.

- [ ] **Step 1: Write the failing tests**: `a checksum mismatch is refused with both hashes and the URL` (manifest fixture pointing at a local `file://` path with a wrong sha); `an unknown name is refused, listing the known names`; `every manifest entry downloads and matches its sha256` (network; fails loudly offline, naming `make cad-models`); `every manifest entry passes its dimension checks`.
- [ ] **Step 2: Run** `bun test tests/cad/vendor.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `vendor.ts`; fetch each model once, record sha256 and date in `vendor.json`.
- [ ] **Step 4: Run** the tests. Expected: PASS.
- [ ] **Step 5: Commit** "CAD: manufacturer models fetched by checksum (NMJ6HCD2, Daisy Seed, Hammond 1590N1)".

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

### Task 5: Datasheet-built panel parts, and simple companions

**Files:**
- Create: generators and STEPs for **Tayda A-660** (5 mm bezel), **A-661** (3 mm bezel), **A-2237** and **A-6729** (DC jacks), **A-7904** (footswitch); `tools/cad/simple.ts`, `tools/cad/py/simple_body.py`, `cad/models/simple/*.step`
- Test: extend `tests/cad/generated.test.ts`; create `tests/cad/simple.test.ts`

**Interfaces:**
- Consumes: `GeneratedModel`, `DimCheck`, `vendorModelPath`.
- Produces: `interface SimpleModel { detailed: string; file: string; offset: Vec3 }`; `SIMPLE: readonly SimpleModel[]`; `checkSimple(m: SimpleModel): string[]`: the simple file is exactly one valid closed solid and its bounding box matches the detailed model's within 0.05 mm at every end and is never smaller.

Panel parts' origin is the bushing axis at the wall's outer face (or the seating face their datasheet names); the generator records which. Where a Tayda listing gives no dimension a check needs (for example a DC jack's lug envelope), the part is generated with that feature listed under `omitted`, and the report will say so; it is not guessed.

- [ ] **Step 1: Write the failing tests** (`checkGenerated` for the five new parts; `checkSimple` for every simple companion; a two-solid fixture fails `checkSimple` naming the count).
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** "CAD: panel-part models and one-solid companions for Onshape".

### Task 6: The 125B, drilled to the template

**Files:**
- Create: `tools/cad/template.ts`, `cad/enclosures/tayda-125B.json`, `tools/cad/py/enclosure.py`, `tools/cad/enclosure.ts`
- Test: `tests/cad/template.test.ts`, `tests/cad/enclosure.test.ts`

**Interfaces:**
- Produces: `type Side = "A" | "B" | "C" | "D" | "E"`; `interface TemplateHole { line: number; side: Side; dia: number; x: number; y: number }`; `parseTaydaTemplate(text: string): TemplateHole[]`; `interface EnclosureSpec { name: string; outer: Vec3; wall_mm: number; lid_mm: number; inner_radius_mm: number; draft_deg: number; sides: Record<Side, SideFrame>; cite: Record<string, string> }`, `SideFrame = { origin: Vec3; xAxis: Vec3; yAxis: Vec3; outward: Vec3 }`; `buildEnclosure(spec: EnclosureSpec, holes: TemplateHole[], out: string): { body: string; lid: string }`.

`tayda-125B.json` takes outer size 122 × 66 × 39.5 mm and every other dimension from Tayda's published 125B drawing, each cited in `cite`. **The `sides` frames come from Tayda's Box Tool documentation**, cited; the face frame must reproduce `docs/soundsketch/scripts/drill-check.py`'s result (face y matches board y flipped). If Tayda's documentation does not state a side's axes, stop and report it; do not infer.

- [ ] **Step 1: Write the failing tests**: `parses the SoundSketch template into 18 holes` (from `docs/soundsketch/drill/tayda-125B-soundsketch.txt`: 13 on A, 1 on B, 2 on C, 2 on E); `refuses a malformed line with its line number` (three fields; side `Z`; diameter `x`); `the built enclosure has a through-hole at every template hole` (ray along `outward` through each hole centre meets no material); `the built body matches the spec's outer size within 0.1 mm`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** "CAD: Tayda template parser and the drilled 125B".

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

### Task 9: Tolerances and the fit checks

**Files:**
- Create: `cad/tolerances.json`, `tools/cad/tolerance.ts`, `tools/cad/py/fit_check.py`, `tools/cad/fit.ts`, `docs/soundsketch/enclosure/enclosure.json`
- Test: `tests/cad/tolerance.test.ts`, `tests/cad/fit.test.ts`

**Interfaces:**
- Produces:
  - `interface Tolerance { name: string; mm: number; source: string; url: string }`; `stack(names: readonly string[]): { mm: number; contributors: Tolerance[]; missing: string[] }`;
  - `interface FitMeasurement { check: 1|2|3|4|5|6|7|8; subject: string; measured_mm: number | null; note: string }`;
  - `interface FitResult extends FitMeasurement { limit_mm: number | null; limitSource: string; verdict: "pass" | "fail" | "no limit" | "not run" }`;
  - `measureFit(assembly: string, set: PartSet): FitMeasurement[]`; `judge(m: FitMeasurement[], rules: EnclosureRules): FitResult[]`;
  - `interface EnclosureRules { allowed_overlaps: { ref: string; feature: string; max_mm3: number; note: string }[] }`.

`tolerances.json` holds, each with source and URL: Tayda drilling (hole position, diameter), Tayda 125B casting, PCBWay hole position, hole size and outline, and the ISO 2768-m linear table. A value the builder cannot find is entered as missing, and `stack` reports it in `missing`; a stack with anything missing judges "not run", never pass. Checks 1-8 are the spec's "What it checks". `enclosure.json` lists only the parts' own mounting features as allowed overlaps (each with its note); the owner confirms it before the report judges anything (Task 10 asks).

- [ ] **Step 1: Write the failing tests**: `stack sums contributors and lists missing ones`; `a stack with a missing contributor judges not run`; `a clearance of 0.3 with a 0.4 stack fails`; `an overlap not in allowed_overlaps fails, naming both bodies`; `an allowed overlap over its max_mm3 fails`; `a check with no limit judges "no limit"`; on a two-body fixture with a known 1 mm overlap, `measureFit` reports it.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** "CAD: published-tolerance stack-ups and the fit checks".

### Task 10: The run, the report, the renders

**Files:**
- Create: `tools/cad/report.ts`, `tools/cad/render.ts`, `tools/cad/py/contact_sheet.py`, `tools/soundsketch/enclosure.ts`, `docs/cad.md`, `docs/soundsketch/enclosure/README.md`, `docs/soundsketch/enclosure/fit-report-digikey.md` (committed copy)
- Modify: `make/cad.mk` (`soundsketch-enclosure:` runs `bun tools/soundsketch/enclosure.ts $(PARTS)`, refusing an unset `PARTS`), `docs/soundsketch/README.md` (pointer)
- Test: `tests/cad/report.test.ts`

**Interfaces:**
- Consumes: everything above.
- Produces: `writeReport(results: FitResult[], meta: { partSet: string; forkCommit: string; unmodelled: string[]; layerOverrides: string[]; omitted: Record<string, string[]> }): string`; outputs under `build/soundsketch-enclosure/<part-set>/`: `soundsketch-125B.step`, `soundsketch-125B-simple.step`, `fit-report.md`, `contact-sheet.png`.

Also produced (owner, 2026-12-20: the purpose is a drill spec that is correct before ordering): `tayda-125B-soundsketch-proposed.txt` in the template's own format, and a "Drill template" section at the top of the report with one row per template line: kept / changed (old → new) / undecided, the check that decides it, and for undecided rows what would settle it (e.g. the wall-panel origin reading, a panel part's missing dimension). A hole is changed only where a check with a cited limit fails and the change makes it pass; position changes that depend on an unconfirmed reading are reported under both readings, never chosen.

The report opens with the fork commit, part set and date; then one table per check (subject, measured, limit, limit source, verdict); then unmodelled parts, layer overrides, and each modelled part's omitted features beside its rows. Renders: the assembly from top, front, each side, and cut away along the length, on one labelled sheet.

- [ ] **Step 1: Write the failing tests**: `the report names the fork commit and part set`; `an unmodelled part appears in the report`; `omitted features appear beside their part`; `"not run" and "no limit" rows are never counted as passes in the summary line`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement**, then run `make soundsketch-enclosure PARTS=digikey`.
- [ ] **Step 4: Run** `bun test && bun run typecheck`. Expected: PASS. Open `contact-sheet.png` and the report.
- [ ] **Step 5: Ask the owner** to confirm `enclosure.json`'s allowed overlaps and to import `soundsketch-125B.step` into Onshape. Do not describe the result as good; report the verdicts as the table gives them.
- [ ] **Step 6: Commit** the report copy and docs: "SoundSketch fit model: first run on the Digi-Key part set".
