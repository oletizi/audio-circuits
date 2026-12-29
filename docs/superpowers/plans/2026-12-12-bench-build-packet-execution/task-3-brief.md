### Task 3: The hookup section

**Files:**
- Create: `tools/bench-packet/hookup.ts`
- Test: `tests/bench-packet/hookup.test.ts`

**Interfaces:**
- Consumes: `rigPt2399Core` from `../../circuits/vco-current-drive/rig-pt2399-core.ts`.
- Produces:
  - `export interface HookupEndpoint { readonly ref: string; readonly pin: string }`
  - `export interface HookupRow { readonly net: string; readonly endpoints: readonly HookupEndpoint[]; readonly deferred: boolean }`
  - `export function hookupRows(): readonly HookupRow[]`
  - `export function hookupRowsFrom(rig: Network): readonly HookupRow[]`
  - `export function assertHookup(rows: readonly HookupRow[]): void`
  - `export function renderHookup(rows: readonly HookupRow[]): string`

  The external endpoints resolve from the component whose id is
  `core_power_signal_header`, **by designator, reading its pin numbers off the
  model** — never by walking a net and taking a pin.

  **Preflight ruling (controller, 2026-12-12): `hookupRowsFrom` and
  `assertHookup` are declared here because this task's own tests call them** and
  revision 2's Produces block named neither. `hookupRows()` is
  `hookupRowsFrom(rigPt2399Core())`; the injectable form is what the renamed-header
  test needs.

  **AND `assertHookup` MUST RE-RESOLVE ITS EXPECTATIONS FROM `rigPt2399Core()`
  ITSELF, NEVER FROM THE ROWS IT IS HANDED.** The swap control
  (`assertHookup(swapAcrossRows(…))` must throw) can only fail if the expected
  endpoint for each rail comes from the model independently — J1's pin whose net
  is `+5V` is pin 1 because the model says so. Derived from the rows, every swap
  satisfies it. **This is precisely the defect the external review found in
  revision 1's Task 6**, where expectations came from the inputs and the test
  beside them could not fail; it is called out here because the same shape was
  one function signature away from recurring.

- [ ] **Step 1: Write the failing tests**

```ts
// Measured from rigPt2399Core() on 2026-12-12: 64 components, 45 nets.
const EXPECTED = {
  CV: new Set(["lfo_shape_select:2", "drive_depth_pot:cw"]),
  VCO: new Set([
    "drive_fixed_delay_resistor:a", "drive_collector_blocking_diode:anode",
    "core_power_signal_header:3", "core_delay_ic:6",
  ]),
}

// What each RAIL row instructs. MY CALL, and the reason is the design's own
// non-goal: a rail row that named all 10 or all 34 pins would either restate
// the stage rows that already cover the pins inside each block - "a second copy
// of anything the BENCH.md files already carry" - or choose daisy chain, star
// or rail between them, which is placement and his. So a rail row instructs the
// SOURCE pin on J1 and names each block's own rail net as the destination,
// choosing no pin inside a block.
const RAIL_PLUS5V = new Set(["core_power_signal_header:1", "lfo:+5V", "drive:+5V"])
const RAIL_GND = new Set(["core_power_signal_header:2", "lfo:GND", "drive:GND"])

test("each rig net's endpoint group equals its measured pin set exactly", () => {
  const rows = hookupRows()
  for (const [net, pins] of Object.entries(EXPECTED)) {
    expect(endpointKeys(rows, net)).toEqual(pins)
  }
})

// THE RAILS ARE ASSERTED AS EXACT SETS, NOT COUNTS. Revision 1 of this plan
// checked only cardinality (10 and 34) plus the presence of J1.1 and J1.2, and
// the external review is right that exchanging two endpoints between +5V and
// GND preserves every one of those assertions.
test("each rendered rail row instructs exactly its expected endpoint set", () => {
  expect(instructedEndpoints(renderHookup(hookupRows()), "+5V")).toEqual(RAIL_PLUS5V)
  expect(instructedEndpoints(renderHookup(hookupRows()), "GND")).toEqual(RAIL_GND)
})

test("exchanging J1 pin 1 and J1 pin 2 between the two rail rows fails", () => {
  expect(() => assertHookup(swapAcrossRows(hookupRows(), "+5V", "GND"))).toThrow()
})

// WHAT THE RIG CONTAINS AND WHAT THE PAPER INSTRUCTS ARE TWO SETS, and the
// review's sharpest point is that proving the first does not prove the second:
// the VCO rig net legitimately contains core_delay_ic:6, and the paper must
// never instruct it.
test("the external rows instruct J1 pins; U1 pin 6 appears only as a note", () => {
  const html = renderHookup(hookupRows())
  expect(instructedEndpoints(html, "VCO")).toEqual(new Set(["core_power_signal_header:3"]))
  expect(instructionCells(html).join(" ")).not.toMatch(/U1 pin 6/)
  expect(html).toContain("J1 pin 3")
  expect(noteCells(html).join(" ")).toMatch(/U1 pin 6/)
})

test("the VCO row is deferred and the rails are not", () => {
  const byNet = new Map(hookupRows().map((r) => [r.net, r]))
  expect(byNet.get("VCO")?.deferred).toBe(true)
  expect(byNet.get("+5V")?.deferred).toBe(false)
})

test("exchanging two endpoints across two rows fails", () => { /* swap, assert throw */ })

test("a renamed header refuses by name", () => {
  expect(() => hookupRowsFrom(rigWithout("core_power_signal_header")))
    .toThrow(/core_power_signal_header/)
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `bun test tests/bench-packet/hookup.test.ts`
Expected: FAIL — `hookupRows` is not defined.

- [ ] **Step 3: Implement `hookupRows` and `renderHookup`**

`hookupRows` walks `rigPt2399Core()`'s components and units, collecting each
net's pins, then resolves the core-board end of `+5V`, `GND` and `VCO` through
the header component looked up by id. A missing header throws naming it. The
`VCO` row is marked `deferred`, and `renderHookup` prints a deferred row as the
last connection to make, stating that it waits for the drive procedure, with no
tick box on the cover.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `bun test tests/bench-packet/hookup.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

---

