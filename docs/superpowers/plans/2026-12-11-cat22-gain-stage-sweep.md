# CAT22 Open-Loop Gain-Stage Sweep Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Simulate each band's FET gain stage inside the refitted CAT22 card with its control line forced open-loop, and write the result as a provenance-carrying fitting-data fixture (`gain-stage.json`) for acfx to fit its gain law to. Also record the operator's approval of the U37 working relation.

**Architecture:**
- A forced deck takes the stock refitted card (C1-C6's card). It holds pin 10 at 0 V, forces band n's control line by holding the integrator capacitor's charge (Cn06 replaced by an ideal DC source between the control line and the compensation node, solved so the line's DC is the requested voltage; decision 1 as amended by P4), and drives band n's compressor input with an ideal sine riding on that node's own DC operating point.
- A fast small-signal AC pass finds each band's control-voltage range.
- The large-signal grid then runs as resumable JSONL jobs (the C3/C4 pattern), one job per band, frequency and control voltage.
- A writer turns the finished logs and range files into two fixtures, in a format extended for fitting data: `gain-stage.json` (the sweep) and `gain-stage-range.json` (the range; decision 7 as amended by P11).

**Tech Stack:** TypeScript on Bun, ngspice WASM through `lib/sim` (eecircuit-engine 1.5.8), `bun test`.

**Spec:**
- The request from acfx: `docs/a-type-encoder/research/gain-stage-sweep-request.md` on acfx branch `feature/dolby-a-encoder` (https://github.com/audiocontrol-org/acfx/blob/feature/dolby-a-encoder/docs/a-type-encoder/research/gain-stage-sweep-request.md).
- The acfx write-up design, §5b: `docs/superpowers/specs/2026-12-11-a-type-encoder-research-writeup-design.md` on the same branch.
- Operator decisions recorded in acfx: `docs/a-type-encoder/research/README.md`, "Operator decisions" (2026-12-11), for U37.

## Operator decisions for this plan

**Approved by the operator, 2026-12-11** ("yes to both": decisions 1-8 as written, and subagent-driven execution). Each was a recommendation from the controller.

1. **Card, nodes and contract.** As the request states: the stock refitted card, read at pin 4 at 1e12 ohm; other bands unforced, with no signal.
   - **Forced node:** band n's control line, tp75/tp48/tp29/tp11, by an ideal DC source.
     - **Amended by controller ruling P4 (Task 3 review).** An ideal source on the line holds its AC at 0. That strips the card's Qn06 → Cn06 bootstrap, through which the FET gates carry part of the drain AC. So the line is forced by replacing Cn06 with an ideal DC source between the control line and the compensation node: the integrator capacitor is held at a fixed charge. That source's value is solved so the line's DC equals the requested control voltage within 1 mV.
     - The integrator feed into the line (Rn40, Dn07, Dn08) is disconnected, which opens the loop.
     - The intent is unchanged: the loop is open, the DC is forced, and every other bias and load is the card's own, including the gates' AC feed.
   - **Stimulus node:** tp78/tp51/tp32/tp14, by an ideal sine.
   - **Measured node:** the compressor output net pin_b/pin_h/pin_l/pin_r (test point 57/56/54/55).
   - **Refinements to the request** (they resolve its review minors):
     - The sine's offset is that node's own baseline DC voltage, so the band-filter output stage and the detector pick-off Rn26 keep their bias. Rn26 stays connected; with the control line forced, the detector's output only loads the ideal source.
     - Gain is V_rms(output net) / V_rms(stimulus node), both measured, in dB.
     - Attenuation at a point is the gain at the baseline control voltage, at the same level and frequency, minus the gain at that point. So the baseline is 0 dB attenuation by definition.
     - **Amended by controller ruling P8 (Task 5 review).** The baseline job is the first to reach the limiter cap, so above that level it has no gain to subtract. Attenuation is therefore the baseline's small-signal AC gain at that band and frequency minus the gain at the point. Wherever the baseline is uncompressed this equals the definition above, to 0.00013 dB in the smoke test. gainDb is recorded beside it.
2. **Control-voltage grid.**
   - It runs from the baseline control-line voltage in +0.05 V steps, and stops at the first of:
     - (a) small-signal attenuation at 1 kHz reaching 30 dB (that point is kept);
     - (b) either shunt FET's DC gate-source voltage reaching 0 V, the onset of gate-channel forward bias (that point is not run);
     - (c) the control voltage exceeding the 18 V rail.
   - The range finder throws if the first step does not raise attenuation, so a wrong direction cannot pass silently.
   - **Amended by controller ruling P5 (Task 4 brief).** At the baseline both shunt FETs are pinched off (Vgs about -3.4 V against VTO -3 V), so the first +0.05 V step changes attenuation by about 0 dB, and the check above would throw on a correct direction. The direction check is instead: the first step must raise both FETs' Vgs toward 0 V, else the finder throws; and the finished range must contain a point of at least 1 dB attenuation, else it throws. The intent is unchanged: a wrong direction cannot pass silently. In the data, every band's range reached 30 dB.
3. **Level grid, capped below the limiter.**
   - Levels are -60 to -10 dBV in 5 dB steps, at the stimulus node.
   - At each band, frequency and control voltage, the levels run upward. They stop after the first level at which the limiter is active; that level is kept and flagged.
   - **Amended by controller ruling P7 (Task 5 review).** Every band's limiter node carries a DC offset of about 36 mV that comes only from the Estimated U33 leakage resistors, and no result may depend on their exact value. So the stop flag uses the peak swing about the window mean. The absolute peak |V| is recorded beside it, with its own flag, so the fit can exclude those points too.
   - **Limiter active (as first approved):** the peak |V| at the band's limiter test point (71/44/25/7) reaches the knee. The knee is the voltage at which the anti-parallel 1N914 pair's incremental conductance equals 1/Rn19, computed from the 1N914 model file.
4. **Frequencies.** Band 1 at 100 Hz and 1 kHz; band 2 at 1 kHz; band 3 at 5 kHz and 1 kHz; band 4 at 15 kHz and 1 kHz.
5. **Settling.** C3's approved rule, unchanged:
   - 20-cycle windows; settled when the AC RMS of the window ending at the stop and of the window 20 cycles earlier agree within 0.2%;
   - stops of 0.5, 1, 2 and 4 s, keeping those of at least 40 cycles;
   - 64 points per cycle.
   - An unsettled point is recorded with `settled: false` and its relative change, never dropped.
6. **Acceptance of the fixture as fitting data** (the operator's; no agent authors these):
   - (a) **Consistency.** For each band and frequency, at the baseline control voltage and -60 dBV, the transient gain agrees with the small-signal AC gain within 0.05 dB.
   - (b) **Coverage.** Every planned point is recorded. Unsettled and limiter-flagged points are counted in the report, and none is dropped.
   - (c) **Range.** For each band, either 30 dB is reached, or the stop reason and the maximum attenuation are recorded.

   Monotonicity of attenuation with control voltage is reported, not judged.
7. **Format.**
   - A new curve id, `gain-stage`, with validation class "fitting data (not an acceptance curve)" and no tolerances.
   - It is stored at `circuits/cat22/reference/fixtures/gain-stage.json`.
   - **Amended by controller ruling P11 (Task 7).** The range series are stored in `circuits/cat22/reference/fixtures/gain-stage-range.json`. A range series and its band's 1 kHz sweep series carry the same variant and coordinates, which one fixture may not hold twice, and any other variant or coordinate would misstate the data. acfx vendors both files.
   - acfx vendors it to `tests/fixtures/a-type-encoder/gain-stage/` under its own plan.
8. **U37 closed by operator decision.** The working relation is approved as the U37 entry states it: Dolby Level = 300 mV RMS at pin 10 at 850 Hz, -10.46 dBV. Its classes are Documented at tp33, Simulated from pin 10 to tp33, and Estimated for the RMS reading. The operator decided this in acfx on 2026-12-11. Existing fixtures are not rewritten; they record U37 as it stood when they were written.

## Global Constraints

- **Card.** `referenceNetwork("stock", NOMINAL)` (`circuits/cat22/reference/network.ts`): the refitted card, record mode, SPF321_SHUNT for Qn01/Qn02, `scaledAdditions(1)`.
  - Rails are ideal, at `CAT22_ENCODER_RAILS`.
  - Pin 4 load is `OUTPUT_LOAD_OHMS` (1e12).
  - Pin 10 is held at 0 V by an ideal source.
- **Per-band nodes** (`circuits/cat22/sheet/compressors.ts`):

  | Band | Control | Stimulus | Output net | Limiter TP |
  |---|---|---|---|---|
  | 1 | tp75 | tp78 | pin_b | tp71 |
  | 2 | tp48 | tp51 | pin_h | tp44 |
  | 3 | tp29 | tp32 | pin_l | tp25 |
  | 4 | tp11 | tp14 | pin_r | tp7 |

  - Shunt FETs Qn01 and Qn02 have their sources on the Qn00 emitter net. Vgs is V(gate net) − V(source net), as in `tests/circuits/cat22-encoder-fitted.test.ts`.
  - Read every net name from the sheet; do not trust this table over it.
- **Levels.** -60, -55, …, -10 dBV; V RMS = 10^(dBV/20); sine amplitude (peak) = √2 · V RMS.
- **Control step.** 0.05 V. **Range stop:** 30 dB, Vgs ≥ 0 V, or more than 18 V.
- **Settling.** Reuse `windowPair`, `stopSequence`, `isSettled`, `WINDOW_CYCLES` and `POINTS_PER_CYCLE` from `tools/cat22-reference/settled.ts`. Do not edit settled.ts.
- **Provenance.** As C1-C6 (`writerProvenance`), plus:
  - `validationClass` "fitting data (not an acceptance curve)";
  - `method.analysis` "transient, settled";
  - `method.stimulus` naming the forced node, the stimulus node and its coupling, the measured node and the termination.
- **Resumable runs.** Logs live under `build/cat22-reference/gain-stage/`, one header line plus one line per level, and `<log>.done` when complete. Every new measurement file joins `MEASUREMENT_FILES` in `job-log.ts`, so a log refuses to resume at a changed code state. Launch detached with nohup.
- **Sources stay private.** Never open `cat22-sources`. Run `bash tools/cat22-leak-check.sh` before every push.
- **Process.**
  - An agent never authors acceptance criteria for its own artifact.
  - Never propose or ask about a merge.
  - No AI attribution in commits or PRs.
  - No git hooks; never --no-verify.
  - Commit and push each coherent unit.
  - Never use bare git stash.
- **Code.**
  - Relative imports with the `.ts` extension, and `import type` for types.
  - No `any`, no `as Type`, no `@ts-ignore`.
  - No fallbacks or defaults: a missing input throws, naming it.
  - Files at 500 lines or fewer.

## Review Focus

1. **Stimulus offset.** A sine with a 0 V offset on the stimulus node would pull the band-filter output stage off its bias. Test: the deck's sine offset equals the baseline DC voltage of the stimulus node (Task 3).
2. **Forced control source.** The forced source must sit on the control net and nowhere else, and pin 10 must not keep a second source. Test: the deck holds exactly one DC source on the control node, one on pin 10 at 0 V, and the sine on the stimulus node (Task 3).
3. **Range direction.** A control step in the wrong direction would never reach 30 dB and would run to the rail. Test: the range finder throws when the first step does not raise attenuation (Task 4).
4. **Resume after a kill.** A killed run must resume at the next unrecorded level, and must stop at the first limiter-flagged level without re-running past it. Test: a run with an injected measure function over a partial log (Task 5).
5. **Stale logs.** A log written at another code state must not be resumed. Test: the gain-stage measurement files are in `MEASUREMENT_FILES` (Task 5).

---

### Task 1: Record the operator's U37 approval

**Files:**
- Modify: `docs/cat22/unresolved-card-model.md`, U37 (lines 184-219).
- Modify: `tools/cat22-reference/writer-provenance.ts`, `LEVEL_REFERENCE`.
- Test: `tests/circuits/cat22-reference-writer-provenance.test.ts` (new; the cat22-reference tool tests live in `tests/circuits/`).

- [ ] **Step 1: Close U37 in the closed-entry format.** Follow the format of U30 and U36. Directly under the U37 heading:
  - "**Closed 2026-12-11 by operator decision** (acfx `docs/a-type-encoder/research/README.md`, "Operator decisions"; the operator approved the working relation with its classes as stated)."
  - Then the relation and classes in one line each.
  - Then "The text below is kept as the record of the question."
  - Change "- **Status: open.**" to "- **Status: closed by operator decision (2026-12-11).**"
- [ ] **Step 2: Write the failing test.** Name it `LEVEL_REFERENCE states U37 closed and Dolby Level`. Assert that the string contains "U37" and "closed", and contains "300 mV RMS at pin 10 at 850 Hz". Run `bun test tests/circuits/cat22-reference-writer-provenance.test.ts`. Expected: FAIL.
- [ ] **Step 3: Update `LEVEL_REFERENCE`.**
  - It keeps the volts and dBV definition.
  - It replaces the U37 sentence with: Dolby Level is 300 mV RMS at pin 10 at 850 Hz (−10.46 dBV) by the U37 working relation, closed by operator decision 2026-12-11. Classes: Documented at tp33, Simulated from pin 10 to tp33, Estimated for the RMS reading.
  - It says levels here are still given in volts and dBV.
- [ ] **Step 4: Run `bun run check`.** Expected: PASS. The existing fixture tests must still pass: the fixture files are not rewritten.
- [ ] **Step 5: Commit and push.** Message: "Close U37 by operator decision and state it in the level reference".

### Task 2: Fixture format for fitting data

**Files:**
- Modify: `circuits/cat22/reference/format.ts`.
- Test: `tests/circuits/cat22-reference-format.test.ts`.

**Interfaces:**
- Produces:
  - `CURVE_IDS` gains `"gain-stage"`, with `CURVE_COORDINATES["gain-stage"] = ["band", "frequencyHz"]`;
  - `ValidationClass = "Reconstruction agreement" | "fitting data (not an acceptance curve)"`;
  - `validateFixture` accepts an empty `tolerances` array only for `gain-stage`, and requires the fitting-data class for `gain-stage` and only there.

- [ ] **Step 1: Write the failing tests:**
  - `gain-stage fixture with fitting-data class and no tolerances validates`;
  - `gain-stage fixture with Reconstruction agreement class is refused`;
  - `C3 fixture with fitting-data class is refused`;
  - `C3 fixture with empty tolerances is refused`.
- [ ] **Step 2: Run `bun test tests/circuits/cat22-reference-format.test.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement.** Error messages name the path, as the existing validator does.
- [ ] **Step 4: Run `bun run check`.** Expected: PASS, with C1-C6 still valid.
- [ ] **Step 5: Commit and push.** Message: "Fixture format: a gain-stage curve id for fitting data".

### Task 3: The forced deck and the baseline

**Files:**
- Create: `tools/cat22-reference/gain-stage-deck.ts`.
- Test: `tests/circuits/cat22-reference-gain-stage-deck.test.ts`.

**Interfaces:**
- Produces:
  - `type GainStageBand = 1 | 2 | 3 | 4`;
  - `interface BandNodes { control: string; stimulus: string; output: string; limiter: string; fetGates: readonly [string, string]; fetSource: string }`;
  - `bandNodes(band: GainStageBand): BandNodes`, which reads the nets from the sheet and throws if any is missing;
  - `interface Baseline { band: GainStageBand; controlVolts: number; stimulusDcVolts: number; vgs: readonly [number, number] }`;
  - `gainStageBaseline(band): Promise<Baseline>`: the `.op` of the stock card with pin 10 at 0 V and nothing forced (`operatingPoint` in `circuits/cat22/reference/ac.ts`);
  - **As built after ruling P4** (commit 0a12f693):
    - `forcedNetwork(band): ForcedNetwork { network; environment: OperatingPointEnvironment; nodes: BandNodes }`. It removes Cn06, Rn40, Dn07 and Dn08 (plus Dn06, whose net is then floating), holds pin 10 at 0 V and puts the source on the stimulus node.
    - `interface HeldControl { band; controlVolts; holdVolts; achievedVolts; iterations }`.
    - `solveHold(band, baseline, controlVolts): Promise<HeldControl>` solves the `VGAIN_STAGE_HOLD` source that replaces Cn06, between the control net and the compensation net, to within 1 mV.
    - `forcedTransientDeck(band, baseline, controlVolts, rmsVolts, frequencyHz, settings: TransientSettings): Promise<string>`, with the sine at `offset = baseline.stimulusDcVolts`;
    - `forcedAcDeck(band, baseline, controlVolts, frequencyHz): Promise<string>`;
    - `forcedOperatingPointDeck(band, baseline, held): string`;
    - `unforcedAcDeck(band, baseline, frequencyHz): string`.
    - The control voltage recorded for any point is the requested one, achieved at the forced deck's `.op` (`HeldControl.achievedVolts`). The held source fixes V(control) − V(compensation), so at high levels the line's mean follows any DC shift at the compensation node, and the fixture's notes say so.
  - Both decks go through `withPerturbation(…, NOMINAL)`.

- [ ] **Step 1: Write the failing tests:**
  - `bandNodes matches the sheet for every band`: the control, stimulus, output and limiter nets of the Global Constraints table exist in `referenceNetwork("stock", NOMINAL)`;
  - `transient deck holds one forced source, pin 10 at 0 V, and the sine on the stimulus node` (Review Focus 2). Parse the deck text for the V lines;
  - `sine offset equals the baseline stimulus DC` (Review Focus 1);
  - `baseline is the unforced operating point`: for band 1, `gainStageBaseline(1).controlVolts` equals the `.op` voltage of tp75 in the unforced deck, and both FETs' Vgs are below VTO (−3 V), as U36 records for the refit.
- [ ] **Step 2: Run the test.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run `bun test tests/circuits/cat22-reference-gain-stage-deck.test.ts` and `bun run typecheck`.** Expected: PASS.
- [ ] **Step 5: Commit and push.** Message: "Gain-stage sweep: forced deck and baseline operating point".

### Task 4: Range finder and the limiter knee

**Files:**
- Create: `tools/cat22-reference/gain-stage-range.ts` and `tools/cat22-reference/find-gain-stage-range.ts` (CLI).
- Test: `tests/circuits/cat22-reference-gain-stage-range.test.ts`.

**Interfaces:**
- Consumes: Task 3.
- Produces:
  - `CONTROL_STEP_VOLTS = 0.05`, `TARGET_ATTENUATION_DB = 30`, `RAIL_LIMIT_VOLTS = 18`;
  - `limiterKneeVolts(): number`. It solves Is·(e^(V/(N·Vt)) − 1) for the voltage at which g_d = I_d'(V) equals 1/R19, with Is, N and the temperature read from `lib/sim/models/1N914.spice` (Dn00/Dn01 are 1N914 on the sheet; parse the file, do not copy numbers) and R19 from the sheet. Two diodes are anti-parallel, so at this voltage the reverse diode's conductance is negligible; say so in a comment;
  - `type RangeStop = "target-attenuation" | "gate-forward-bias" | "rail"`;
  - `interface RangePoint { controlVolts: number; smallSignalGainDb: number; attenuationDb: number; vgs: readonly [number, number] }`;
  - `interface BandRange { band; baseline: Baseline; points: readonly RangePoint[]; stop: RangeStop; maxAttenuationDb: number; launchCommit: string }`;
  - `findRange(band, measure: (controlVolts: number) => Promise<{ gainDb: number; vgs: readonly [number, number] }>): Promise<BandRange-without-commit>`. Its stop rules are decision 2, and it throws if the first step does not raise attenuation;
  - the CLI writes `build/cat22-reference/gain-stage/range-band<n>.json` with `launchCommit()` and `measurementManifest()`.

- [ ] **Step 1: Write the failing tests**, using injected measure functions except where noted:
  - `stops at target attenuation and keeps that point`;
  - `stops before a point whose Vgs reaches 0 V and does not keep it`;
  - `stops past 18 V`;
  - `throws when the first step does not raise attenuation` (Review Focus 3);
  - `knee is where diode conductance equals 1/R19`, checked with the closed form N·Vt·ln(N·Vt/(Is·R19) + 1) using the model's own numbers;
  - `band 1 small-signal gain at baseline is finite` (real AC deck).
- [ ] **Step 2: Run the test.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the tests, then the CLI for all four bands** (`bun tools/cat22-reference/find-gain-stage-range.ts --band 1`, and so on). Expected: four range files. Record each band's stop reason, the number of points and the maximum attenuation in the task report.
- [ ] **Step 5: Commit and push.** Message: "Gain-stage sweep: control-voltage range finder and limiter knee". The range files under build/ are not committed.

### Task 5: Settled measurement and resumable jobs

**Files:**
- Create:
  - `tools/cat22-reference/gain-stage-measure.ts`;
  - `tools/cat22-reference/gain-stage-jobs.ts`;
  - `tools/cat22-reference/run-gain-stage-job.ts`;
  - `tools/cat22-reference/plan-gain-stage-jobs.ts`;
  - `tools/cat22-reference/run-gain-stage-all.sh`.
- Modify: `tools/cat22-reference/job-log.ts` (`MEASUREMENT_FILES`).
- Test: `tests/circuits/cat22-reference-gain-stage-jobs.test.ts`.

**Interfaces:**
- Consumes: Tasks 3-4, and `readLog`, `RecordSchema`, `measurementManifest`, `manifestDifference`, `launchCommit` and `assertMeasurementMatchesCommit` from `job-log.ts`.
- Produces:
  - `interface GainStagePoint { inputRms: number; outputRms: number; gainDb: number; settled: boolean; relativeChange: number; stopSeconds: number; limiterPeakVolts: number; limiterActive: boolean }`;
  - `settledForcedPoint(band, baseline, controlVolts, frequencyHz, rmsVolts, kneeVolts): Promise<GainStagePoint>`. The stop and window logic is `settledLevel`'s, reusing settled.ts exports. It measures `inputRms` and `outputRms` with `measureWindow` on the stimulus and output nets, and takes the limiter peak over the later window;
  - `interface GainStageJob { band; frequencyHz; controlVolts }`;
  - `planGainStageJobs(ranges: readonly BandRange[]): readonly GainStageJob[]`, over decision 4's frequencies and each band's range points;
  - `gainStageLogPath(job)` = `build/cat22-reference/gain-stage/b<band>-<hz>-<controlVolts.toFixed(3)>.jsonl`;
  - `runGainStageJob(job, launchCommit, deps)`. It walks the levels upward, appends one line per level and stops after the first `limiterActive` level. It writes `.done` when the levels are exhausted or a limiter level is recorded. On resume it skips recorded levels, and if the last record is limiter-active it only writes `.done`;
  - the run scripts follow `run-job.ts`, `plan-jobs.ts` and `run-all.sh`. `RUN_JOB_COMMAND` is honoured, the parallelism is xargs -P 8, and the scripts print "finished:" or "FAILED:" lines.

- [ ] **Step 1: Write the failing tests:**
  - `planGainStageJobs covers the seven band-frequency pairs and every range point`;
  - `run stops after the first limiter-active level and keeps it`;
  - `resume skips recorded levels and does not run past a recorded limiter level` (Review Focus 4);
  - `a log with a different manifest refuses to resume`;
  - `MEASUREMENT_FILES includes every gain-stage measurement file` (Review Focus 5). The list is gain-stage-deck, gain-stage-range, gain-stage-measure and gain-stage-jobs; the writer is excluded, as for C1-C6;
  - `one real settled point`: band 1, 1 kHz, the baseline control voltage, -60 dBV. It is settled, and its gain is within 0.05 dB of the small-signal gain. This is acceptance (a) for one cell, as a smoke check.
- [ ] **Step 2: Run the test.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run `bun run check`.** Expected: PASS.
- [ ] **Step 5: Commit and push.** Message: "Gain-stage sweep: settled forced measurement and resumable jobs".

### Task 6: Run the sweep

No new code. The controller (or the implementer, if dispatched) runs it detached.

- [ ] **Step 1: Re-run the range finder at the committed HEAD** so every range file carries the launch commit. Print the job count with `bun tools/cat22-reference/plan-gain-stage-jobs.ts | wc -l` and record it.
- [ ] **Step 2: Launch:** `mkdir -p build/cat22-reference/gain-stage; nohup bash tools/cat22-reference/run-gain-stage-all.sh > build/cat22-reference/gain-stage/run.log 2>&1 &`.
- [ ] **Step 3: Watch the log with bounded waits.** On a FAILED line, read it, fix the cause in a reviewed commit, and relaunch. A changed code state means the logs restart at the new commit; the manifest check enforces this. Done when every job has `.done` and the log shows no FAILED.

### Task 7: Writer, fixture and report

**Files:**
- Create: `tools/cat22-reference/gain-stage-fixture.ts` (builder) and `tools/cat22-reference/write-gain-stage.ts` (CLI).
- Create: `circuits/cat22/reference/fixtures/gain-stage.json` (generated) and `docs/cat22/gain-stage-sweep.md` (report).
- Modify: `circuits/cat22/reference/fixtures/README.md`; `tests/circuits/cat22-reference-fixtures.test.ts`.
- Test: `tests/circuits/cat22-reference-gain-stage-fixture.test.ts`.

**Interfaces:**
- Produces: `buildGainStageFixture(dir: string, makeProvenance: ProvenanceFactory): Fixture`. It requires one shared launch commit across every log and range file, and manifest equality, and uses the launch commit as `measurementCommit`.
- Fixture content:
  - **One `range` series per band.** Coordinates `{ band, frequencyHz: 1000 }`. Columns: controlVolts, smallSignalGainDb, attenuationDb, vgsQn01, vgsQn02, stopReason. stopReason is a string on the last row and null elsewhere.
  - **One `sweep` series per band and frequency.** Coordinates `{ band, frequencyHz }`. Columns: controlVolts, inputDbv, inputRms, outputRms, gainDb, attenuationDb, settled, relativeChange, limiterPeakVolts, limiterActive.
  - **Notes** state:
    - the baseline per band (control volts, stimulus DC, Vgs);
    - the forced, stimulus and measured nodes, and the termination;
    - the stimulus coupling (sine on the stimulus node's own DC; Cn00/Cn01 as drawn);
    - the settling rule;
    - the limiter knee volts and its definition;
    - the range stop rules;
    - that the fixture is fitting data and not an acceptance curve.
  - **Labels:** use the series `label` for the band and frequency. `variant` is "stock".

- [ ] **Step 1: Write the failing tests:**
  - `builder refuses logs from two launch commits`;
  - `attenuation is zero at the baseline control voltage in every sweep series`;
  - `every planned point appears once` (acceptance b);
  - `range series end with a stop reason` (acceptance c).
- [ ] **Step 2: Run the test.** Expected: FAIL.
- [ ] **Step 3: Implement. Then commit the code, and run `bun tools/cat22-reference/write-gain-stage.ts` on the clean tree.**
- [ ] **Step 4: Extend `cat22-reference-fixtures.test.ts`** so gain-stage.json validates. Add the fixture to the fixtures README table, with its commits and "fitting data; no tolerance".
- [ ] **Step 5: Write `docs/cat22/gain-stage-sweep.md`.** It reports:
  - acceptance (a), with every band and frequency's transient-minus-AC difference at -60 dBV;
  - acceptance (b), with the counts of unsettled and limiter-flagged points;
  - acceptance (c), with each band's stop reason and maximum attenuation;
  - the monotonicity report.

  The report states results against the approved criteria. A criterion that is not met is reported as not met, with the cells. It is not re-scoped or argued away, and the operator decides.
- [ ] **Step 6: Run `bun run check` and `bash tools/cat22-leak-check.sh`.** Expected: PASS and "cat22 leak check: clean".
- [ ] **Step 7: Commit and push.** Message: "Gain-stage sweep fixture and report".
- [ ] **Step 8: Hand-off.** The controller reports the fixture's commit and the acceptance results to the operator. acfx vendors the fixture under its own plan; acfx Task 8 is gated on operator approval of this fixture.
