# CAT22 fitting: the held-out G4 comparison

The fitting plan (Task 5) compares the fitted CAT22 card's static boost with G4, the one
digitizable published curve, which was held out of the fit (`decision.md`, operator
decision 3, option (a)). G4 is pc-10: `src-ew-1969-eargle` (Electronics World, May 1969),
Fig. 3, PDF p. 32 (magazine p. 34) [host-a301] (`published-curves.md`). It draws three
curves of an A301: A compression (record), B expansion (playback), C net. The axes carry
ticks every 10 dB; no frequency is stated. This comparison uses curve A.

There is no pass/fail. The differences are reported next to a tolerance proposed before the
comparison was run.

## State of the card compared

The card is compared as fitted (`circuits/cat22/fitted-values.ts`, CAT22_SUPPLIED, with the
fitted FET in `lib/sim/models/SPF321_SHUNT.spice`; `fitting.md`), band 2 included:

- Bands 1, 3 and 4 pass the Cat. 35 printed ranges.
- Band 2 fails them. It compresses too little: AC 15.81 / 51.98 / 82.93 mV against
  16-18 / 55-65 / 67-77 mV (Gain, Law 1, Law 2).

G4 informs no fitted value.

## Definitions (fixed by the plan before any comparison)

- **Boost.** At an input level, boost is 20 log10 of the pin 4 RMS with `bandsOff: []` over
  the pin 4 RMS with `bandsOff: [1, 2, 3, 4]`, both in mode `"record"` with the same pin 10
  drive. The all-off card is decision 5's "off" rule applied to every band, which leaves the
  direct path. For G4's curve A, boost is output minus input, in dB, at each digitized input.
- **Frequency.** 1 kHz, inside the A301's stated uniform 10 dB region below 5 kHz
  (`src-audio-1968-dolby`, June 1968).
- **Sweep.** Pin 10 from 1 mV to 3 V RMS in 2.5 dB steps, with `runLevelSweep` and settled
  windows.
- **Metrics, offset-invariant.** G4's input reference is not known, so no axis offset is
  fitted. Each metric is read from one curve on its own input axis
  (`tools/cat22-fit/g4-compare.ts`, tested in `tests/circuits/cat22-g4-metrics.test.ts`):
  - **B0:** the low-level boost, the mean over the lowest 10 dB of the curve's input.
  - **The 50% point:** the input where the boost first falls to B0/2, by linear
    interpolation.
  - **Width:** the input span from the 90% to the 10% boost point (each the first input where
    the boost falls to that fraction of B0, by linear interpolation).
  - **The boost at -20, -10, 0 and +10 dB from the 50% point**, wherever both curves cover
    it, by linear interpolation. Its difference between the curves is the plan's dB.

## Digitization of curve A (two passes)

The points are copyrighted expression of the figure and stay in the private sources
repository (`oletizi/cat22-sources`, `digitized/pc-10-curve-a.json` and
`digitized/pc-10-curve-a-pass2.json`, with the scripts that make them and
`digitized/run-g4-passes.sh`, which reproduces both). The scan was rendered only into a
session scratch directory. No point is copied here.

Calibration, in each pass, from that pass's own rendering (`g4_calibrate.py`):

- The top border (the input axis) and the right border (the output axis) are each fitted by
  least squares to the centre of the border's dark run, column by column or row by row.
  Runs longer than 1.5 times the median (a tick, a curve or a label touching the border) are
  left out.
- A pixel is written in the coordinates of the two border lines (origin at their
  intersection), which takes out a slight rotation or shear of the scan.
- The input ticks (-40, -30, -20, -10 dB) and the output ticks (-10, -20, -30, -40 dB) are
  found as dark runs on a line parallel to each border, just inside it.
- Input dB and output dB are each a least-squares linear map from the border coordinate,
  fitted to that axis's four ticks.

Tracing (`g4_trace.py`): the dark run nearest the prediction from the last two picks is
taken, and its centre is the pick. A run longer than 1.6 times the median of the last 25 is
dropped (the "compressor action" arrowhead, the dashed 10 dB marker, curve C where the curves
converge). Picks within 0.02 in of the low-level end are dropped (the stroke's end-cap and
the label's leader). Toward the corner where A, B and C converge, past the last centre pick,
the pick is the merged region's upper (by column) or left (by row) edge plus half the
stroke's run; this stops 0.04 in from the corner. The kept points are the picks nearest each
0.5 dB of input.

| | Pass 1 | Pass 2 |
| --- | --- | --- |
| Rendering | 400 dpi, its own crop | 600 dpi, a different crop |
| Calibration | found in the 400 dpi pixels | found afresh in the 600 dpi pixels; no pass-1 coordinate reused |
| Trace | column by column (the curve's height at each x) | row by row (the curve's x at each height) |
| Kept points | 107, one per 0.5 dB | 106, one per 0.5 dB |
| Input covered | about -54 to -1 dB | about -54 to -1 dB |
| Tick residual, input axis (dB) | -0.046, 0.079, -0.017, -0.015 | -0.052, 0.092, -0.026, -0.013 |
| Tick residual, output axis (dB) | 0.005, -0.002, -0.010, 0.007 | 0.002, 0.003, -0.012, 0.007 |

The figure supports one point per 0.5 dB of input over its whole span, more than the plan's
one per 2.5 dB. Near the corner the curves merge: the last point traced from curve A's own
centre lies near -4 dB of input in both passes (boost about 1 dB), and the points above it
come from the edge rule. The 10% point (boost about 1 dB) sits at that boundary, so the
width depends on where the centre trace ends.

## Digitization uncertainty (measured)

Each metric's difference between the two passes:

| Metric | Pass 1 - pass 2 |
| --- | --- |
| B0 (dB) | -0.035 |
| 50% point (dB of input) | 0.107 |
| Width, 90% to 10% (dB of input) | 0.090 |
| Boost at 50% point -20 dB (dB) | -0.040 |
| Boost at 50% point -10 dB (dB) | 0.027 |
| Boost at 50% point +0 dB (dB) | -0.018 |
| Boost at 50% point +10 dB (dB) | 0.038 |

The largest tick residual over both passes is 0.092 dB on the input axis and 0.012 dB on the
output axis.

What these figures do not cover:

- The two passes share the scan, the threshold and the tracing rules, so they are not fully
  independent; the difference measures the rendering, the calibration and the scan direction.
- The draftsman's accuracy in drawing the figure is not measured, and no record gives it.

## Model-difference allowance

No allowance can be argued. G4 is an A301; the comparison is of a CAT22. The records hold no
documented circuit difference between the A301's compressor and the CAT22's with a figure
that would bear on the static boost: the A301 circuit was not traced (`host-a301`;
`modification.md`), and the A301 statements held (`src-audio-1968-dolby`, June 1968) describe
the same band edges, 12 dB/octave filters for bands 1, 3 and 4, and the same complementary
band-2 approach (`manuals.md`). None gives a figure for a difference in the compressors. The
tolerance is the digitization uncertainty alone.

## Proposed G4 tolerance

**Proposed, for operator approval, set before the comparison.** No simulated sweep had been
run, and no simulated metric computed, when this section was written and committed.

Rule: for each metric, the absolute difference between the two passes, plus the largest
tick residual (over both passes) on each axis the metric is read from. The 50% point and the
width are read on the input axis (0.092 dB). B0 and the boost at an offset are output minus
input, so they take both axes (0.092 + 0.012 = 0.104 dB). The width is a difference of two
inputs read through the same linear map; the residual is counted once.

| Metric | Pass difference | Residual added | Proposed tolerance |
| --- | --- | --- | --- |
| B0 | 0.035 dB | 0.104 dB | 0.139 dB |
| 50% point | 0.107 dB | 0.092 dB | 0.199 dB of input |
| Width, 90% to 10% | 0.090 dB | 0.092 dB | 0.182 dB of input |
| Boost at 50% point -20 dB | 0.040 dB | 0.104 dB | 0.144 dB |
| Boost at 50% point -10 dB | 0.027 dB | 0.104 dB | 0.131 dB |
| Boost at 50% point +0 dB | 0.018 dB | 0.104 dB | 0.122 dB |
| Boost at 50% point +10 dB | 0.038 dB | 0.104 dB | 0.142 dB |

This tolerance is the digitization uncertainty only. It says how far apart two readings of
the same drawing come; it does not say how closely a CAT22 should track a drawn A301
characteristic. It is not revised after the comparison.

The tolerance was committed in 2305bf71. The sweep script (bce90899) and every simulated
figure below come after it.

## The simulated sweep

Code: `tools/cat22-fit/g4-sweep.ts`. Record: `circuits/cat22/fit/g4-sim-boost.json` (every
level's on and off figures, and the boost curve). Validation class: **Held-out published
measurement** (the figures are Simulated, from models that include Estimated devices).

- **Network.** `cat22Card({ supplied: CAT22_SUPPLIED, composition: "encoder", mode: "record",
  bandsOff })`, with bandsOff `[]` and `[1, 2, 3, 4]`; the fitted FET from
  `SPF321_SHUNT.spice`.
- **Drive.** Pin 10, an ideal source (series 0 ohm, offset 0 V), as the fitted encoder
  fixture holds pin 10; a 1 kHz sine. Pin 4 read at 1e12 ohm; rails ideal at
  CAT22_ENCODER_RAILS.
- **Levels.** 1 mV RMS times 10^(2.5k/20) for k = 0 to 27 (up to 2.371 V), then 3 V RMS: 29
  levels per configuration, 58 in all. The simulated input axis is dB re 1 V RMS at pin 10.
- **Settled windows.** Each level runs through `runLevelSweep` twice, with the 20-cycle
  window ending at the stop time and 20 cycles before it, 64 points per cycle. It is settled
  when the pin 4 AC RMS of the two windows differs by less than 0.2% (the Cat. 35 rule);
  otherwise the stop time doubles from 0.5 s up to 4 s. Every level settled at 0.5 s; the
  largest change between the windows was 1.26e-4 (0.0126%). Wall-clock: 3.9 to 6.9 s per
  level, 264 s in all.

What the sweep shows, beside the metrics:

- With every band off, the gain from pin 10 to pin 4 is 4.489 to 4.496 dB over the whole
  sweep (a spread of 0.007 dB, the lowest at 3 V RMS).
- The boost at the lowest levels is 9.46 dB (B0 9.462 dB).
- Above about -10 dB re 1 V the simulated boost does not reach 0. It stays between 0.096 and
  0.177 dB up to 3 V RMS, and is not monotonic there: it rises from 0.096 dB (-7.5 dB re 1 V)
  to 0.177 dB (+2.5 dB re 1 V) and falls again.

## Comparison

G4 is digitization pass 1 (`pc-10-curve-a.json`); pass 2 is shown beside it. Differences are
simulated minus G4. G4's input axis has an unknown reference, so the 50% point's difference
is the offset between the two input axes, not a difference in shape; it is reported because
the boosts at the offsets are read from it.

| Metric | Simulated | G4 pass 1 | G4 pass 2 | Sim - pass 1 | Sim - pass 2 | Proposed tolerance |
| --- | --- | --- | --- | --- | --- | --- |
| B0 (dB) | 9.462 | 9.952 | 9.987 | -0.489 | -0.525 | 0.139 |
| 50% point (dB of input, own axis) | -36.329 | -16.102 | -16.208 | -20.227 | -20.120 | 0.199 |
| Width, 90% to 10% (dB of input) | 20.554 | 20.985 | 20.895 | -0.431 | -0.341 | 0.182 |
| Boost at 50% point -20 dB (dB) | 9.462 | 9.815 | 9.855 | -0.353 | -0.393 | 0.144 |
| Boost at 50% point -10 dB (dB) | 9.249 | 9.296 | 9.269 | -0.047 | -0.020 | 0.131 |
| Boost at 50% point +0 dB (dB) | 4.731 | 4.976 | 4.994 | -0.245 | -0.262 | 0.122 |
| Boost at 50% point +10 dB (dB) | 1.430 | 1.393 | 1.354 | 0.038 | 0.076 | 0.142 |

Both curves cover all four offsets. The 90% and 10% points: simulated -44.098 and -23.544 dB
re 1 V; G4 pass 1 -24.991 and -4.006 dB on its own axis.

Against the proposed tolerance:

- B0, the width, and the boosts at -20 dB and at the 50% point itself differ by more than it.
  The simulated card boosts about 0.5 dB less at low level than G4 draws, and its transition
  is about 0.3 to 0.4 dB narrower. The difference at the 50% point is half the B0 difference
  by construction (both boosts there are B0/2).
- The boosts at -10 dB and +10 dB from the 50% point differ by less than it.
- Not compared: the 50% point (no common reference).

## The refitted card

The card was refitted (`refit.md`): VTO -3 V, IDSS 1.5 mA, BETA
1.67E-4 (`circuits/cat22/fitted-values.ts`, with `SPF321_SHUNT.spice`). This section repeats
the sweep and the comparison on it. Nothing else changed: the definitions, the digitization,
the metric code and the proposed tolerance are those above, and the tolerance is quoted
unchanged.

**This is the second comparison against the same digitization.** The refit was chosen from
Cat. 35 alone, through the evidence run and decisions 1 to 5; the evidence run read no G4
figure, so G4 informed no fitted value. But the G4 curve had already been compared once, with
the original fit, so this is not a fresh held-out check. It reports where the refitted card
stands against a curve that was seen before. No pass/fail is given and the tolerance is not
revised.

The simulated sweep, as above: `tools/cat22-fit/g4-sweep.ts`, the same 58 levels. Record:
`circuits/cat22/fit/g4-sim-boost-refit.json` (written with `--curve`; the original's record,
`g4-sim-boost.json`, is unchanged). Validation class: **Held-out published measurement
(second comparison; not a fresh held-out check)** (the figures are Simulated, from models that
include Estimated devices).

- **Settled windows.** Every level settled at 0.5 s; the largest change between the windows
  was 1.48e-4 (0.0148%). Wall-clock: 4.6 to 7.9 s per level, 307 s in all.
- **All-off gain.** With every band off, the gain from pin 10 to pin 4 is 4.489 to 4.496 dB
  over the whole sweep (a spread of 0.007 dB, the lowest at 3 V RMS).
- **B0.** 9.707 dB (the original 9.462 dB).
- **High-level boost.** The simulated boost does not stay above 0. From -12.5 dB re 1 V it
  is slightly negative, down to -0.074 dB at -7.5 dB re 1 V, crosses 0 near 0 dB re 1 V, and
  reaches 0.135 dB at +5 dB re 1 V (0.118 dB at 3 V RMS). The original stayed between 0.096
  and 0.177 dB there.

Differences are simulated minus G4, G4 being digitization pass 1 (`pc-10-curve-a.json`) and
pass 2 (`pc-10-curve-a-pass2.json`). The 50% point is the offset between two input axes, as
above, and is not compared.

| Metric | Refit | G4 pass 1 | G4 pass 2 | Refit - pass 1 | Refit - pass 2 | Original - pass 1 | Original - pass 2 | Proposed tolerance |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B0 (dB) | 9.707 | 9.952 | 9.987 | -0.245 | -0.280 | -0.489 | -0.525 | 0.139 |
| 50% point (dB of input, own axis) | -36.435 | -16.102 | -16.208 | -20.334 | -20.227 | -20.227 | -20.120 | 0.199 |
| Width, 90% to 10% (dB of input) | 16.993 | 20.985 | 20.895 | -3.993 | -3.902 | -0.431 | -0.341 | 0.182 |
| Boost at 50% point -20 dB (dB) | 9.707 | 9.815 | 9.855 | -0.108 | -0.148 | -0.353 | -0.393 | 0.144 |
| Boost at 50% point -10 dB (dB) | 9.705 | 9.296 | 9.269 | 0.409 | 0.436 | -0.047 | -0.020 | 0.131 |
| Boost at 50% point +0 dB (dB) | 4.854 | 4.976 | 4.994 | -0.122 | -0.140 | -0.245 | -0.262 | 0.122 |
| Boost at 50% point +10 dB (dB) | 0.978 | 1.393 | 1.354 | -0.415 | -0.377 | 0.038 | 0.076 | 0.142 |

The refit's 90% and 10% points: -43.404 and -26.411 dB re 1 V (the original -44.098 and
-23.544); G4 pass 1 -24.991 and -4.006 dB on its own axis. Both curves cover all four
offsets.

What the table shows, without a verdict:

- The low-level boost is closer to G4 (B0 off by 0.245 dB, the original 0.489 dB), and so are
  the boosts at the 50% point and at -20 dB from it.
- The transition is narrower: the width is 3.99 dB of input short of G4's (the original
  0.43 dB). The refit's boost is flat near B0 up to about -45 dB re 1 V and then falls to
  about 0.2 dB by -22.5 dB re 1 V.
- Because of the narrower transition, the boosts at -10 dB and +10 dB from the 50% point,
  which the original matched within the tolerance, now differ from G4 by 0.41 and 0.42 dB.
- The tolerance covers the digitization only, as above; it does not say how closely a CAT22
  should track a drawn A301.

The limits in the "Limits" section below apply unchanged, including the 2.5 dB sampling of the simulated curve, whose
interpolated 50%, 90% and 10% points carry an error that is not estimated. The "Limits" section's
statement about band 2 describes the original fit; it is not restated for the refit.

## Refined sweep (O1)

The refitted card, swept again around its 90% point in 0.5 dB steps, to measure how much the
2.5 dB sampling moves the interpolated metrics. This is a sensitivity figure, Simulated. The
tolerance is not revised, and no verdict is given.

- **Sweep.** Stock (`bandsOff: []`) and the direct path (`bandsOff: [1, 2, 3, 4]`), 1 kHz,
  -50 to -40 dBV at pin 10 in 0.5 dB steps (21 levels each). Same card, drive, load and rails
  as above; measured by the reference-curve run (`tools/cat22-reference/settled.ts`, the same
  0.2% two-window rule, launch commit 98fa6eba). Every point settled.
- **Record.** `docs/cat22/data/g4-sim-boost-refined.json` (`what`, `source`, `records`,
  `points`, as `g4-sim-boost-refit.json`; the records are the reference run's settled points),
  written by `bun tools/cat22-reference/write-g4-refined.ts --merged build/g4-merged.json`.
- **Merge.** The refit sweep's points from -50 to -40 dB re 1 V are replaced by the 21
  refined points: 45 points in all. At the five levels both sweeps hold (-50, -47.5, -45,
  -42.5 and -40 dBV) the two boosts agree to under 0.0001 dB.
- **Metrics.** `tools/cat22-fit/g4-metrics-cli.ts`, on the merged curve and on the refit
  curve, against digitization passes 1 and 2 in the private sources repository. Only metrics
  are written here.

| Metric | Refit, 2.5 dB | Merged, 0.5 dB near the 90% point | Merged - refit |
| --- | --- | --- | --- |
| 90% point (dB re 1 V) | -43.404 | -43.369 | 0.035 |
| 10% point (dB re 1 V) | -26.411 | -26.411 | 0.000 |
| Width, 90% to 10% (dB of input) | 16.993 | 16.958 | -0.035 |
| B0, 50% point, boosts at the offsets | as in the table above | unchanged | 0.000 |

Against G4, the width difference becomes -4.027 dB (pass 1) and -3.937 dB (pass 2), against
-3.993 and -3.902 dB at 2.5 dB sampling. The refined span covers the 90% point only. The 10%
point (-26.4 dB re 1 V) and the 50% point (-36.4 dB re 1 V) lie outside it, so their
interpolation error at 2.5 dB is still not measured.

## Limits

- G4 is an A301, not a CAT22; the figure states no frequency. It checks static shape, not
  exact values (`decision.md`, item 3). The 1 kHz choice is the plan's, inside the A301's
  stated uniform 10 dB region.
- G4 is a drawn figure. The draftsman's accuracy is not known and is not in the tolerance.
- The card compared has band 2 outside the Cat. 35 ranges (it compresses too little). Band 2
  carries 1 kHz, so this comparison includes that band's error; no figure here separates it.
- The simulated curve is sampled every 2.5 dB (the plan's steps), and its 50%, 90% and 10%
  points are linear interpolations between those samples. That interpolation error is not
  estimated, and it is not in the tolerance, which covers the digitization only.
- G4's high-level end is the corner where the three curves meet; above about -4 dB of input
  its points come from the merged region's edge, and the 10% point sits at that boundary.
