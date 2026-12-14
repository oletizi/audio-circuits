# CAT22 P1 Transcription Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

Status: approved by the operator; executed.

**Goal:** Carry the CAT22 card of the selected pairing (P1: AOC441/3 Issue 4 in a Model
360) from the private LoC scan into `circuits/cat22/` as a typed circuit model. Every part
carries its evidence class and citation. The band filters are checked by AC simulation
against the values already derived in `docs/cat22/`.

**Architecture:**
- The sheet is read block by block into typed, designator-keyed data files
  (`circuits/cat22/sheet/`). Each part records its value, nets, grid square, evidence
  class and source.
- Block builders turn that data into `Network`s with semantic ids. A designator map goes
  with them.
- The compressors' adjusted-on-test (AOT) parts, and any part with no printed value
  (R502, unless corroborated or derived), get no value in this plan. The card builder
  demands their values as an argument, so none can appear silently.
- An independent designator inventory of the sheet checks the reading tasks for
  completeness.
- The lib gains a `jfet` component kind and the device models the card needs, each with
  its provenance.

**Tech Stack:** TypeScript (strict) on bun; `lib/model` (`circuit()`, `include()`); `lib/sim`
(ngspice WASM via `eecircuit-engine`; AC and `.op` only); `bun run check`.

**Spec:**
- The binding design is `acfx` `docs/superpowers/specs/2026-12-08-a-type-encoder-acfx-design.md`,
  §4, §5 and §5a. In the acfx-work checkout it is at
  `/Users/orion/work/acfx-work/dolby-a-encoder/docs/superpowers/specs/2026-12-08-a-type-encoder-acfx-design.md`.
- The operator's decisions are in `docs/cat22/decision.md`, "Operator decisions, as made".
- The evidence base is `docs/cat22/coverage.md` (section P1), `manuals.md`,
  `modification.md` and `unresolved.md`.

## Where this plan sits

This is the first of three plans that follow the operator's go decision.

- **This plan:** transcription, plus an AC check of the linear blocks.
- **Next: large-signal simulation capability.** `.tran` emission and a runner, level-swept
  static gain, and a compressor-FET model whose provenance covers its use as a variable
  resistor. Design §4 names this gap. Today `lib/sim` emits `.ac` and `.op` only.
- **Then: reference curves and fitting**, under decision 3.

**Drawing the transcription for the operator's approval** (design §4) is not in this plan.
It is its own plan, run through `TOOLING.md`'s loop once this model exists, because that
loop draws from the model. The transcription is not accepted until the operator approves
that drawing.

## Global Constraints

- **Transcription is evidence, not memory** (CLAUDE.md). Every component, value and
  connection comes from reading the private LoC scan, never from what Dolby A circuits
  usually look like. The scan is at `/Users/orion/work/audio-circuits-work/cat22-sources/scans/src-loc-cat22-schematic/`
  and the 360 manual at `.../cat22-sources/manuals/360/`. Read pages at 300 dpi or more.
- **Public/private line** (design §4): values, nets, part types and grid-square citations
  are the circuit, and are public. Scans, page images, crops, and any page-faithful
  layout or quotation longer than one sentence stay private. Run `bash tools/cat22-leak-check.sh`
  before every push.
- **Evidence classes** are the five of `docs/cat22/README.md`: Documented, Derived,
  Measured, Simulated, Estimated.
  - A value read clearly from the sheet is Documented.
  - A value inferred from a partly legible print (R482 "4 75K") is Estimated.
  - An AOT part has no value in this plan.
- **No fallbacks** (CLAUDE.md, CONSTITUTION). A missing value, model or net throws with a
  message naming what is missing. Nothing is defaulted.
- **Ids are semantic; designators belong to KiCad** (CLAUDE.md). Each part's id is its
  `role`, and `CAT22_DESIGNATORS` maps id to designator.
- **Device models** go in `lib/sim/models/`. Each has a provenance that states its source,
  what was cross-checked, and what may and may not be concluded from it. The 2N3904 entry
  is the pattern to follow.
- **An agent never authors the acceptance criteria for its own artifact.**
  - The tolerances and expected values in this plan's tests come from this plan (proposed
    here, approved by the operator) and from `docs/cat22/`, written by earlier tasks.
  - An implementer may not change a tolerance or an expected value. A failing check is a
    finding to report, with the simulated figures.
- **Repo conventions:**
  - Relative imports ending in `.ts`, as in `circuits/optical-compressor/index.ts`. The
    repo has no `@/` alias, and adding one is out of scope.
  - Files of 500 lines or fewer.
  - `bun run check` passes before every commit.
- **Process:**
  - Commit and push after every logical unit.
  - No git hooks.
  - No AI attribution in commits.
  - No `sed` writes, and no `#` inside heredocs or multi-line quoted bash arguments.
  - Never propose a merge.

## Review Focus

1. **Misread values and types.** The R482 "4 75K" case shows how a print can read as a
   plausible value. Expected behaviour: every reading-task reviewer re-reads at least 10%
   of that task's parts from the scan independently, and every value already recorded in
   `manuals.md` or `modification.md` matches (the cross-check tests in Tasks 3-5).
2. **A pin on the wrong net.** Expected behaviour: a net touched by only one pin is an
   error unless it is a declared port or test point (`cat22-sheet.test.ts`, single-pin
   net check). The AC checks in Task 6 catch filter miswiring, and the complex-residual
   check catches a band whose phase is wrong.
3. **Parts dropped silently.** A part left out of both the sheet data and the exclusion
   list would pass any count of the built network against the data. Expected behaviour:
   every designator in the independent inventory (Task 2) is represented exactly once,
   as carried, `NOT_CARRIED` or `UNREAD` (`cat22-sheet.test.ts`, inventory check), and
   the built network holds every carried part (Task 7, count test).
4. **Estimated, AOT or unprinted values becoming authoritative.** Expected behaviour:
   these values arrive only through `Cat22CardOptions.supplied`. Every Estimated part
   appears in `docs/cat22/transcription.md`'s Estimated list (Task 7 tests).
5. **Transistor polarity or pin order wrong** (BC168/BC169 NPN, 2N4058 PNP, the SPF321's
   channel). Expected behaviour: in the DC operating point of each linear block, every
   transistor is forward-active (Task 6 operating-point test).

---

### Task 1: The `jfet` kind and the card's device models

**Files:**
- Modify: `lib/model/types.ts` (`ComponentKind` gains `"jfet"`)
- Modify: `lib/model/kinds.ts` (pin vocabulary `drain`, `gate`, `source`, and the SPICE pin order)
- Modify: `lib/sim/device-lines.ts` (emit `J<id> <d> <g> <s> <model>`)
- Create: `lib/sim/models/SPF321.spice`, `BC168.spice`, `BC169.spice`, `2N4058.spice` and
  `1N914.spice` (or a 1N914 alias to `1N4148`, if the provenance supports it); register
  each in `lib/sim/models/index.ts`
- Create: `docs/cat22/devices.md` (identity and provenance of each device)
- Test: `tests/sim/jfet.test.ts`; extend `tests/sim/models.test.ts`

**Interfaces:**
- Produces: `ComponentKind` includes `"jfet"`, with pins `drain | gate | source`.
  `deviceModel("SPF321" | "BC168" | "BC169" | "2N4058" | "1N914")` resolves.

- [ ] **Step 1: Identify the SPF321.**
  - Search for a datasheet or a published cross-reference: polarity, IDSS, VP.
  - Record what was found, and the URL or citation, in `docs/cat22/devices.md`.
  - If no source is found, say so. The model is then Estimated, with a stated basis: a
    named, documented JFET whose datasheet parameters are used, and why. Its provenance
    restricts it to small-signal and bias use, the same way `vactrol.ts` restricts the
    vactrol: "NO COMPRESSION-BEHAVIOUR ASSERTION MAY REST ON IT."
- [ ] **Step 2: Write the failing tests.**
  - `jfet.test.ts`: `toSpiceNetlist` of a one-JFET source follower (drain to +10 V, 10k
    source resistor to ground, gate driven from a source) contains one line matching
    `/^J\S+ \S+ \S+ \S+ SPF321$/m`.
  - `runOperatingPoint` on it returns a finite source-node voltage between 0 V and 10 V.
  - In `models.test.ts`, each of the five names resolves with a non-empty `provenance`.
- [ ] **Step 3: Run `bun test tests/sim/jfet.test.ts tests/sim/models.test.ts`.** Expect it to
  fail because the kind and models are missing.
- [ ] **Step 4: Implement the kind, the pin order, the J-line emission and the five model
  entries.** BJT models come from manufacturer or vendor SPICE libraries where one exists.
  The provenance names the library and its version.
- [ ] **Step 5: Run `bun run check`.** Expect PASS.
- [ ] **Step 6: Commit** ("sim: jfet kind and the CAT22 device models"), then run the leak
  check and push.

### Task 2: Designator inventory of the sheet

This task is independent of the reading tasks. Its agent lists what is on the sheet and
records no values, so the reading tasks are checked against a list they did not write.

**Files:**
- Create: `circuits/cat22/sheet/inventory.ts`
- Modify: `docs/cat22/transcription.md` (create it; add an "Inventory" section with the
  method and any designator that could not be read)

**Interfaces:**
- Produces:

```ts
export interface InventoryEntry {
  readonly designator: string   // as printed; an unreadable one is "?<grid>-<n>"
  readonly grid: string         // grid square where its body is drawn
  readonly region: string       // e.g. "band1_filter", "compressor_band3", "oscillator"
}
export const SHEET_INVENTORY: readonly InventoryEntry[]
export const SHEET_CONTINUATIONS: readonly { readonly label: string; readonly grid: string }[]
// edge-connector pins and every off-sheet or cross-sheet continuation drawn
```

- [ ] **Step 1: Write the failing test** in `tests/circuits/cat22-inventory.test.ts`:
  - designators are unique;
  - every entry has a grid and a region;
  - every designator already recorded in `manuals.md`, `modification.md` or
    `coverage.md` P1 is present. The list is the cross-check designators in Tasks 3-5,
    plus R109, R209, R309, R409, R117, R317, R502, R583, D530, Q530, Q531, Q540, C802
    and C803.
- [ ] **Step 2: Run it and expect FAIL.**
- [ ] **Step 3: Read the whole sheet region by region**, grid square by grid square, and
  list every printed designator and every pin or continuation label. Record no values.
  Record each count per region in `transcription.md`.
- [ ] **Step 4: Run `bun run check`, commit, run the leak check, and push.**

### Task 3: Read the input stages, filter driver and band filters

**Files:**
- Create: `circuits/cat22/sheet/types.ts`
- Create: `circuits/cat22/sheet/io-and-filters.ts`
- Create: `circuits/cat22/sheet/exclusions.ts` (`NOT_CARRIED`, `UNREAD` and `READ_REGIONS`)
- Modify: `docs/cat22/transcription.md` (per-block reading notes: what was read, what is
  unclear, and the Estimated list)
- Test: `tests/circuits/cat22-sheet.test.ts`

**Interfaces:**
- Produces, in `sheet/types.ts`:

```ts
export type EvidenceClass = "Documented" | "Derived" | "Measured" | "Simulated" | "Estimated"
export type SheetValue =
  | { readonly printed: string }
  | { readonly aot: true }        // adjusted on test: no value by design
  | { readonly unprinted: true }  // drawn, no value printed and none found elsewhere (e.g. R502)
export interface SheetPart {
  readonly designator: string            // as printed, e.g. "R180"
  readonly role: string                  // semantic snake_case id, unique across the card
  readonly kind: ComponentKind
  readonly value: SheetValue             // resistors, capacitors
  readonly type?: string                 // transistors, diodes: type as printed
  readonly tolerance?: string            // as printed, e.g. "1%"
  readonly pins: Readonly<Record<string, string>>  // pin -> sheet net name
  readonly grid: string                  // grid square, e.g. "L14"
  readonly evidence: EvidenceClass
  readonly source: string                // "src-loc-cat22-schematic cat22-aoc441-3-i4"
  readonly note?: string
}
export interface SheetBlock {
  readonly block: string                 // e.g. "band1_filter"
  readonly parts: readonly SheetPart[]
  readonly ports: readonly string[]      // sheet nets the block exposes
  readonly testPoints: readonly string[] // nets that are test points (may be single-pin)
}
```

  - Net names: `tp<n>` for test points, `pin_<letter>` for edge pins, `rail_<name>` for
    supplies, `gnd`. Other nets are named `<block>_<description>`.
- Produces, in `sheet/io-and-filters.ts`: `INPUT_STAGES`, `FILTER_DRIVER`, `BAND1_FILTER`,
  `BAND2_DERIVATION`, `BAND3_FILTER` and `BAND4_FILTER`, each a `SheetBlock`.
- Produces, in `sheet/exclusions.ts`, three lists that Tasks 4 and 5 extend:
  - `NOT_CARRIED: readonly { designator: string; reason: string }[]`;
  - `UNREAD: readonly { designator: string; reason: string }[]`, for an inventory
    designator whose part could not be read;
  - `READ_REGIONS: readonly string[]`, the inventory regions read so far.

- [ ] **Step 1: Write the failing tests** in `cat22-sheet.test.ts`, covering every
  `SheetBlock` exported from `circuits/cat22/sheet/`:
  - Designators are unique across blocks, and so are roles.
  - Every non-AOT resistor or capacitor `printed` value parses with `parseValue`.
  - Every part has a non-empty `grid`, `source` and `evidence`.
  - **Single-pin net check:** across all blocks, each net touched by exactly one pin is in
    some block's `ports` or `testPoints`.
  - **Inventory check:** for every `SHEET_INVENTORY` entry whose region is in
    `READ_REGIONS`, the designator appears exactly once across the sheet blocks,
    `NOT_CARRIED` and `UNREAD`. Every designator in those three is in the inventory.
    Every edge pin in `SHEET_CONTINUATIONS` that lies in a read region is a net in some
    block.
  - **Cross-check against values already recorded** (from `coverage.md` P1.01-P1.04 and
    P1.10; criteria written by earlier tasks):
    - R180 301K, R181 274K, C180 0.01, C181 4700pF, R182 1K;
    - R280 2.21K, R287 10K, R288 10K, R282 1.07K, R185 2.2K, R186 6.8K, R289 6.8K;
    - C380 6800pF, C381 6800pF, R382 5.62K, R380 11K, R381 1K;
    - C480 2200pF, C481 2200pF, R480 12K, R481 1K;
    - R506 1K, C503 1500pF, R507 6.65K, C504 220pF, R510 4.75K, R511 4.22K, C505 2700pF,
      C506 390pF;
    - types Q180 SPF321, Q181 2N4058, Q182 BC168, Q283 BC168, Q380 BC169, Q381 2N4058,
      Q480 BC169, Q481 2N4058.
  - R482 has `evidence: "Estimated"` and a `note` that cites the "4 75K" print.
  - R502 has `value: { unprinted: true }`, unless Step 4 finds a printed value elsewhere.
    In that case it carries that value, with that source and evidence Documented.
- [ ] **Step 2: Run `bun test tests/circuits/cat22-sheet.test.ts` and expect FAIL.** The test should fail
  because the module is missing.
- [ ] **Step 3: Read the sheet** for each block in its grid area:
  - input amplifier and low-pass, C-H 13-17;
  - filter driver, I-K 13-17;
  - band 1, K-M 1-4; band 2, K-M 4-7; band 3, K-M 10-12; band 4, K-M 13-17.

  Record every part, including transistor types not yet recorded (Q280-Q282), coupling
  capacitors, bias networks and rail connections. Write the data files.
  `transcription.md` records, per block: what was read, every part that is hard to read
  (with your reading and its evidence class), and anything not traced. Add the regions
  read to `READ_REGIONS`.
- [ ] **Step 4: Resolve R502 (U6), in this order, stopping at the first that settles it:**
  - (a) **Corroboration.** Read p. 75 and p. 91 of `src-361-manual-jl11201` and the 360
    manual's copy of the card drawing. A value printed on another copy of **the same
    drawing (AOC441/3)** is Documented, with that source. A value printed only on a
    different drawing (for example ADC 441) is not evidence for P1, per `coverage.md`'s
    per-revision rule. It stays `unprinted`, and is recorded as the basis for an
    Estimated value supplied later. Record any difference between the two drawings.
    *(Corrected during execution: the earlier wording let a different revision's value
    count as Documented.)*
  - (b) **Derivation.** Record R502's role in the input amplifier. If a documented level
    fixes it (for example 300 mV at the reference point for the stated input level,
    pp. 39-41 [ed-360-manual]), derive it, class it Derived, and record the derivation in
    `transcription.md`.
  - (c) **Left unprinted.** Otherwise R502 stays `{ unprinted: true }`. Record in
    `transcription.md` which checks in Task 6 it affects. A value supplied later is
    Estimated.

  Update U6 with the outcome.
- [ ] **Step 5: Run `bun run check`.** Expect PASS.
- [ ] **Step 6: Commit** ("cat22: sheet data for the input stages and band filters"), run
  the leak check, and push.

### Task 4: Read the compressors and the Cat. 35 test conditions

**Files:**
- Create: `circuits/cat22/sheet/compressors.ts`
- Modify: `circuits/cat22/sheet/exclusions.ts` (`READ_REGIONS`), `docs/cat22/transcription.md`, `docs/cat22/unresolved.md` (U2, U3, U4, U8),
  `docs/cat22/published-curves.md` ("Found but not rows": the Cat. 35 conditions)
- Test: extend `tests/circuits/cat22-sheet.test.ts`

**Interfaces:**
- Produces: `COMPRESSORS: readonly [SheetBlock, SheetBlock, SheetBlock, SheetBlock]`
  (bands 1-4) and `AOT_DESIGNATORS`, a `const` tuple of every AOT designator on the card,
  in sheet order. `export type AotDesignator = typeof AOT_DESIGNATORS[number]`.

- [ ] **Step 1: Write the failing tests:**
  - The four compressors have the same set of roles once the band digit is removed. The
    sheet draws them with the same parts in the same places (`coverage.md` P1.05).
  - Cross-check against the recorded values:
    - Rn06 10K in all bands; Rn08 47K, 10K, 47K, 47K;
    - Rn35 560K, 560K, 270K, 270K; Rn36 and Rn37 20K, 20K, 10K, 10K;
    - Rn38 47K, Rn39 150K, Rn40 47K;
    - Rn09 11.0K, 11.3K, 8.87K, 9.53K;
    - Cn04 and Cn05 10µF; Dn00 and Dn01 type 1N914; the gain FETs type SPF321.
  - Every AOT part has `value: { aot: true }`. R317 is among them.
  - `AOT_DESIGNATORS` equals the set of AOT parts across all sheet blocks.
  - The Task 3 inventory check passes with the compressor regions added to
    `READ_REGIONS`.
- [ ] **Step 2: Run the tests and expect FAIL.**
- [ ] **Step 3: Read the four compressors stage by stage** (LoC N-W). Assign each part,
  each AOT part included, to its vocabulary block (gain element, detector, rectifier,
  limiter). This settles U3. Then:
  - Check R816's AOT mark and record it under U8.
  - Read the Cat. 35 Law 1 and Law 2 input conditions in the 360 manual (p. 61 and the
    pages it refers to) and record them in `published-curves.md`. This settles U4.
  - In `decision.md`'s "Operator decisions, as made", item 3, add one line saying which
    branch applies: (a) if the conditions were read, (b) if they were not, with the
    reason.
- [ ] **Step 4: Run `bun run check`.** Expect PASS.
- [ ] **Step 5: Commit, run the leak check, and push.**

### Task 5: Read the summation, outputs and meter amplifier; derive R583

**Files:**
- Create: `circuits/cat22/sheet/summation-and-outputs.ts`
- Modify: `circuits/cat22/sheet/exclusions.ts`; `docs/cat22/transcription.md`;
  `docs/cat22/unresolved.md` (U7, and the R537 trace)
- Test: extend `tests/circuits/cat22-sheet.test.ts`

**Interfaces:**
- Produces the `SheetBlock`s `SUMMATION` (common line, Q530, C530, C531/C532, R537 traced
  to its far end, D531/D532, Q531), `OUTPUT2_AMPLIFIER` (record-mode addition at Q540),
  `LINE_AMPLIFIER`, `METER_AMPLIFIER` (R583 AOT) and `TONE_SWITCH` (D530 and its
  control line).
- Extends `NOT_CARRIED` with the oscillator and logic (C-J 1-5), with the reason "not in
  the audio signal path; Dolby Tone modelled as off". C802, C803 and every other
  designator the inventory places in that region go on the list by designator. Add the
  power supply only if it is on the card. After this task, `READ_REGIONS` holds every
  inventory region.
- Produces, in `sheet/exclusions.ts`, `SUPPLIED_DESIGNATORS`: a `const` tuple of every
  designator whose value is `aot` or `unprinted`.
  `export type SuppliedDesignator = typeof SUPPLIED_DESIGNATORS[number]`.
- Produces `R583_CHECK`: the measurement convention of the R583 target, as read in
  Step 4:

```ts
export interface R583Check {
  readonly stimulus: string        // what is applied, where, at what level and frequency
  readonly measured: string        // what is read on pin 2, with what instrument and load
  readonly quantity: "dc" | "ac-rms" | "ac-peak" | "unknown"
  readonly stages: readonly string[]  // roles of the stages between stimulus and pin 2
  readonly analysis: "op" | "ac" | "tran"  // the analysis the convention needs
}
```

- [ ] **Step 1: Write the failing tests:**
  - Cross-check C530 1500pF, R537 47K, and D531/D532 type 1N914.
  - R583 is AOT.
  - Every designator in `NOT_CARRIED` is absent from all `SheetBlock`s.
  - The inventory check now covers every region of the sheet.
  - `SUPPLIED_DESIGNATORS` equals the set of `aot` and `unprinted` parts across all
    blocks.
- [ ] **Step 2: Run the tests and expect FAIL.**
- [ ] **Step 3: Read the blocks**: summation and clipper; Output 2, H-J 5-8; line
  amplifier, C-G 5-8; meter amplifier, K-M 7-10; D530.
- [ ] **Step 4: Transcribe the R583 measurement convention** from the 360 manual: p. 41
  and the calibration procedure it belongs to. Fill `R583_CHECK`: the stimulus, what is
  measured on pin 2 and how, whether it is a DC level (for example a rectified meter
  drive) or an AC amplitude, and the stages between the reference point and pin 2. Do
  not assume an AC gain.
- [ ] **Step 5: Derive R583** under that convention, for the target "300 mV at the
  reference point gives 1.85 V on pin 2" (p. 41 [ed-360-manual]). Write the derivation
  and its assumptions in `transcription.md`, classed Derived, and update U7. If the
  convention needs a rectifier or meter ballistics that only a `.tran` analysis can
  check (`analysis: "tran"`), mark the value **provisional** in U7 and
  `transcription.md`. Its simulated check then moves to the large-signal plan.
- [ ] **Step 6: Run `bun run check`, commit, run the leak check, and push.**

### Task 6: Linear-block models and the AC checks

**Files:**
- Create: `circuits/cat22/build.ts` (`buildBlock(block: SheetBlock, supplied?: Partial<SuppliedValues>): Network`
  and `CAT22_DESIGNATORS`)
- Create: `circuits/cat22/blocks/filters.ts` (`cat22Filters(supplied: Partial<SuppliedValues>): Network`:
  input stages, filter driver, the four band filter outputs as ports `band1_out` to
  `band4_out`)
- Test: `tests/circuits/cat22-filters.test.ts`

**Interfaces:**
- Consumes the Task 3 blocks, the Task 1 models and the Task 5 `SuppliedDesignator`.
- Produces `buildBlock` and `CAT22_DESIGNATORS: Readonly<Record<string, string>>` (id to
  designator), plus `cat22Filters()`.
- `export type SuppliedValues = Readonly<Record<SuppliedDesignator, string>>`.
- `buildBlock` throws `Error("CAT22 part <designator> has no value (<aot|unprinted>): pass it in SuppliedValues")`
  when it meets an `aot` or `unprinted` part with no value supplied.
- **If R502 is still unprinted after Task 3:**
  - Checks whose result R502 cannot change run with no value for it. Task 3 records
    which ones those are.
  - Checks it can change run with a test-only value. The test comments it as Estimated
    and names its basis, and the result is recorded in `transcription.md` as conditional
    on it.
  - None of these checks is skipped.

- [ ] **Step 1: Write the failing tests.** Drive from an ideal source at the card input,
  with supplies as the sheet's rails and outputs probed at high impedance (1e12 Ω). State
  each modelling choice in a comment, as `opamp-buffer.test.ts` does. Compare against an
  analytic two-pole response with the Derived f0 and Q from `manuals.md`, normalised at
  the stated frequency. The tolerance is **0.5 dB**, proposed by this plan.

  **Corrected during execution.** The Derived f0 and Q in `manuals.md` are those of each
  section alone. So each check measures its section's own transfer:
  - each band output divided by the filter-driver output (tp33);
  - the input two-pole stage's output divided by its own input node.

  The response from the card input includes the input stage's peaking near 20 kHz. It is
  recorded in `transcription.md` as Simulated and is not asserted. The earlier wording
  measured from the card input and conflated the sections.
  - `band1_out` low-pass, f0 80.8 Hz, Q 0.73: within the tolerance from 10 Hz to 800 Hz,
    normalised at 10 Hz.
  - Band 3 high-pass, f0 2.98 kHz, Q 0.70: within the tolerance from 300 Hz to 20 kHz,
    normalised at 20 kHz.
  - Band 4 high-pass, f0 9.58 kHz, Q 0.79 (rests on the Estimated R482): within the
    tolerance from 1 kHz to 20 kHz, normalised at 20 kHz.
  - The input two-pole stage, 34.6 kHz, Q 1.31: within the tolerance from 1 kHz to 40 kHz.
  - **Band split check, as a complex residual.** Text, pp. 44-45: band 2 is the wideband
    signal minus bands 1 and 3.
    - Let H(f) = (band1_out + band2_out + band3_out) / filter-driver output, as complex
      values, and let k = H(1 kHz).
    - Then |H(f) − k| / |k| ≤ 0.06 from 20 Hz to 20 kHz. That is about ±0.5 dB in
      magnitude and about ±3.4° in phase, so a band with the wrong sign or phase fails.
    - The test also records arg(k) in `transcription.md`. It is not asserted. The overall
      polarity of the correction path against the direct path is a full-path question,
      checked by the phase criterion of design §4 in the fidelity work, not here.
  - These checks are **transcription checks**, comparing the model with the derivations
    in `docs/cat22/`. They are not the §4 or §9.7 acceptance criteria, which the operator
    approves separately.
  - **Operating point:** in `runOperatingPoint` of `cat22Filters()`, every BJT has
    |Vbe| between 0.45 V and 0.80 V and |Vce| > 0.3 V, and every JFET has
    |Vds| > 0.5 V.
- [ ] **Step 2: Run `bun test tests/circuits/cat22-filters.test.ts` and expect FAIL.**
- [ ] **Step 3: Implement `buildBlock` and `cat22Filters`.** Use the Task 1 models for
  transistor and diode types; an unknown type throws.
- [ ] **Step 4: Run the tests.** If a check fails, do not change a tolerance or an expected
  value, and do not "fix" a sheet value to fit. Re-read the scan for the parts involved,
  record what you find in `transcription.md`, and report the simulated figures.
- [ ] **Step 5: Record the simulated corners** in `transcription.md`, classed Simulated,
  with the model provenance. Run `bun run check`, commit, run the leak check, and push.

### Task 7: The card model, band-off and R583 check

**Files:**
- Create: `circuits/cat22/blocks/compressors.ts`, `circuits/cat22/blocks/summation.ts`,
  `circuits/cat22/blocks/outputs.ts`
- Create: `circuits/cat22/index.ts`
- Modify: `docs/cat22/transcription.md` (the Estimated list, and the module comment's
  "not carried across" list), `docs/cat22/README.md` (index)
- Test: `tests/circuits/cat22-card.test.ts`

**Interfaces:**
- Produces:

```ts
export type BandNumber = 1 | 2 | 3 | 4
export interface Cat22CardOptions {
  readonly supplied: SuppliedValues          // every aot and unprinted designator; no defaults
  readonly bandsOff: readonly BandNumber[]   // [] is the stock card
}
export function cat22Card(options: Cat22CardOptions): Network
```

- A band that is off has its `Rn09` removed from the network. This is the "off" rule in
  `decision.md` item 5. Nothing else changes, and the band's compressor still runs.
  `bandsOff: [1, 2]` is the studio trick (lift of R109 and R209).
- The module comment of `index.ts` names `src-loc-cat22-schematic cat22-aoc441-3-i4` as
  the authority and lists what was not carried across (`NOT_CARRIED`, and the R537 far
  end if it is untraced), as CLAUDE.md "Transcription is evidence, not memory" requires.

- [ ] **Step 1: Write the failing tests.** Use a test-only `SuppliedValues` fixture with
  every supplied designator set to `"10k"`, commented as a structural placeholder that no
  simulation in this plan uses.
  - The component count equals the number of carried sheet parts. Completeness against
    the sheet itself is the Task 3 inventory check.
  - Every component id is in `CAT22_DESIGNATORS`, and every designator maps back to
    exactly one id.
  - `cat22Card({ supplied, bandsOff: [1, 2] })` has the stock card's components minus
    exactly the ids of R109 and R209. Do the same for each single band.
  - `buildBlock` of a compressor with one supplied value missing throws the Task 6
    message naming that designator.
  - Every part with `evidence: "Estimated"`, and every supplied designator, appears in
    the Estimated list in `transcription.md`. The test parses the list between the
    markers `<!-- estimated-list:start -->` and `<!-- estimated-list:end -->`.
  - **Lift check on the transcribed values, per band.**
    - Build a network of the four Rn09 into the common line, loaded by nothing else.
    - Drive band 3's Qn05 emitter net with 1 V AC. Hold the other three emitter nets at
      0 V with ideal sources, so they keep their stock loading on the node. This is the
      derivation's assumption: compressor outputs are ideal voltage sources
      (`modification.md`, lift row).
    - Measure the common line. Repeat with R109 and R209 removed (their ideal sources are
      then disconnected).
    - The band 3 contribution rises by 5.22 dB ± 0.05 dB.
    - Assert the same for band 4.
  - **R583 check, by the convention Task 5 transcribed.**
    - When `R583_CHECK.analysis` is `"op"` or `"ac"`: run that analysis of
      `METER_AMPLIFIER`, with the Task 5 Derived R583 and the stimulus and measured
      quantity of `R583_CHECK`. The pin 2 reading is 1.85 V ± 2% for the 300 mV
      reference-point condition. The ±2% is proposed by this plan.
    - When it is `"tran"`: the test asserts only that R583 is marked provisional in
      `transcription.md`. The check is carried to the large-signal plan, and the
      "What this plan leaves" section says so.
- [ ] **Step 2: Run `bun test tests/circuits/cat22-card.test.ts` and expect FAIL.**
- [ ] **Step 3: Implement the blocks and `cat22Card`.**
- [ ] **Step 4: Record the Simulated lift figure** for the full summing node at 1 kHz,
  9 kHz and 20 kHz in `transcription.md`. That node includes Q530's input, C530,
  C531/C532 and R537. Class the figure Simulated; it is not asserted.
  - Use the same per-band excitation as the lift check: band 3, then band 4, driven at
    1 V, with the other emitter nets held at 0 V by ideal sources.
  - The assumed output impedance of the inactive paths is zero, matching the derivation.
  - Say that the compressors' real output impedance is not included. They can only be
    simulated without the compressors, which are open at their outputs.
- [ ] **Step 5: Run `bun run check`.** Update the README index with `transcription.md` and
  `devices.md`. Commit, run the leak check, and push.

---

## What this plan leaves to later plans

- **A whole-card operating point and every large-signal behaviour.** These need AOT values
  (from fitting) and the `.tran` capability (the next plan).
- **The R583 simulated check, if its convention needs `.tran`** (Task 5).
- **Full-path phase and polarity** (direct path against correction path). The design §4
  phase criterion, approved by the operator, applies there.
- **The transcription drawing for operator approval.** That is its own plan, through
  `TOOLING.md`.
