### Task 2: Build stages and coverage

**Files:**
- Create: `tools/bench-packet/stages.ts`
- Create: `circuits/cmos-chaos-lfo/cmos-chaos-lfo.packet.ts`
- Create: `circuits/vco-current-drive/vco-current-drive.packet.ts`
- Test: `tests/bench-packet/stages.test.ts`

**Interfaces:**
- Consumes: `intentFromNetwork` and `CopperheadIntent` from
  `../draught/intent-from-network.ts`; each circuit's `DESIGNATORS` and
  `PIN_NUMBERS`; each circuit's existing `*.drawing.ts` for the intent inputs.
- Produces:
  - `export interface BuildStage { readonly title: string; readonly refs: readonly string[]; readonly note?: string }`
  - `export const BUILD_STAGES: readonly BuildStage[]` from each
    `*.packet.ts`, alongside `export const FRONT_HEADINGS: readonly string[]`
  - `export function renderStages(stages: readonly BuildStage[], intent: CopperheadIntent): string`
  - `export function assertStageCoverage(stages: readonly BuildStage[], intent: CopperheadIntent, designators: readonly string[]): void`

  A net prints in the stage where the last of its pins' parts is fitted.

- [ ] **Step 1: Write the failing tests**

```ts
const CASES = [
  { name: "cmos-chaos-lfo", stages: LFO_STAGES, intent: lfoIntent(), designators: lfoDesignators() },
  { name: "vco-current-drive", stages: DRIVE_STAGES, intent: driveIntent(), designators: driveDesignators() },
] as const

test.each(CASES)("$name: refs are exactly the model's designators, no repeats", (c) => {
  const refs = c.stages.flatMap((s) => s.refs)
  expect(new Set(refs).size).toBe(refs.length)
  expect([...refs].sort()).toEqual([...c.designators].sort())
})

test.each(CASES)("$name: every net's printed pin set equals the intent's exactly", (c) => {
  const printed = printedNetPins(renderStages(c.stages, c.intent))
  for (const net of c.intent.nets) {
    expect(printed.get(net.name)).toEqual(new Set(net.pins))
  }
  expect([...printed.keys()].sort()).toEqual(c.intent.nets.map((n) => n.name).sort())
})

test.each(CASES)("$name: noConnect pins are their own set, not net rows", (c) => {
  expect(printedNoConnect(renderStages(c.stages, c.intent))).toEqual(new Set(c.intent.noConnect))
})

test.each(CASES)("$name: coverage passes as committed", (c) => {
  expect(() => assertStageCoverage(c.stages, c.intent, c.designators)).not.toThrow()
})

// The controls. Each must fail, or the coverage assertion establishes nothing.
test("dropping one ref from a stage fails", () => { /* drop LFO_STAGES[0].refs[0] */ })
test("adding a ref the model does not have fails", () => { /* push "R999" */ })
test("dropping a noConnect pin fails", () => { /* intent minus one noConnect */ })
test("exchanging two pins between two nets fails, with every count preserved", () => {
  // swap one pin between two two-pin nets: pin counts, net count and total
  // pins are all unchanged, and set equality must still catch it
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `bun test tests/bench-packet/stages.test.ts`
Expected: FAIL — `BUILD_STAGES` is not defined.

- [ ] **Step 3: Write `BUILD_STAGES` for both circuits**

Stuffing order, one stage per coherent group, every designator in the circuit's
`DESIGNATORS` appearing exactly once. `note` carries a physical caution only
where one belongs to that stage.

Measured from `drawingIntent()` in each `*.drawing.ts` on 2026-12-12:

| | nets | endpoints | two-pin nets | `GND` pins | `noConnect` | parts |
| --- | --- | --- | --- | --- | --- | --- |
| `cmos-chaos-lfo` | 17 | 58 | 8 | 12 | 3 | 21 |
| `vco-current-drive` | 14 | 49 | 5 | 11 | **0** | 19 |

**The drive has no `noConnect` pins at all**, so its open-pin set is empty and
that assertion passes trivially for it. The drop-a-`noConnect`-pin control can
only be exercised on the LFO — do not read its inapplicability on the drive as
the control being broken.

Also export `FRONT_HEADINGS`: `["Parts", "Which capacitors must be film"]` for
the LFO, `["Parts"]` for the drive. Measured — the drive's `## Parts` section
carries the R13 collision warning and the C11 polarity caution inside it; the
LFO's R13 warning is inside its `## Parts` and the film requirement is its own
heading.

- [ ] **Step 4: Implement `renderStages` and `assertStageCoverage` in `tools/bench-packet/stages.ts`**

Coverage compares three things as sets and refuses naming what differs: refs
against `designators`, each net's printed pins against `net.pins`, and the
printed open-pin set against `intent.noConnect`. Set equality rather than
presence or counts, because a swap preserves both.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `bun test tests/bench-packet/stages.test.ts`
Expected: PASS, including all four controls failing as required.

- [ ] **Step 6: Commit**

---

