# CAT22 Reference Curves Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Generate the operator-approved reference curves C1-C6 from the refitted CAT22 card, write each as a provenance-carrying fixture file, run the three sensitivity studies the operator folded in, and vendor the fixtures into acfx.

**Architecture:**
- A fixture module (`circuits/cat22/reference/`) defines the file format, its validator and the provenance every fixture carries.
- Generation tools (`tools/cat22-reference/`) run small-signal AC directly. They run large-signal transients through a resumable JSONL log per job, launched detached by one batch script. A log refuses to resume at a different code state.
- Writers turn the finished logs into fixtures, committed in audio-circuits and then copied into acfx in one explicit commit.

**Tech Stack:** TypeScript on Bun, ngspice WASM through `lib/sim` (eecircuit-engine 1.5.8), `bun test`.

**Spec:**
- `docs/cat22/reference-curve-proposal.md`, approved by the operator: items 1-4 and §5.
- The acfx design record, §4 "What each fixture records" and §11. It is at https://github.com/audiocontrol-org/acfx/blob/feature/dolby-a-encoder/docs/superpowers/specs/2026-12-08-a-type-encoder-acfx-design.md, and locally under `/Users/orion/work/acfx-work/dolby-a-encoder/docs/superpowers/specs/`.
- Readiness: `docs/cat22/refit.md`, "Readiness for fixture generation". All three conditions hold (ruling 7 discharged).

## Operator decisions for this plan

1. **The curve set, tolerances and settings are the approved proposal's.** C1-C6, the variants, the level reference (pin 10 V RMS and dBV; no dB re Dolby Level while U37 is open), the common settings, and the §9.7 and phase figures are used as approved. None is revised here.
2. **Scope includes the three runs §5 left to the operator** (operator, this plan: "do the least dumb thing", on the recommendation to fold all three in):
   - (a) the timing sensitivity run;
   - (b) the phase sensitivity run;
   - (c) O1's refined G4 sweep.

   None blocks C1-C6.
3. **Builder's calls (§11), made here, for the operator to override:**
   - **Format.** JSON, one file per curve id.
   - **Location.** `circuits/cat22/reference/fixtures/` in audio-circuits, vendored to `tests/fixtures/a-type-encoder/reference/` in acfx.
   - **Perturbations.** The sensitivity perturbation set is defined in Task 2.
   - **Settling-rule application below 50 Hz** (Task 3).

## Global Constraints

- **Card.** The refitted card: `cat22Card({ supplied: CAT22_SUPPLIED, composition: "encoder", mode: "record", bandsOff })`, with the FET from `lib/sim/models/SPF321_SHUNT.spice` (VTO -3 V, BETA 1.67E-4, IDSS 1.5 mA).
  - Rails are ideal, at `CAT22_ENCODER_RAILS`.
  - Pin 10 is driven by an ideal source (series 0 ohm, offset 0 V).
  - Pin 4 is read at 1e12 ohm, unless a curve names other nodes.
- **Variants** (proposal item 1):
  - stock: `bandsOff []`;
  - studio trick: `[1, 2]`, label "Studio trick (estimated)";
  - direct path: `[1, 2, 3, 4]`, labelled a non-reference combination;
  - single band n: the other three off, labelled a non-reference combination for internal correctness.
- **Frequencies.** 20 x 10^(k/10) Hz, k = 0..30 (31 points). C3 uses 40, 80, 200, 1000, 3000, 5000, 9000 and 15000 Hz.
- **Levels.**
  - C3: -60 to +9 dBV in 1 dB steps, then +9.5 dBV (71 levels).
  - C4: -50, -40, -30, -20, -10 dBV.
  - Level in V RMS = 10^(dBV/20).
- **Settling** (approved). Each window is 20 cycles. The two windows, one ending at the stop time and one 20 cycles earlier, must agree on AC RMS within 0.2% (`SETTLED_RELATIVE`). The stop time doubles from 0.5 s up to 4 s. A level that does not settle is recorded with `settled: false` and its relative change, never dropped. 64 points per cycle.
- **Tolerances carried in fixtures** (approved, unchanged):

  | Curve | Tolerance | Where it applies |
  | --- | --- | --- |
  | C3 | ±0.5 dB | every level and frequency |
  | C1, C4 | ±0.5 dB | 20 Hz-20 kHz |
  | C5 | ±0.5 dB | all of C5 |
  | C2 | ±3 deg (stock) | 20 Hz-20 kHz |
  | C2 | ±2 deg (studio trick) | 252 Hz-20 kHz; none at or below 200 Hz |
  | C1 pin 4 own phase | no tolerance | |
  | C6 | 10%, **provisional** | |

  - Single-band and direct-path variants carry `internalCorrectnessOnly: true`.
  - Fidelity tolerances apply to stock and studio trick only. The direct path is the C1/C3 denominator, and the direct-path rows of C1/C3 carry ±0.5 dB as stated in the proposal row "Direct-path unity response".
- **Validation class.** Every curve is Reconstruction agreement. The material inputs are recorded as Estimated:
  - the fitted AOT values and FET;
  - SFD108;
  - the U33 additions;
  - R502 and ?M9-1.
- **Provenance in every fixture (§4).** Each fixture records:
  - the audio-circuits commit (clean tree);
  - the schematic source and revision, AOC441/3 Issue 4 (`src-loc-cat22-schematic`);
  - the simulation method: analysis, solver (`eecircuit-engine 1.5.8`), stimulus, settling rule;
  - every material model input with provenance and evidence class;
  - the validation class;
  - the card state;
  - the level reference and U37.
- **Card state, stated in every fixture.** All four bands are inside the Cat. 35 ranges. Law 1 is near the 65 mV edge for bands 1, 3 and 4, and outside p. 68's 55-63 mV.
- **Sources stay private.** No G4 digitized point, scan or copyrighted document enters audio-circuits or acfx. G4 metrics (derived figures) may appear. Run `bash tools/cat22-leak-check.sh` before every audio-circuits push.
- **Process.**
  - An agent never authors the acceptance criteria for its own artifact. The timing tolerance from (a) is proposed, not applied.
  - Never propose or ask about a merge.
  - No AI attribution in commits or PRs.
  - No git hooks.
  - Commit and push each coherent unit.
  - Long runs go through `nohup`, and are resumable.
- **Code.**
  - No fallbacks or defaults: a missing input throws, naming it.
  - No `any`, no `as Type`, no `@ts-ignore`.
  - Files at 500 lines or fewer.
  - Relative `.ts` imports (repository convention).
- **Docs.** No temporal project-management terms, no baseless statistics, never "production-ready". Simulated figures are labelled Simulated.

## Review Focus

1. **A log resumed after the code changed.** A reasonable person expects a log written at one code state never to gain records from another. A log's first line is a manifest of hashed inputs, and resuming under a different manifest throws (Task 3).
2. **Low frequencies under the 0.5 s start.** At 20-40 Hz, 0.5 s holds fewer than two 20-cycle windows. The expected behaviour is that the stop sequence 0.5, 1, 2, 4 s skips any stop shorter than 40 cycles, never measures a truncated window, and records `settled: false` if 4 s is not enough (Task 3).
3. **An unsettled or missing point reaching a fixture silently.** The writer must carry `settled: false` points with their relative change, and refuse a log that lacks any planned point (Tasks 4-6).
4. **A fixture that claims a commit it was not made from.** Writers refuse a dirty tree under `circuits/`, `lib/` or `tools/cat22-reference/`, and refuse logs whose manifest differs from the current `measurementManifest()` (Tasks 1, 3, 5).
5. **Phase unwrapping in the studio trick**, where the relative phase climbs through 180 degrees. The C2 writer must reproduce the phase record's unwrapped values (Task 4).

---

### Task 1: Fixture format, validator and provenance

**Files:**
- Create: `circuits/cat22/reference/format.ts`, `circuits/cat22/reference/provenance.ts`
- Test: `tests/circuits/cat22-reference-format.test.ts`

**Interfaces:**
- Produces:
  - `type CurveId = "C1" | "C2" | "C3" | "C4" | "C5" | "C6"`.
  - `type VariantId = "stock" | "studio-trick" | "direct-path" | "band-1" | "band-2" | "band-3" | "band-4"`.
  - `interface FixtureSeries { readonly variant: VariantId; readonly label: string; readonly internalCorrectnessOnly: boolean; readonly columns: readonly string[]; readonly rows: readonly (readonly (number | boolean | null)[])[] }`.
  - `interface Tolerance { readonly quantity: string; readonly plusMinus: number | null; readonly unit: "dB" | "deg" | "percent"; readonly appliesTo: string; readonly status: "approved" | "provisional"; readonly note: string }`.
  - `interface Provenance { readonly audioCircuitsCommit: string; readonly schematic: { readonly sourceId: string; readonly title: string; readonly revision: string }; readonly method: { readonly analysis: "small-signal AC" | "transient, settled" | "transient, level step" | "derived"; readonly solver: string; readonly stimulus: string; readonly settling: string | null }; readonly modelInputs: readonly { readonly name: string; readonly evidenceClass: "Documented" | "Derived" | "Estimated"; readonly provenance: string }[]; readonly validationClass: "Reconstruction agreement"; readonly cardState: string; readonly levelReference: string }`.
  - `interface Fixture { readonly format: "cat22-reference-curve"; readonly curve: CurveId; readonly quantity: string; readonly provenance: Provenance; readonly tolerances: readonly Tolerance[]; readonly series: readonly FixtureSeries[]; readonly notes: readonly string[] }`.
  - `validateFixture(value: unknown): Fixture`. It throws, naming the path to the defect.
  - `fixtureProvenance(analysis: Provenance["method"]["analysis"], stimulus: string, settling: string | null): Provenance`. It reads HEAD and throws on a dirty tree.
  - `writeFixture(path: string, fixture: Fixture): void`. It validates, then writes pretty JSON with a trailing newline.

- [ ] **Step 1: Write the failing tests** in `cat22-reference-format.test.ts`:
  - **`validateFixture` accepts a minimal valid fixture**: one series, two rows, one approved tolerance. It returns it deep-equal.
  - **`validateFixture` rejects**, each with the named path in the message:
    - a wrong `format`;
    - an unknown `curve`;
    - a row whose length differs from `columns.length` (`series[0].rows[1]`);
    - a NaN or Infinity cell;
    - a missing `provenance.audioCircuitsCommit`;
    - a `validationClass` other than "Reconstruction agreement";
    - an empty `series`;
    - a duplicate variant within one fixture.
  - **The model inputs list.** `fixtureProvenance(...).modelInputs` names exactly:
    - "fitted AOT values";
    - "SPF321_SHUNT (fitted FET)";
    - "SFD108";
    - "U33 leakage additions";
    - "R502";
    - "?M9-1".

    Each has `evidenceClass` "Estimated".
  - **The provenance text.** `schematic` is `{ sourceId: "src-loc-cat22-schematic", title: "Dolby CAT22 schematic", revision: "AOC441/3 Issue 4" }`. `cardState` contains "65 mV" and "55-63 mV". `levelReference` contains "pin 10" and "U37".
  - **A dirty tree is refused.** With a temp file written under `circuits/cat22/reference/`, `fixtureProvenance` throws "dirty tree". A temp file under `circuits/cat22/reference/fixtures/` does not make it throw. Clean up in `finally`.
- [ ] **Step 2:** Run `bun test tests/circuits/cat22-reference-format.test.ts`. Expect FAIL (module not found).
- [ ] **Step 3: Implement** `format.ts` (types, `validateFixture`, `writeFixture`) and `provenance.ts` (`fixtureProvenance`).
  - The dirty check runs `git status --porcelain -- circuits lib tools/cat22-reference ':!circuits/cat22/reference/fixtures'`. The fixtures directory is excluded so that writing one fixture does not block the next.
  - The commit is `git rev-parse HEAD`.
  - The solver string is `"ngspice (eecircuit-engine 1.5.8)"`.
  - Each model input's provenance text cites its record:
    - `fitted-values.ts` / `refit.md`;
    - `SPF321_SHUNT.spice` / `cat22-provenance.ts`;
    - `devices.md`;
    - `model-additions.ts` (U33);
    - `unresolved.md` U6 for R502;
    - the ?M9-1 working-value record.
- [ ] **Step 4:** Run the test. Expect PASS. Run `bun run typecheck`.
- [ ] **Step 5:** Commit "cat22: reference-curve fixture format and provenance", run the leak check, push.

### Task 2: The reference network, perturbations and the stepped-sine stimulus

**Files:**
- Create: `circuits/cat22/reference/network.ts`
- Modify:
  - `circuits/cat22/index.ts`: export `cat22CardWith(options, additions)`; `cat22Card` calls it with `CAT22_MODEL_ADDITIONS`, with no change to its output.
  - `lib/sim/transient-stimulus.ts` and `lib/sim/netlist.ts`: a `steppedSine` stimulus.
- Move: `tests/circuits/cat22-ac.ts` → `circuits/cat22/reference/ac.ts`. Update every importer. `NO_CONTROLS` becomes a local constant: `{ potPositions: {}, switchPositions: {} }`.
- Test: `tests/circuits/cat22-reference-network.test.ts`, `tests/sim/stepped-sine.test.ts`

**Interfaces:**
- Produces:
  - `VARIANTS: Readonly<Record<VariantId, { readonly bandsOff: readonly BandNumber[]; readonly label: string; readonly internalCorrectnessOnly: boolean }>>`.
  - `type Perturbation = { readonly id: string; readonly fet: FetCandidate; readonly additionsScale: number }`.
  - `NOMINAL: Perturbation`: `{ id: "nominal", fet: modelFileFet(), additionsScale: 1 }`.
  - `PERTURBATIONS: readonly Perturbation[]`: nominal plus six. All except the leakage entries keep `additionsScale` 1.
    - `leakage-x0.1` and `leakage-x10`: the nominal FET at scale 0.1 and 10;
    - `vto-2` and `vto-4`: VTO -2 / -4 V at IDSS 1.5 mA, BETA = 0.0015 / VTO²;
    - `idss-1` and `idss-2`: VTO -3 V at IDSS 1 / 2 mA, the refinement grid's neighbours (`REFINE_IDSS_MA`).
  - `referenceNetwork(variant: VariantId, perturbation: Perturbation): ResolvedNetwork`.
  - `withPerturbation(netlist: string, perturbation: Perturbation): string`. It applies `withFetCandidate`; the additions are already in the network.
  - `acSamples(variant, perturbation, nets: readonly string[]): Promise<readonly Sample[]>`, over the 31-point sweep.
  - `TransientStimulus` gains `{ kind: "steppedSine"; amplitudeBefore: number; amplitudeAfter: number; frequencyHz: number; atSeconds: number }`. It is emitted as an ngspice behavioural source, `V = (time < at ? a0 : a1) * sin(2*pi*f*time)`, so the phase is continuous across the step and the deck stays one line.

- [ ] **Step 1: Write the failing tests:**
  - **Network tests:**
    - `cat22CardWith(options, CAT22_MODEL_ADDITIONS)` deep-equals `cat22Card(options)` for the stock card.
    - `referenceNetwork("band-3", NOMINAL)` has `bandsOff [1, 2, 4]`. Assert through the returned network's absence of band 1's compressor parts.
    - `PERTURBATIONS` ids are exactly the seven above. `vto-4`'s BETA is 0.0015 / 16.
    - `withPerturbation` on a deck with one SPF321_SHUNT model line replaces VTO and BETA. It throws when there is no such line.
    - `acSamples("stock", NOMINAL, [pin 4 net])` at 1 kHz reproduces the phase record's stock pin 4 magnitude at the refit within 0.01 dB. Take the figure from `refit.md`'s refit phase table at 1000 Hz.
  - **Stepped-sine tests:**
    - `stimulusClause` for a stepped sine contains `time <` and both amplitudes.
    - `assertTransientSettings`-style validation throws on a non-positive frequency or amplitude, naming the field.
    - A transient of a 1 kohm / 1 kohm divider driven by `steppedSine(1, 0.1, 1000 Hz, at 0.01 s)`, run to 0.02 s, gives an AC RMS of 0.3536 V ± 0.1% over 0-0.01 s and 0.03536 V ± 0.1% over 0.01-0.02 s.
- [ ] **Step 2:** Run `bun test tests/circuits/cat22-reference-network.test.ts tests/sim/stepped-sine.test.ts`. Expect FAIL.
- [ ] **Step 3: Implement.**
  - `withPerturbation` composes the existing `withFetCandidate` (`circuits/cat22/fit/fet-candidate.ts`).
  - The leakage scale goes through `scaledAdditions` (`model-additions.ts`) into `cat22CardWith`.
- [ ] **Step 4:** Run the two tests, then the full `bun test tests/circuits/ tests/sim/` via `nohup` to a log. Every existing test must still pass, including the phase record and the gates. Run the typecheck.
- [ ] **Step 5:** Commit, leak check, push.

### Task 3: The settled-level measurement and the resumable job log

**Files:**
- Create:
  - `tools/cat22-reference/settled.ts`
  - `tools/cat22-reference/job-log.ts`
  - `tools/cat22-reference/jobs.ts`
  - `tools/cat22-reference/run-job.ts` (CLI)
  - `tools/cat22-reference/run-all.sh`
- Test: `tests/circuits/cat22-reference-jobs.test.ts`

**Interfaces:**
- Consumes: Task 2's `referenceNetwork` and `withPerturbation`; `measureWindow` and `runTransient` (`lib/sim`); `SETTLED_RELATIVE`.
- Produces:
  - `stopSequence(frequencyHz: number): readonly number[]`. This is [0.5, 1, 2, 4] s, filtered to stops holding at least 40 cycles. It throws if the result is empty.
  - `interface SettledPoint { readonly inputRms: number; readonly outputRms: number; readonly outputMean: number; readonly settled: boolean; readonly relativeChange: number; readonly stopSeconds: number; readonly wallSeconds: number }`.
  - `settledLevel(variant, perturbation, frequencyHz, rmsVolts): Promise<SettledPoint>`.
    - Per stop, it runs one transient and measures both 20-cycle windows from the one trace.
    - It returns the first settled stop, or, after 4 s, `settled: false` with the last change.
  - `type JobKind = "c3" | "c4" | "c6" | "g4-refined"`.
  - `interface Job { readonly kind: JobKind; readonly variant: VariantId; readonly perturbation: string; readonly frequencyHz: number }`.
  - `planJobs(): readonly Job[]`:
    - C3: 3 variants (stock, studio trick, direct path) × 8 frequencies;
    - C4: 3 variants × 31 frequencies;
    - C6: 2 variants × 2 frequencies × 7 perturbations;
    - g4-refined: 2 configs (stock, direct path) × 1 frequency.
  - `jobLevels(job: Job): readonly number[]`, in dBV.
  - `logPath(job: Job): string`, under `build/cat22-reference/`.
  - `MEASUREMENT_FILES: readonly string[]`: every file the measurement depends on. That is every file under `circuits/cat22/` except `circuits/cat22/reference/fixtures/`, every file under `lib/sim/` and `lib/model/`, and `tools/cat22-reference/{settled,job-log,jobs,run-job,timing}.ts`. The writers (`ac-curves.ts`, `write-*.ts`) are deliberately outside it, so Tasks 4, 5 and 7 can change them without invalidating a running log.
  - `measurementManifest(): Readonly<Record<string, string>>`: sha256 per `MEASUREMENT_FILES` entry.
  - `runJob(job: Job): Promise<void>`. It is resumable. The first line is `{ manifest: measurementManifest(), job }`. Existing records are skipped. A different manifest throws "manifest mismatch", naming the first differing file. A `.done` marker is written at the end.
  - `readJobLog(path: string): { manifest, records }`. It reads strictly: a malformed line throws, naming the line.
- Job levels:
  - C3: the 71 levels;
  - C4: the 5 levels;
  - g4-refined: -50 to -40 dBV in 0.5 dB steps (21 levels), at 1 kHz;
  - C6: Task 6 defines its records; `jobLevels` throws for C6.

- [ ] **Step 1: Write the failing tests:**
  - `stopSequence(1000)` is [0.5, 1, 2, 4]. `stopSequence(40)` is [1, 2, 4]. `stopSequence(20)` is [2, 4]. `stopSequence(5)` throws.
  - **Plan counts.** `planJobs()` holds 24 C3, 93 C4, 28 C6 and 2 g4-refined jobs, with no duplicates.
  - **Levels.** C3's `jobLevels` has 71 entries, from -60 to +9.5, with the last step 0.5. g4-refined's has 21 entries.
  - **Manifest.** A log whose manifest names a different hash for one file throws "manifest mismatch" and the file name. Use a temp log and a hand-written manifest.
  - **Resume.** `runJob` on a C3 job with every level but one already logged runs exactly one `settledLevel`. Inject the measure function; this is the one place a test substitute is used, and it lives in test code.
  - **Agreement with G4.** `settledLevel("stock", NOMINAL, 1000, 10^(-45/20))`'s `outputRms` agrees within 0.05 dB with the committed refit G4 record (`g4-sim-boost-refit.json`), config "on", level index 6 (-45 dBV exactly). Timeout 120 s.
- [ ] **Step 2:** Run the test. Expect FAIL.
- [ ] **Step 3: Implement.**
  - `run-job.ts` takes `--kind --variant --perturbation --hz`.
  - `run-all.sh` follows `tools/cat22-fit/evidence-run.sh`:
    - it writes a jobs file of every unfinished job;
    - it runs them with `xargs -P 8`;
    - it launches as `nohup bash tools/cat22-reference/run-all.sh > build/cat22-reference/run.log 2>&1 &`;
    - it prints `finished:` / `FAILED:` lines.
- [ ] **Step 4:** Run the test and the typecheck. Expect PASS.
- [ ] **Step 5:** Commit, leak check, push. The run is launched at the end of Task 6, once `timing.ts` exists, because the manifest covers it.

### Task 4: C1, C2 and C5 (small-signal AC and derived)

**Files:**
- Create:
  - `tools/cat22-reference/ac-curves.ts`
  - `tools/cat22-reference/write-ac.ts` (CLI)
  - `circuits/cat22/reference/fixtures/C1.json`, `C2.json`, `C5.json`
- Test: `tests/circuits/cat22-reference-ac.test.ts`

**Interfaces:**
- Consumes: Task 2's `acSamples` and `VARIANTS`; Task 1's `writeFixture` and `fixtureProvenance`.
- Produces:
  - `c1Series(variant): Promise<FixtureSeries>`. Columns: `hz`, `magnitudeDb`, `phaseDeg`. Phase is unwrapped by the phase record's rule.
  - `c2Series(variant: "stock" | "studio-trick", perturbation: Perturbation): Promise<FixtureSeries>`. Columns: `hz`, `relDeg`, `argNOverDDeg`, `nOverTDb`, `deltaDeg`.
  - `c5Series(variant): Promise<FixtureSeries>`. Columns: `hz`, `boostDb`. Boost is C1(variant) minus C1(direct path) in dB.
  - `unwrapDeg` moves here from the phase-record test. The test imports it.

- [ ] **Step 1: Write the failing tests:**
  - **Row counts.** `c1Series` has 31 rows per variant, for all seven variants.
  - **C2 against the phase record.** `c2Series("stock", NOMINAL)` and `c2Series("studio-trick", NOMINAL)` reproduce `refit.md`'s refit phase tables within 0.01 deg (rel, arg(N / D)) and 0.01 dB. That covers the studio trick's unwrapped values through 180 degrees (Review Focus 5).
  - **C5 against the G4 B0.** `c5Series("stock")` at 1 kHz equals 20 log10 of pin 4 stock over direct path. It is within 0.05 dB of the refit's G4 B0 (9.707 dB, `held-out-g4.md`).
  - **A written fixture validates.** `C1.json` passes `validateFixture`, and its tolerances are exactly the approved rows for C1.
- [ ] **Step 2:** Run the test. Expect FAIL.
- [ ] **Step 3: Implement.**
  - **The C5 check against C3.** `write-ac.ts --c5-check <C3 logs dir>` adds a note to C5. The note gives the largest difference between C5 and C3's boost over C3's lowest 10 dB (-60 to -50 dBV) at the 8 C3 frequencies. C5 is interpolated in log frequency. This needs Task 5's C3 logs. Before they exist, `write-ac.ts` writes C5 with the note "C3 check pending"; Task 7 rewrites it with the check.
  - **The phase-record test** keeps its logs and imports `unwrapDeg` from `ac-curves.ts`.
- [ ] **Step 4:** Run the test, the phase-record test and the typecheck. Then run `bun tools/cat22-reference/write-ac.ts`.
- [ ] **Step 5:** Commit the fixtures and code, leak check, push.

### Task 5: C3 and C4 writers (static gain and level-dependent response)

**Files:**
- Create: `tools/cat22-reference/write-transient.ts` (CLI), `circuits/cat22/reference/fixtures/C3.json`, `C4.json`
- Test: `tests/circuits/cat22-reference-transient.test.ts`

**Interfaces:**
- Consumes: Task 3's logs (`readJobLog(path): { manifest, records }`, exported from `job-log.ts`); Task 1.
- Produces:
  - **C3**, one series per (variant, frequency), label `"<variant label>, <hz> Hz"`. Columns: `inputDbv`, `inputRms`, `outputRms`, `gainDb`, `boostDb`, `settled`, `relativeChange`. `boostDb` is null for the direct path.
  - **C4**, one series per (variant, level). Columns: `hz`, `gainDb`, `settled`, `relativeChange`.
  - Settling text in provenance: the approved rule, plus Task 3's stop-sequence statement for low frequencies.

- [ ] **Step 1: Write the failing tests**, using small hand-built logs in a temp directory:
  - **A missing level.** A log missing one planned level is refused, naming the job and the level.
  - **An unsettled point** is written with `settled: false` and its relative change (Review Focus 3).
  - **Boost.** `boostDb` equals 20 log10 of stock over direct-path output at the same level.
  - **Mismatched manifests.** A log whose manifest differs from `measurementManifest()` at write time is refused, naming the file. So every log of a fixture comes from the code state the fixture's commit records (Review Focus 4).
- [ ] **Step 2:** Run the test. Expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run the test and the typecheck. Commit the code, leak check, push. The fixtures are written in Task 7, once the run has finished.

### Task 6: C6 detector timing

**Files:**
- Create: `tools/cat22-reference/timing.ts`
- Modify: `tools/cat22-reference/jobs.ts`: the C6 records
- Test: `tests/circuits/cat22-reference-timing.test.ts`

**Interfaces:**
- **Produces:**
  - `C6_SEQUENCES`. Four sequences, each from -50 dBV: up 10 dB, up 20 dB, down 10 dB, down 20 dB, and back to -50 dBV. Each sequence gives two steps: the step away and the step back.
  - `envelope(trace, frequencyHz): { t: number[]; rms: number[] }`. It is the per-cycle AC RMS at pin 4, one value per whole cycle.
  - `stepTimes(envelope, atSeconds): { t10: number; t90: number; settled: boolean }`. These are the times after the step at which the envelope has covered 10% and 90% of its change. The final value is the mean of the last 20 cycles. `settled` follows the 0.2% rule on the last two 20-cycle windows. The times are interpolated linearly between cycle values.
  - A C6 record per (sequence, step): `{ sequence, step: "away" | "back", fromDbv, toDbv, t10, t90, preSettled, settled, finalRms }`.
- **Run shape: one transient per step.**
  - Each step (away or back) is its own run: a `steppedSine` from the step's starting level to its end level, with `atSeconds` = 2 s and a stop time of 6 s.
  - The pre-step level is checked for settling with the approved rule, on the two 20-cycle windows ending at 2 s. If it fails, the record carries `preSettled: false` and is kept.
  - The post-step `settled` flag uses the two 20-cycle windows ending at 6 s.
  - So a sequence's "back" step starts from a settled away level, not from the away run's last state. This is stated in the fixture's method text.

- [ ] **Step 1: Write the failing tests:**
  - **`stepTimes` on a synthetic exponential envelope** with tau 10 ms gives t10 = tau·ln(1/0.9) and t90 = tau·ln(10), each within one cycle at 1 kHz.
  - **A step with no change** (equal levels) throws "no change to time".
  - **`planJobs`** holds 28 C6 jobs, and each C6 log plans 8 records.
- [ ] **Step 2:** Run the test. Expect FAIL.
- [ ] **Step 3: Implement.** Write the fixture in Task 7: one series per (variant, frequency), with nominal perturbation only.
- [ ] **Step 4:** Run the test and the typecheck. Commit, leak check, push.
- [ ] **Step 5: Launch the full run**, detached: `nohup bash tools/cat22-reference/run-all.sh > build/cat22-reference/run.log 2>&1 &`.
  - Create `docs/cat22/reference-curves.md` with a "Run" section recording the launch commit and the job counts.
  - No file in `MEASUREMENT_FILES` may change while the run is live. If a fix forces one, move the affected logs aside, relaunch, and say so in the doc.

### Task 7: Write the transient fixtures and the sensitivity records

**Files:**
- Create:
  - `circuits/cat22/reference/fixtures/C3.json`, `C4.json`, `C6.json`; rewrite `C5.json` with the C3 check
  - `circuits/cat22/reference/fixtures/README.md`
  - `circuits/cat22/fit/g4-sim-boost-refined.json`
  - `circuits/cat22/reference/sensitivity.json`
- Modify:
  - `docs/cat22/reference-curves.md`
  - `docs/cat22/held-out-g4.md`: a section "Refined sweep (O1)"
  - `docs/cat22/reference-curve-proposal.md`: status lines only
- Test: re-run the Task 4-6 tests. `bun test tests/circuits/cat22-reference-*.test.ts` must pass with the real fixtures present: each fixture validates.

- [ ] **Step 1: Wait for the run.** `build/cat22-reference/run.log` must show every job `finished:` and none `FAILED:`. A failed job is re-run once. A second failure is reported to the operator, and that job's curve is not written.
- [ ] **Step 2: Write C3, C4, C6, and C5 with its C3 check.** Run `bun tools/cat22-reference/write-transient.ts` and `write-ac.ts --c5-check build/cat22-reference`. Every unsettled point is listed in `reference-curves.md`, with its relative change.
- [ ] **Step 3: Timing sensitivity, (a).**
  - `sensitivity.json` records each C6 time at the seven perturbations.
  - Per (variant, frequency, step), it records the spread: the largest minus smallest, relative to nominal.
  - `reference-curves.md` gets a section "Timing sensitivity: a proposal for the operator". It proposes a timing tolerance no tighter than the largest relative spread, rounded up to a whole percent, labelled **proposed, for operator approval**.
  - C6's tolerance stays 10% provisional until the operator approves.
- [ ] **Step 4: Phase sensitivity, (b).**
  - Run `c2Series` at the seven perturbations, for stock and studio trick. It is AC and runs in this step.
  - `sensitivity.json` records the largest change in `relDeg` and `argNOverDDeg` per variant, against nominal. Do the same for `deltaDeg`'s minimum.
  - `reference-curves.md` states, descriptively, whether the spread exceeds ±3 deg (stock) or ±2 deg (studio trick). The approved figures are not changed.
- [ ] **Step 5: Refined G4 sweep, (c).**
  - Write the g4-refined logs as `g4-sim-boost-refined.json`, in the format of `g4-sim-boost-refit.json`.
  - Recompute the G4 metrics with the refined points merged into the refit sweep. Use the existing `g4-metrics-cli.ts`, against the private digitization in `cat22-sources`; render nothing into the public repo.
  - `held-out-g4.md`, "Refined sweep (O1)", records the width at 2.5 dB and at the merged 0.5 dB sampling, and their difference: a sensitivity figure, Simulated. Only metrics are written; no G4 point. The tolerance is not revised.
- [ ] **Step 6: The fixtures README.** It lists each fixture, its tolerances and status, the validation class, the commit, and how to regenerate it (commands). It also gives the counts of unsettled points.
- [ ] **Step 7:** Run the full suite via `nohup`, then the typecheck. Commit, leak check, push.

### Task 8: Vendor the fixtures into acfx

**Files (acfx repository, `/Users/orion/work/acfx-work/dolby-a-encoder`, branch `feature/dolby-a-encoder`):**
- Create: `tests/fixtures/a-type-encoder/reference/` holding the six fixtures and the README, copied byte-for-byte, plus `tests/fixtures/a-type-encoder/reference/VENDORED.md`.

**VENDORED.md records:**
- the audio-circuits commit the files came from;
- the sha256 of each file;
- the statement that refreshing them is an explicit, committed step and the build never fetches them (§4);
- that every curve is Reconstruction agreement;
- the approved tolerances, and C6's provisional status.

- [ ] **Step 1:** Copy the files. Compute the sha256 sums and write `VENDORED.md`.
- [ ] **Step 2:** Verify that each copied file's sha256 equals the audio-circuits file at the recorded commit (`git -C <audio-circuits> show <commit>:<path> | shasum -a 256`).
- [ ] **Step 3:** Commit in acfx: one commit, no AI attribution, following acfx's CLAUDE.md (no hooks, descriptive names). Push.
- [ ] **Step 4:** In audio-circuits, update `reference-curves.md` and `reference-curve-proposal.md` §5 status: vendored at the acfx commit. Commit, leak check, push. Post a summary comment on PR #39 (Write tool, `gh pr comment --body-file`, no attribution).

## What this plan leaves to the operator

- Approval of the timing tolerance proposed in Task 7 Step 3. C6 stays at 10% provisional until then.
- Any response to the phase-sensitivity and refined-G4 records (Task 7 Steps 4-5). They are descriptive and change no approved figure.
- U37 (the level reference) stays open. Fixtures state pin 10 volts.
- acfx's own plan for reading the fixtures (a JSON reader in its test code) and for the validation report.
