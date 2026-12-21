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

