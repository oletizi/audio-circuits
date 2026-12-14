# CAT22 Detector Stages in the Running Card Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Re-run the control-voltage fixture's four runs (stock card, closed loop, 1 kHz at -45, -40 and -30 dBV, plus a zero-signal run) with each band's detector stages saved. Write the voltage at each stage's output as a provenance-carrying diagnostic fixture (`detector-stages.json`) for acfx. Stages: the amplifier's input and output, the rectifier, the pre-integrator and the follower.

**Architecture:**
- The deck, stimulus, stop schedule, settling rule and window are exactly the control-voltage fixture's (`docs/superpowers/plans/2026-12-12-cat22-control-voltage.md`, approved). Only more nodes are saved.
- A new `detectorNodes(band)` reads each stage's net from the sheet, as `bandNodes` does.
- A new per-stop measurement extends the control-voltage `StopRecord` with the stage readings. Stop selection and the resumable job runner are reused, made generic over the record type.
- A builder turns the four finished logs into `circuits/cat22/reference/fixtures/detector-stages.json`. `control-voltage.json` is not touched: it is approved and vendored in acfx.

**Tech Stack:** TypeScript on Bun, ngspice WASM through `lib/sim` (eecircuit-engine 1.5.8), `bun test`.

**Spec:**
- The request from acfx: `docs/a-type-encoder/research/detector-stages-request.md` on acfx branch `feature/dolby-a-encoder` (https://github.com/audiocontrol-org/acfx/blob/feature/dolby-a-encoder/docs/a-type-encoder/research/detector-stages-request.md). It leaves the nodes, runs and format as proposals for the operator to approve here.
- The precedent: the control-voltage plan above and `docs/cat22/control-voltage.md`.

## Operator decisions for this plan

**Approved by the operator, 2026-12-13, as written at fd976177**, with execution by a separate implementer and reviewer per task. Each was a recommendation from the controller.

1. **Card and runs.** The control-voltage fixture's four runs, unchanged:
   - three driven runs: stock, NOMINAL, sine at pin 10, 1000 Hz, 0 V offset, at -45, -40 and -30 dBV RMS;
   - one zero-signal run.
   - They use their own launch commit. Old control-voltage logs are not reused.
2. **Measured quantities.** These are per band, from the chosen stop's trace, over the same window: the last 100 cycles before the stop. Nets come from the sheet (band 1 designators shown; band n uses `Qn07` and so on).
   - **Amplifier input**, the detector mix: `C${band}07` pin "a", which by the sheet's convention is its + plate. Its AC RMS.
   - **Amplifier operating point:** `Q${band}07` collector, its mean.
   - **Amplifier load current:** (mean V of `R${band}29`'s other end − mean V of the collector) / `R${band}29`'s resistance, as the stock network gives it. It is recorded as the load-resistor current. It is not the collector current: the collector node also feeds `R${band}28` and `Q${band}08`'s base.
   - **Amplifier collector current**, as the request asks for A2's operating point:
     - `Q${band}07`'s own collector-current vector from the simulator, as its mean over the window;
     - sign convention: positive into the collector;
     - a current-balance check at the collector node, using the saved currents of `R${band}29`, `R${band}28` and `Q${band}08`'s base. The residual is recorded.
     - `lib/sim`'s `runTransient` saves node voltages only today, so Task 2 extends it to save named device-current vectors.
     - If the engine cannot return them, Task 2 stops, and the departure goes to the operator. The load-resistor current is not substituted for the collector current.
   - **Amplifier output, both sides of the phase splitter:** `Q${band}08` collector (tp69 in band 1) and emitter (tp68). For each, the AC RMS and the mean.
   - **Amplifier running gain:** 20·log10(splitter-side AC RMS / mix AC RMS), once for the collector side and once for the emitter side.
   - **Rectifier output:** the shared cathode net of `D${band}02` and `D${band}03` (tp67). Its mean, minimum and maximum.
   - **Pre-integrator output:** `Q${band}09` base (tp66). Its mean, minimum and maximum.
   - **Follower output:** `Q${band}09` emitter (tp65). Its mean, minimum and maximum.
   - **Control line:** every control-voltage column, exactly as before.
   - **Rises:** for the rectifier, pre-integrator, follower and amplifier-collector means, the driven mean minus the zero-signal mean of the same band.
     - `riseValid` is inherited unchanged from the control line, for exact reproduction. It screens the control line only.
     - Each stage rise is labelled unscreened for its own stability. Beside it are that stage's own adjacent-window change at the driven stop and at the zero-signal stop (decision 3).
   - **Synchronized traces for replay.** The request names a later step that drives the model's stages with the card's own stage inputs. Summaries lose phase, shape and alignment between nodes, so the summaries alone cannot support it.
     - For each band and run, the last 20 cycles before the chosen stop are kept, resampled onto one uniform timebase at 64 points per cycle (1280 samples). This covers the compressor input and output, the mix, both splitter outputs, the rectifier, the pre-integrator, the follower and the control line.
     - Each trace records its timebase, a node map (name to net) and its run identity: run, stop, launch commit.
     - They are stored beside the fixture as `circuits/cat22/reference/fixtures/detector-stages-traces.json`, with the same diagnostic class and provenance.
     - 20 cycles, not 100: the runs are settled and periodic, the 100-cycle summaries carry the stability, and 20 cycles keep the file to a few MB. The operator may choose otherwise.
   - **Zero-signal run:** every mean, minimum and maximum. AC RMS and gains are null ("not applicable").
   - Minimum and maximum are over the saved samples inside the window. Means and AC RMS use `measureWindow` at 64 points per cycle.
3. **Settling.** Exactly the control-voltage rule (decision 3 there): C3's rule on pin 4 and the 1 mV control-mean rule, at stops 0.5, 1, 2 and 4 s. No new rule is added for the stage nodes, because stop selection must stay identical to the control-voltage runs for reproduction. Instead, each stage's own change between the two adjacent 100-cycle windows is recorded per stage: amplifier collector, both splitter means, rectifier, pre-integrator and follower. Each is reported, and none is judged.
4. **Acceptance of the fixture as diagnostic data.** These are the operator's; no agent authors them. Proposed:
   - (a) **Node identity.** For every band:
     - the rectifier cathodes of `D${band}02` and `D${band}03` are one net;
     - `Q${band}08`'s base is on `Q${band}07`'s collector;
     - `Q${band}09`'s base is on an end of `R${band}36`;
     - every net exists on the stock card.
   - (b) **Reproduction.** Every column the control-voltage fixture already has is reproduced, per band and run: the means, minima, maxima and RMS exactly, and the same chosen stops. Saving more nodes must not change the solution. Any difference is reported cell by cell, not hidden.
   - (c) **Coverage.** All four runs are recorded for all four bands, and none is dropped. Unsettled runs are counted in the report.
   - **Reported, not judged:** each band's amplifier running gains and `stageChangeVolts`. Agreement with acfx's model is acfx's question, not this fixture's.
5. **Format.**
   - A new curve id, `detector-stages`, with coordinates `["band", "frequencyHz"]` and the diagnostic class. It has no tolerances.
   - It is stored at `circuits/cat22/reference/fixtures/detector-stages.json`.
   - The notes pin the control-voltage fixture: its blob id at the launch commit, and its measurementCommit and writerCommit.
   - acfx vendors it to `tests/fixtures/a-type-encoder/detector-stages/` under its own plan.

## Global Constraints

- **Card and settings.** Everything in the control-voltage plan's Global Constraints holds:
  - the card, the levels, the window (`CV_WINDOW_CYCLES`), `CONTROL_AGREEMENT_VOLTS`;
  - the settling reuse from settled.ts (do not edit settled.ts), the provenance shape, the resumable-run rules and the recovery steps.
- **Nets.** Read every detector net from the sheet through the helpers in `gain-stage-deck.ts` (`part`, `pin`, `otherEnd`, `SHEET`). Export them if needed; do not copy them. Do not hard-code net names.
- **Approved artifacts stay.** Do not modify `circuits/cat22/reference/fixtures/control-voltage.json` or `docs/cat22/control-voltage.md`. Changes to the control-voltage tools and to `lib/sim` are allowed only where this plan names them: the generic `selectStops`, the generic job runner, the exact-key record guard and the device-current option. Their existing tests must pass unchanged.
- **Logs** live under `build/cat22-reference/detector-stages/`. The new measurement files join `TOOL_FILES`; the builder and writer are excluded, as before.
- **Sources stay private.** Never open `cat22-sources`. Run `bash tools/cat22-leak-check.sh` before every push.
- **Process.**
  - An agent never authors acceptance criteria for its own artifact.
  - Never propose or ask about a merge.
  - No AI attribution in commits or PRs.
  - No git hooks; never --no-verify.
  - Commit and push each coherent unit.
  - Never use bare git stash.
- **Code.**
  - Relative imports with `.ts`, and `import type` for types.
  - No `any`, no `as Type`, no `@ts-ignore`.
  - No fallbacks or defaults: a missing input throws, naming it.
  - Files at 500 lines or fewer.

## Review Focus

1. **A plausible wrong net.** A pin name that exists but is the wrong end (for example a diode's anode instead of its cathode) would measure a real but wrong voltage. Test: acceptance (a)'s four relations, for every band (Task 2).
2. **Saving more nodes changes nothing.** Test: on the real deck, zero signal at 0.5 s, the new measurement's control fields equal `measureControlVoltageStop`'s exactly (Task 2).
3. **Zero signal.** Test: a zero-signal stop has null AC RMS and gains, and finite means for every stage (Task 2).
4. **Two kinds of record in one runner.** The generic runner must accept neither kind of log as the other, in either direction. Today's control-voltage record guard is permissive: it would accept a record that carries an extra `stages` field. Both record guards therefore require their exact key set.
   - Tests: resuming a detector-stages job over a control-voltage log is refused, and so is the reverse.
   - In both directions, the rejected file gains no appended record and no `.done` marker (Task 3).
5. **A stage drifting under a settled control line.** Test: a synthetic record with a settled control line and one drifting stage reports that stage's own change and leaves `riseValid` as the control line's (Task 2).
6. **A log that is not what its name says.** Test: the builder refuses logs from two launch commits, a log copied under another run's name, and a log missing an earlier stop, as the control-voltage builder does (Task 4).

---

### Task 1: Fixture format

**Files:**
- Modify: `circuits/cat22/reference/format.ts`.
- Test: `tests/circuits/cat22-reference-format.test.ts`.

**Interfaces:**
- Produces: `CURVE_IDS` gains `"detector-stages"`, with `CURVE_COORDINATES["detector-stages"] = ["band", "frequencyHz"]`, and `CURVE_CLASSES["detector-stages"] = DIAGNOSTIC_CLASS`.

- [ ] **Step 1: Write the failing tests:**
  - `detector-stages fixture with the diagnostic class and no tolerances validates`;
  - `detector-stages fixture with the fitting-data class is refused`.
- [ ] **Step 2: Run `bun test tests/circuits/cat22-reference-format.test.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run `bun run check`.** Expected: no new failures beyond the existing baseline (89 failures plus 1 error from the missing veroroute binary; tests/stripboard/temp-scratch.test.ts on its 10 existing offender files).
- [ ] **Step 5: Commit and push.** Message: "Fixture format: a detector-stages curve id for diagnostic data".

### Task 2: Device currents, detector nodes and per-stop measurement

**Files:**
- Create: `tools/cat22-reference/detector-stages-measure.ts`.
- Modify:
  - `lib/sim/transient.ts`: `TransientRequest` gains an optional `currents: readonly string[]`, naming device-current vectors in ngspice's form (for example `@q107[ic]`), returned as traces. A name the engine does not return throws, naming it;
  - `tools/cat22-reference/gain-stage-deck.ts`: export the sheet helpers and add `detectorNodes`;
  - `tools/cat22-reference/control-voltage-measure.ts`: make `selectStops` generic, `<R extends StopRecord>`, returning `R`. This is a type-level change only.
- Test: `tests/circuits/cat22-reference-detector-stages-measure.test.ts`, `tests/lib/sim/transient-currents.test.ts`.

**Interfaces:**
- Produces:
  - `interface DetectorNodes`:
    - nets: `mix`, `ampCollector`, `ampLoadOther`, `splitterCollector`, `splitterEmitter`, `rectifier`, `preIntegrator`, `follower: string`;
    - `loadOhms: number`;
    - device-current names: `ampCollectorCurrent` (`Q${band}07` collector), `loadCurrent` (`R${band}29`), `feedbackCurrent` (`R${band}28`), `splitterBaseCurrent` (`Q${band}08` base).

    `detectorNodes(band: GainStageBand): DetectorNodes` checks acceptance (a) and throws, naming the band and the relation.
  - `interface BandStageMeasure`:
    - `band`;
    - `mixRms: number | null`;
    - `ampCollectorMean`, `ampLoadCurrentAmps`, `ampCollectorCurrentAmps`, `collectorBalanceResidualAmps: number`;
    - `splitterCollectorRms`, `splitterEmitterRms: number | null`;
    - `splitterCollectorMean`, `splitterEmitterMean: number`;
    - `ampGainCollectorDb`, `ampGainEmitterDb: number | null`;
    - `rectifierMean`, `rectifierMin`, `rectifierMax`;
    - `preIntegratorMean`, `preIntegratorMin`, `preIntegratorMax`;
    - `followerMean`, `followerMin`, `followerMax`;
    - `stageChange: Readonly<Record<"ampCollector" | "splitterCollector" | "splitterEmitter" | "rectifier" | "preIntegrator" | "follower", number>>`. Each is that stage's mean over the last 100 cycles minus its mean over the 100 before.
  - `interface StageTrace { band; timebaseSeconds: readonly number[]; nodeMap: Readonly<Record<string, string>>; volts: Readonly<Record<string, readonly number[]>> }`. It holds the last 20 cycles, resampled at 64 points per cycle, for the nodes named in decision 2.
  - `interface DetectorStopRecord extends StopRecord { stages: readonly BandStageMeasure[]; traces: readonly StageTrace[] }`, with four of each in band order.
  - `measureDetectorStop(run: ControlVoltageRun, stopSeconds: number): Promise<DetectorStopRecord>`. It runs one transient with `controlVoltageSettings(stopSeconds)`, and saves the control-voltage nodes, every `DetectorNodes` net and the four device currents.

- [ ] **Step 1: Write the failing tests:**
  - `runTransient returns a named device current, and throws naming one the engine lacks`. Use a small RC-and-transistor deck, and check that the collector current agrees with the KCL of its saved branch currents to 1e-9 A;
  - `detectorNodes satisfies the four node relations in every band` (Review Focus 1);
  - `extra saved nodes and currents leave the control fields unchanged` (Review Focus 2; real deck, zero signal, 0.5 s, `toEqual` on `bands`);
  - `zero-signal stage record has null AC fields and finite means` (Review Focus 3);
  - `collector balance residual is recorded`. On the real deck at zero signal, 0.5 s, `ampCollectorCurrentAmps` is finite and positive-into-collector, and the residual is finite;
  - `a drifting stage under a settled control line reports its own change` (Review Focus 5; synthetic);
  - `traces share one timebase of 1280 samples ending at the stop`;
  - `selectStops keeps the record type`, a compile-level check that `selectStops` on DetectorStopRecords returns one.

  **If the engine cannot return device-current vectors,** stop after the first test. Report BLOCKED with the engine's output. The controller takes the departure to the operator.
- [ ] **Step 2: Run the test.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the test, the control-voltage measure tests and `bun run typecheck`.** Expected: PASS. Record the real-deck test's wall time.
- [ ] **Step 5: Commit and push.** Message: "Detector stages: sheet nodes and per-stop measurement".

### Task 3: Resumable runs

**Files:**
- Create:
  - `tools/cat22-reference/detector-stages-jobs.ts`;
  - `tools/cat22-reference/run-detector-stages-job.ts`;
  - `tools/cat22-reference/plan-detector-stages-jobs.ts`;
  - `tools/cat22-reference/run-detector-stages-all.sh`.
- Modify:
  - `tools/cat22-reference/control-voltage-jobs.ts`: generalise `runControlVoltageJob` over the record type, with the schema and the measure function in its deps;
  - `tools/cat22-reference/job-log.ts` (`TOOL_FILES`).
- Test: `tests/circuits/cat22-reference-detector-stages-jobs.test.ts`.

**Interfaces:**
- Produces:
  - `DETECTOR_STAGES_OUT_DIR` = `build/cat22-reference/detector-stages`;
  - `detectorStagesLogPath(run)`, with the control-voltage file names;
  - `detectorStagesSchema(): RecordSchema<DetectorStopRecord>`. It requires exactly the DetectorStopRecord keys: the `stages` and `traces` arrays and every stage field;
  - `controlVoltageSchema()`'s record guard is tightened to exactly the StopRecord keys, so it refuses a record carrying `stages` or `traces`. The existing control-voltage logs and fixture still read: their records carry exactly those keys;
  - the run scripts, following the control-voltage ones.

- [ ] **Step 1: Write the failing tests:**
  - `run stops after the first settled stop`;
  - `resume skips recorded stops and does not run past a settled stop`;
  - `a control-voltage log is refused as a detector-stages log, and the file gains no record and no .done` (Review Focus 4);
  - `a detector-stages log is refused as a control-voltage log, and the file gains no record and no .done` (Review Focus 4);
  - `plan refuses to start while a log of another launch commit exists`;
  - `TOOL_FILES includes the detector-stages measurement and job files`.
- [ ] **Step 2: Run the test.** Expected: FAIL.
- [ ] **Step 3: Implement.** The existing control-voltage job tests pass unchanged.
- [ ] **Step 4: Run `bun run check`.** Expected: no new failures beyond the baseline.
- [ ] **Step 5: Commit and push.** Message: "Detector stages: resumable runs".

### Task 4: Run, builder, fixture and report

**Files:**
- Create:
  - `tools/cat22-reference/detector-stages-fixture.ts` (the builder);
  - `tools/cat22-reference/write-detector-stages.ts` (the CLI);
  - `circuits/cat22/reference/fixtures/detector-stages.json` (generated);
  - `circuits/cat22/reference/fixtures/detector-stages-traces.json` (generated). It holds one entry per band and run: run identity, stop, launch commit, timebase, node map and volts, with the fixture's provenance.
    - It is not a curve fixture. If the fixture validator discovers files by scanning the folder, put it under `circuits/cat22/reference/traces/` instead, and say so in the report.
    - Its own test checks its shape;
  - `docs/cat22/detector-stages.md` (the report).
- Modify: `circuits/cat22/reference/fixtures/README.md`; `tests/circuits/cat22-reference-fixtures.test.ts`.
- Test: `tests/circuits/cat22-reference-detector-stages-fixture.test.ts`.

**Interfaces:**
- Produces: `buildDetectorStagesFixture(dir: string, controlVoltage: Fixture, makeProvenance: ProvenanceFactory): Promise<Fixture>`, with the control-voltage builder's log checks.
- **Fixture content:** one series per band, as control-voltage.json, with one row per run (zero signal first). Columns:
  - every control-voltage column, named as there;
  - then mixRms, ampCollectorMeanVolts, ampCollectorRiseVolts, ampLoadCurrentAmps, ampCollectorCurrentAmps, collectorBalanceResidualAmps;
  - splitterCollectorRms, splitterCollectorMeanVolts, splitterEmitterRms, splitterEmitterMeanVolts;
  - ampGainCollectorDb, ampGainEmitterDb;
  - rectifierMeanVolts, rectifierMinVolts, rectifierMaxVolts, rectifierRiseVolts;
  - preIntegratorMeanVolts, preIntegratorMinVolts, preIntegratorMaxVolts, preIntegratorRiseVolts;
  - followerMeanVolts, followerMinVolts, followerMaxVolts, followerRiseVolts;
  - per stage, its change at this run's stop (`<stage>ChangeVolts`) and the same band's zero-signal change (`<stage>ZeroSignalChangeVolts`).

  The zero-signal row has nulls exactly where decision 2 says. The notes state that `riseValid` screens the control line only, and that the stage rises are unscreened for their own stability.
- **Notes** state:
  - the nets per band, read from the sheet;
  - that no node is forced, and the termination;
  - the window and the settling rule;
  - the pinned control-voltage fixture;
  - that the fixture is diagnostic.

- [ ] **Step 1: Write the failing tests:**
  - `builder refuses logs from two launch commits`, `builder refuses a log copied under another run's name` and `builder refuses a completed log missing an earlier stop` (Review Focus 6);
  - `traces file carries each band and run once, with its stop and launch commit`;
  - `stage rises are the driven mean minus the zero-signal mean of the same band`;
  - `every band has the four runs once` (acceptance c);
  - `zero-signal row carries nulls where not applicable`.
- [ ] **Step 2: Run the test.** Expected: FAIL.
- [ ] **Step 3: Implement. Commit and push the code.**
- [ ] **Step 4: Run.** At the committed HEAD:

  ```
  mkdir -p build/cat22-reference/detector-stages; nohup bash tools/cat22-reference/run-detector-stages-all.sh > build/cat22-reference/detector-stages/run.log 2>&1 &
  ```

  Watch with bounded waits; handle a FAILED line or an unterminated final line as the control-voltage plan's Task 4 says. It is done when all four logs have `.done`.
- [ ] **Step 5: Write the fixture.** Run `bun tools/cat22-reference/write-detector-stages.ts` on the clean tree. Extend `cat22-reference-fixtures.test.ts` so the fixture validates, and add it to the fixtures README table.
- [ ] **Step 6: Write `docs/cat22/detector-stages.md`.** It reports:
  - acceptance (a), (b) and (c) against the approved criteria. For (b), every reproduced column's difference from control-voltage.json, or "identical";
  - a table per band of each stage's mean, minimum, maximum and rise per run, and the amplifier's running gains.

  A criterion that is not met is reported as not met. It draws no conclusion about acfx's model.
- [ ] **Step 7: Run `bun run check` and `bash tools/cat22-leak-check.sh`.** Expected: no new failures beyond the baseline, and "cat22 leak check: clean".
- [ ] **Step 8: Commit and push.** Message: "Detector-stages fixture and report".
- [ ] **Step 9: Hand-off.** The controller reports the fixture's commit and the acceptance results to the operator. acfx vendors and compares it under its own plan, after the operator approves the fixture here.
