### Task 5: The bus file and its rules

**Files:**
- Create: `circuits/h7-seed-stack/bus.ts`, `tools/stack/bus-rules.ts`
- Test: `tests/stack/bus-rules.test.ts`, `tests/circuits/h7-seed-stack-bus.test.ts`

**Interfaces:**
- Produces, in `tools/stack/bus-rules.ts`:
  ```ts
  export type BusLineClass = "ground" | "supply" | "audio" | "switching" | "slow"
  export interface BusHeader { readonly rows: 2; readonly columns: number; readonly mpn: string; readonly amps_per_pin: number; readonly source: string }
  export interface BusPin { readonly pin: number; readonly net: string | null } // null = reserved spare
  export function busRuleViolations(args: {
    header: BusHeader; pins: readonly BusPin[]; classes: Readonly<Record<string, BusLineClass>>
    crossing: readonly CrossingNet[]; railAmps: Readonly<Record<string, number>>
  }): readonly string[]
  ```
  Pin numbering is the header's: odd pins one row, even pins the other, pin n beside n-2, n+2 and its pair across.
- Produces, in `circuits/h7-seed-stack/bus.ts`: `BUS_HEADER`, `BUS_PINS`, `NET_CLASSES`, `RAIL_AMPS`.
  `RAIL_AMPS` takes each rail's current from `circuits/h7-seed-bench/supplies.ts`; a rail with no stated figure refuses
  rather than defaulting (record in decisions.md which figures were read where).

Rules `busRuleViolations` enforces, one message per breach naming the pin and net: every crossing net is on at least one
pin; every bus net is a crossing net; no net is missing a class; every `audio` pin has a `ground` neighbour; no `audio`
pin neighbours a `switching` pin; every `supply` and the `ground` net are on at least two pins and on at least
`ceil(railAmps / amps_per_pin)`; the two USB data nets are neighbours with a ground neighbour; pins are numbered 1..2 x
columns with none twice.

- [ ] **Step 1: Write the failing tests.** `tests/stack/bus-rules.test.ts`: a compliant small pinout passes; then one
  negative control per rule, each failing with its message (audio without ground; audio beside a relay drive; a rail on
  one pin; GND on one pin; a crossing net missing; a non-crossing net present; a pin numbered twice; USB pair split).
  `tests/circuits/h7-seed-stack-bus.test.ts`: `busRuleViolations` on the stack's own files is `[]` for all 64 fits'
  crossing sets; and review issue 41's controls: removing `bypass_IN_TIP_L` (raw audio), `power_VIN_JACK` (raw power)
  or `io_USB_C_DP` (USB connector net) from `BUS_PINS` each produces a "crossing net not on the bus" message.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** `bus-rules.ts`; choose the header (a 2-row 2.54 mm pass-through header, the smallest column
  count that satisfies the rules with at least four reserved spares; MPN and per-pin current from its data sheet, cited),
  and write `bus.ts`'s pinout and classes.
- [ ] **Step 4: Run** and typecheck. Expected: PASS, clean.
- [ ] **Step 5: Commit.**

