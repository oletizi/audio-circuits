# CAT22 Large-Signal Simulation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

Status: draft for operator review.

**Goal:** Give `lib/sim` transient and level-swept analyses, and make the CAT22 encoder
path of `cat22Card` simulatable end to end. This follows the operator's U31 decision:
route (b), plus an SFD108 model.

**Architecture:**
- `lib/sim` gains a `.tran` deck emitter and runner, and a level-sweep helper built on top
  of them. Both are tested against circuits with closed-form answers.
- The CAT22 card gains:
  - an SFD108 model;
  - a per-designator model override (U32), with a separate compressor-FET model entry;
  - explicit, sourced DC-path additions for the five floating nodes (U33);
  - composition options. The encoder composition omits the line amplifier, power supply
    and meter amplifier, drives the rails as ideal sources, and makes the record-mode link.
- No compression-behaviour claim is made here. The 20 AOT values come from the fitting
  plan, which comes next.

**Tech Stack:** TypeScript (strict) on bun; ngspice WASM via `eecircuit-engine`;
`lib/model`, `lib/sim`, `circuits/cat22/`.

**Spec:**
- `acfx` design record §4 ("A gap in audio-circuits": static gain curves need
  level-swept large-signal simulation; detector attack and release need transient
  simulation; the gain-control element needs a SPICE model with stated provenance), at
  `/Users/orion/work/acfx-work/dolby-a-encoder/docs/superpowers/specs/2026-12-08-a-type-encoder-acfx-design.md`.
- Operator decisions: `docs/cat22/decision.md` ("Operator decisions, as made") and
  `docs/cat22/unresolved-card-model.md` U31 (decided: route (b) plus SFD108).
- The previous plan: `docs/superpowers/plans/2026-12-09-cat22-p1-transcription.md`.

## Where this plan sits

This is the second of three plans after the go decision. The first was the transcription
(done). This plan is the large-signal capability. The third is fitting and reference
curves: AOT values fitted to the Cat. 35 levels, G4 held out (decision 3 branch (a)), and
fixtures per design §4.

## Global Constraints

- **No fallbacks** (CLAUDE.md, CONSTITUTION). A missing value, model, net, rail or analysis
  setting throws with a message naming it. Nothing is defaulted, including
  transient-analysis settings.
- **Every model and every model-added part states its provenance and evidence class.**
  This covers SFD108, the compressor-FET entry and the DC-path additions. The
  `lib/sim/models/2N3904.spice` and `SPF321.spice` pattern applies: source, what was
  cross-checked, and what may and may not be concluded.
- **The sheet data is not edited to make a simulation run.** Parts the model adds that are
  not on the sheet (the U33 DC paths) live in a separate, named list with their basis. They
  are never mixed into `circuits/cat22/sheet/`, and the 476-part count test stays true.
- **An agent never authors the acceptance criteria for its own artifact.** The tolerances
  in this plan's tests are proposed here, for the operator's approval. An implementer may
  not change one. A failing check is reported with its figures and is never marked
  `test.failing` or skipped.
- **No compression-behaviour assertion** may rest on a placeholder AOT value or on the
  SPF321 stand-in. Card-level transient tests assert completion and finiteness only. The
  figures are logged, not asserted.
- **Public/private line:** values, nets and citations are public. Scans, pages and long
  quotations stay in `cat22-sources`. Run `bash tools/cat22-leak-check.sh` before every
  push.
- **Repo conventions:**
  - Relative `.ts` imports.
  - Files of 500 lines or fewer. `transcription.md` is at 500 lines; put new records in
    `transcription-simulated.md`, or in a new file indexed in `docs/cat22/README.md`.
  - "Checks pass" means `bun run typecheck` is clean and `bun test tests/circuits/ tests/sim/`
    passes. The 89 failures elsewhere come from tools not built in this worktree
    (veroroute, draughting) and are pre-existing.
- **Process:**
  - Commit and push per logical unit.
  - No git hooks.
  - No AI attribution in commits.
  - No `sed` writes, and no `#` in heredocs or multi-line quoted bash arguments.
  - Never propose a merge.

## Review Focus

1. **Transient settings silently degrading accuracy** (time step, max step, start of
   saving). Expected behaviour: every setting is required, and the RC test fails if the
   step is too coarse (Task 1).
2. **Measuring amplitude before steady state.** Expected behaviour: the level sweep
   measures only after a stated number of settling cycles, and the measured window is a
   whole number of cycles (Task 2 tests).
3. **The model override leaking to the wrong positions.** Expected behaviour: overriding
   Qn01-Qn03 leaves Q180 and Q708 on SPF321 (Task 4 test).
4. **Composition options dropping a part on the NR path, or keeping a floating rail.**
   Expected behaviour: the encoder composition's part set equals the stock card's set minus
   exactly the omitted blocks. Every rail net those blocks fed is a port driven by the
   environment (Task 6 tests).
5. **DC-path additions altering signal behaviour.** Expected behaviour: the AC responses
   already checked in the previous plan (band split, Output 2) are unchanged within 0.01 dB
   with the additions present (Task 5 test).

---

### Task 1: Transient analysis in `lib/sim`

**Files:**
- Create: `lib/sim/transient.ts` (`runTransient`)
- Modify: `lib/sim/netlist.ts` (add `toSpiceTransientNetlist`; keep `circuitLines` shared)
- Test: `tests/sim/transient.test.ts`

**Interfaces:**

```ts
export type TransientStimulus =
  | { readonly kind: "sine"; readonly amplitude: number; readonly frequencyHz: number; readonly offset: number }
  | { readonly kind: "step"; readonly from: number; readonly to: number; readonly atSeconds: number; readonly riseSeconds: number }
  | { readonly kind: "burst"; readonly amplitude: number; readonly frequencyHz: number; readonly startSeconds: number; readonly stopSeconds: number }
export interface TransientSettings {
  readonly stepSeconds: number      // .tran tstep
  readonly stopSeconds: number      // .tran tstop
  readonly saveFromSeconds: number  // .tran tstart
  readonly maxStepSeconds: number   // .tran tmax
}
export interface TransientEnvironment extends Omit<SimulationEnvironment, "sweep" | "source"> {
  readonly source: { readonly port: string; readonly seriesOhms: number; readonly stimulus: TransientStimulus }
  readonly settings: TransientSettings
}
export function toSpiceTransientNetlist(network: ResolvedNetwork, environment: TransientEnvironment): string
export interface TransientTrace { readonly node: string; readonly time: readonly number[]; readonly volts: readonly number[] }
export async function runTransient(request: { netlist: string; nodes: readonly string[] }): Promise<readonly TransientTrace[]>
```

- The source line uses SIN for `sine`, PWL for `step` and `burst`, and `DC 0` otherwise.
- `runTransient` uses `genuineErrors` from `ac.ts`. It throws on an engine error, a
  non-real data type, a missing node, or a time vector whose length doesn't match.

- [ ] **Step 1: Write the failing tests:**
  - **RC step.** R = 10k, C = 100nF, a step from 0 to 1 V at 1 ms (rise 1 µs), stop 10 ms,
    max step 10 µs. At t = 1 ms + k·τ for k = 1, 2, 3, the capacitor voltage is within
    0.01 V of 1 − e^(−k).
  - **Coarse step must fail.** The same deck with max step 2 ms gives an error of more
    than 0.01 V at k = 1. This proves the test can fail.
  - **Half-wave rectifier.** A 1N914 into 10k, with a sine of 5 V at 1 kHz: the output peak
    is between 5 − 0.8 V and 5 − 0.4 V, and the output minimum is ≥ −0.01 V.
  - **No defaults.** `toSpiceTransientNetlist` with a non-finite or non-positive
    `stepSeconds`, `stopSeconds` or `maxStepSeconds`, or with `saveFromSeconds` ≥
    `stopSeconds`, throws a message naming the field.
  - **Node check.** `runTransient` asked for a node that is absent throws, naming it.
- [ ] **Step 2: Run `bun test tests/sim/transient.test.ts`.** Expect it to fail because the
  module is missing.
- [ ] **Step 3: Implement.** Refactor `netlist.ts` so the AC, `.op` and `.tran` decks share
  `circuitLines`, with a source line that depends on the analysis. The existing AC and
  operating-point tests must pass unchanged.
- [ ] **Step 4: Run the checks.** Expect PASS.
- [ ] **Step 5: Commit** ("sim: transient analysis"), then push.

### Task 2: Level sweep (static gain at steady state)

**Files:**
- Create: `lib/sim/level-sweep.ts`
- Test: `tests/sim/level-sweep.test.ts`

**Interfaces:**

```ts
export interface LevelSweepRequest {
  readonly network: ResolvedNetwork
  readonly environment: Omit<TransientEnvironment, "source" | "settings"> & { readonly sourcePort: string; readonly seriesOhms: number }
  readonly outputNode: string
  readonly frequencyHz: number
  readonly levelsVoltsPeak: readonly number[]
  readonly settleCycles: number        // cycles simulated before measuring
  readonly measureCycles: number       // whole cycles measured
  readonly pointsPerCycle: number      // sets stepSeconds and maxStepSeconds = period / pointsPerCycle
}
export interface LevelPoint { readonly inputPeak: number; readonly outputPeak: number; readonly outputRms: number; readonly gainDb: number }
export async function runLevelSweep(request: LevelSweepRequest): Promise<readonly LevelPoint[]>
```

- For each level, the sweep runs one transient with a sine. It measures over the last
  `measureCycles` whole cycles, after `settleCycles`.
- `gainDb` = 20·log10(outputRms / (inputPeak/√2)).
- The output's DC mean over the window is removed before the RMS is taken.

- [ ] **Step 1: Write the failing tests:**
  - **Linear divider.** 10k over 10k, at 1 kHz, with levels 0.01, 0.1, 1 and 5 V peak:
    every `gainDb` is within 0.01 dB of −6.0206 dB.
  - **Diode limiter.** 1k in series, then two antiparallel 1N914 to ground, at 1 kHz.
    - At 0.01 V peak, the gain is within 0.1 dB of 0 dB.
    - At 5 V peak, `outputPeak` is between 0.4 and 0.8 V.
    - `gainDb` falls monotonically with level across 0.01, 0.1, 0.5, 1, 2 and 5 V.
  - **Settling matters.** For an RC high-pass (10k, 1 µF) at 20 Hz, `settleCycles` 0
    against 20 gives outputs that differ by more than 0.5%. This shows the settle parameter
    is honoured.
  - **No defaults.** Non-positive `settleCycles`, `measureCycles` or `pointsPerCycle`, or
    an empty `levelsVoltsPeak`, throws a message naming the field.
- [ ] **Step 2: Run the tests and expect FAIL.**
- [ ] **Step 3: Implement** on top of `toSpiceTransientNetlist` and `runTransient`.
- [ ] **Step 4: Run the checks, commit** ("sim: level sweep"), and push.

### Task 3: SFD108 model

**Files:**
- Create: `lib/sim/models/SFD108.spice`; register it in `lib/sim/models/index.ts`
- Modify: `circuits/cat22/type-models.ts` (map SFD108); `docs/cat22/devices.md`
  ("Types with no model" becomes a mapping row)
- Test: extend `tests/sim/models.test.ts`

- [ ] **Step 1: Identify the SFD108.**
  - Search for a datasheet or a cross-reference: its maker, its class (signal or switching
    silicon, germanium or Schottky), and its forward voltage at a stated current.
  - Read how the card uses it: Dn07 sits in the rectifier and integrator (D107/D207/D307/D407,
    `circuits/cat22/sheet/compressors.ts`). Record the role in `devices.md`.
  - If no datasheet is found, base the model on a named documented diode of the same class,
    say why, and class it Estimated. Its provenance then restricts what may be concluded:
    nothing about the detector's absolute threshold rests on it.
- [ ] **Step 2: Write the failing test.** `deviceModel("SFD108")` resolves with a non-empty
  provenance. An operating point of SFD108 in series with 10k from 5 V gives a forward drop
  within the identified source's stated VF range at that current. If the source gives no
  range, the test asserts the drop is between 0.2 and 0.9 V and the provenance says so.
  Also, the type table maps "SFD108".
- [ ] **Step 3: Run it and expect FAIL. Implement, run the checks, commit, and push.**

### Task 4: Per-designator model override and the compressor-FET entry (U32)

**Files:**
- Modify: `circuits/cat22/build.ts`; create `circuits/cat22/model-overrides.ts`
- Create: `lib/sim/models/SPF321_SHUNT.spice`; register it
- Modify: `docs/cat22/devices.md`, and `docs/cat22/unresolved-card-model.md` (U32, closed by this task)
- Test: `tests/circuits/cat22-model-overrides.test.ts`

**Interfaces:**

```ts
export interface ModelOverride { readonly model: string; readonly evidence: EvidenceClass; readonly basis: string }
export const CAT22_MODEL_OVERRIDES: Readonly<Record<string /* designator */, ModelOverride>>
```

- `buildBlock` (or the helper it uses) applies an override by designator before
  `TYPE_MODELS`. The override's model goes through the same polarity check, and an unknown
  override model throws.
- `CAT22_MODEL_OVERRIDES` maps Q101, Q102, Q103, Q201, ..., Q403 (the twelve compressor
  FETs Qn01-Qn03) to `SPF321_SHUNT`. The Task 4 reader confirms the exact designators from
  `compressors.ts`.
- **`SPF321_SHUNT`:**
  - It starts from the same 2N5457 basis as SPF321.
  - Its provenance states:
    - it is the compressor gain-element FET, factory-selected (p. 56 [ed-360-manual]);
    - its parameters are Estimated stand-ins that the fitting plan replaces with fitted
      values, together with the AOT values;
    - the level-1 JFET equations cover the triode region used as a variable resistor;
    - no fidelity claim rests on it before fitting.

- [ ] **Step 1: Write the failing tests:**
  - With the overrides, every Qn01-Qn03 component uses `SPF321_SHUNT`, and Q180 and Q708
    still use `SPF321`.
  - An override naming an unregistered model throws.
  - An override whose model polarity differs from the part's throws.
  - Each override carries a non-empty basis and an evidence class.
- [ ] **Step 2: Run them and expect FAIL. Implement, run the checks, close U32 in the doc
  with a pointer, commit, and push.**

### Task 5: DC paths for the five floating nodes (U33)

**Files:**
- Create: `circuits/cat22/model-additions.ts`
- Modify: `circuits/cat22/index.ts` (apply the additions in `cat22Card`)
- Modify: `docs/cat22/unresolved-card-model.md` (U33), `docs/cat22/devices.md` or a new
  `docs/cat22/model-additions.md` (indexed)
- Test: `tests/circuits/cat22-model-additions.test.ts`

**Interfaces:**

```ts
export interface ModelAddition {
  readonly role: string                      // e.g. "model_leakage_summation_clipper_coupling_mid"
  readonly kind: "resistor"
  readonly value: string
  readonly pins: Readonly<Record<string, string>>
  readonly evidence: EvidenceClass           // Estimated
  readonly basis: string                     // the leakage figure and its source
}
export const CAT22_MODEL_ADDITIONS: readonly ModelAddition[]
```

- There is one addition per floating node, from the node to ground: the C531/C532
  junction, and each Cn00/Cn01 junction.
- **Value:** the electrolytic leakage resistance implied by a cited leakage specification
  for that capacitor class (for example I ≤ 0.01·C·V or a stated µA floor, at the rated
  voltage). Record the arithmetic.
- Ids are prefixed `model_` so they can never be mistaken for sheet parts.

- [ ] **Step 1: Write the failing tests:**
  - `cat22Card` includes every addition, so the stock component count is 476 plus the
    number of additions.
  - Every addition's net is a net of the card.
  - No addition's role collides with a sheet role.
  - The band-split residual and the Output 2 AC record (previous plan) are within 0.01 dB
    of their values without the additions, at 20 Hz, 1 kHz and 20 kHz.
- [ ] **Step 2: Run them and expect FAIL. Implement, run the checks, close U33 with a
  pointer, commit, and push.**

### Task 6: Encoder composition of `cat22Card`, and the first whole-path runs

**Files:**
- Modify: `circuits/cat22/index.ts`
- Modify: `docs/cat22/unresolved-card-model.md` (U31: implementation pointer),
  `docs/cat22/transcription-simulated.md` (records)
- Test: `tests/circuits/cat22-encoder.test.ts`

**Interfaces:**

```ts
export type Cat22Composition = "stock" | "encoder"
export type Cat22Mode = "record"
export interface Cat22CardOptions {
  readonly supplied: SuppliedValues
  readonly bandsOff: readonly BandNumber[]
  readonly composition: Cat22Composition   // required; no default
  readonly mode: Cat22Mode | "none"        // "record" adds the S1 link from pin_8 to pin_7
}
export const CAT22_ENCODER_RAILS: Readonly<Record<string /* rail net */, { readonly volts: number; readonly source: string }>>
```

- **`"stock"`** is today's card: every carried block, unchanged, with `mode` `"none"`.
  Existing calls are updated to pass it explicitly.
- **`"encoder"`** omits LINE_AMPLIFIER, POWER_SUPPLY and METER_AMPLIFIER.
  - Every rail net those blocks drove becomes a port.
  - `CAT22_ENCODER_RAILS` lists each rail's nominal voltage and its source: the sheet's
    rail labels ("18v", "10v", "9.1v", "3.8v", "3.2v"), Documented, cross-referenced to
    the 360 manual's DC table (p. 60) where it lists them.
- **The record-mode link** joins pin_8 and pin_7 the way the external S1 does (record
  routing, `sheet/exclusions.ts` mode switches; pp. 39-40 [ed-360-manual]). The test
  comment states how the join is modelled.
- The encoder input is pin_10 and the output pin_4.

- [ ] **Step 1: Write the failing tests:**
  - **Part set.** The encoder composition's component set equals the stock set minus
    exactly the components of the three omitted blocks.
  - **Rails.** Every rail net in the encoder composition is a port with an entry in
    `CAT22_ENCODER_RAILS`.
  - **Composition rules.** `"stock"` with `mode` `"record"` throws, because the stock card
    keeps its external switch open. An unknown composition throws.
  - **Operating point** of the encoder composition, with the test-only AOT fixture
    (structural placeholder, as in the previous plan) and the working values
    (`CAT22_WORKING_VALUES`):
    - it converges;
    - every BJT in the input stages, filter driver, band filters, summation and Output 2
      meets the previous plan's bounds (|Vbe| 0.45-0.80 V, |Vce| > 0.3 V).
    - Compressor transistors are reported, not asserted, because their bias rests on
      placeholder AOT values.
  - **Small-signal encoder response,** pin_10 → pin_4, 20 Hz-20 kHz, `bandsOff` [] and
    [1, 2]: logged to `transcription-simulated.md` and not asserted. The assertion is
    finiteness only.
  - **Transient smoke run.** A 1 kHz sine at 0.1 V peak, 20 ms, through the encoder
    composition with the placeholder AOT values. It completes, and pin_4 is finite at
    every sample. Its peak is logged, not asserted.
- [ ] **Step 2: Run the tests and expect FAIL.**
- [ ] **Step 3: Implement.**
  - If the operating point does not converge, do not add parts or change values to force
    it. Report the failing nodes with the solver's message.
  - Update U31 with an implementation pointer. U31 stays open for the five unmodelled
    off-path types, which this composition deliberately leaves out.
- [ ] **Step 4: Run the checks, commit, run the leak check, and push.**

---

## What this plan leaves to the fitting plan

- **The 20 AOT values,** fitted to the Cat. 35 levels (360 manual pp. 57-61, 68; the
  50 mV against 40 mV Law 2 discrepancy, U4).
- **`SPF321_SHUNT`'s parameters,** fitted with them.
- **Every static-gain and attack/release claim,** the reference-curve fixtures (design §4,
  with each fixture's provenance and validation class), and the held-out check against G4.
- **The full-path phase criterion** (design §4), which the operator approves.
