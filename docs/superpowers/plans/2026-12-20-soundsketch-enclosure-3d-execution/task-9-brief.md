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

