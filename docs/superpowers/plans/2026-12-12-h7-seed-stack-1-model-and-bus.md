# h7 Seed stack, plan 1: the stack's model and its bus - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The h7 Seed stack as a model: the bench circuit with its panel parts fitted and swapped for panel-mount parts,
every part assigned to one board, the bus derived from which nets cross boards, a bus pinout that passes the spec's
rules, and one network per board (plus the bus extender) for the later schematic and layout plans.

**Architecture:** The stack reads the bench circuit (`circuits/h7-seed-bench/rig.ts`'s `benchRig(fits)`) and does not
copy it, so a circuit fix reaches both versions (spec decision 10). It removes the bench's wire junctions, applies a
declared table of panel-part substitutions that change footprint, MPN and symbol only, and assigns every component to a
board. A generic tool (`tools/stack/`) derives crossing nets from any network and ownership; the stack's bus file is the
one pinout every board, the extender and (in a later plan) the rig read.

**Tech Stack:** TypeScript on bun, the repository's model (`lib/model/`), KiCad 10 footprint libraries on disk.

**Spec:** `docs/superpowers/specs/2026-12-12-h7-seed-stack-design.md` (approved, G348).

**This is plan 1 of a series.** Later plans, each with its own owner verdicts: 2, each board's schematic page; 3, the
panel drawing and drilling template; 4, the board layouts and fab packages; 5, the rig (its circuit and isolation
table, firmware, host command, acceptance test, per-board test lists). Plan 1 ends when the owner has given a verdict on
the bus pinout.

## Global Constraints

- The circuit is the bench board's circuit: every function, same Seed pins, same values (spec goal 1). The stack network
  is canonically equal (`canonicalNetwork`, `circuits/h7-seed-bench/equivalence.ts`) to the bench rig less its junctions,
  for all 64 control-fit combinations (`CONTROL_FIT_COMBINATIONS`).
- Nothing functional of the final pedal is removed (spec decision 4). The panel USB-C stays.
- Boards, by these exact ids: `controls`, `power`, `bypass`, `audio_in`, `audio_out`, `io`, `seed` (spec, The boards).
- The controls board holds the whole `panel` block and every panel connector; the connectors' circuits stay on their
  own blocks' boards (spec, The boards, row 1).
- Panel parts may change form, not function; each substitution is recorded with where it differs from the final pedal's
  part, in `docs/h7-seed-stack/decisions.md` (spec, controller's calls).
- A net is on the bus exactly when its pins sit on two or more boards; a check fails when a crossing net is not on the bus,
  when a bus net crosses nothing, or when a board's pin map differs from the bus file; negative controls remove a raw
  audio net, a raw power net and a USB connector net (spec, The bus).
- Pinout rules, verbatim from the spec: every audio line has a ground pin beside it; audio lines are kept apart from
  switching lines (relay drives, LEDs, MIDI, USB); every supply rail is on more than one pin, sized for its current; a pin
  is never reused for two nets, and spare pins are reserved; the pinout is one source file the model, every board and
  the rig read; no board restates it. USB D+/D- cross as a pair beside ground.
- No change to `circuits/h7-seed-bench/`, `drafted/h7-seed-bench/`, the box version, or any approved criteria file. Guard
  before each commit: `git diff --quiet 1d87b315 HEAD -- circuits/h7-seed-bench drafted/h7-seed-bench circuits/h7-seed-prototype drafted/h7-seed-prototype`.
- Repository rules: TypeScript with no `any`, no `as` casts (`as const` allowed), no `@ts-ignore`; relative imports with
  the `.ts` extension; files under 500 lines; no fallbacks: a refusal names what is missing and where to fix it.
  Footprint names are checked against the libraries on disk, never written from memory. Owner decisions go verbatim in
  `docs/known-gaps.md`; everything else recorded goes in `docs/h7-seed-stack/decisions.md`.
- Drawings: `EVALUATING-DRAWINGS.md` binds. The bus pinout drawing goes to the owner first, in a message holding only the
  question; the words better, best, good, clean, readable and legible are never used about it.

## Review Focus

1. **A part present in only some control fits** (a button-fit part, a pot-fit part): ownership and the bus must hold for
   all 64 fit combinations, not the default one. Tasks 3, 4 and 6 sweep `CONTROL_FIT_COMBINATIONS`.
2. **Net names after pruning:** the bench renames and prunes nets (`prunedNetNames()`); the bus must use the network's
   final names, so a test builds the bus from `h7SeedStack(fits)` and never from block-local names (Task 4).
3. **GND and the rails cross every board:** they must be on the bus on several pins, not treated as one crossing net on
   one pin. Task 5's rule test fails a pinout with GND or a rail on a single pin.
4. **An NC pin, or a net with all its pins on one board, is not a crossing net** even when its name looks like a bus
   signal. Task 4 has a positive and a negative case.
5. **A component with no block prefix, or a prefix naming no board,** refuses by id instead of landing on a default board
   (Task 3).

---

### Task 1: The stack network, read from the bench circuit

**Files:**
- Create: `circuits/h7-seed-stack/stack.ts`, `circuits/h7-seed-stack/FORK.md`, `docs/h7-seed-stack/decisions.md`
- Test: `tests/circuits/h7-seed-stack.test.ts`

**Interfaces:**
- Consumes: `benchRig(fits: ControlFits): Network` (`circuits/h7-seed-bench/rig.ts`), `JUNCTIONS`, `junctionBoardId`
  (`circuits/h7-seed-bench/junctions.ts`), `canonicalNetwork` (`circuits/h7-seed-bench/equivalence.ts`),
  `CONTROL_FIT_COMBINATIONS`, `ControlFits` (`circuits/h7-seed-bench/manifest.ts`).
- Produces: `h7SeedStack(fits: ControlFits): Network` and `withoutJunctions(rig: Network): Network` in `stack.ts`.
  Task 2 adds the substitutions inside `h7SeedStack`.

- [ ] **Step 1: Write the failing tests** in `tests/circuits/h7-seed-stack.test.ts`:
  - `"no bench junction is in the stack, for every fit"`: for each of `CONTROL_FIT_COMBINATIONS`, no component id of
    `h7SeedStack(fits)` is a `junctionBoardId(g)` of any `JUNCTIONS` entry.
  - `"the stack is the bench rig less its junctions, canonically, for every fit"`: `canonicalNetwork(h7SeedStack(fits))`
    equals `canonicalNetwork(withoutJunctions(benchRig(fits)))` for all 64.
  - `"removing the junctions loses no connection"`: every net of `benchRig(fits)` that reaches a non-junction pin is a
    net of `h7SeedStack(fits)`; a net whose only pins were junction pads is listed by name in the test with the reason
    (expected: none; if any exist, they are named in `decisions.md` before the test lists them).
  - `"the stack imports the bench circuit and copies none of it"`: no file under `circuits/h7-seed-stack/` defines a
    block (grep for `circuit()` and `include(` finds none), and `stack.ts` imports `../h7-seed-bench/rig.ts`.
- [ ] **Step 2: Run** `bun test tests/circuits/h7-seed-stack.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `withoutJunctions` and `h7SeedStack`** in `circuits/h7-seed-stack/stack.ts`. Drop each junction
  component; drop a net only if no pin remains on it. Write `FORK.md` (what is read from the bench, what is not, that
  nothing is copied, and why: spec decision 10) and start `docs/h7-seed-stack/decisions.md` with CR-STACK-SINGLE-SOURCE:
  the spec asked for a fork record and an equivalence check; reading the bench circuit meets the criterion (a fix reaches
  both) without a copy that can drift; the cost if wrong is that a stack-only circuit change would also change the
  bench's model, so the bench's approved partition check (`make pcb-model-check`) would catch it.
- [ ] **Step 4: Run** the test file. Expected: PASS. Run `bun run typecheck`. Expected: clean.
- [ ] **Step 5: Commit** the four files.

### Task 2: Panel-mount substitutions

**Files:**
- Create: `circuits/h7-seed-stack/panel-parts.ts`, footprints under `circuits/h7-seed-stack/footprints.pretty/` only
  where no KiCad library footprint matches the chosen part
- Modify: `circuits/h7-seed-stack/stack.ts` (apply the table), `docs/h7-seed-stack/decisions.md`
- Test: `tests/circuits/h7-seed-stack-panel-parts.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface PanelSubstitution {
    readonly benchMpn: string          // the part it replaces, as circuits/h7-seed-bench/parts.ts names it
    readonly mpn: string
    readonly footprint: string         // "Library:Name", resolvable on disk
    readonly symbol: string
    readonly source: string            // data sheet, revision and page for the mounting and pinout
    readonly differsFromPedal: string  // plain words; "" is refused
  }
  export const PANEL_SUBSTITUTIONS: readonly PanelSubstitution[]
  export function applySubstitutions(network: Network, table: readonly PanelSubstitution[]): Network
  ```

The parts to cover are every panel part of the bench rig: the audio and expression jacks (NMJ6HCD2), the DC jack
(PJ-057AH), the MIDI jacks (SJ1-3523N), the USB-C socket (USB4085-GF-A), the control pots (PTV09A-6 B10K), the control
and footswitch buttons, and the LEDs. The criterion for each: it mounts through an aluminium panel with a nut (or, for
an LED, a bezel or leg length stated) onto a board parallel to the panel; same pin functions as the bench part. The
choice is evidence-backed: the data sheet is read, cited by page, and the footprint read from disk.

- [ ] **Step 1: Write the failing tests:**
  - `"every panel part of the bench rig is covered or named as already panel-mount"`: the set of MPNs of every bench
    off-board item's fitted parts (`OFF_BOARD`, both fits of each control position), plus every `panel`-block part a
    person reaches through the panel (the LEDs), equals `PANEL_SUBSTITUTIONS.map(s => s.benchMpn)` plus an exported
    `ALREADY_PANEL_MOUNT` list, each entry of which carries its own source. (This task does not use Task 3's
    ownership.)
  - `"a substitution changes form, not the circuit, for every fit"`: `canonicalNetwork(h7SeedStack(fits))` equals the
    canonical bench rig less junctions for all 64 (Task 1's test, still passing with the table applied).
  - `"every substitution's footprint resolves on disk and has a pad for every pin the part uses"`.
  - `"a substitution with an empty differsFromPedal or source refuses"`; `"a substitution naming an MPN not in the
    network refuses"` (negative controls on `applySubstitutions`).
- [ ] **Step 2: Run** the test. Expected: FAIL.
- [ ] **Step 3: Research and record the parts, then implement `applySubstitutions`.** One decisions.md entry per
  substitution: what was chosen, the page that shows it panel-mounts and its pinout, and how it differs from the final
  pedal's part.
- [ ] **Step 4: Run** the tests and `bun run typecheck`. Expected: PASS, clean.
- [ ] **Step 5: Commit.**

### Task 3: Board ownership

**Files:**
- Create: `circuits/h7-seed-stack/ownership.ts`
- Test: `tests/circuits/h7-seed-stack-ownership.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export const STACK_BOARDS = ["controls", "power", "bypass", "audio_in", "audio_out", "io", "seed"] as const
  export type StackBoard = (typeof STACK_BOARDS)[number]
  export function boardOf(component: Component): StackBoard
  ```
  The rule: a component of the `panel` block, or one that is a fitted part of a bench off-board item (the panel
  connectors and controls), is on `controls`; every other component is on the board named by its block prefix. The
  block-to-board map is an explicit table in the file. An id with no known prefix refuses by id.

- [ ] **Step 1: Write the failing tests:**
  - `"every component of every fit is on exactly one board"`: for all 64 fits, `boardOf` returns a member of
    `STACK_BOARDS` for every component.
  - `"every board holds at least one component"`, for the default fits.
  - `"the panel connectors are on controls"`: the components carrying the MPNs of Task 2's table (after substitution)
    are on `controls`; the MIDI, USB and expression circuits' other parts are on `io`; the DC jack is on `controls` and
    the reverse protection on `power`.
  - `"an unknown prefix refuses by id"`: a synthetic component `nowhere_r1` makes `boardOf` throw naming `nowhere_r1`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** `ownership.ts`.
- [ ] **Step 4: Run** and typecheck. Expected: PASS, clean.
- [ ] **Step 5: Commit.**

### Task 4: Crossing nets, a generic tool

**Files:**
- Create: `tools/stack/crossing-nets.ts`
- Test: `tests/stack/crossing-nets.test.ts`, `tests/circuits/h7-seed-stack-crossing.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface CrossingNet { readonly net: string; readonly boards: readonly string[] } // boards sorted
  export function crossingNets(network: Network, boardOf: (c: Component) => string): readonly CrossingNet[] // by net
  ```
  A net crosses when its connected pins (package pins and unit pins; NC excluded) belong to components on two or more
  boards.

- [ ] **Step 1: Write the failing tests.** In `tests/stack/crossing-nets.test.ts`, on a small hand-built network of three
  components on two boards: a net shared across boards is returned with both boards; a net with all pins on one board is
  not; an NC pin does not make a net cross; a unit pin counts like a package pin. In
  `tests/circuits/h7-seed-stack-crossing.test.ts`: for all 64 fits, `GND` crosses all seven boards;
  `power_VIN_JACK`, `bypass_IN_TIP_L`, `io_USB_C_DP` cross (review issue 41's examples; read the real names from the
  network and fix the test's literals to them if pruning renamed them, recording each in decisions.md); the crossing set
  is the same for every fit or the differences are listed by fit.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** `crossingNets`.
- [ ] **Step 4: Run** and typecheck. Expected: PASS, clean. Record the crossing-net count (with GND) in the test's name
  only as an assertion, not in prose.
- [ ] **Step 5: Commit.**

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

### Task 6: One network per board, and the bus extender

**Files:**
- Create: `circuits/h7-seed-stack/boards.ts`
- Test: `tests/circuits/h7-seed-stack-boards.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export function boardNetwork(fits: ControlFits, board: StackBoard): Network
  export function busExtender(): Network
  ```
  `boardNetwork` holds the board's own components plus one connector `bus_<board>` whose pin n is on `BUS_PINS[n].net`
  (a reserved pin is NC). `busExtender` holds two connectors, `bus_a` and `bus_b`, pin n of each on the same net.

- [ ] **Step 1: Write the failing tests**, for all 64 fits:
  - `"the boards joined by net name are the stack"`: the union of the seven board networks' non-header components, with
    nets as named, is canonically `h7SeedStack(fits)`.
  - `"every board's bus header is the bus file, pin for pin"`: each `bus_<board>` pin n is on `BUS_PINS[n].net`.
  - `"a board's own nets reach the bus only through its header"`: for each board, every net of its components that is a
    crossing net has a `bus_<board>` pin on it; every other net has none.
  - `"the extender joins pin n to pin n and nothing else"`.
  - `"each board network validates"`: the model's own validation passes on each (it throws on a malformed one).
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** `boards.ts`.
- [ ] **Step 4: Run** the stack test files together:
  `bun test tests/circuits/h7-seed-stack tests/stack`. Expected: PASS. Typecheck clean. Run the full suite
  (`bun test --timeout 60000`, detached with nohup) and confirm: 0 fail; skips only the 16 paused box checks.
- [ ] **Step 5: Commit.**

### Task 7: The bus pinout, drawn, for the owner's verdict

**Files:**
- Create: `docs/h7-seed-stack/bus-pinout/render.ts` (writes `pinout.svg` and `pinout.png`), the rendered files
- Test: `tests/circuits/h7-seed-stack-pinout-render.test.ts`

The drawing is the header seen from the front of a board: two rows of numbered pins, each labelled with its net in
plain words beside the net name, coloured by class (ground, supply, audio, switching, slow, spare), with a key. It is
rendered from `bus.ts` and nothing else.

- [ ] **Step 1: Write the failing test:** the render's SVG names every pin number once and every bus net at least once;
  rendering twice gives identical bytes.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** `render.ts`; render; commit the script and the files.
- [ ] **Step 4: Owner verdict (controller).** Send `pinout.png` first. Then, in a message holding only the question:
  *"What is your verdict on this bus pinout for the h7 Seed stack?"* Record the answer verbatim as the next G entry in
  `docs/known-gaps.md`, with the pinout's sha256. A change asked for goes back to Task 5, then this task again.
- [ ] **Step 5: Commit** the record.
