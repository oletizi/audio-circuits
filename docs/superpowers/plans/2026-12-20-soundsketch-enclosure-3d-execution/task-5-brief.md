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

