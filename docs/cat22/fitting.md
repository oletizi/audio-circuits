# CAT22 fitting: the Cat. 35 fixtures

The fitting plan fits the 20 compressor AOT values and one shared SPF321_SHUNT parameter set
to the Dolby 360 manual's Cat. 35 levels (src-360-manual pp. 57-58, 61 [ed-360-manual];
`circuits/cat22/fit/cat35.ts`). This document records the fixtures that measure a band, the
DC run they rest on, their measured cost, the termination check that compares them, and
which fixture the fit uses.

Every figure here is Simulated, from models that include Estimated devices (SPF321_SHUNT,
SFD108, the U33 additions). The measurement assumption is `CAT35_MEASUREMENT_ASSUMPTION`
(`cat35.ts`): the mV figures are the RMS of an 850 Hz sine at the drive pin and at the
output pin.

## The fixtures

Code: `circuits/cat22/fit/cat35-harness.ts` (the per-band harness),
`circuits/cat22/fit/cat35-encoder.ts` (the encoder composition),
`circuits/cat22/fit/cat35-measure.ts` (the settled measurement both use),
`circuits/cat22/fit/fet-candidate.ts` (the FET parameters). Tests:
`tests/circuits/cat22-cat35-harness.test.ts`.

### Per-band harness

- **Network.**
  - The band's compressor block, with the candidate's five AOT values (Rn01, Rn02, Rn11,
    Rn12, Rn17).
  - The emitter follower whose base is the drive pin, with the parts of its filter block on
    its emitter net. Its collector is on a rail or ground, which are ideal sources, so no
    part is taken there.

    | Band | Drive pin | Follower | Emitter load |
    | --- | --- | --- | --- |
    | 1 | F | Q182 (BC168) | R186 |
    | 2 | J | Q283 (BC168) | R289 |
    | 3 | M | Q381 (2N4058) | R385 |
    | 4 | S | Q481 (2N4058) | R485 |

  - Not carried on the follower's emitter: R288 (band 1, tp78) and R287 (band 3, tp32).
    These are the band 2 derivation's summing resistors, which belong to another block. The
    termination check measures what leaving them out costs.
  - The model additions (U33) that lie in these parts: Cn00/Cn01 and Cn04/Cn05 of the band,
    and C531/C532.
- **Summing line: loaded as on the card, not clamped.**
  - The summation block and the tone switch on it (`SUMMATION_BLOCKS`), as transcribed.
  - The other three bands' Rn09, each returned to an ideal DC source at that band's output
    DC (`CAT35_OUTPUT_DC`; for the fitted card's gate, `CAT35_FITTED_DC`, "Task 4").
  - Only the band under test is driven, so the other outputs carry no signal. Their output
    impedance is the approximation.
  - No source sits on `summation_common_line`. A test asserts this and that all four Rn09
    are present.
- **Rails.** Ideal, at `CAT22_ENCODER_RAILS`: those the parts use (18 V, 9.1 V, 3.8 V, 3.2 V).
- **Drive.** An ideal source (series 0 ohm) at the drive pin. Sine at 850 Hz, offset
  `CAT35_PIN_DC[band]`, amplitude inputRms x sqrt(2).
- **Output.** The output pin, read at 1e12 ohm.
- **FET.** `withFetCandidate` rewrites the one `.model SPF321_SHUNT` line of the emitted deck.
  - VTO and BETA are set; LAMBDA, CGS and CGD stay as in `SPF321_SHUNT.spice`.
  - It throws unless the deck has exactly one such line.
  - `STAND_IN_FET` is the 2N5457 stand-in, VTO -3.058 and BETA 3.207e-4. It is read from
    `SPF321.spice`, which carries the same derivation `SPF321_SHUNT.spice` carried before the
    fit. Task 2's checks, the R5 DC record and the fit's stage a use it.
  - `modelFileFet()` reads `SPF321_SHUNT.spice`, which carries the fitted FET (VTO -3, BETA
    1.11e-4) since the model update ("The fit record").

### Encoder composition (controller ruling R2)

- **Network.** `cat22Card`, composition "encoder", mode "none", with the model additions.
  - All 20 compressor AOT values are required. The undriven bands' values set their own
    operating points, which reach the common line through their Rn09.
  - R502, R583 and ?M9-1 take their working values (`supplied-basis.ts`).
- **Drive.** An ideal source at the band's drive pin, as in the harness.
  - The card's parts that drive that pin stay connected. An ideal source holds the pin
    whatever they do, so it takes their place for the pin's voltage.
  - Its DC is the pin's own operating-point DC, so their bias is as on the card.
  - The other drive pins are left as the card drives them. Driving pin F or pin M therefore
    also reaches band 2 through the derivation (R288, R287).
- **Elsewhere.** Pin 10 carries no source (R500 and C500 only). Rails are ideal at
  `CAT22_ENCODER_RAILS`. The output pin is read at 1e12 ohm.

### Settling (`cat35-measure.ts`)

- `CAT35_RUN`: initialSeconds 0.5, maxSeconds 4, windowCycles 20, pointsPerCycle 64.
  - The step and the maximum step are both period / 64.
- After the run, the last two windows of 20 cycles each are compared with `measureWindow`.
  - The run is settled when the control line's mean and the output's AC RMS each change by
    less than 0.2%.
  - If not settled, the run is repeated at double the length, up to maxSeconds. After that it
    throws "not settled" with both figures.
- Every trace passes `validateTrace` first.
- The figures reported are the last window's: output AC RMS, output mean and control-line
  mean.
  - The control line is the band's `CAT35_PINS.control`: tp75, tp48, tp29, tp11.

## The pin DC run (controller ruling R5)

`circuits/cat22/fit/cat35-dc.ts` stores the figures as numbers, rounded to the microvolt.

- **Run.** `bun run tools/cat22-cat35-dc-run.ts`: the encoder composition's DC operating
  point.
  - Mode "none", at the stage-a start values (`CAT35_STAGE_A_START`: Rn01 = Rn02 = 100k,
    Rn11 = Rn12 = Rn17 = 10k, all four bands).
  - The stand-in FET; pin 10 at DC 0; ngspice via eecircuit-engine 1.5.8.
  - A test re-runs it and checks the stored record to 1 microvolt.

| Band | Drive pin DC (V) | Output DC (V) |
| --- | --- | --- |
| 1 (F, B) | 10.383216 | 7.478667 |
| 2 (J, H) | 7.630540 | 7.460649 |
| 3 (M, L) | 9.312882 | 7.480137 |
| 4 (S, R) | 9.308527 | 7.480115 |

- `CAT35_SUMMING_DC` (summation_common_line): 7.468958 V. The harness records it but does
  not force it onto the line.
- The drive pins sit before the coupling capacitors Cn00, so the AOT values do not set them.
  The output and common-line DCs do depend on the AOT values. Task 4 re-checked all three
  with the fitted values: the outputs and the common line moved by more than 1%, so the
  fitted card has its own record ("Task 4", below).
- Undriven, each band's follower emitter DC in the harness matches the encoder
  composition's within 0.003%. The test's limit is 2%.

## Cost per measurement (Measured, this machine)

These are wall-clock seconds for one settled measurement, from the termination-check run.

- **Run.** `bun test tests/circuits/cat22-cat35-harness.test.ts`, Apple Silicon (arm64),
  Bun 1.3.8.
- **Settling.** Every run settled at the first length, 0.5 s.

| Band | Condition | Harness (s) | Encoder (s) |
| --- | --- | --- | --- |
| 1 | Gain | 0.54 | 1.82 |
| 1 | Law 2 | 0.48 | 1.89 |
| 2 | Gain | 0.48 | 1.85 |
| 2 | Law 2 | 0.49 | 1.83 |
| 3 | Gain | 0.49 | 1.86 |
| 3 | Law 2 | 0.49 | 1.90 |
| 4 | Gain | 0.49 | 1.84 |
| 4 | Law 2 | 0.49 | 1.83 |

- **Means.** Over all twelve band-condition measurements, the harness takes 0.49 s and the
  encoder composition 1.85 s, a ratio of 3.79. Band 3 Gain at the 10k placeholder: 0.53 s.
- **Run length.** A doubled run costs more: the length doubles each time, up to 4 s.

## Termination check

- **Setup.** The stage-a start values, the stand-in FET, and every band and condition at
  its p. 57 input (Gain 2 mV, Law 1 10 mV, Law 2 50 mV).
- **Comparison.** The harness against the encoder composition.
- **Criterion** (proposed by the plan, approved by the operator): the AC outputs agree within
  0.05 dB, and the output DCs within 10 mV.
- **Result.** It passes:
  - the largest AC difference is 0.0213 dB (band 3, Gain);
  - the largest output-DC difference is 0.01 mV.

| Band | Condition | Harness AC (mV) | Encoder AC (mV) | AC diff (dB) | Harness DC (V) | Encoder DC (V) | DC diff (mV) | Harness control (V) | Encoder control (V) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Gain | 16.7369 | 16.7079 | 0.0151 | 7.4787 | 7.4787 | 0.00 | 3.0711 | 3.0708 |
| 1 | Law 1 | 41.0299 | 41.0453 | -0.0033 | 7.4714 | 7.4714 | -0.01 | 3.2898 | 3.2897 |
| 1 | Law 2 | 39.7329 | 39.7085 | 0.0053 | 7.4688 | 7.4688 | 0.00 | 3.4220 | 3.4217 |
| 2 | Gain | 16.7212 | 16.7213 | -0.0000 | 7.4606 | 7.4606 | 0.00 | 3.0709 | 3.0709 |
| 2 | Law 1 | 43.5504 | 43.5534 | -0.0006 | 7.4591 | 7.4591 | 0.00 | 3.3104 | 3.3104 |
| 2 | Law 2 | 54.8632 | 54.8796 | -0.0026 | 7.4587 | 7.4587 | 0.00 | 3.5505 | 3.5504 |
| 3 | Gain | 16.6843 | 16.6435 | 0.0213 | 7.4801 | 7.4801 | 0.00 | 3.0437 | 3.0434 |
| 3 | Law 1 | 44.2758 | 44.2845 | -0.0017 | 7.4731 | 7.4731 | -0.01 | 3.2870 | 3.2869 |
| 3 | Law 2 | 42.3188 | 42.3128 | 0.0012 | 7.4700 | 7.4700 | 0.00 | 3.4127 | 3.4124 |
| 4 | Gain | 16.6877 | 16.6877 | -0.0000 | 7.4801 | 7.4801 | 0.00 | 3.0437 | 3.0437 |
| 4 | Law 1 | 44.2762 | 44.2762 | -0.0000 | 7.4731 | 7.4731 | 0.00 | 3.2870 | 3.2870 |
| 4 | Law 2 | 42.3216 | 42.3280 | -0.0013 | 7.4700 | 7.4700 | 0.00 | 3.4127 | 3.4127 |

- **Where they differ.** The largest AC differences are in bands 1 and 3. Their drive also
  reaches band 2 through the derivation in the encoder composition, and their followers
  carry R288 or R287 there.
- **What the check covers.** The stage-a start values only, with the 2N5457 stand-in
  (`STAND_IN_FET`), which the test still uses after the model update; it reproduces this
  table. Task 4 re-checks the fitted card in the encoder composition.
- **Not a fit result.** At the start values every Law 1 and Law 2 output is below its
  printed range (55-65 and 67-77 mV); fitting the values is Task 3's work.

## Fixture choice (controller ruling R3)

`CAT35_FIT_FIXTURE = "harness"`. Task 3 fits in the per-band harness.

- **The criterion passes.** At the start values the harness agrees with the encoder
  composition within 0.05 dB AC and 10 mV DC.
- **The encoder composition is not cheap enough to replace it.** It costs 3.79 times the
  harness per measurement; the brief moves the fit to it only when that ratio is below 2.

## The fit run (Task 3)

Driver: `tools/cat22-fit/run.ts` (CLI), `log.ts` (the resumable log), `select.ts` (the FET
grid and its selection), `stage-config.ts` (stage options, start, evaluator, manifest).
Tests: `tests/circuits/cat22-fit-driver.test.ts`.

### How the stages run (controller ruling R6)

- **Order.** Stage a for the four bands (four processes), then stage b (four processes, each
  band refitting at every grid point from its own stage-a best), then the selection, then
  stage c (four processes).
- **Logs.** One append-only JSONL log per band and stage, under `build/cat22-fit/`
  (gitignored), with the process's stdout and stderr beside it (`.out`). The committed
  artifact is `circuits/cat22/fit/cat35-fit-result.json`, not the logs.
- **Resuming.** Re-running a command with the same arguments resumes it: a logged candidate is
  not evaluated again. A changed configuration (any hashed file, the fixture, the engine
  version, CAT35_RUN, the stage options) throws "manifest mismatch" and takes a new log.
- **Hand-over between stages.** Stage b, the selection and stage c each replay the earlier
  stage's log with the current configuration before starting. The replay evaluates nothing;
  it throws if the manifest differs or a candidate is missing, so a stage runs only on a
  finished, matching predecessor.
- **Candidate failures (ruling R7).** Only these are logged and cost +Infinity, matched on the
  messages actually thrown:
  - ngspice non-convergence, from `runTransient`'s "Simulation error:" message: "Timestep too
    small", or a "gmin stepping failed", "source stepping failed" or "Transient op failed"
    operating-point failure;
  - `cat35-measure.ts`'s "not settled";
  - a `validateTrace` rejection ("Trace <node>: ...").

  Any other error stops the process unlogged; a restart retries that candidate.

### Commands and processes

Stage a, launched from the repository root at commit 9803df26 (pids 83053, 83054, 83055,
83056 for bands 1-4):

```
mkdir -p build/cat22-fit
nohup bun tools/cat22-fit/run.ts --stage a --band <n> --log build/cat22-fit/stage-a-band<n>.jsonl \
  > build/cat22-fit/stage-a-band<n>.out 2>&1 &
```

Stage a finished for all four bands (each `.out` ends with its done line). Stage b was
launched after every stage-a done marker, at commit fe56d0e3, with pids 86815, 86816, 86817
and 86818 for bands 1-4:

```
nohup bun tools/cat22-fit/run.ts --stage b --band <n> --log build/cat22-fit/stage-b-band<n>.jsonl \
  --from build/cat22-fit/stage-a-band<n>.jsonl > build/cat22-fit/stage-b-band<n>.out 2>&1 &
```

Stage b finished for all four bands. The selection then ran in the foreground, after every
stage-b done marker:

```
bun tools/cat22-fit/run.ts --stage select --out build/cat22-fit/selection.json \
  --logs build/cat22-fit/stage-b-band1.jsonl,build/cat22-fit/stage-b-band2.jsonl,build/cat22-fit/stage-b-band3.jsonl,build/cat22-fit/stage-b-band4.jsonl
```

It chose VTO -3 V, IDSS 1 mA (BETA 1.111e-4). The grid table goes into the fit record at
Step 7. Stage c was launched at that FET, at commit 4436175a, with pids 97558, 97559, 97560
and 97561 for bands 1-4:

```
nohup bun tools/cat22-fit/run.ts --stage c --band <n> --log build/cat22-fit/stage-c-band<n>.jsonl \
  --from build/cat22-fit/stage-b-band<n>.jsonl --selection build/cat22-fit/selection.json \
  > build/cat22-fit/stage-c-band<n>.out 2>&1 &
```

Run in the foreground, the stages take the same arguments without `nohup` and the redirect.
A finished band stage prints a last line `{"done":true,...}` with each point's best candidate
and its Nelder-Mead status (`fit-convergence.md`).

### Procedure points

- Each stage was started only after every predecessor's done marker. A replay's read can
  truncate a cut last line, so a replay must not read a live log.
- **`run.ts`, `log.ts` and `stage-config.ts` are not hashed into the manifest**, nor are
  `select.ts`, `shape.ts` and `extract.ts`. A change to them does not throw "manifest
  mismatch". So a run's logs must not be replayed or resumed across a change to these files:
  a changed driver could propose different candidates or rank them differently without
  being detected. Start a new log instead.
- After the model update (below), `SPF321_SHUNT.spice`, which is hashed, differs from the
  logs' manifests. The logs of this run therefore no longer replay. The result was extracted
  before the model was edited.

## The fit record (Task 3)

Every figure here is Simulated, in the per-band harness, from models that include Estimated
devices.

`tools/cat22-fit/extract.ts` wrote `circuits/cat22/fit/cat35-fit-result.json` from the stage
logs at commit a3fb18bc, before any hashed file was edited. It checks each log's manifest
against the configuration first.

### Stage costs

Each band's best by `compareCandidates`; stage b at the chosen grid point. "cap": stopped at
the budget unconverged (300 in a and c, 100 per point in b; all points: `fit-convergence.md`).

| Band | Stage a: cost, violation (evaluations) | Stage b at chosen FET: cost, violation (evaluations there / in all) | Stage c: cost, violation (evaluations) |
| --- | --- | --- | --- |
| 1 | 123.26, 1.142 (300, cap) | 1.148, 0 (95, converged / 1795) | 0.527, 0 (300, cap) |
| 2 | 1.044, 0 (237, converged) | 173.43, 1.639 (100, cap / 1768) | 171.91, 1.622 (230, converged) |
| 3 | 121.41, 1.124 (247, converged) | 1.226, 0 (87, converged / 1784) | 0.630, 0 (230, converged) |
| 4 | 121.34, 1.124 (258, converged) | 1.224, 0 (93, converged / 1793) | 0.629, 0 (215, converged) |

- Candidate failures: 2 in band 1's stage-b log, none elsewhere.
- Stage a, with the stand-in FET: in bands 1, 3 and 4, Law 1 was above its range (69.4 mV),
  Law 2 below its range (63.8 mV), and Gain just above its range (18.07 mV), so Law 1 sat
  above Law 2. Band 2 was feasible.

### Grid table (stage b)

Ranked by feasible bands, then the summed violation of the infeasible bands, then the summed
cost. The last column gives each band's best at that point, F (feasible) or x (infeasible),
with its violation.

| Rank | VTO (V) | IDSS (mA) | BETA | Feasible bands | Summed violation | Summed cost | Bands 1 / 2 / 3 / 4 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | -3 | 1 | 1.111e-4 | 3 | 1.639 | 177.03 | F/0 x/1.64 F/0 F/0 |
| 2 | -2 | 1 | 2.500e-4 | 1 | 1.721 | 190.77 | x/0.651 F/0 x/0.594 x/0.477 |
| 3 | -3 | 3 | 3.333e-4 | 1 | 3.781 | 406.36 | x/1.27 F/0 x/1.25 x/1.26 |
| 4 | -3 | 5 | 5.556e-4 | 1 | 8.592 | 897.53 | x/2.88 F/0 x/2.85 x/2.86 |
| 5 | -2 | 3 | 7.500e-4 | 1 | 11.30 | 1167.2 | x/3.80 F/0 x/3.75 x/3.75 |
| 6 | -2 | 5 | 1.250e-3 | 1 | 14.35 | 1478.2 | x/4.82 F/0 x/4.76 x/4.77 |
| 7 | -4 | 3 | 1.875e-4 | 0 | 3.165 | 357.51 | x/1.05 x/0.268 x/0.930 x/0.922 |
| 8 | -1 | 3 | 3.000e-3 | 0 | 6.535 | 692.86 | x/5.58 x/0.267 x/0.293 x/0.397 |
| 9 | -4 | 5 | 3.125e-4 | 0 | 6.824 | 735.80 | x/2.22 x/0.441 x/2.08 x/2.08 |
| 10 | -1 | 1 | 1.000e-3 | 0 | 7.297 | 776.71 | x/4.58 x/0.281 x/2.11 x/0.330 |
| 11 | -1 | 5 | 5.000e-3 | 0 | 11.69 | 1224.8 | x/5.60 x/0.265 x/5.54 x/0.288 |
| 12 | -4 | 1 | 6.250e-5 | 0 | 15.08 | 1569.3 | x/0.662 x/13.2 x/0.587 x/0.617 |
| 13 | -5 | 3 | 1.200e-4 | 0 | 52.30 | 5371.8 | x/15.4 x/6.24 x/15.3 x/15.3 |
| 14 | -5 | 1 | 4.000e-5 | 0 | 78.36 | 8017.9 | x/15.1 x/33.7 x/14.8 x/14.8 |
| 15 | -5 | 5 | 2.000e-4 | 0 | 83.17 | 8492.1 | x/26.0 x/5.59 x/25.8 x/25.8 |
| 16 | -6 | 5 | 1.389e-4 | 0 | 123.7 | 12624 | x/20.5 x/62.7 x/20.2 x/20.2 |
| 17 | -6 | 3 | 8.333e-5 | 0 | 170.9 | 17402 | x/31.3 x/77.6 x/31.0 x/31.0 |
| 18 | -6 | 1 | 2.778e-5 | 0 | 406.5 | 41258 | x/99.9 x/106 x/100 x/100 |

- **Chosen: VTO -3 V, IDSS 1 mA, BETA 1.111e-4,** the only point with three feasible bands.
  No point of the 18-point grid, at 100 evaluations per point, made all four feasible; 67 of
  the 72 searches stopped at that cap unconverged (`fit-convergence.md`).
- At the five points ranked 2-6, only band 2 was found feasible. Within this budget the
  shared FET appears to trade band 2 against the others. Off-grid, IDSS 1.5 mA is jointly
  feasible (`band2-evidence.md`).
- The chosen point is on the grid's IDSS edge: 1 mA is the 2N5457 datasheet minimum
  (`select.ts`). The best found for bands 1, 3, 4 improves as IDSS falls (VTO -3 V: 2.88 / 1.27 /
  0 at 5 / 3 / 1 mA for band 1; 2.85 / 1.25 / 0 for band 3; 2.86 / 1.26 / 0 for band 4).
- Search bounds: at the chosen point no band's best has a value on a bound. At other points
  a value sat on a bound at 4 of 18 points (bands 1, 2, 3) and at 5 of 18 points (band 4).

### Result and the values that ship

`fitted-values.ts` carries each band's stage-c result rounded to 3 significant figures, and
the FET rounded to VTO -3 V, BETA 1.11e-4, which is also in `SPF321_SHUNT.spice`.
`assertInterior` holds on every value.

| Band | Rn01 | Rn02 | Rn11 | Rn12 | Rn17 | Rn01‖Rn02 | Rn11‖Rn12 | Rn17‖Rn18 (681) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 76.8k | 122k | 7.82M | 225k | 8.13k | 47.1k | 219k | 628.4 |
| 2 | 130k | 80.1k | 171 | 2.29M | 753k | 49.6k | 171 | 680.4 |
| 3 | 86.7k | 99.5k | 290k | 814k | 7.20k | 46.3k | 214k | 622.2 |
| 4 | 76.8k | 116k | 7.63M | 225k | 7.18k | 46.2k | 219k | 622.0 |

- **Only the parallel equivalents are determined.** Rn01 and Rn02 both run from the bias base
  to ground, Rn11 and Rn12 both from the gate divider to the control line, and Rn17 sits
  beside Rn18 (`sheet/compressors.ts`; `transcription.md`, "The circuit, band 1"). Cat. 35
  determines Rn01‖Rn02, Rn11‖Rn12 and Rn17 per band; each pair's split is undetermined and
  arbitrary as shipped. R111 7.82M and R411 7.63M are one such split, not a near-bound value.
  These two flat directions plausibly explain band 1 reaching the 300-evaluation cap in
  stages a and c (`fit-convergence.md`). Equivalents from the unrounded `ohms`; the rounded
  values agree to the figures shown.

### Gate (operator decision 4), on the rounded values and FET

`tests/circuits/cat22-fitted.test.ts`. The output must land inside the AC range (Gain 16-18,
Law 1 55-65, Law 2 67-77 mV) and the output-DC range (6-8 V). The table is at the R5 record
(the harness as the fit ran it). Since Task 4 the test runs at the fitted card's own DC
record; the result is the same ("Task 4", below).

| Band | Gain AC (mV) | Law 1 AC (mV) | Law 2 AC (mV) | Output DC (V) | Gate |
| --- | --- | --- | --- | --- | --- |
| 1 | 16.940 | 59.382 | 71.941 | 7.377-7.387 | passes |
| 2 | 15.813 (low) | 51.980 (low) | 82.931 (high) | 7.446-7.448 | **fails, all three conditions on AC** |
| 3 | 17.027 | 59.687 | 71.897 | 7.351-7.361 | passes |
| 4 | 17.034 | 59.508 | 71.906 | 7.347-7.357 | passes |

**Band 2.** Its result is its best candidate by `compareCandidates` (violation 1.622) and is
committed as it is: bounds, start values, weights, ranges and grid are unchanged. The gate is
red for band 2.
- Its AC residuals (-1 and +1 are the range ends) are -1.20 (Gain), -1.66 (Law 1) and +2.07
  (Law 2): too little compression between 10 and 50 mV in. The output DC is in range.
- At five other grid points band 2 was feasible, but there the other three bands were not.
- **Both gain-law knobs are at their effective stops.** Band 2's R208 is 10K against 47K in
  bands 1, 3 and 4 (`transcription.md`, `manuals.md`, "Compressors"). R211‖R212 171 ohm
  against R210 2.7M gives a gate-divider ratio of 0.99994, the most coupling the topology
  allows; R217 753k beside R218 681 gives 680.4 ohm, so R217 is effectively open. Whether
  band 2 is infeasible at this FET or the search stopped short is not separated (stage b hit
  its cap here; stage c converged locally). A diagnostic that would separate them is offered,
  not run (`reference-curve-proposal.md`, option (a)).

### Records (logged, not asserted)

Control DC (V), against the targets 3.1 (Gain), 3.5 (Law 1) and 3.7 (Law 2), which have no
printed tolerance:

| Band | Gain | Law 1 | Law 2 |
| --- | --- | --- | --- |
| 1 | 3.0764 | 3.4481 | 3.7034 |
| 2 | 3.0644 | 3.3808 | 3.7940 |
| 3 | 3.0499 | 3.4199 | 3.6697 |
| 4 | 3.0500 | 3.4185 | 3.6700 |

p. 68 check (operator decision 1): Law 2 at 40 mV in, and Law 1's output against p. 68's
55-63 mV.

| Band | Law 2 at 40 mV: AC (mV) | Output DC (V) | Control (V) | Law 1 AC (mV) against 55-63 |
| --- | --- | --- | --- | --- |
| 1 | 70.490 | 7.377 | 3.654 | 59.382, inside |
| 2 | 77.676 | 7.446 | 3.711 | 51.980, outside |
| 3 | 70.306 | 7.351 | 3.620 | 59.687, inside |
| 4 | 70.330 | 7.347 | 3.620 | 59.508, inside |

### Shape check (G1, G3)

`tools/cat22-fit/shape.ts`, on each band's stage-c result. G1: the output rises across Gain,
Law 1 and Law 2, and the incremental gain falls. G3 as run: the control DC rises. That is not
G3's observable: the sketch is the differential (side-chain) component against input, which is
the band output AC. G2 is the decoder sketch and does not apply to an encoder fit.

| Band | Output rises | Incremental gain, Gain to Law 1 then Law 1 to Law 2 (V/V) | Control rises | G1 | G3 |
| --- | --- | --- | --- | --- | --- |
| 1 | yes | 5.29 then 0.31 | yes | passes | passes |
| 2 | yes | 4.53 then 0.77 | yes | passes | passes |
| 3 | yes | 5.33 then 0.31 | yes | passes | passes |
| 4 | yes | 5.31 then 0.31 | yes | passes | passes |

The shape check influenced no fitted value, and for a feasible candidate it cannot: the AC
windows are ordered and disjoint, so the output rises and the incremental gain falls (at
least 4.6, then at most 0.55 V/V); G3's output-AC form is implied likewise. Control DC is a Cat. 35 diagnostic
and soft target, not a G3 comparison. Only the printed ranges acted on selection; G1 (pc-01,
pc-04, pc-07) and G3 (pc-03, pc-06, pc-09) stay descriptive, and no `informedBy` names them.

## Task 4: the fitted card in the whole encoder

Every figure is Simulated, from models that include Estimated devices.
`tests/circuits/cat22-encoder-fitted.test.ts` and `-fixture.ts`.
- **Network.** `cat22Card({ supplied: CAT22_SUPPLIED, composition: "encoder", mode, bandsOff: [] })`;
  mode "none" for the gate, as in Task 2. The fitted FET.
- **Why mode "none" for the gate.** Cat. 35 drives one band's compressor, and the record
  link (pin 8 to pin 7) is downstream of its output (controller ruling).
- **Pin 10** is held by an ideal source at 0 V.
- **Drive** as in Task 2 (`measureSettled`, `CAT35_RUN`), offset at the fitted card's pin DC.

### The stage-a record's drift at the fitted values (a result)

The R5 record (`cat35-dc.ts`, stage-a start values, stand-in FET) against the encoder
operating point at the fitted values and the fitted FET (`cat35EncoderOperatingPoint`). The
first run of Task 4's 1% re-check was made against this record:

| Band | Drive pin: R5 / fitted (V), difference | Output: R5 / fitted (V), difference |
| --- | --- | --- |
| 1 | 10.383216 / 10.383172, 0.0004% | 7.478667 / 7.386616, **1.23%** |
| 2 | 7.630540 / 7.630534, 0.0001% | 7.460649 / 7.447276, 0.18% |
| 3 | 9.312882 / 9.312792, 0.0010% | 7.480137 / 7.360993, **1.59%** |
| 4 | 9.308527 / 9.308435, 0.0010% | 7.480115 / 7.356756, **1.65%** |

The common line is 7.468958 / 7.378603 V, **1.21%**. So at the fitted values the stage-a
record drifts by more than 1% on the outputs of bands 1, 3 and 4 (1.23 / 1.59 / 1.65%) and
on the summing DC (1.21%). The drive pins stay within 0.001%.

**Step 3, recompute.** The fitted card's record is `CAT35_FITTED_DC`
(`circuits/cat22/fit/cat35-dc-fitted.ts`). Its producer is
`bun run tools/cat22-cat35-dc-run.ts --fitted`, and a test re-runs it to 1 µV: record
precision (the record is stored to the µV), not a check of circuit behaviour.
- **The plan's 1% re-check failed** (table above); per Task 4 Step 3 the record was recomputed
  and the gate re-run, which moved it by at most 0.020 mV; the discharge of that check by the
  recompute path is put to the operator for ratification. (A 1% test of `CAT35_FITTED_DC`
  against the operating point it was produced from was tautological and is removed.)
- The stage-a (R5) record is unchanged and stays the basis of Task 2's checks and of the fit.
- The harness takes its DC record by name: `cat35HarnessFixture` and `measureCat35*` keep
  `CAT35_R5_DC`; `cat35HarnessFixtureAt` and `measureCat35At` take a record.
  `cat22-fitted.test.ts` (Task 3's gate) uses `CAT35_FITTED_DC`.

Task 3's gate, re-run at the fitted record: bands 1, 3 and 4 pass, and band 2 fails all three
conditions on AC, as at the R5 record. The largest AC move is 0.020 mV (band 4 Law 2, 71.906
to 71.926 mV); the control DCs did not move at the printed 0.1 mV, and the p. 68 AC figures
moved by at most 0.002 mV. **Controller ruling: no refit:** no band's pass or fail changes.

### Cat. 35 gate in the whole encoder

Encoder composition against the harness, both at `CAT35_FITTED_DC`, AC in mV:

| Band | Gain: encoder / harness | Law 1 | Law 2 | Output DC, encoder (V) | Gate |
| --- | --- | --- | --- | --- | --- |
| 1 | 16.912 / 16.941 | 59.346 / 59.384 | 71.885 / 71.954 | 7.377-7.387 | passes |
| 2 | 15.814 / 15.814 (low) | 51.986 / 51.981 (low) | 82.949 / 82.933 (high) | 7.445-7.447 | **fails, all three on AC** |
| 3 | 16.987 / 17.028 | 59.611 / 59.689 | 71.796 / 71.900 | 7.351-7.361 | passes |
| 4 | 17.035 / 17.035 | 59.514 / 59.510 | 71.940 / 71.926 | 7.347-7.357 | passes |

- The encoder agrees with the harness within 0.021 dB (band 3, Gain), inside Task 2's
  termination criterion of 0.05 dB. Output DCs agree within 0.1 mV.
- Control DC in the encoder: within 0.8 mV of the harness. For example, band 1 gives 3.0762,
  3.4475 and 3.7030 V.
- Band 2 is red in the encoder as in the harness. No band that passes in the harness fails in
  the encoder.
- Every run settled at 0.5 s, in 2.4-3.4 s of wall-clock time each.

### Routing (U36) and diagnostics

Pin 10 to pin 4 at 1 kHz, small signal: 4.9882 in mode record and 1.6786 in mode none,
**9.460 dB** apart. That is more than 1 dB, so U36 is closed (`unresolved-card-model.md`).
The diagnostics (shunt FETs off at rest, pin 8 / pin 10, tp60 2.993 V, compressor output
DCs) are in `encoder-bias-diagnostic.md`, "Fitted values".
