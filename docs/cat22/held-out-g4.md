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
