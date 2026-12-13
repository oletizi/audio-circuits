# Bench experiment circuits Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build `cmos-chaos-lfo` and `vco-current-drive` as circuit models with a rig
that composes both against `pt2399-core`, the tests that hold every electrical claim
the design makes, two bench procedures, and one schematic page per circuit.

**Architecture:** Each circuit is an ordinary `circuits/<name>/` directory holding the
network, a `datasheet.ts` of transcribed figures in the `fig()` form
`circuits/h7-seed-prototype/supplies.ts` established, and one analysis module per claim
family (oscillation; pin-6 budget; startup hold) whose functions take a `Network` and a
tolerance corner. The tests re-run every analysis function against the real network and
against deliberately mutated networks, so each claim fails rather than goes stale. Every
PT2399 figure enters from `docs/pt2399-core/DATASHEET.md` through one shared reader, never
restated.

**Tech Stack:** TypeScript on Bun; `lib/model` builder; `bun test`; `tsc --noEmit`;
copperhead 0.12.0 / akcli 0.22.0 / kicad-cli 10.0.5 for the pages.

**Spec:** `docs/superpowers/specs/2026-12-09-off-board-experiments-design.md`
(revision 5, commit `7ec5f233`, approved 2026-12-10).

## Global Constraints

- **Imports are explicit relative paths with the file extension.** `../../lib/model/index.ts`,
  never `@/` and never extensionless. Project `CLAUDE.md` overrides the global `@/` rule.
- **No `any`, no `as Type`, no `@ts-ignore`.** `bun run typecheck` is a gate.
- **No fallbacks and no mock data outside test code.** Throw with a message that names what
  is missing and why it is not defaulted.
- **Files stay under 500 lines**; prefer under 300.
- **No `bomConditions` export and no `railBoundResistorWatts` call** on either circuit
  (spec Non-goals).
- **No change to `circuits/pt2399-core/`**, its board, or its `regen_*` ids.
- **No `boards/<name>/` entry, no perfboard, no PCB, no SPICE deck.**
- **Never add AI attribution to a commit message.** No `Co-Authored-By`, no session link,
  no generated-with footer.
- **No `sed` for writes**; use Edit/Write. **No `#` inside heredocs or multi-line quoted
  bash arguments**; write a file and pass it with `-F` / `--body-file`.
- **Every KiCad symbol name must exist on disk.** `tests/kicad/symbol-names.test.ts` sweeps
  every quoted `symbol` field in the repository and resolves it against the installed
  libraries; so does the footprint sweep. The names in this plan were each verified against
  `/Applications/KiCad/KiCad.app/Contents/SharedSupport/symbols` on 2026-12-10.
- **A net with exactly one component pin and no declared port is refused** by
  `validateNetwork` (`lib/model/validate.ts:201`). Pins with nowhere to go are `NC`.
- **`include()` refuses a network that already contains blocks** (`lib/model/include.ts:76`),
  so the rig composes all three circuits flat.

## Review Focus

Five things the spec implies, that no test it names would catch, and that would each
cost a bench afternoon. Each has a test in the task that owns the code.

1. **The three unused 40106 inverter outputs.** The spec says tie the unused *inputs* to
   ground and is silent on the outputs. Each unused output is a one-pin net, which
   `done()` refuses — and an implementer who "fixes" that by tying an output to ground or
   to another output has shorted a CMOS driver. They must be `NC`. Test in Task 2.
2. **RV7's wiper strap direction.** The spec says RANGE is "in series with R9" and not how
   the pot is wired. Wired so that an open wiper takes the leg to zero ohms, the one
   mechanical failure of the one control the owner turns puts pin 6 below note 5's floor —
   the bound R9 exists to hold. Wiper and cw must share a net, so an open wiper leaves the
   whole element in circuit and the leg fails to its maximum. Test in Task 4; same check on
   RV1/RV2/RV3, where failing to maximum means slowest.
3. **A component with no `part.symbol` or no `DESIGNATORS` entry.** Every electrical test
   passes; `intentFromNetwork` throws only when someone tries to draw the page, which is
   the last task and the one that needs the owner. Test in Task 8 sweeps both networks for
   both, so the failure lands early.
4. **C11 must be non-polarized.** It sits between `vcc` and Q2's gate, and on power-down
   the gate side is driven below ground — that is what D1 is for. A polarized part there is
   installed backwards half the time it is installed. Test in Task 6 asserts the
   non-polarized symbol and that D1 clamps the gate.
5. **SW1's contacts must short exactly one timing cap per position.** A `contacts` entry
   listing two pairs in one position puts two caps in parallel on A's timing node, which
   reads as a wrong rate rather than as a wiring fault. Test in Task 2.

## File Structure

```
lib/model/read.ts                               componentById / ohmsOf / faradsOf, so a circuit
                                                module never imports from tests/ (Task 3)

tests/circuits/pt2399-datasheet.ts              the ONE reader of docs/pt2399-core/DATASHEET.md
tests/circuits/pt2399-datasheet.test.ts         what it reads, asserted

circuits/cmos-chaos-lfo/
  datasheet.ts                                  CD40106B figures, fig() form
  parts.ts                                      PartSpecs, PIN_NUMBERS, pot and switch builders
  cmos-chaos-lfo.ts                             the ring, OSCILLATORS, DESIGNATORS, ports
  oscillation.ts                                asymptotes, cycling condition, period
  cmos-chaos-lfo.drawing.ts                     DrawingInputs + drawingIntent()
docs/cmos-chaos-lfo/BENCH.md

circuits/vco-current-drive/
  datasheet.ts                                  TLC2272, 2N3904, 2N7000, 1N4148 figures
  parts.ts                                      PartSpecs, PIN_NUMBERS, builders
  vco-current-drive.ts                          the interface, DESIGNATORS, ports
  budget.ts                                     V_ctrl, the pin-6 budget, the floor, base drive, the delay model
  hold.ts                                       the startup hold, with and without a rail ramp
  vco-current-drive.drawing.ts                  DrawingInputs + drawingIntent()
  rig-pt2399-core.ts                            all three, flat
docs/vco-current-drive/BENCH.md

tests/circuits/cmos-chaos-lfo.test.ts           topology, ports, ring, unused inverters, caps
tests/circuits/cmos-chaos-lfo-oscillation.test.ts
tests/circuits/vco-current-drive.test.ts        topology, ports, D2 orientation, Q2 placement, straps
tests/circuits/vco-current-drive-budget.test.ts
tests/circuits/vco-current-drive-hold.test.ts
tests/circuits/rig-pt2399-core.test.ts
tests/circuits/bench-drawing-inputs.test.ts     symbols and designators for both circuits

drafted/cmos-chaos-lfo/cmos-chaos-lfo/          page, render, RECORD.md, repair/
drafted/vco-current-drive/vco-current-drive/    page, render, RECORD.md, repair/
```

## What I settled, and the five things I am raising

Settled, as the plan's own calls, each stated here so they can be checked while reading:

- **U1 is one `ic` with SEVEN units** — A through F for the inverters and `POWER` for
  pins 7 and 14 — not one `MAIN` unit of fourteen numbered pins. `kind: "ic"` forbids
  package pins (`PACKAGE_PINS.ic` is empty, `lib/model/validate.ts:98`), so the supply
  cannot sit on the component; and `4xxx:40106` is a seven-unit KiCad symbol, so a
  single-unit component would hand copperhead fourteen pins on a symbol that has no such
  unit. Seven units with `part.symbolPins` is the shape `symbolPinTable` already serves for
  the dual op-amp.
- **Q2 uses numeric pins `1`/`2`/`3`.** `PIN_NUMBERS` is keyed by *kind*, and both U1 and
  Q2 are `ic`, so a named-pin map would collide. Numeric pins fall through
  `pinNumberFor` (`lib/kicad/from-network.ts:87`). This is the `NFET_PADS` precedent in
  `circuits/h7-seed-bench/blocks/bypass.ts:57`, and the numbers are transcribed, not
  assumed: onsemi 2N7000/D Rev. 8 p. 1, "MARKING DIAGRAM AND PIN ASSIGNMENT" —
  **1 Source, 2 Gate, 3 Drain**, which is also `Transistor_FET:2N7000`'s pin order.
- **Each part spec is declared locally**, including the TLC2272's, which duplicates
  `OPAMP_DUAL` in `circuits/h7-seed-prototype/parts.ts` field for field. An experiment the
  owner may delete must not be wired into the platform circuits, and that file already
  duplicates `NFET_LOGIC` between two circuits for the same reason.
- **Footprints are declared anyway**, though nothing here is a board: they are real
  packages (DIP-14, DIP-8, TO-92, DO-35, axial) and the sweep checks them, so naming them
  costs nothing and makes graduation additive.
- **Switches carry `part.value`** (`"10u / 100n / 10n"`, `"SHAPE"`) rather than falling back
  to the symbol's name. `hasNumericQuantity` is false for a switch, so `valueFor` permits it
  (`lib/kicad/value-notation.ts:279`).
- **V₆ enters the tests as the mean implied voltage over Table 1's FINE span** (R ≥ 2 kΩ,
  19 rows) — **2.4920 V** — not the mean over all 23 rows above note 5's floor (2.5287 V).
  It is the more conservative of the two, and the fine span is the one
  `pt2399-pin6-current.test.ts` already asserts the two sources agree over to within 5 %.

Five things I am raising rather than deciding, because each changes what the design claims:

1. **The budget is not demonstrable at the datasheet's maximum Vcc.** At 5.5 V — the top of
   `DATASHEET.md`'s recommended operating conditions — the worst-case stack needs
   2.4957 V of pin 6's 2.4920 V: short by **3.7 mV**, which is inside the spread between the
   two derivations of V₆ (it clears by 33 mV against the 23-row mean). So the design holds on
   a 5 V rail at ±5 % and is undecidable at 5.5 V. Task 5 asserts 5.25 V and records 5.5 V as
   not demonstrable; `BENCH.md` states the rail is the core board's 5 V, not a supply wound up.
2. **The 1 µA input current is a TEMPERATURE, not a contradiction — and this item is
   withdrawn.** It is recorded rather than deleted because the reasoning that raised it is the
   reasoning a later reader would repeat. I had read the design as sized against one figure
   (SCHS097F's Electrical Characteristics, IINmax ±0.1 µA, where 500K/4M7 clears VNmin by
   207 mV) while a second, looser figure sat in the feature list (*1 µA at 18 V over the full
   package temperature range*), against which 500K/4M7 misses by 277 mV, 500K/10M misses by
   20 mV, and nothing in the design's option space passes. **Read in the document, there is no
   second figure.** SCHS097F p. 8's `IINmax` row states ±0.1 µA at T_A = −55, −40 and 25 °C
   and **±1 µA at 85 and 125 °C**; the feature list is that row's hottest cell, and carries its
   own sub-bullet *"– 100 nA at 18 V and 25°C"*. One specification over temperature, both
   documents agreeing. So the design's sizing is the correct room-temperature sizing, and the
   stall case is an 85 °C case a breadboard on a bench does not sit in. Task 3 still asserts
   both corners — the hot one is a real property of the part — but as a temperature boundary
   rather than as an unresolved question, and nothing here is the owner's to settle.
   **What was wrong with the original item: it compared a headline to a table row without
   reading the sub-bullet under the headline.**
3. **The spec's own low-asymptote figures do not reproduce from its stated inputs.** It gives
   0.645 V for 500K/4M7 and 0.729 V with leakage; from the same tolerances and the transcribed
   output levels (VOH min 4.95 V, VOL max 0.05 V) I get **0.639 V and 0.693 V** — the same
   conclusion, by a slightly wider margin. The test computes rather than quotes, so the
   discrepancy changes nothing; it is recorded because a figure in prose is a transcription
   with a date on it.
4. **The part-to-part rate spread is wider than the spec states — and my first figure for it
   was wrong in the same way the spec's was.** The spec puts the spread at 3.5:1 at one knob
   position, from 6.66 Hz and 23.3 Hz. The period coefficient
   `ln[((V − V_T−)/(V − V_T+))·(V_T+/V_T−)]` is 0.8123 at the typical pair, and I first
   reported 2.4608 as the widest the datasheet permits, at V_T+ 3.6 V with V_T− 0.9 V. **That
   pair cannot exist**: its hysteresis is 2.7 V against a stated VH maximum of 1.6 V. I had
   applied the hysteresis constraint only to the narrow end of the envelope, which is the end
   it was introduced to constrain, and left the wide end unconstrained. Task 3's implementer
   searched the envelope with the constraint enforced on both ends and caught it.
   **The figures, recomputed over a 1 mV grid and confirmed twice:** the slowest consistent
   pair is V_T+ 2.500 V with V_T− 0.900 V at **1.5163** (hysteresis exactly at the 1.6 V
   maximum), the fastest is V_T+ 2.650 V with V_T− 2.350 V at **0.2403** (hysteresis exactly
   at the 0.3 V minimum, and not at a corner of the threshold table), so the full legitimate
   spread is **6.31:1** — widest-against-typical 1.87:1 and typical-against-fastest 3.38:1.
   The spec's 3.5:1 still understates it by most of a factor of two, so the item stands and
   only its numbers move: the three RATE knobs will not track each other and may not overlap,
   which is a thing to know before turning them. Task 3 computes the envelope and quotes none
   of these figures; `BENCH.md` states the consequence without a ratio.
5. **Both circuits have an R13.** The spec's parts tables give R13 = 4M7 in the LFO and
   R13 = 1M in the drive. They are separate pages and separate `DESIGNATORS` maps, so nothing
   in the model collides — but they are one breadboard. The plan keeps the spec's letters
   rather than renaming the owner's parts list, and both `BENCH.md` files say so in their
   first table.

---

### Task 1: One reader for `docs/pt2399-core/DATASHEET.md`

Every PT2399 figure the later tasks need comes from here, and the Table 1 parser that
already exists inside `pt2399-pin6-current.test.ts` moves out rather than being copied.

**Files:**
- Create: `tests/circuits/pt2399-datasheet.ts`
- Create: `tests/circuits/pt2399-datasheet.test.ts`
- Modify: `tests/circuits/pt2399-pin6-current.test.ts` — delete its local `Row`, `quantity`,
  `tableOne`, `impliedVolts`, `ES_SCALE`, `ES_ASYMPTOTE` and `FLOOR_OHMS` and import them.
  Its six `test(...)` blocks keep their assertions unchanged.

**Interfaces:**
- Consumes: nothing.
- Produces:
  ```ts
  export interface Row { readonly ohms: number; readonly hertz: number; readonly milliseconds: number; readonly thdPercent: number }
  export const ES_SCALE: number        // 28.65, ElectroSmash's fitted law
  export const ES_ASYMPTOTE: number    // 29.7
  export function tableOne(): readonly Row[]
  export function impliedVolts(row: Row): number
  export function noteFiveFloorOhms(): number      // parsed from note 5's own sentence
  export function pin6Volts(): number              // mean impliedVolts over rows with ohms >= 2000
  export function resetMilliseconds(): number      // parsed from the Auto reset line
  export function iccMaxMilliamps(): number        // parsed from the Icc row
  export function vccRecommended(): { readonly min: number; readonly typical: number; readonly max: number }
  export function delayMillisecondsFor(milliamps: number): number   // ES_ASYMPTOTE + ES_SCALE / milliamps
  ```

Each parser throws when its anchor is gone, naming the anchor and the file, the way the
existing `tableOne` does. `noteFiveFloorOhms` reads the ohms out of the note's quoted
sentence (`We do not recommend the “R” value below 1KΩ when power on.`) rather than carrying
`1000`; `resetMilliseconds` reads the `Reset Time = 400 ms` line; `iccMaxMilliamps` reads the
maximum cell of the AC-characteristics `Supply current | Icc` row — **the
recommended-conditions table has no Icc row**, it carries only `Vcc` and `fck`, and the one
other Icc row in the document is the absolute maximum, 100 mA, which is a different claim;
`vccRecommended` reads the recommended-conditions `Vcc` row.

- [ ] **Step 1: Write the failing test** at `tests/circuits/pt2399-datasheet.test.ts`

```ts
test("note 5's floor is read from the note and not written down", () => {
  expect(noteFiveFloorOhms()).toBe(1000)
})
test("the auto-reset window is read from the datasheet section", () => {
  expect(resetMilliseconds()).toBe(400)
})
test("Icc's maximum is read from the recommended-conditions row", () => {
  expect(iccMaxMilliamps()).toBe(30)
})
test("the recommended supply range is read as three figures", () => {
  expect(vccRecommended()).toEqual({ min: 4.5, typical: 5, max: 5.5 })
})
test("pin 6's working voltage is derived over Table 1's fine span", () => {
  expect(tableOne().filter((r) => r.ohms >= 2000)).toHaveLength(19)
  expect(pin6Volts()).toBeCloseTo(2.4920, 3)
})
test("the delay law inverts the current law the fit states", () => {
  expect(delayMillisecondsFor(28.65 / (68.02 - 29.7))).toBeCloseTo(68.02, 1)
})
test("every reader throws by name when its anchor is gone", () => {
  // Point the module at a copy of the document with the Icc row removed and
  // assert the message names both the row and the file.
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `bun test tests/circuits/pt2399-datasheet.test.ts`
Expected: FAIL — the module does not exist.

- [ ] **Step 3: Implement `tests/circuits/pt2399-datasheet.ts`**

Move the existing parser verbatim (the `quantity` helper included, with its comment) and add
the five new readers. Each takes the document path from a module constant so the
anchor-gone test can point it at a fixture copy; export that path as
`export const DATASHEET: string`.

- [ ] **Step 4: Rewrite `pt2399-pin6-current.test.ts` to import, and run both files**

Run: `bun test tests/circuits/pt2399-datasheet.test.ts tests/circuits/pt2399-pin6-current.test.ts`
Expected: PASS, and `pt2399-pin6-current.test.ts` still reports its original seven tests.

- [ ] **Step 5: Typecheck and commit**

Run: `bun run typecheck`

```bash
git add tests/circuits/pt2399-datasheet.ts tests/circuits/pt2399-datasheet.test.ts tests/circuits/pt2399-pin6-current.test.ts
git commit -F <message file>
```

---

### Task 2: `cmos-chaos-lfo` — figures, parts and the network

**Files:**
- Create: `circuits/cmos-chaos-lfo/datasheet.ts`
- Create: `circuits/cmos-chaos-lfo/parts.ts`
- Create: `circuits/cmos-chaos-lfo/cmos-chaos-lfo.ts`
- Create: `tests/circuits/cmos-chaos-lfo.test.ts`

**Interfaces:**
- Consumes: `circuit`, `net`, `NC` from `../../lib/model/index.ts`; the probes
  `componentById`, `netOfPin`, `netsTouched` from `tests/circuits/network-probes.ts`.
- Produces:
  ```ts
  // datasheet.ts
  export interface Figure { readonly value: number; readonly source: string }
  export const CD40106B: {
    readonly vpMinAt5V: Figure; readonly vpTypAt5V: Figure; readonly vpMaxAt5V: Figure
    readonly vnMinAt5V: Figure; readonly vnTypAt5V: Figure; readonly vnMaxAt5V: Figure
    readonly hysteresisMin: Figure; readonly hysteresisTyp: Figure; readonly hysteresisMax: Figure
    readonly inputCurrentMax: Figure; readonly inputCurrentMaxHot: Figure
    readonly vohMinAt5V: Figure; readonly volMaxAt5V: Figure
  }
  export const SUPPLY: { readonly nominal: Figure; readonly max: Figure }
  export const TOLERANCE: { readonly pot: Figure; readonly resistor: Figure; readonly filmCap: Figure }

  // parts.ts
  export const HEX_SCHMITT: PartSpec            // 4xxx:40106, DIP-14, symbolPins for A..F and POWER
  export const PANEL_POT: PartSpec
  export const RESISTOR: PartSpec
  export const FILM_CAP: PartSpec
  export const CERAMIC_CAP: PartSpec
  export const PIN_NUMBERS: Readonly<Record<string, Readonly<Record<string, string>>>>
  export function panelPotDivider(id: string, value: string, ccw: string, wiper: string, cw: string): Component
  export function panelPotRheostat(id: string, value: string, from: string, to: string): Component
  export function selector(id: string, value: string, positions: readonly string[], pins: Readonly<Record<string, string>>, contacts: SwitchParameters["contacts"], symbol: string): Component

  // cmos-chaos-lfo.ts
  export interface OscillatorSpec {
    readonly inverterUnit: "A" | "B" | "C"
    readonly ratePotId: string
    readonly stopResistorId: string
    readonly timingCapIds: readonly string[]
    readonly couplingResistorId: string   // the resistor that drives THIS timing node
    readonly drivenBy: "a" | "b" | "c"    // whose output that resistor comes from
    readonly timingNet: string
    readonly outputNet: string
  }
  export const OSCILLATORS: Readonly<Record<"a" | "b" | "c", OscillatorSpec>>
  export const UNUSED_INVERTERS: readonly ["D", "E", "F"]
  export const DESIGNATORS: Readonly<Record<string, string>>
  export function cmosChaosLfo(): Network
  ```

**Values, verbatim from the spec's parts table.** Component ids are semantic; the
designator is the spec's letter.

| id | designator | kind | value | pins |
| --- | --- | --- | --- | --- |
| `hex_schmitt` | U1 | ic | — | A in `OSC_A_T` / out `OSC_A_OUT`; B in `OSC_B_T` / out `OSC_B_OUT`; C in `OSC_C_T` / out `OSC_C_OUT`; D in `GND` / out NC; E in `GND` / out NC; F in `GND` / out NC; POWER vss `GND` / vdd `VCC` |
| `rate_a_pot` | RV1 | potentiometer | 500K | rheostat, `RATE_A` to `OSC_A_T` |
| `rate_a_stop` | R1 | resistor | 10K | `OSC_A_OUT` to `RATE_A` |
| `timing_cap_a_slow` | C1 | capacitor | 10uF film | `OSC_A_C1` to `GND` |
| `timing_cap_a_mid` | C2 | capacitor | 100nF film | `OSC_A_C2` to `GND` |
| `timing_cap_a_fast` | C3 | capacitor | 10nF film | `OSC_A_C3` to `GND` |
| `timing_cap_select` | SW1 | switch | — | common `3` on `OSC_A_T`; throws `1`→`OSC_A_C1`, `2`→`OSC_A_C2`, `4`→`OSC_A_C3` |
| `rate_b_pot` | RV2 | potentiometer | 500K | rheostat, `RATE_B` to `OSC_B_T` |
| `rate_b_stop` | R2 | resistor | 10K | `OSC_B_OUT` to `RATE_B` |
| `timing_cap_b` | C4 | capacitor | 10uF film | `OSC_B_T` to `GND` |
| `rate_c_pot` | RV3 | potentiometer | 500K | rheostat, `RATE_C` to `OSC_C_T` |
| `rate_c_stop` | R3 | resistor | 10K | `OSC_C_OUT` to `RATE_C` |
| `timing_cap_c` | C5 | capacitor | 10uF film | `OSC_C_T` to `GND` |
| `chaos_depth_pot` | RV4 | potentiometer | 100K | divider: ccw `GND`, wiper `CHAOS_W`, cw `OSC_B_OUT` |
| `coupling_b_to_a` | R12 | resistor | 4M7 | `CHAOS_W` to `OSC_A_T` |
| `coupling_c_to_b` | R4 | resistor | 4M7 | `OSC_C_OUT` to `OSC_B_T` |
| `coupling_a_to_c` | R13 | resistor | 4M7 | `OSC_A_OUT` to `OSC_C_T` |
| `shape_select` | SW2 | switch | — | common `2` on `CV_OUT`; throws `1`→`OSC_A_OUT`, `3`→`CV_SMOOTH` |
| `shape_smoothing_resistor` | R5 | resistor | 10K | `OSC_A_OUT` to `CV_SMOOTH` |
| `shape_smoothing_cap` | C6 | capacitor | 10uF | `CV_SMOOTH` to `GND` |
| `supply_bypass` | C7 | capacitor | 100nF | `VCC` to `GND` |

Ports: `cv_out` → `CV_OUT`, `vcc` → `VCC`, `gnd` → `GND`.

`HEX_SCHMITT.symbolPins`, read off `4xxx.kicad_sym` and TI SCHS097F p. 3's Pin Functions
table, which agree: `A {in:"1",out:"2"}`, `B {in:"3",out:"4"}`, `C {in:"5",out:"6"}`,
`D {in:"9",out:"8"}`, `E {in:"11",out:"10"}`, `F {in:"13",out:"12"}`,
`POWER {vss:"7",vdd:"14"}`.

Symbols: `4xxx:40106`, `Device:R_Potentiometer`, `Device:R`, `Device:C`,
`Switch:SW_SP3T` (pin 3 is the common — it is the lone pin at x = −5.08 in the symbol),
`Switch:SW_SPDT` (pin 2 is the common, same test). Footprints:
`Package_DIP:DIP-14_W7.62mm`, `Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal`.
Leave the pots and switches without a footprint: they are panel parts on flying leads, the
way `circuits/h7-seed-bench/parts.ts` treats off-board controls.

`PIN_NUMBERS` carries `resistor { a: "1", b: "2" }`, `capacitor { a: "1", b: "2" }` and
`potentiometer { ccw: "1", wiper: "2", cw: "3" }`. No `ic` entry: U1 is multi-unit and
reaches its numbers through `symbolPins`.

- [ ] **Step 1: Write the failing test** at `tests/circuits/cmos-chaos-lfo.test.ts`

```ts
test("the network validates and declares exactly three ports", () => {
  expect(Object.keys(cmosChaosLfo().ports).sort()).toEqual(["cv_out", "gnd", "vcc"])
})
test("each oscillator is an inverter with its own resistor leg and timing cap", () => {
  // for each of a, b, c: the stop resistor joins that oscillator's output to the
  // rate pot's ccw, the rate pot's wiper side is the timing net, and the timing
  // net carries the inverter input.
})
test("the ring is closed: B drives A, C drives B, A drives C", () => {
  // every oscillator both drives exactly one coupling resistor and is driven by one;
  // asserted from OSCILLATORS and re-derived from the nets, not read off the map.
})
test("a chain fails", () => {
  // delete coupling_a_to_c from the component list and assert the ring check throws,
  // naming the oscillator left undriven.
})
test("CHAOS is a divider and not a rheostat", () => {
  // RV4's ccw is GND, its cw is B's output, and its wiper is a net R12 also touches;
  // ccw and wiper are NOT the same net.
})
test("every rate pot fails to its maximum resistance", () => {
  // RV1/RV2/RV3: wiper and cw share one net, so an open wiper leaves the element in.
})
test("the three unused inverter inputs are on gnd and their outputs are no-connects", () => {
  for (const unit of UNUSED_INVERTERS) {
    expect(netOfPin(net, "hex_schmitt", unit, "in")).toBe("GND")
    expect(unitPin(net, "hex_schmitt", unit, "out")).toEqual({ kind: "nc" })
  }
})
test("SW1 shorts exactly one timing cap in each position", () => {
  // every position's contacts list has length 1, pairs the common with one throw,
  // and the three positions cover the three throws without repeating one.
})
test("the three A caps and both 10 uF timing caps are film", () => {
  // C1..C5 carry the non-polarized symbol; leakage is why, and the comment says so.
})
test("U1 is decoupled at the package", () => {
  expect(netsTouched(componentById(net, "supply_bypass")).sort()).toEqual(["GND", "VCC"])
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `bun test tests/circuits/cmos-chaos-lfo.test.ts`
Expected: FAIL — no module.

- [ ] **Step 3: Implement `datasheet.ts`, `parts.ts` and `cmos-chaos-lfo.ts`**

The figures, with their source strings (one shared const
`"TI SCHS097F (CD40106B, Nov 1998, rev. Mar 2017), sha256 353407f2…"`):
VPmin 2.2 / 2.9 / —, VPmax — / 2.9 / 3.6, VNmin 0.9 / 1.9 / —, VNmax — / 1.9 / 2.8,
VH 0.3 / 0.9 / 1.6, all at VDD = 5 V over the operating free-air range — **each figure cites
its own page: VPmin p. 5, VPmax and both VN figures p. 6, both VH figures p. 7, and the
output levels and input current p. 8**; IINmax ±0.1 µA at VIN = 0 or 18 V, VDD = 18 V, at
T_A = −55, −40 and 25 °C, with `inputCurrentMaxHot` carrying **the same row's ±1 µA at 85 and
125 °C** — one specification over temperature, which is raised item 2's withdrawal and the
comment at the declaration says so; VOH min 4.95 V and VOL max 0.05 V at 5 V.

- [ ] **Step 4: Run the test and the typechecker**

Run: `bun test tests/circuits/cmos-chaos-lfo.test.ts && bun run typecheck`
Expected: PASS.

- [ ] **Step 5: Run the KiCad name sweeps, which now see two new symbol names**

Run: `bun test tests/kicad/symbol-names.test.ts tests/kicad/footprint-names.test.ts`
Expected: PASS. A failure here means a symbol or footprint name is not on disk — correct it
against the installed library rather than adding an exception.

- [ ] **Step 6: Commit**

```bash
git add circuits/cmos-chaos-lfo tests/circuits/cmos-chaos-lfo.test.ts
git commit -F <message file>
```

---

### Task 3: Whether the ring can start — the oscillation analysis, and the LFO's bench procedure

**Files:**
- Create: `circuits/cmos-chaos-lfo/oscillation.ts`
- Create: `tests/circuits/cmos-chaos-lfo-oscillation.test.ts`
- Create: `docs/cmos-chaos-lfo/BENCH.md`

**Interfaces:**
- Consumes: `OSCILLATORS`, `cmosChaosLfo` from Task 2; `CD40106B`, `SUPPLY`, `TOLERANCE`
  from Task 2's `datasheet.ts`; `ohmsOf` from **`lib/model/read.ts`**, which this task creates.
  **A module under `circuits/` may not import from `tests/`** — nothing in the repository does,
  and this plan's first draft of this line told it to. `lib/model/read.ts` holds
  `componentById`, `ohmsOf` and `faradsOf`, reading a component's parameters off a `Network` and
  throwing by name when one is absent or not numeric; `tests/circuits/network-probes.ts`
  re-exports them instead of defining its own, so there is one implementation. Tasks 5 and 6
  use the same module.
- Produces:
  ```ts
  export interface Corner {
    readonly potExcess: number        // fraction added to the rate pot, e.g. 0.20
    readonly stopExcess: number       // fraction added to the series stop, e.g. 0.05
    readonly couplingDeficit: number  // fraction removed from the coupling resistor, e.g. 0.05
    readonly inputLeakageAmps: number
  }
  export const WORST_CORNER: Corner           // 0.20, 0.05, 0.05, 0.1e-6
  export const HOT_CORNER: Corner             // the same, with 1.0e-6: the part at 85 C and above
  export interface Asymptotes {
    readonly timingOhms: number; readonly couplingOhms: number; readonly ratio: number
    readonly low: number; readonly high: number
  }
  export function asymptotesFor(network: Network, which: "a" | "b" | "c", corner: Corner): Asymptotes
  export function cycles(a: Asymptotes): boolean
  export function cyclingMarginVolts(a: Asymptotes): { readonly low: number; readonly high: number }
  export function periodCoefficient(vPlus: number, vMinus: number): number
  export function periodSeconds(timingOhms: number, farads: number, vPlus: number, vMinus: number): number
  export interface Spread {
    readonly slowest: { readonly coefficient: number; readonly vPlus: number; readonly vMinus: number }
    readonly fastest: { readonly coefficient: number; readonly vPlus: number; readonly vMinus: number }
    readonly ratio: number
  }
  export function periodSpread(): Spread
  export function rateRangeRatio(network: Network, which: "a" | "b" | "c"): number
  ```

`periodSpread` searches the datasheet's whole threshold envelope — V_T+ between VPmin and
VPmax, V_T− between VNmin and VNmax, and the hysteresis between VHmin and VHmax, which is the
constraint that rules out the arithmetically narrow pairs the part cannot have — for the
extreme coefficients. It is a search and not three multiplications because the narrowest
consistent pair is not at a corner of the threshold table.

The model, written once in `oscillation.ts` and re-run by the test:

- `timingOhms = pot × (1 + potExcess) + stop × (1 + stopExcess)`; the pot's maximum is the
  worst case because a larger R_t lowers the ratio and lifts the low asymptote.
- `couplingOhms = coupling × (1 − couplingDeficit)`; for oscillator A the coupling path is
  R12 fed from RV4's wiper, so RV4 at full depth is the case that couples.
- `low = (VOL·R_c + VOH·R_t) / (R_t + R_c) + I_leak · (R_t ∥ R_c)` — own output low, the
  coupling source high, leakage pushing the node up.
- `high = (VOH·R_c + VOL·R_t) / (R_t + R_c) − I_leak · (R_t ∥ R_c)`.
- `cycles` is `low < VNmin && high > VPmax`, read from the MIN and MAX columns. **The typical
  column is not used anywhere in this module**, and a comment says that asserting against it
  is what let revision 3 ship a ratio that stalls.
- `periodSeconds = R·C·ln[((V − V_T−)/(V − V_T+)) · (V_T+/V_T−)]`, which is 0.812·R·C at the
  typical pair and 1.516·R·C at the widest pair the datasheet permits — the widest pair
  CONSISTENT with the hysteresis limits, which is not the widest pair in the threshold table.

- [ ] **Step 1: Write the failing test**

```ts
test("every oscillator cycles at the worst corner, against the MIN and MAX thresholds", () => {
  for (const which of ["a", "b", "c"] as const) {
    const a = asymptotesFor(cmosChaosLfo(), which, WORST_CORNER)
    expect(a.ratio).toBeGreaterThan(1)       // k <= 1 cannot oscillate at any threshold
    expect(cycles(a)).toBe(true)
  }
})
test("the 500K rate pot clears the guaranteed low threshold by about 200 mV", () => {
  const a = asymptotesFor(cmosChaosLfo(), "b", WORST_CORNER)
  expect(a.ratio).toBeCloseTo(7.31, 2)
  expect(a.low).toBeCloseTo(0.693, 3)
  expect(cyclingMarginVolts(a).low).toBeCloseTo(0.207, 3)
})
test("a 1M rate pot stalls, which is what the 500K value is for", () => {
  // withResistance-style mutation: take rate_b_pot to 1M and assert cycles() is false
  // and that the failure names VNmin and the stall margin.
})
test("lowering a coupling resistor stalls", () => {
  // coupling_c_to_b to 1M: ratio falls, low asymptote rises past VNmin, cycles() false.
})
test("the ring stalls at the part's 85 C input current, which is why this is a bench circuit", () => {
  // A TEMPERATURE BOUNDARY, recorded as a property rather than hidden: SCHS097F p. 8's
  // IINmax row is 0.1 uA at 25 C and 1 uA at 85 C and above, one specification over
  // temperature. At HOT_CORNER 500K/4M7 misses by about 277 mV and 500K/10M by about
  // 20 mV, and a 250K rate pot would clear by about 241 mV - so no value in the design's
  // option space survives 85 C, and nothing needs to, on a breadboard at room
  // temperature. BENCH.md states the boundary and names 250K as the fix if an output is
  // ever found sitting at a rail.
  expect(cycles(asymptotesFor(cmosChaosLfo(), "b", HOT_CORNER))).toBe(false)
  expect(cyclingMarginVolts(asymptotesFor(cmosChaosLfo(), "b", HOT_CORNER)).low)
    .toBeCloseTo(-0.277, 2)
})
test("the period coefficient comes out of the transcribed thresholds", () => {
  expect(periodCoefficient(2.9, 1.9)).toBeCloseTo(0.8123, 4)
  expect(periodCoefficient(2.5, 0.9)).toBeCloseTo(1.5163, 4)
  // NOT (3.6, 0.9), which gives 2.4608 and is the pair this plan first reported: its
  // hysteresis is 2.7 V against a stated VH maximum of 1.6 V, so the part cannot have it.
})
test("the legitimate part-to-part spread is wider than the spec stated", () => {
  // SEARCHED over the datasheet envelope with the hysteresis constraint enforced at BOTH
  // ends, not quoted: the spec says 3.5:1 at one knob position and the real envelope is
  // 6.31:1, with BOTH extreme pairs sitting on a hysteresis limit rather than at a corner
  // of the threshold table - the slowest at VH max and the fastest at VH min.
  const s = periodSpread()
  expect(s.slowest.coefficient).toBeCloseTo(1.5163, 4)
  expect(s.fastest.coefficient).toBeCloseTo(0.2403, 4)
  expect(s.slowest.vPlus - s.slowest.vMinus).toBeCloseTo(CD40106B.hysteresisMax.value, 3)
  expect(s.fastest.vPlus - s.fastest.vMinus).toBeCloseTo(CD40106B.hysteresisMin.value, 3)
  expect(s.ratio).toBeGreaterThan(6)
  // The three RATE knobs therefore will not track each other and may not overlap.
})
test("each cap covers the rate range the fitted parts give", () => {
  // 51:1 at nominal values, from the 500K pot against the 10K series stop. The spec's
  // 64:1 implies an 8K stop, which is not the resistor either document's parts table
  // mandates, so the computation wins and the ratio is asserted at nominal.
  expect(rateRangeRatio(cmosChaosLfo(), "b")).toBeCloseTo(51, 0)
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `bun test tests/circuits/cmos-chaos-lfo-oscillation.test.ts`
Expected: FAIL — no module.

- [ ] **Step 3: Implement `oscillation.ts`**

- [ ] **Step 4: Run the test**

Run: `bun test tests/circuits/cmos-chaos-lfo-oscillation.test.ts && bun run typecheck`
Expected: PASS. Where a computed figure differs from one written in this plan, **the
computation wins and the plan's figure is noted in the commit message** — the asymptotes in
the spec already differ from the computed ones by 6 mV for exactly this reason.

- [ ] **Step 5: Write `docs/cmos-chaos-lfo/BENCH.md`**

What it carries, and nothing it can restate from the model:
the parts list with the designator collision noted (this circuit's R13 is 4M7; the drive's
is 1M); wiring to the core board's J1 for `vcc`/`gnd` only; **which capacitors must be film and
why** — C1 to C5, because a leaky dielectric on a multi-megohm timing node moves the
asymptote the oscillator starts from, which the model has no field to express (Task 2's
review established that, and `BENCH.md` is where a dielectric reaches the person with the
parts bin); **the start-up observation** — with the rail up and RATE at maximum on all
three, confirm U1 pins 2, 4 and 6 are each switching, and **if one output sits at a rail,
fit 250K rate pots**, with the temperature boundary stated beside it: the part's input
current is 0.1 µA at 25 °C and 1 µA at 85 °C and above, one specification over temperature,
and 500K clears the guaranteed threshold only on the room-temperature row; a
recording of `cv_out` across representative RATE and CHAOS settings, kept with the run,
because whether three coupled relaxation oscillators wander or lock is a bench outcome and
not a property any test here asserts; **the warning that the three RATE knobs will not
track** — the datasheet's threshold envelope permits a 10:1 period spread between two
legitimate parts at the same knob position, so matching rates by dial position is not
possible and the knobs are set by ear; and a table to write readings into.

- [ ] **Step 6: Commit**

```bash
git add circuits/cmos-chaos-lfo/oscillation.ts tests/circuits/cmos-chaos-lfo-oscillation.test.ts docs/cmos-chaos-lfo/BENCH.md
git commit -F <message file>
```

---

### Task 4: `vco-current-drive` — figures, parts and the network

**Files:**
- Create: `circuits/vco-current-drive/datasheet.ts`
- Create: `circuits/vco-current-drive/parts.ts`
- Create: `circuits/vco-current-drive/vco-current-drive.ts`
- Create: `tests/circuits/vco-current-drive.test.ts`

**Interfaces:**
- Produces:
  ```ts
  // datasheet.ts — same Figure/fig shape as Task 2
  export const TLC2272: { vddMinSingleSupply, vddMaxSingleSupply, vohDrop1mA, volRise500uA, vicrBelowTop }
  export const TRANSISTOR_2N3904: { hfeMinAt100uA, hfeMinAt1mA, hfeTestVce, vbeSatMax }
  export const MOSFET_2N7000: { vgsThresholdMin, vgsThresholdMax }
  export const DIODE_1N4148: { forwardVoltsMaxAt10mA, reverseAmpsMaxAt25C, reverseAmpsMaxAtTj150C }
  export const ACTIVE_REGION_VCE_MIN: Figure    // 0.5 V, this design's own floor, sourced as such
  export const SUPPLY: { nominal, tolerance, lowestBenchRail }
  export const TOLERANCE: { resistor5pct, resistor1pct, pot, filmCap }

  // parts.ts
  export const OPAMP_DUAL: PartSpec          // TLC2272ACP, Amplifier_Operational:TLC272, DIP-8, symbolPins
  export const NFET_SWITCH: PartSpec         // 2N7000, Transistor_FET:2N7000, TO-92
  export const NFET_PADS: { readonly source: "1"; readonly gate: "2"; readonly drain: "3" }
  export const SIGNAL_DIODE: PartSpec        // 1N4148, Diode:1N4148, DO-35
  export const SMALL_SIGNAL_NPN: PartSpec    // 2N3904, Transistor_BJT:2N3904, TO-92
  export const RESISTOR / PRECISION_RESISTOR / PANEL_POT / FILM_CAP / CERAMIC_CAP / ELECTROLYTIC: PartSpec
  export const PIN_NUMBERS: ...              // resistor, capacitor, potentiometer, bjt, diode
  export function panelPotDivider(...) / panelPotRheostat(...): Component
  export function diode(id: string, anode: string, cathode: string): Component
  export function npn2N3904(id: string, base: string, collector: string, emitter: string): Component
  export function nfet2N7000(id: string, gate: string, drain: string, source: string): Component

  // vco-current-drive.ts
  export const DESIGNATORS: Readonly<Record<string, string>>
  export const SUMMING_NET: string          // "SUM"
  export const SENSE_NET: string            // "SENSE"
  export function vcoCurrentDrive(): Network
  ```

**Values, verbatim from the spec's parts table:**

| id | designator | kind | value | pins |
| --- | --- | --- | --- | --- |
| `control_opamp` | U2 | opamp | — | package v+ `VCC`, v- `GND`; A in+ `SUM`, in- `CTRL`, out `CTRL`; B in+ `CTRL`, in- `SENSE`, out `DRIVE` |
| `depth_pot` | RV5 | potentiometer | 100K | divider: ccw `GND`, wiper `DEPTH_W`, cw `CV_IN` |
| `depth_summing_resistor` | R6 | resistor | 100K | `DEPTH_W` to `SUM` |
| `centre_pot` | RV6 | potentiometer | 100K | divider: ccw `GND`, wiper `CENTRE_W`, cw `VCC` |
| `centre_summing_resistor` | R7 | resistor | 100K | `CENTRE_W` to `SUM` |
| `control_clamp_resistor` | R11 | resistor | 10K | `SUM` to `GND` |
| `base_stopper` | R8 | resistor | 10K | `DRIVE` to `Q1_BASE` |
| `collector_blocking_diode` | D2 | diode | 1N4148 | anode `VCO_DRIVE`, cathode `Q1_COLLECTOR` |
| `sense_floor_resistor` | R9 | resistor | 1K2 at 1 % | `SENSE` to `RANGE` |
| `range_pot` | RV7 | potentiometer | 20K | rheostat, `RANGE` to `GND` |
| `fixed_delay_resistor` | R10 | resistor | 47K | `VCO_DRIVE` to `GND` |
| `loop_compensation_cap` | C8 | capacitor | 100pF | `DRIVE` to `SENSE` |
| `sink_transistor` | Q1 | bjt | 2N3904 | base `Q1_BASE`, collector `Q1_COLLECTOR`, emitter `SENSE` |
| `supply_bypass` | C9 | capacitor | 100nF | `VCC` to `GND` |
| `supply_bulk` | C10 | capacitor | 10uF | `VCC` to `GND` |
| `startup_hold_fet` | Q2 | ic | 2N7000 | `1` (source) `GND`, `2` (gate) `HOLD_GATE`, `3` (drain) `SUM` |
| `startup_hold_cap` | C11 | capacitor | 2.2uF film | `VCC` to `HOLD_GATE` |
| `startup_hold_resistor` | R13 | resistor | 1M | `HOLD_GATE` to `GND` |
| `startup_hold_clamp_diode` | D1 | diode | 1N4148 | anode `GND`, cathode `HOLD_GATE` |

Ports: `cv_in` → `CV_IN`, `vco_drive` → `VCO_DRIVE`, `vcc` → `VCC`, `gnd` → `GND`.
`CV_IN` carries one pin (RV5's cw) and is legal because it is a declared port.

`OPAMP_DUAL.symbolPins` = `{ A: {out:"1","in-":"2","in+":"3"}, B: {"in+":"5","in-":"6",out:"7"}, package: {"v-":"4","v+":"8"} }`,
TI SLOS190H p. 4 Pin Functions, P package.

- [ ] **Step 1: Write the failing test**

```ts
test("the network validates and declares exactly four ports", () => {
  expect(Object.keys(vcoCurrentDrive().ports).sort()).toEqual(["cv_in", "gnd", "vco_drive", "vcc"])
})
test("stage A is a follower over a passive three-resistor summer", () => {
  // R6, R7 and R11 all touch SUM; U2A's in+ is SUM and its out and in- are one net.
})
test("stage B senses the emitter and drives the base through R8", () => {
  // U2B in+ on U2A's output, in- on SENSE, out on DRIVE; R8 from DRIVE to Q1's base;
  // Q1's emitter on SENSE; C8 from DRIVE to SENSE.
})
test("D2's anode is on vco_drive and its cathode on Q1's collector", () => {
  expect(netOfPin(net, "collector_blocking_diode", "MAIN", "anode")).toBe("VCO_DRIVE")
  expect(netOfPin(net, "collector_blocking_diode", "MAIN", "cathode")).toBe("Q1_COLLECTOR")
})
test("reversing or removing D2 fails, and the failure says why there is no safe value", () => {
  // assertBlockingDiode(network) throws naming DATASHEET.md's NOT STATED for pin 6's
  // programming method and the absence of any maximum current figure.
})
test("Q1's collector reaches pin 6 only through D2", () => {
  // Q1_COLLECTOR's only other member is D2's cathode: no second path to VCO_DRIVE.
})
test("Q2 shunts the summing node and is not in the pin-6 path", () => {
  expect(netOfPin(net, "startup_hold_fet", "MAIN", "3")).toBe(SUMMING_NET)
  expect(netsTouched(componentById(net, "startup_hold_fet"))).not.toContain("VCO_DRIVE")
})
test("RANGE fails to its maximum resistance", () => {
  // RV7's wiper and cw share a net; an open wiper leaves 20K in circuit, never zero.
  // This is the one control the owner turns, and zero is the failure that lands pin 6
  // under note 5's floor.
})
test("R9 is in the current path and not the control path", () => {
  // SENSE and RANGE are the only nets R9 touches; neither is VCO_DRIVE, so a
  // collector-emitter short still leaves R9 in series with pin 6.
})
test("R9 is specified at 1 percent and is the only part so specified", () => {
  // the tolerance lives on the part, and the comment says it is tight because R9 is
  // the one part enforcing note 5's bound.
})
test("U2 is decoupled and bulk-bypassed at the package", () => { ... })
```

- [ ] **Step 2: Run it to verify it fails**

Run: `bun test tests/circuits/vco-current-drive.test.ts`
Expected: FAIL — no module.

- [ ] **Step 3: Implement `datasheet.ts`, `parts.ts` and `vco-current-drive.ts`**

Source strings, one const each:
`"TI SLOS190H (TLC2272, Feb 1997, rev. Mar 2016), sha256 e6890fdf…"` §6.3, VDD± ±2.2 V min
to ±8 V max — 4.4 V to 16 V single supply, with the note that at the PT2399's own 4.5 V
minimum there is 100 mV of margin;
`"onsemi 2N3904/D Rev. 3 (Oct 2024), sha256 712eb463…"` — h_FE min 40 at I_C 0.1 mA and 70 at
1.0 mA, **both at V_CE = 1.0 V**, and V_BE(sat) max 0.85 V at I_C 10 mA / I_B 1.0 mA, carried
as the worst-case V_BE because a saturated V_BE is never below an active-region one;
`"onsemi 2N7000/D Rev. 8 (Apr 2011), sha256 b9cfecc7…"` — V_GS(th) 0.8 V min to 3.0 V max at
V_DS = V_GS, I_D = 1.0 mA, with the note that Q2 is asked for about 100 µA, a current it
passes well below threshold, so the hold figures are conservative in the safe direction;
`"Vishay document 81857 Rev. 1.6 (07-Nov-2024), sha256 aefe8540…"` — V_F 1 V max at
I_F = 10 mA with **no maximum stated at 1 mA**, reverse current 25 nA max at V_R = 20 V,
25 °C and 50 µA at T_j = 150 °C.
`ACTIVE_REGION_VCE_MIN` is sourced as *this design's own floor, not a datasheet figure* —
the voltage below which Q1 is not held active and `I = V_ctrl / R_sense` stops describing it.

- [ ] **Step 4: Run the test, the typechecker and the name sweeps**

Run: `bun test tests/circuits/vco-current-drive.test.ts tests/kicad/symbol-names.test.ts tests/kicad/footprint-names.test.ts && bun run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add circuits/vco-current-drive tests/circuits/vco-current-drive.test.ts
git commit -F <message file>
```

---

### Task 5: Pin 6's budget, the floor, the base drive, and what RANGE reaches

**Files:**
- Create: `circuits/vco-current-drive/budget.ts`
- Create: `tests/circuits/vco-current-drive-budget.test.ts`

**Interfaces:**
- Consumes: Task 4's network and figures; `ohmsOf` from `lib/model/read.ts` (Task 3), **never
  from `tests/`**; and, in the TEST rather than in `budget.ts`, Task 1's `pin6Volts`,
  `noteFiveFloorOhms`, `iccMaxMilliamps`, `vccRecommended`, `delayMillisecondsFor` and
  `tableOne`. `delayMilliseconds` is therefore NOT a function of `budget.ts`: the test
  composes `pinSixMilliamps` with `delayMillisecondsFor`, because the reader lives under
  `tests/` and a module under `circuits/` may not import from there.
- Produces:
  ```ts
  export interface Corner {
    readonly railVolts: number
    readonly summerDeficit: number   // fraction removed from R6 and R7
    readonly clampExcess: number     // fraction added to R11
  }
  export const NOMINAL: Corner        // 5.00, 0, 0
  export const WORST_CORNER: Corner   // 5.25, 0.05, 0.05
  export function controlVolts(network: Network, corner: Corner): number
  export function pinSixDemandVolts(network: Network, corner: Corner): number
  export function budgetMarginVolts(network: Network, corner: Corner, pin6Volts: number): number
  export function senseOhms(network: Network, rangeFraction: number): number
  export function floorOhmsWorstCase(network: Network): number
  export function collectorEmitterVolts(network: Network, corner: Corner, pin6Volts: number): number
  export function baseCurrentAvailableAmps(network: Network, corner: Corner): number
  export function baseCurrentNeededAmps(network: Network, rangeFraction: number, corner: Corner, hfeMin: number): number
  export function sinkMilliamps(network: Network, rangeFraction: number, corner: Corner): number
  export function pinSixMilliamps(network: Network, rangeFraction: number, corner: Corner, pin6Volts: number): number
  export function equivalentOhms(network: Network, rangeFraction: number, corner: Corner, pin6Volts: number): number
  ```

The model:
`controlVolts` is the three-resistor summer with both wipers at the rail:
`(V/R6 + V/R7) / (1/R6 + 1/R7 + 1/R11)`.
`pinSixDemandVolts` = `controlVolts + DIODE_1N4148.forwardVoltsMaxAt10mA + ACTIVE_REGION_VCE_MIN`.
`baseCurrentAvailableAmps` = `(rail − TLC2272.vohDrop1mA − TRANSISTOR_2N3904.vbeSatMax − controlVolts) / R8`.
`sinkMilliamps` = `controlVolts / senseOhms`. `pinSixMilliamps` adds `pin6Volts / R10`.
`equivalentOhms` = `pin6Volts / pinSixAmps`. A delay figure is
`delayMillisecondsFor(pinSixMilliamps(...))`, composed **in the test**, not a function here.
`floorOhmsWorstCase` = R9 at its declared tolerance low, RV7 at zero — the pot can only
raise R_sense, so its minimum is the only case that can violate.

- [ ] **Step 1: Write the failing test**

```ts
test("the clamp holds V_ctrl under a volt at both the nominal and the worst corner", () => {
  expect(controlVolts(net, NOMINAL)).toBeCloseTo(0.8333, 4)
  expect(controlVolts(net, WORST_CORNER)).toBeCloseTo(0.9504, 4)
})
test("the whole pin-6 budget fits, with the margin stated", () => {
  expect(pinSixDemandVolts(net, WORST_CORNER)).toBeCloseTo(2.4504, 4)
  expect(budgetMarginVolts(net, WORST_CORNER, pin6Volts())).toBeCloseTo(0.0416, 3)
})
test("the budget holds at both ends of RANGE's travel", () => {
  // THIS INSTRUCTION ASKED FOR A TEST THAT CANNOT FAIL, and is corrected rather than
  // deleted because the trap is easy to walk back into. It read: "V_CE = V6 - V_F - V_ctrl
  // does not depend on R_sense: assert it is >= 0.5 V at rangeFraction 0 and 1, which is the
  // property that makes RANGE safe to hand over." The first clause is TRUE and is the whole
  // point - not one of V6, V_F or V_ctrl involves R9 or RV7. Which is exactly why evaluating
  // V_CE at two range fractions asserts nothing: the function does not read that argument,
  // so the two calls are the same call, and the test would pass with the sink disconnected.
  //
  // The independence is a fact to STATE, in a comment, and it is a stronger statement than
  // the inequality: no position of the RANGE knob can pull Q1 out of its active region,
  // because the knob is not in that loop. That is what makes it safe to hand to a person.
  // Then assert the quantities that DO vary across the travel and could fail - that
  // sinkMilliamps moves in the direction it should, and that the base drive still clears at
  // both ends - plus V_CE against the floor as its own property, not as a test of RANGE.
  //
  // Third instance in this plan of a test that could not fail: two capacitor part specs that
  // were field-for-field identical, a resistor spec distinguished only by an MPN, and this.
  // The first two were caught in review; this one the plan itself prescribed.
})
test("raising R11 past 10K fails, and the failure names the control law", () => {
  // withResistance(net, "control_clamp_resistor", 12000): demand 2.6007 V, margin -0.1087.
  // The message says Q1 leaving its active region breaks I = V_ctrl / R_sense.
})
test("removing the clamp fails", () => { ... })
test("the budget is NOT demonstrable at the datasheet's maximum Vcc, and that is recorded", () => {
  // At vccRecommended().max = 5.5 V the worst-case demand is 2.4957 V against a derived
  // V6 of 2.4920 V: short by about 3.7 mV, which is inside the spread between the two
  // derivations of V6. docs/vco-current-drive/BENCH.md states the rail is the core
  // board's 5 V and not a supply wound up to 5.5.
  expect(budgetMarginVolts(net, { ...WORST_CORNER, railVolts: vccRecommended().max }, pin6Volts()))
    .toBeLessThan(0)
})
test("the floor clears note 5 at R9's worst case with RANGE at zero", () => {
  expect(floorOhmsWorstCase(net)).toBeCloseTo(1188, 0)
  expect(floorOhmsWorstCase(net)).toBeGreaterThan(noteFiveFloorOhms())
})
test("lowering R9 below the floor fails, and the failure teaches", () => {
  // withResistance(net, "sense_floor_resistor", 470): the message names note 5, says the
  // latch-up bound is not the RANGE knob's business because the owner's decision put the
  // recommended-conditions boundary under his hand, and names what has to be measured
  // first: pin voltage, sink current, supply current and clock with staged loads.
})
test("the base drive clears the transcribed h_FE minimum by 14.8x at the fitted R9", () => {
  expect(baseCurrentAvailableAmps(net, NOMINAL)).toBeCloseTo(256.7e-6, 7)
  expect(baseCurrentNeededAmps(net, 0, NOMINAL, TRANSISTOR_2N3904.hfeMinAt100uA.value))
    .toBeCloseTo(17.4e-6, 7)
})
test("the base drive still clears at every R9 the owner question tables", () => {
  // 1K2 14.8x, 470 5.8x, 220 2.7x, 150 1.8x — recomputed, not quoted. This test exists
  // because revision 4 had no such check and shipped an R9 table whose lower half the
  // circuit could not reach.
})
test("raising R8 past the margin fails", () => { ... })
test("RANGE's travel reaches the figures the design tabulates", () => {
  // Rsense 1200 -> 68.0 ms, equivalent 3344 ohm; 2200 -> 96.0 ms, 5787 ohm;
  // 3800 -> 134.8 ms, 9175 ohm; 21200 -> 339.4 ms, 27027 ohm. Sink off -> 568.3 ms.
})
test("the equivalent resistance crosses the recommended-conditions boundary inside the travel", () => {
  // 9.2 kOhm is crossed near rangeFraction 0.131, which Task 5 reproduced. The figure is
  // read through tests/circuits/pt2399-datasheet.ts, not written here: DATASHEET.md:384
  // states it in the same sentence as the 1K that noteFiveFloorOhms() already reads.
  //
  // THE DIRECTION, because this plan stated it backwards and the inversion matters: lower
  // resistance means a faster clock, so R >= 9.2K is INSIDE recommended conditions and
  // R < 9.2K is outside them (DATASHEET.md:377-379). Equivalent resistance RISES with
  // rangeFraction, so it is the BOTTOM eighth of RANGE's travel that runs the chip past its
  // recommended clock ceiling, and the rest of the rotation that stays inside.
  //
  // AND THE "about 2.0x and not 2.95x" THIS LINE USED TO CARRY IS STRUCK, not corrected,
  // because no reading of the model produces it. Task 5 found that top / boundary is 2.93
  // to 2.94 - so the 2.95x the clause was DENYING is the figure that reproduces, and the
  // 2.0x it asserted instead cannot be derived from any quantity here. A figure in prose is
  // a transcription with a date on it, and this one was wrong on the day it was written.
  // What belongs here is a comparison between two computed quantities rather than a quoted
  // ratio: assert top / boundary, and assert that the sweep's reach in equivalent resistance
  // is strictly less than R_sense's own ratio - 8.1x against 17.7x - which is what D2 and
  // R10 actually cost and cannot go stale.
})
test("every delay the sink can reach lands inside the span Table 1 tabulates", () => {
  const rows = tableOne()
  const fastest = delayMillisecondsFor(pinSixMilliamps(net, 0, NOMINAL, pin6Volts()))
  expect(fastest).toBeGreaterThan(rows[rows.length - 1].milliseconds)
  expect(fastest).toBeLessThan(rows[0].milliseconds)
})
test("the predicted pin-6 draw is stated against Icc's maximum and NOT claimed as margin", () => {
  // The assertion is that the draw is recorded and under iccMaxMilliamps(), with a
  // comment saying a predicted current added to a TYPICAL Icc cannot establish margin
  // against a maximum, which is why R9 stays at 1K2 until the staged-load measurement.
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `bun test tests/circuits/vco-current-drive-budget.test.ts`
Expected: FAIL — no module.

- [ ] **Step 3: Implement `budget.ts`**

- [ ] **Step 4: Run the test**

Run: `bun test tests/circuits/vco-current-drive-budget.test.ts && bun run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add circuits/vco-current-drive/budget.ts tests/circuits/vco-current-drive-budget.test.ts
git commit -F <message file>
```

---

### Task 6: The startup hold, its rail-ramp dependence, and the drive's bench procedure

**Files:**
- Create: `circuits/vco-current-drive/hold.ts`
- Create: `docs/vco-current-drive/BENCH.md`
- Create: `tests/circuits/vco-current-drive-hold.test.ts`

**Interfaces:**
- Consumes: Task 4's network and `MOSFET_2N7000`; `ohmsOf` and `faradsOf` from
  `lib/model/read.ts` (Task 3), **never from `tests/`**; and Task 1's `resetMilliseconds` and
  `vccRecommended` **in the test**, for the same reason.
- Produces:
  ```ts
  export interface HoldCorner {
    readonly railVolts: number
    readonly capExcess: number        // fraction, -0.10 at the shortest corner
    readonly resistorExcess: number   // -0.05 at the shortest corner
    readonly thresholdVolts: number
  }
  export const SHORTEST: HoldCorner   // 4.5, -0.10, -0.05, 3.0
  export const NOMINAL: HoldCorner    // 5.0, 0, 0, 3.0
  export const LONGEST: HoldCorner    // 5.25, +0.10, +0.05, 0.8
  export function tauSeconds(network: Network, corner: HoldCorner): number
  export function holdSeconds(network: Network, corner: HoldCorner): number
  export function peakGateVolts(network: Network, corner: HoldCorner, riseSeconds: number): number
  export function holdSecondsWithRise(network: Network, corner: HoldCorner, riseSeconds: number): number
  export function permittedRiseSeconds(): number   // read from docs/vco-current-drive/BENCH.md
  ```

The ramp model, written in `hold.ts`: for a rail rising linearly to `V` over `T_r`, the gate
sits at `(V/T_r)·τ·(1 − e^(−t/τ))` while the rail is rising, peaking at `t = T_r`, and decays
from that peak afterwards. `holdSecondsWithRise` is the time the gate spends above
`thresholdVolts`: the part of the ramp after the gate crosses it, plus `τ·ln(peak/threshold)`.
It returns 0 when the peak never reaches the threshold, which is the case a slowly advanced
supply lands in.

`permittedRiseSeconds` parses one sentinel line from `BENCH.md` and throws naming the line
when it is gone:

```
- **PERMITTED RAIL RISE TIME: 1.0 s maximum.** The rail is switched, not advanced.
```

- [ ] **Step 1: Write the failing test**

```ts
test("the hold outlasts the auto-reset at the worst corner, not at nominal", () => {
  expect(tauSeconds(net, SHORTEST)).toBeCloseTo(1.881, 3)
  expect(holdSeconds(net, SHORTEST) * 1000).toBeCloseTo(762.7, 1)
  expect(holdSeconds(net, SHORTEST) * 1000).toBeGreaterThan(resetMilliseconds())
})
test("the three corners are the figures the design states", () => {
  expect(holdSeconds(net, NOMINAL) * 1000).toBeCloseTo(1123.8, 1)
  expect(holdSeconds(net, LONGEST) * 1000).toBeCloseTo(4780.6, 1)
})
test("C11 at 1 uF fails this assertion, which is why it is 2.2 uF", () => {
  // withCapacitance(net, "startup_hold_cap", 1e-6): 4.5 V with the part at -10 % holds
  // 346 ms, under resetMilliseconds(). Revision 4 quoted 511 ms from nominal parts at
  // nominal rail, and a nominal-case figure said it passed.
})
test("ElectroSmash's own published values fail it across the whole threshold span", () => {
  // 100K x 1uF is a 0.1 s constant: 51 ms to 183 ms across 0.8-3.0 V, every one shorter
  // than the 400 ms it is meant to outlast. Asserted so the reason this topology is ours
  // is a check rather than a paragraph.
})
test("the hold still clears the reset at the rise time BENCH.md permits", () => {
  const rise = permittedRiseSeconds()
  expect(rise).toBeCloseTo(1.0, 3)
  // THESE TWO FIGURES WERE WRONG AND ARE CORRECTED TO 3.4904 V AND 461.64 ms. The closed
  // form gives a peak of 3.490378 V and a hold of 461.638 ms, both confirmed by the
  // controller.
  //
  // THE 463 IS WORTH KEEPING ON THE RECORD, because it was not bad arithmetic: it is
  // EXACTLY what a forward-Euler integration of the same model yields at a 1 ms step
  // (463.000 ms). At 0.1 ms it gives 461.900, at 10 us 461.670, and at 1 us 461.638 - it
  // converges on the closed form. So the plan's figure was a discretisation artifact
  // reported to four significant figures, which is the shape of error that looks most like
  // a measurement. A figure needs its method stated, not just its value.
  expect(peakGateVolts(net, SHORTEST, rise)).toBeCloseTo(3.4904, 3)
  expect(holdSecondsWithRise(net, SHORTEST, rise) * 1000).toBeCloseTo(461.6, 1)
  expect(holdSecondsWithRise(net, SHORTEST, rise) * 1000).toBeGreaterThan(resetMilliseconds())
})
test("a rail advanced over two seconds never holds, at the values this circuit fits", () => {
  expect(peakGateVolts(net, SHORTEST, 2.0)).toBeLessThan(SHORTEST.thresholdVolts)
  expect(holdSecondsWithRise(net, SHORTEST, 2.0)).toBe(0)
  // THIS IS NOT A FAILING DESIGN, IT IS A CONDITION: no assertion over component values
  // can constrain how the operator switches on, so the condition lives in BENCH.md and
  // the release is measured at the summing node.
  //
  // THE TITLE SAID "and no value fixes that" UNTIL TASK 6 REFUTED IT, and the claim is
  // struck rather than softened because it was false, not imprecise. C11 at 4.7 uF gives
  // tau = 4.0185 s at the shortest corner and a peak of 3.545 V against the 3.0 V
  // threshold, so it DOES hold through a 2 s ramp. Confirmed by the controller.
  //
  // What is true, and is what the test and BENCH.md now say: for any FIXED set of values a
  // slow enough rise defeats the hold, because the peak goes as V*tau/T_r for T_r >> tau
  // and therefore to zero. Raising C11 buys rise-time tolerance and pays for it in hold
  // length - the delay stays shunted longer after power-on - so it is a trade to put to
  // the owner, not a fix to apply. The condition in BENCH.md is the cheaper answer.
})
test("C11 is non-polarized and D1 clamps the gate", () => {
  // C11's symbol is the non-polarized one: the gate side goes below ground on power-down,
  // which is what D1 is for, and a polarized part there is fitted backwards half the time.
  expect(netOfPin(net, "startup_hold_clamp_diode", "MAIN", "cathode")).toBe("HOLD_GATE")
  expect(netOfPin(net, "startup_hold_clamp_diode", "MAIN", "anode")).toBe("GND")
})
test("the cheaper version is ruled out by a number", () => {
  // A capacitor on the summing node big enough to hold through the reset window is about
  // 48 uF against the node's 8.3 kOhm, a corner near 0.4 Hz, which destroys the
  // audio-rate FM the LFO exists to produce.
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `bun test tests/circuits/vco-current-drive-hold.test.ts`
Expected: FAIL — no module and no document.

- [ ] **Step 3: Implement `hold.ts`**

- [ ] **Step 4: Write `docs/vco-current-drive/BENCH.md`**

It carries, and nothing a test can re-derive:

- The parts list with **the designator note** — this circuit's R13 is 1M, the LFO's is 4M7.
- **The permitted power-on**, as the sentinel line above, plus why: the gate is
  capacitor-coupled, so it responds to the rail's rate of change and not to its level;
  a switch, a plug or a bench supply's output enable satisfies it and winding a supply up
  by hand does not. **And the mitigation when it cannot be satisfied: RANGE up before
  power-on**, which puts R_sense at 21.2 kΩ, clear of every floor in play.
- **The rail is the core board's 5 V**, not a supply wound to the datasheet's 5.5 V
  maximum: at 5.5 V the worst-case pin-6 budget is not demonstrable (Task 5 records it).
- **The first measurements, in order**, with a table to write them into:
  V₆ unloaded against the 2.4920 V derived figure; V₆ under load with **resistors to ground
  only**, staged 47K down to 1K2, recording at each step the load resistance, V₆, the
  resulting current, the chip's supply current and the clock — the rows that settle whether
  the quoted Icc already includes a pin-6 path; the fitted D2's forward drop at about 1 mA,
  which is what lets R11 go from 10K to the 15K or 18K the real parts allow; and the hold's
  release **measured at the summing node**, with the rail's rise time recorded beside it.
- **NOTHING IS FORCED INTO PIN 6.** Characterising it under reverse drive needs a
  current-limited source, a stated limit, its own approval and a circuit that is not this
  one, since D2 blocks that direction deliberately.
- That R_sense sets the current scale as well as the floor, so DEPTH and CENTRE recalibrate
  as RANGE turns and the modulation ratio moves across its travel. **The ratio's low end
  read 8.4:1 here and is corrected to about 14:1** - Task 6 computed 14.098:1 with RANGE
  down and 1.7414:1 with RANGE up, and the controller reproduced both. The definition is
  the one the document must state, because the figure means nothing without it: total pin-6
  current at the controls' maximum over the current with the sink off, which is
  `(sinkMilliamps + pin6Volts/R10) / (pin6Volts/R10)` on nominal parts at the nominal rail.
  The 1.7:1 end was right all along.

  **PROBABLE ORIGIN OF THE 8.4, recorded as inference and not as fact:** that figure comes
  out at about 8.5:1 if R10 is 27K rather than the 47K the parts table fits, and an exact
  8.4 needs 26.6K. So it most likely predates R10's value changing and was carried forward
  unrecomputed. Not confirmed - no earlier revision was consulted - but worth the next
  reader knowing that a stale denominator is the suspect.

- [ ] **Step 5: Run the test**

Run: `bun test tests/circuits/vco-current-drive-hold.test.ts && bun run typecheck`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add circuits/vco-current-drive/hold.ts docs/vco-current-drive/BENCH.md tests/circuits/vco-current-drive-hold.test.ts
git commit -F <message file>
```

---

### Task 7: The rig

**Files:**
- Create: `circuits/vco-current-drive/rig-pt2399-core.ts`
- Create: `tests/circuits/rig-pt2399-core.test.ts`

**Interfaces:**
- Consumes: `cmosChaosLfo()` (Task 2), `vcoCurrentDrive()` (Task 4), `pt2399Core()` from
  `../pt2399-core/pt2399-core.ts`; `prefixedName` from `../../lib/model/index.ts`.
- Produces:
  ```ts
  export const LFO_PREFIX: string     // "lfo"
  export const DRIVE_PREFIX: string   // "drive"
  export const CORE_PREFIX: string    // "core"
  export function rigPt2399Core(): Network
  ```

All three are included **flat** — `include()` refuses a network that already contains
blocks, so the LFO cannot be nested inside the drive. The bindings:

```
include("lfo",   cmosChaosLfo(),     { cv_out: "CV", vcc: "+5V", gnd: "GND" })
include("drive", vcoCurrentDrive(),  { cv_in: "CV", vco_drive: "VCO", vcc: "+5V", gnd: "GND" })
include("core",  pt2399Core(),       { vcc: "+5V", gnd: "GND", vco: "VCO", input: "INPUT", output: "OUTPUT" })
port("vcc", "+5V"); port("gnd", "GND"); port("input", "INPUT"); port("output", "OUTPUT")
```

`CV` and `VCO` are internal to the rig and are deliberately not ports: they are the two
bindings the rig exists to check.

- [ ] **Step 1: Write the failing test**

```ts
test("the rig composes three blocks flat", () => {
  expect(rigPt2399Core().blocks.map((b) => b.prefix)).toEqual(["lfo", "drive", "core"])
})
test("cv_out and cv_in land on one net", () => {
  // the LFO's cv_out and the drive's cv_in both resolve to CV, and CV carries exactly
  // SW2's common and RV5's cw.
})
test("vco_drive and the core's vco land on one net", () => {
  // VCO carries D2's anode, R10's a, and the core's U1 pin 6 — three pins, one net.
})
test("every port of all five is bound, and input and output pass through", () => {
  expect(Object.keys(rigPt2399Core().ports).sort()).toEqual(["gnd", "input", "output", "vcc"])
})
test("leaving a core port unbound fails by name", () => {
  // include() throws "port \"input\" of the included network is not bound"; asserted
  // because revision 2 never mentioned the core's five ports and would have thrown.
})
test("nesting the LFO inside the drive is refused", () => {
  // include() names the inner block and says flattening would lose the boundary.
})
test("one rail and one ground reach all three blocks", () => {
  // no lfo_GND, no drive_VCC: the prefixed names do not exist, which is what binding
  // every port explicitly buys.
})
test("the rig adds no component of its own", () => {
  // its component count is the sum of the three, and every id is prefixed.
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `bun test tests/circuits/rig-pt2399-core.test.ts`
Expected: FAIL — no module.

- [ ] **Step 3: Implement `rig-pt2399-core.ts`**

- [ ] **Step 4: Run the whole suite, which is the first time all three circuits meet**

Run: `bun run check`
Expected: PASS, with the pre-existing test count plus the new files' tests.

- [ ] **Step 5: Commit**

```bash
git add circuits/vco-current-drive/rig-pt2399-core.ts tests/circuits/rig-pt2399-core.test.ts
git commit -F <message file>
```

---

### Task 8: Drawing inputs for both circuits

This is the task that catches a missing symbol or designator before the drawing loop needs
the owner's attention (Review Focus 3).

**Files:**
- Create: `circuits/cmos-chaos-lfo/cmos-chaos-lfo.drawing.ts`
- Create: `circuits/vco-current-drive/vco-current-drive.drawing.ts`
- Create: `tests/circuits/bench-drawing-inputs.test.ts`

**Interfaces:**
- Consumes: `intentFromNetwork`, `DrawingInputs`, `CopperheadIntent` from
  `../../tools/draught/intent-from-network.ts`; each circuit's `DESIGNATORS` and
  `PIN_NUMBERS`.
- Produces, in each file, following
  `circuits/transistor-preamp/staged-board.drawing.ts` exactly:
  ```ts
  export const LFO_DRAWING: DrawingInputs      // group "CMOS chaos LFO", netKinds { GND: "ground", VCC: "power" }
  export function drawingIntent(): CopperheadIntent
  ```
  and
  ```ts
  export const DRIVE_DRAWING: DrawingInputs    // group "VCO current drive", netKinds { GND: "ground", VCC: "power" }
  export function drawingIntent(): CopperheadIntent
  ```

One group each: copperhead draws a net as wire only when every endpoint is in one group, and
each of these circuits is one functional block. The caption is the only free text copperhead
places.

- [ ] **Step 1: Write the failing test**

```ts
test("every component of both circuits has a symbol and a designator", () => {
  // Sweep both networks: part?.symbol defined, DESIGNATORS entry present, no two
  // components mapping to one designator. This is the check that otherwise fires
  // inside intentFromNetwork at draft time, after every electrical test has passed.
})
test("each intent's net partition is identical to the model's, as sets of REF.PIN sets", () => {
  // Build the intent, rebuild the partition from the Network independently, and compare
  // as sets. TOOLING.md step 1 says verify the intent before drafting from it; this is
  // that check, in TypeScript, re-run on every suite.
})
test("every no-connect in the intent is a pin the model declares NC", () => {
  // the three unused 40106 outputs and nothing else.
})
test("the declared net kinds exist in each circuit", () => {
  // intentFromNetwork throws when they do not; asserted here so a renamed rail is a
  // test failure rather than a drafting failure.
})
test("the rig has no drawing inputs, deliberately", () => {
  // No rig page: the two circuit pages plus the core's existing page are what he wires
  // from, and a third page of the same parts would be a fourth place for values to drift.
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `bun test tests/circuits/bench-drawing-inputs.test.ts`
Expected: FAIL — no modules.

- [ ] **Step 3: Implement both drawing files**

- [ ] **Step 4: Run the test**

Run: `bun test tests/circuits/bench-drawing-inputs.test.ts && bun run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add circuits/cmos-chaos-lfo/cmos-chaos-lfo.drawing.ts circuits/vco-current-drive/vco-current-drive.drawing.ts tests/circuits/bench-drawing-inputs.test.ts
git commit -F <message file>
```

---

### Task 9: One page per circuit, by hand, ending at the owner's verdict

**READ `EVALUATING-DRAWINGS.md` FIRST, THEN `TOOLING.md`.** This task does not
self-complete: the page's verdict is the owner's, no check and no agent may advance it, and
the words *better*, *best*, *good*, *clean*, *readable* and *legible* are forbidden about
any drawing this project produced.

**`make draw` cannot be used.** It resolves its context from `$(CURDIR)` and requires a
`perfboard.json` these circuits do not have, and this plan does not extend it: the loop is
run by hand for these first two pages, exactly as the five run directories under
`docs/research/` did before `draw` existed. Extending `draw` from a single new shape is a
follow-on once there is a third experiment to generalise from.

**Files (per circuit, `<name>` being `cmos-chaos-lfo` then `vco-current-drive`):**
- Create: `drafted/<name>/<name>/<name>.kicad_sch`, its render, `RECORD.md`, and
  `repair/` holding every op-list, script, the intent it started from, and a replay that
  reaches the page's sha256 (TOOLING.md §5.5).

- [ ] **Step 1: Confirm the pinned toolchain**

Run: `make draught-doctor`
Expected: no disagreement reported against `draughting/tools.lock.json` (copperhead 0.12.0,
akcli 0.22.0, kicad-cli 10.0.5).

- [ ] **Step 2: Write the intent to a file and verify it against the model before drafting**

Write `drawingIntent()`'s output to `build/draw/<name>.intent.json` with a short script, then
check its net partition against the netlist exported from the model — TOOLING.md step 1 calls
a mismatch here a bug in the intent that costs a whole pass if found after drafting. Task 8's
test already holds this; run it again against the file actually drafted from.

- [ ] **Step 3: Draft more than one arrangement**

```
cd draughting/copperhead && ./node_modules/.bin/tsx src/cli.ts --repo <page-dir> draft schematic --intent <path>
```

The page directory must be a git repository; `git init -q` is enough. Group assignment is the
main lever, and there is **no stated criterion for choosing among drafts** — record which
variant was taken and why, including any number from the tool traded against a structural
property.

- [ ] **Step 4: Re-paper to US Letter, render, and look at the render**

copperhead cannot draft to US Letter — `hints.paper: "USLetter"` is silently ignored and it
drafts A4. Re-paper per TOOLING.md §2.5, render with `kicad-cli`, and **look at the image**.

- [ ] **Step 5: Repair with akcli, re-render, iterate**

Report the verification set's measures before and after each repair. Most of that geometry is
taken by hand: only the orphan-junction audit and the duplicate-label survey name a script,
and those are per-run copies under `docs/research/`.

- [ ] **Step 6: Commit the repair and the page together**

`repair/` goes in with the page, including the replay that reaches the page's sha256. A
gitignored scratch directory is never the only copy.

- [ ] **Step 7: Hand the render to the owner and STOP**

One message, carrying the drawing and a question and nothing else. `RECORD.md` records the
sha256 the verdict will be bound to. **The page is committed under `drafted/` only after he
gives a verdict**, and `docs/schematic/verdicts.md` is the authority for it.

- [ ] **Step 8: Repeat steps 2 to 7 for the second circuit**

---

## Self-review

**Spec coverage.** Goals 1 (two models) → Tasks 2 and 4. Goal 2 (the rig) → Task 7.
Goal 3 (KiCad pages) → Tasks 8 and 9. Goal 4 (a bench procedure with somewhere to record)
→ Tasks 3 and 6. Goal 5 (a convention demonstrated rather than asserted) → the File
Structure section plus Task 7, which is the chained case one circuit cannot exercise.
Every bullet of the spec's Tests section maps to a named test: ports and nets (Tasks 2, 4,
7), the floor against the document (Task 5), the whole pin-6 budget at both ends of RANGE
(Task 5), D2's orientation (Task 4), the base drive against the h_FE minima (Task 5), the
coupling ratios at the worst case (Task 3), the ring closed (Task 2), the hold at the worst
corner (Task 6), the rise-time dependence explicitly NOT a test (Task 6), Q2 shunting the
summing node only (Task 4), the unused inverter inputs (Task 2), the sink's maximum landing
inside Table 1 (Task 5), and the rig's bindings (Task 7). The spec's two OWNER questions are
not tasks: R9 stays at 1K2 and Task 5's refusal names what must be measured before it moves,
and the bench measurement is Task 6's document, which needs his go-ahead to run and blocks
nothing in the build.

**Step scan.** No step says "handle edge cases" or "write tests for the above"; each test step
carries its assertions as code with the spec's values in them, and each code step carries the
signature and the file. The two analysis modules carry their formulas because the signatures do
not determine them — the ramp model in particular is the one piece an implementer could get
plausibly wrong in a way every test still passes.

**Type consistency.** `Figure` and `fig` have the same shape in both `datasheet.ts` files, and
the same shape as `circuits/h7-seed-prototype/supplies.ts`. `Corner` is a different type in
`oscillation.ts`, `budget.ts` and `hold.ts` — three different tolerance stacks, deliberately
not unified, and each is module-local so no import can confuse them. `SUMMING_NET` and
`SENSE_NET` are exported from `vco-current-drive.ts` and used by Tasks 5 and 6 rather than
retyped. `pin6Volts()` is the only route to V₆ in any task.

**Review Focus.** All five have a test in the task that owns the code: unused outputs NC
(Task 2), the wiper straps (Tasks 2 and 4), symbols and designators swept (Task 8), C11
non-polarized with D1 (Task 6), SW1's one-cap-per-position contacts (Task 2).

**Proportion.** 1287 lines against the spec's 999 — 1.3×, which I checked rather than
estimated. Every code block in it is a signature or a test's assertions; the only formulas
written out are the three a signature does not determine (the asymptote model, the pin-6
budget sum, and the rail-ramp gate response), and no function body appears anywhere.
