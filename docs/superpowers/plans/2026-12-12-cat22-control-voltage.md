# CAT22 Control Voltage in the Running Card Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Run the stock refitted card closed-loop, as for C3, at 1 kHz and -45, -40 and -30 dBV plus a zero-signal run, and write each band's control-line voltage, its rise above zero signal, the compressor input and output RMS and the pin-4 gain as a provenance-carrying diagnostic fixture (`control-voltage.json`) for acfx.

**Architecture:**
- Nothing is forced. The deck is C3's own (`referenceTransientDeck("stock", NOMINAL, …)`), with more nodes saved: pin 10, pin 4, and each band's control, stimulus and output nets.
- Each run walks C3's stop schedule. One transient per stop, from t = 0, as `settledLevel` does. Each stop is one line in a resumable JSONL log (the C3/gain-stage pattern). The run is settled at the first stop where both the C3 rule and the 1 mV control rule hold.
- A builder turns the four finished logs into `circuits/cat22/reference/fixtures/control-voltage.json`, with C3's published gain beside the run's own.

**Tech Stack:** TypeScript on Bun, ngspice WASM through `lib/sim` (eecircuit-engine 1.5.8), `bun test`.

**Spec:**
- The request from acfx: `docs/a-type-encoder/research/control-voltage-request.md` on acfx branch `feature/dolby-a-encoder` (https://github.com/audiocontrol-org/acfx/blob/feature/dolby-a-encoder/docs/a-type-encoder/research/control-voltage-request.md). It leaves the runs, the settling rule and the format as proposals for the operator to approve here.
- The precedent: `docs/superpowers/plans/2026-12-11-cat22-gain-stage-sweep.md` and `docs/cat22/gain-stage-sweep.md`.

## Operator decisions for this plan

**Approved by the operator, 2026-12-13** ("yes to both": decisions 1-5 as revised in c19e333b after the review, and subagent-driven execution with a separate agent and reviewer per task). Each was a recommendation from the controller.

1. **Card and runs.** The request's runs, and nothing else:
   - Three driven runs: stock, NOMINAL, sine at pin 10, 1000 Hz, 0 V offset, at -45, -40 and -30 dBV RMS.
   - One zero-signal run: the same deck with the sine's amplitude 0.
   - **Code state.** The request names C3's measurementCommit 98fa6eba. The new code cannot run at that commit, so the runs use their own launch commit. Between 98fa6eba and HEAD 2848952e, the only change under `circuits/cat22` (fixtures aside), `lib/sim` and `lib/model` that touches a deck is a refactor of `network.ts` (`card` exported as `referenceCard`, `ENVIRONMENT` as `REFERENCE_ENVIRONMENT`). Decision 4(a) checks the deck text against the one emitted at 98fa6eba; decision 4(b) is a separate numerical check. Neither proves every internal node behaves identically. 4(a) shows the circuit text is the same, and the run's settings are the only stated difference.
2. **Measured quantities.** All are read from the chosen stop's trace. The **window** is the last 100 cycles (100 ms) before the stop.
   - **V(control)** at tp75/tp48/tp29/tp11:
     - mean: `measureWindow` at 64 points per cycle;
     - minimum and maximum: over the saved samples inside the window.
   - **Rise:** the driven run's mean minus the zero-signal run's mean for that band, from the same launch commit.
     - The figure is always recorded.
     - `riseValid` is true only when both the driven run and the zero-signal run settled. A rise with `riseValid` false is diagnostic only.
   - **Compressor input and output AC RMS:** `measureWindow` on the stimulus net (tp78/tp51/tp32/tp14) and the output net (pin_b/pin_h/pin_l/pin_r), as `bandNodes` gives them.
   - **Compressor gain:** 20·log10(output RMS / input RMS).
   - **Pin-4 gain:** 20·log10(pin 4 AC RMS / pin 10 AC RMS) over the same 100-cycle window.
   - **Zero-signal run:** V(control) only. The ratios and the pin-4 gain are recorded as null ("not applicable").
   - **Added by the controller, for decision 4(a):** at C3's stop, the pin-4 gain by C3's own 20-cycle window (`c3RuleGainDb`), beside C3's published `gainDb` from `circuits/cat22/reference/fixtures/C3.json`.
3. **Settling.** As the request proposes:
   - Stops of 0.5, 1, 2 and 4 s (`stopSequence(1000)`), at 64 points per cycle; `maxStepSeconds` = 1/64000 s = 15.625 µs.
   - **Driven runs** are settled at the first stop where both hold:
     - C3's rule on pin 4 (`windowPair`, 0.2%);
     - for every band, the control mean over the last 100 cycles and over the 100 cycles before agree within 1 mV.
   - **C3's stop** is the first stop where C3's rule alone holds. It is recorded beside the chosen stop. It is never later than the chosen stop.
   - **The zero-signal run** is settled at the first stop where every band's control means agree within 1 mV over the same two 100 ms windows.
   - A run unsettled at 4 s is recorded with `settled: false` and its last changes, never dropped.
4. **Acceptance of the fixture as diagnostic data.** These are the operator's; no agent authors them. Proposed:
   - (a) **Deck identity.** For each driven level, the launch deck at C3's stop is compared with the deck emitted at 98fa6eba for the same stimulus and stop. The historical deck uses C3's own `measureStop` settings. The two decks are identical except the `.tran` line, whose save start differs by design (Task 5). Every differing line is recorded in the report.
   - (b) **Reproduction.** This is a numerical check, separate from (a).
     - In each driven run, `c3RuleGainDb` at C3's stop must equal C3.json's stock 1000 Hz `gainDb` at that level within 0.001 dB.
     - The published values are 14.199193, 11.213360 and 6.619823 dB at -45, -40 and -30 dBV.
     - If C3's rule never holds by 4 s in a run, (b) is not met for that cell, with the reason "C3's rule did not hold by 4 s". The run's data is kept.
   - (c) **Coverage.** All four runs are recorded for all four bands. Unsettled runs are counted in the report, and none is dropped.
   - **Reported, not judged:**
     - each band's zero-signal mean beside its unforced operating point, `gainStageBaseline(band).controlVolts`;
     - the difference between the chosen stop's 100-cycle pin-4 gain and C3's published gain.

   Agreement with acfx's model is acfx's question, not this fixture's.
5. **Format.**
   - A new curve id, `control-voltage`, with coordinates `["band", "frequencyHz"]`.
   - Its validation class is "diagnostic (not fitting data, not an acceptance curve)". It has no tolerances.
   - Each validation class is tied to its curves. `gain-stage` keeps its class.
   - It is stored at `circuits/cat22/reference/fixtures/control-voltage.json`.
   - **The C3 artifact is pinned.** The notes give C3.json's git blob id at the launch commit, and its measurementCommit and writerCommit, for the published gains.
   - acfx vendors it to `tests/fixtures/a-type-encoder/control-voltage/` under its own plan.

## Global Constraints

- **Card.** `referenceTransientDeck("stock", NOMINAL, stimulus, settings)` (`circuits/cat22/reference/network.ts`): the refitted card, encoder composition, record mode, SPF321_SHUNT, `scaledAdditions(1)`.
  - Rails are ideal.
  - Pin 10 is driven by an ideal source (0 ohm, 0 V offset).
  - Pin 4 is read at `OUTPUT_LOAD_OHMS` (1e12).
  - Nothing is removed or forced.
- **Per-band nets.** Use `bandNodes(band)` from `tools/cat22-reference/gain-stage-deck.ts`: control, stimulus and output. Do not hard-code net names.
- **Levels.** -45, -40 and -30 dBV; V RMS = 10^(dBV/20); sine amplitude = √2 · V RMS. Frequency 1000 Hz.
- **Window.** 100 cycles, `CV_WINDOW_CYCLES = 100`. Control agreement `CONTROL_AGREEMENT_VOLTS = 0.001`.
- **Settling.** Reuse `windowPair`, `stopSequence`, `isSettled`, `POINTS_PER_CYCLE` and `SAVE_MARGIN_STEPS` from `tools/cat22-reference/settled.ts`. Do not edit settled.ts.
- **Provenance.** As C1-C6 (`writerProvenance`), with:
  - `validationClass` "diagnostic (not fitting data, not an acceptance curve)";
  - `method.analysis` "transient, settled";
  - `method.stimulus` naming the stimulus node (pin 10), the forced node (none), the measured nodes and the termination;
  - `method.settling` stating decision 3 and the window.
- **Resumable runs.**
  - Logs live under `build/cat22-reference/control-voltage/`. Each has a header line, one line per stop, and `<log>.done` when complete.
  - The new measurement files join `TOOL_FILES` in `job-log.ts`. The builder and writer are excluded, as for C1-C6.
  - Launch detached with nohup.
  - **Partial final line.** `readLog` refuses a log whose final line is unterminated, which a kill during an append leaves behind. Recovery is the existing explicit step, documented in the run script's header as in `run-gain-stage-all.sh`: truncate that file to its last complete line, then relaunch. The relaunch re-reads the log strictly. A finished log is never repaired.
  - **Another code state.** A log whose manifest differs is refused, not restarted. Move the old run's four logs and their `.done` markers aside, then launch a fresh four-run batch at HEAD.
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

1. **Window placement.** The trace must be saved from at least 200 cycles before the stop, or the earlier 100-cycle control window falls outside it. Test: `controlVoltageSettings(stop).saveFromSeconds` ≤ stop − 0.2 s for every stop (Task 2).
2. **Zero signal.** Pin 4 and the compressor nets carry no AC at zero drive. A ratio there is a division by near zero, and C3's rule throws on a non-finite change. Test: a zero-signal stop record has null pin-4 and compressor fields, and its verdict uses the control rule alone (Task 2).
3. **Two stops.** The chosen stop needs both rules; C3's stop needs only C3's. Test: when C3's rule holds at 0.5 s and the control rule only at 1 s, the chosen stop is 1 s and C3's stop is 0.5 s (Task 2).
4. **Resume after a kill.** A killed run whose log ends on a complete line must resume at the next unrun stop, and must not run past a settled stop. Test: a run with an injected measure function over a partial log (Task 3).
5. **A log that is not what its name says.** Some logs could pass the four `.done` markers and the shared launch commit, yet distort C3's stop or the rise:
   - a log copied under another run's name;
   - a log missing an earlier stop;
   - a log from two launch commits.

   Tests: the builder refuses each of them (Task 5).

---

### Task 1: Fixture format for diagnostic data

**Files:**
- Modify: `circuits/cat22/reference/format.ts`.
- Test: `tests/circuits/cat22-reference-format.test.ts`.

**Interfaces:**
- Produces:
  - `CURVE_IDS` gains `"control-voltage"`, with `CURVE_COORDINATES["control-voltage"] = ["band", "frequencyHz"]`;
  - `VALIDATION_CLASSES` gains `"diagnostic (not fitting data, not an acceptance curve)"`, exported as `DIAGNOSTIC_CLASS`;
  - `CURVE_CLASSES: Readonly<Partial<Record<CurveId, ValidationClass>>>` = `{ "gain-stage": FITTING_DATA_CLASS, "control-voltage": DIAGNOSTIC_CLASS }`. A curve listed there requires its class and may have no tolerances. A curve not listed requires "Reconstruction agreement" and at least one tolerance. This replaces the `FITTING_DATA_CURVE` checks.

- [ ] **Step 1: Write the failing tests:**
  - `control-voltage fixture with the diagnostic class and no tolerances validates`;
  - `control-voltage fixture with the fitting-data class is refused`;
  - `gain-stage fixture with the diagnostic class is refused`;
  - `C3 fixture with the diagnostic class is refused`.
- [ ] **Step 2: Run `bun test tests/circuits/cat22-reference-format.test.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement.** Error messages name the path and the required class, as the existing validator does.
- [ ] **Step 4: Run `bun run check`.** Expected: PASS, with C1-C6, gain-stage and gain-stage-range still valid.
- [ ] **Step 5: Commit and push.** Message: "Fixture format: a control-voltage curve id for diagnostic data".

### Task 2: Per-stop measurement and stop selection

**Files:**
- Create: `tools/cat22-reference/control-voltage-measure.ts`.
- Test: `tests/circuits/cat22-reference-control-voltage-measure.test.ts`.

**Interfaces:**
- Consumes: `bandNodes`, `GAIN_STAGE_BANDS` and `GainStageBand` (gain-stage-deck.ts); `windowPair`, `stopSequence`, `isSettled`, `POINTS_PER_CYCLE` and `SAVE_MARGIN_STEPS` (settled.ts); `referenceTransientDeck` and `NOMINAL` (network.ts); `measureWindow` and `runTransient`.
- Produces:
  - Constants: `CV_FREQUENCY_HZ = 1000`, `CV_WINDOW_CYCLES = 100`, `CONTROL_AGREEMENT_VOLTS = 0.001`, `CV_DRIVEN_LEVELS_DBV = [-45, -40, -30] as const`.
  - `type ControlVoltageRun = { readonly kind: "zero-signal" } | { readonly kind: "driven"; readonly inputDbv: -45 | -40 | -30 }`.
  - `interface BandStopMeasure`:
    - `band: GainStageBand`;
    - `controlMean`, `controlMeanEarlier`, `controlMin`, `controlMax: number`;
    - `compressorInputRms`, `compressorOutputRms: number | null`.
  - `interface StopRecord`:
    - `stopSeconds: number`;
    - `bands: readonly BandStopMeasure[]` (four, in band order);
    - `pin10Rms`, `pin4Rms`, `pin4GainDb`: `number | null` (the 100-cycle window);
    - `c3RelativeChange`, `c3RuleGainDb`: `number | null` (C3's 20-cycle windows, as `measureStop` in settled.ts).

    Every `null` is exactly the zero-signal run's.
  - `controlVoltageSettings(stopSeconds: number): TransientSettings`:
    - step 1/64000 s, which is also `maxStepSeconds`;
    - `stopSeconds` rounded to whole cycles;
    - `saveFromSeconds = max(0, stop − 2·CV_WINDOW_CYCLES cycles − SAVE_MARGIN_STEPS·step)`.
  - `measureControlVoltageStop(run: ControlVoltageRun, stopSeconds: number): Promise<StopRecord>`. It runs one transient and saves pin 10, pin 4 and every band's control, stimulus and output nets.
  - `interface StopVerdict { c3Settled: boolean | null; maxControlChangeVolts: number; controlSettled: boolean; settled: boolean }`.
  - `stopVerdict(run, record): StopVerdict`. `settled` is `controlSettled` for zero signal, and `c3Settled && controlSettled` for a driven run.
  - `selectStops(run, records: readonly StopRecord[]): { chosen: StopRecord; c3Stop: StopRecord | null; settled: boolean }`:
    - `chosen` is the first settled record, else the last;
    - `c3Stop` is the first with `c3Settled`, and null for zero signal or if none holds;
    - it throws on an empty list.

- [ ] **Step 1: Write the failing tests.** Use synthetic StopRecords except where noted:
  - `save starts at least 200 cycles before every stop` (Review Focus 1);
  - `zero-signal verdict uses the control rule alone` (Review Focus 2);
  - `chosen stop needs both rules; C3's stop needs only C3's` (Review Focus 3);
  - `a control change of exactly 1 mV is not settled`. Agreement is strict, as `isSettled` is;
  - `unsettled at every stop chooses the last, with settled false`;
  - `zero-signal stop has null pin-4 and compressor fields` (real deck, stop 0.5 s, band means finite).
- [ ] **Step 2: Run `bun test tests/circuits/cat22-reference-control-voltage-measure.test.ts`.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the test and `bun run typecheck`.** Expected: PASS. Record the wall time of the real-deck test in the report.
- [ ] **Step 5: Commit and push.** Message: "Control voltage: per-stop measurement and stop selection".

### Task 3: Resumable runs

**Files:**
- Create:
  - `tools/cat22-reference/control-voltage-jobs.ts`;
  - `tools/cat22-reference/run-control-voltage-job.ts`;
  - `tools/cat22-reference/plan-control-voltage-jobs.ts`;
  - `tools/cat22-reference/run-control-voltage-all.sh`.
- Modify: `tools/cat22-reference/job-log.ts` (`TOOL_FILES`).
- Test: `tests/circuits/cat22-reference-control-voltage-jobs.test.ts`.

**Interfaces:**
- Consumes: Task 2; `readLog`, `RecordSchema`, `measurementManifest`, `manifestDifference`, `launchCommit` and `assertMeasurementMatchesCommit` (job-log.ts).
- Produces:
  - `CONTROL_VOLTAGE_OUT_DIR` = `build/cat22-reference/control-voltage`;
  - `planControlVoltageRuns(): readonly ControlVoltageRun[]`: the zero-signal run, then -45, -40 and -30 dBV;
  - `controlVoltageLogPath(run)`: `zero-signal.jsonl`, `minus45dbv.jsonl`, `minus40dbv.jsonl`, `minus30dbv.jsonl`;
  - `controlVoltageSchema(): RecordSchema<StopRecord>`;
  - `runControlVoltageJob(run, launchCommit, deps: { measure: (run, stopSeconds) => Promise<StopRecord> })`:
    - it walks `stopSequence(1000)`, appending one line per stop;
    - it writes `.done` after the first settled stop, or after the last stop;
    - on resume it skips recorded stops, and if the last record is settled it only writes `.done`.
  - The run scripts follow the gain-stage ones:
    - `RUN_JOB_COMMAND` is honoured;
    - the four runs go in parallel (xargs -P 4);
    - they print "finished:" or "FAILED:" lines.
  - The plan script refuses to start while any existing log carries another launch commit, naming the logs, as `assertNoStaleLogs` does for the gain-stage sweep.
  - The script header documents the partial-final-line recovery step (Global Constraints).

- [ ] **Step 1: Write the failing tests:**
  - `plan lists the zero-signal run and the three driven levels`;
  - `run stops after the first settled stop`;
  - `resume skips recorded stops and does not run past a settled stop` (Review Focus 4);
  - `a log with a different manifest refuses to resume`;
  - `plan refuses to start while a log of another launch commit exists`;
  - `TOOL_FILES includes control-voltage-measure, control-voltage-jobs, run-control-voltage-job and plan-control-voltage-jobs`.
- [ ] **Step 2: Run the test.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run `bun run check`.** Expected: PASS.
- [ ] **Step 5: Commit and push.** Message: "Control voltage: resumable runs".

### Task 4: Run

No new code. The controller (or the implementer, if dispatched) runs it detached.

- [ ] **Step 1: Launch at the committed HEAD:** `mkdir -p build/cat22-reference/control-voltage; nohup bash tools/cat22-reference/run-control-voltage-all.sh > build/cat22-reference/control-voltage/run.log 2>&1 &`.
- [ ] **Step 2: Watch the log with bounded waits.**
  - **On a FAILED line,** read it and fix the cause in a reviewed commit. Then move the old run's logs and `.done` markers aside: a log of another launch commit is refused, not restarted. Launch a fresh four-run batch.
  - **On an unterminated final line,** use the recovery step in Global Constraints.
  - **Done** when all four logs have `.done` and the log shows no FAILED.

### Task 5: Builder, fixture and report

**Files:**
- Create: `tools/cat22-reference/control-voltage-fixture.ts` (builder), `tools/cat22-reference/write-control-voltage.ts` (CLI) and `tools/cat22-reference/historical-deck.sh` (deck identity).
- Create: `circuits/cat22/reference/fixtures/control-voltage.json` (generated) and `docs/cat22/control-voltage.md` (report).
- Modify: `circuits/cat22/reference/fixtures/README.md`; `tests/circuits/cat22-reference-fixtures.test.ts`.
- Test: `tests/circuits/cat22-reference-control-voltage-fixture.test.ts`.

**Interfaces:**
- Produces: `buildControlVoltageFixture(dir: string, c3: Fixture, makeProvenance: ProvenanceFactory): Promise<Fixture>`. It:
  - requires all four logs `.done`;
  - requires each log's header job to equal the run its path names;
  - requires each log's stops to be a contiguous, ordered prefix of `stopSequence(1000)`, with no record after the first settled stop. The last stop is either settled or the 4 s stop;
  - requires every record to carry the four bands in band order;
  - requires one shared launch commit and manifest equality, and uses that commit as `measurementCommit`;
  - reads C3's stock 1000 Hz series for the published gains.
- **Fixture content:** one series per band. Coordinates `{ band, frequencyHz: 1000 }`; `variant` "stock"; label "Band n, 1000 Hz". One row per run, zero signal first. Columns:
  - run, inputDbv;
  - controlMeanVolts, controlMinVolts, controlMaxVolts, controlRiseVolts, riseValid, controlChangeVolts;
  - compressorInputRms, compressorOutputRms, compressorGainDb;
  - pin4GainDb, c3RuleGainDb, c3PublishedGainDb;
  - settled, relativeChange, stopSeconds, c3StopSeconds.

  The zero-signal row has null for inputDbv, the rise, riseValid, the compressor and pin-4 fields, and the C3 fields. A driven row whose C3 rule never held has null for c3StopSeconds and c3RuleGainDb.
- **Notes** state:
  - the stimulus node, that no node is forced, the measured nodes per band, and the termination;
  - the window and decision 3's settling rule;
  - each band's unforced operating-point control voltage (`gainStageBaseline`);
  - that the pin-4 columns are the card's and repeat across bands;
  - the pinned C3 artifact: C3.json's blob id, measurementCommit and writerCommit;
  - that the fixture is diagnostic, not fitting data and not an acceptance curve.

- [ ] **Step 1: Write the failing tests:**
  - `builder refuses logs from two launch commits` (Review Focus 5);
  - `builder refuses a driven log copied under another run's name` (Review Focus 5);
  - `builder refuses a completed log missing an earlier stop` (Review Focus 5);
  - `rise is the driven mean minus the zero-signal mean of the same band`;
  - `rise is recorded with riseValid false when the zero-signal run did not settle`;
  - `a driven run whose C3 rule never held keeps its data, with null C3 stop`;
  - `every band has the four runs once` (acceptance c);
  - `zero-signal row carries nulls where not applicable`.
- [ ] **Step 2: Run the test.** Expected: FAIL.
- [ ] **Step 3: Implement. Then commit the code, and run `bun tools/cat22-reference/write-control-voltage.ts` on the clean tree.**
- [ ] **Step 4: Extend `cat22-reference-fixtures.test.ts`** so control-voltage.json validates. Add it to the fixtures README table with its commits and "diagnostic; no tolerance".
- [ ] **Step 4b: Deck identity (acceptance a).** Write `tools/cat22-reference/historical-deck.sh`. It:
  - adds a git worktree at 98fa6eba under `build/cat22-reference/control-voltage/historical/`, and runs `bun install --frozen-lockfile` there;
  - emits, with that commit's `referenceTransientDeck("stock", NOMINAL, …)`, the deck for each driven level at its C3 stop, with C3's `measureStop` settings;
  - emits the launch deck for the same level and stop with `controlVoltageSettings`;
  - writes both under `build/cat22-reference/control-voltage/decks/`, prints their line diff, and removes the worktree.

  Record the diff for each level in the task report.
- [ ] **Step 5: Write `docs/cat22/control-voltage.md`.** It reports:
  - acceptance (a): each level's deck diff, every differing line;
  - acceptance (b): each cell's `c3RuleGainDb` minus C3's published gain, or "not met: C3's rule did not hold by 4 s";
  - acceptance (c): the coverage, and the count of unsettled runs, and the rises with `riseValid` false;
  - the reported items of decision 4;
  - a table of each band's control mean, minimum, maximum and rise per run.

  The report states results against the approved criteria. A criterion that is not met is reported as not met, with the cells. It is not re-scoped or argued away, and the operator decides. It draws no conclusion about acfx's model.
- [ ] **Step 6: Run `bun run check` and `bash tools/cat22-leak-check.sh`.** Expected: PASS and "cat22 leak check: clean".
- [ ] **Step 7: Commit and push.** Message: "Control-voltage fixture and report".
- [ ] **Step 8: Hand-off.** The controller reports the fixture's commit and the acceptance results to the operator. acfx vendors the fixture under its own plan, after the operator approves it here.
