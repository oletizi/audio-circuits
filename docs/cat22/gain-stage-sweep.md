# CAT22 gain-stage sweep: fixture and acceptance report

The gain-stage sweep of the refitted CAT22 card, as fitting data for the acfx encoder fit. Plan:
`docs/superpowers/plans/2026-12-11-cat22-gain-stage-sweep.md` (operator decisions 1-8, approved
2026-12-11). Everything here is Simulated, from models that include Estimated devices.

## The fixtures

| File | Content | Series | Rows |
| --- | --- | --- | --- |
| `circuits/cat22/reference/fixtures/gain-stage.json` | Sweep: gain from each band's stimulus node to its compressor output net, against forced control voltage and level | 7 (one per band and frequency) | 2152 |
| `circuits/cat22/reference/fixtures/gain-stage-range.json` | Range: small-signal gain at 1 kHz and the shunt FETs' Vgs, against forced control voltage | 4 (one per band) | 144 |

- Curve `gain-stage`, validation class "fitting data (not an acceptance curve)", no tolerances,
  variant `stock`.
- `measurementCommit` 61ef8ee1819a8a384836a1e56e82a6062b0f84d9: the launch commit of the run,
  carried by all 228 logs and all four range files. `writerCommit`
  c8ecb26d015eede1ed49c38c76d4f9eeb335876f.
- The writer refuses two launch commits, and any log or range file whose measurement manifest
  differs from the current files. So the baseline AC gains it computes (below) use the run's model.
- The range series are in their own file. A range series and its band's 1 kHz sweep series carry
  the same variant and coordinates (`stock`, `{ band, frequencyHz: 1000 }`), and `validateFixture`
  refuses a fixture that holds the same variant and coordinates twice. `format.ts` is a
  measurement file, so changing it would break the run's manifest.

### Sweep columns

controlVolts, inputDbv, inputRms, outputRms, gainDb, attenuationDb, settled, relativeChange,
limiterPeakVolts, limiterActive, limiterSwingVolts, limiterAbsoluteActive, achievedControlVolts,
baselineSmallSignalGainDb.

- **attenuationDb** = baselineSmallSignalGainDb − gainDb (ruling P8).
  - baselineSmallSignalGainDb is the small-signal AC gain of the forced deck at the band's
    baseline control voltage and the series frequency. The writer computes it (ruling P9) and
    records it as a column, the same value in every row of a series.
  - At 1 kHz the writer also checks that it reproduces the range file's baseline point within
    1e-6 dB.
- **limiterActive** is the stop flag, on the swing: limiterSwingVolts = max |V − window mean| at the
  limiter test point reaches the knee (ruling P7).
  - The swing is used because the test point's DC (about 36 mV in band 1) comes only from the
    Estimated U33 leakage resistors on Cn04/Cn05.
  - limiterPeakVolts is max |V|, with the DC included. limiterAbsoluteActive is limiterPeakVolts at
    or above the knee.
- **controlVolts** is the requested control-line voltage, an operating-point (.op) value.
  achievedControlVolts is the forced deck's .op control-line voltage, within 1 mV.
  - The hold fixes V(control line) − V(compensation node), not the line's voltage to ground.
  - So under a large signal the line's mean follows the compensation node's DC shift. That shift is
    not recorded.

### Range columns

controlVolts, smallSignalGainDb, attenuationDb, vgsQn01, vgsQn02, stopReason. attenuationDb is the
range finder's own (the gain at the baseline control voltage minus the gain at the point).
stopReason is a string on the last row and null elsewhere.

## Acceptance

The criteria are the operator's (operator decision 6). They are quoted, not restated. The figures
are from `bun tools/cat22-reference/report-gain-stage.ts`, which reads the written fixtures.

### (a) Consistency: met in every cell

> For each band and frequency, at the baseline control voltage and -60 dBV, the transient gain
> agrees with the small-signal AC gain within 0.05 dB.

| Band | Frequency (Hz) | Baseline control (V) | Transient gain (dB) | AC gain (dB) | Transient − AC (dB) | (a) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 100 | 2.980983 | 18.76550 | 18.76561 | -0.00010 | met |
| 1 | 1000 | 2.980983 | 18.77355 | 18.77368 | -0.00013 | met |
| 2 | 1000 | 2.980979 | 18.35457 | 18.35469 | -0.00012 | met |
| 3 | 1000 | 2.954212 | 18.74758 | 18.74771 | -0.00013 | met |
| 3 | 5000 | 2.954212 | 18.72755 | 18.72772 | -0.00016 | met |
| 4 | 1000 | 2.954269 | 18.74058 | 18.74071 | -0.00013 | met |
| 4 | 15000 | 2.954269 | 18.55373 | 18.55415 | -0.00042 | met |

The baseline series' attenuationDb at -60 dBV is the negated difference in this table. It is within
0.01 dB of zero in every band and frequency.

### (b) Coverage: met

> Every planned point is recorded. Unsettled and limiter-flagged points are counted in the report,
> and none is dropped.

- All 228 planned jobs are recorded, each with its `.done` marker.
- In every job the levels are the planned walk: -60 dBV upward in 5 dB steps, each level once,
  ending at the first limiterActive level (kept) or at -10 dBV.
- The writer refuses a run that breaks this, and the fixture test checks it again on the written
  file.

| Band | Frequency (Hz) | Jobs planned | Jobs recorded | Points | Unsettled | limiterActive | limiterAbsoluteActive | Absolute-only | Walks to -10 dBV without a flag |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100 | 28 | 28 | 257 | 0 | 18 | 20 | 2 | 10 |
| 1 | 1000 | 28 | 28 | 257 | 0 | 18 | 20 | 2 | 10 |
| 2 | 1000 | 60 | 60 | 607 | 0 | 28 | 34 | 6 | 32 |
| 3 | 1000 | 28 | 28 | 258 | 0 | 18 | 21 | 3 | 10 |
| 3 | 5000 | 28 | 28 | 258 | 0 | 18 | 21 | 3 | 10 |
| 4 | 1000 | 28 | 28 | 257 | 0 | 18 | 20 | 2 | 10 |
| 4 | 15000 | 28 | 28 | 258 | 0 | 18 | 20 | 2 | 10 |
| All | | 228 | 228 | 2152 | 0 | 136 | 156 | 20 | 92 |

- **Unsettled** points fail the 0.2% two-window rule at the last stop. There are none.
- **limiterActive** is the swing flag the walk stops on, so it falls on the last level of a job.
- **Absolute-only** points have limiterAbsoluteActive true and limiterActive false: the absolute
  peak reaches the knee but the swing does not. A fit that excludes every limiter point on the
  absolute definition removes these 20 as well as the 136.

### (c) Range: met; 30 dB reached in every band

> For each band, either 30 dB is reached, or the stop reason and the maximum attenuation are
> recorded.

| Band | Points | Control (V) | Stop reason | Max attenuation (dB) | 30 dB reached |
| --- | --- | --- | --- | --- | --- |
| 1 | 28 | 2.981 to 4.331 | target-attenuation | 30.374 | yes |
| 2 | 60 | 2.981 to 5.931 | target-attenuation | 30.104 | yes |
| 3 | 28 | 2.954 to 4.304 | target-attenuation | 30.474 | yes |
| 4 | 28 | 2.954 to 4.304 | target-attenuation | 30.159 | yes |

The stop reason and the maximum attenuation are recorded in every band as well: `stopReason` on the
last row of each range series, and the attenuationDb column.

## Monotonicity of attenuation with control voltage (reported, not judged)

A pair is two adjacent control voltages in a series, compared at the same level. The pair counts
only where both control voltages recorded that level; the range series have one row per control
voltage. A decrease means attenuation falls as the control voltage rises.

| Series | Pairs | Decreases | Largest decrease (dB) | Highest attenuation at a decrease (dB) | Levels with a decrease (dBV) |
| --- | --- | --- | --- | --- | --- |
| Range, band 1, 1000 Hz | 27 | 9 | 1.100e-8 | 0 | |
| Range, band 2, 1000 Hz | 59 | 7 | 4.953e-8 | 0 | |
| Range, band 3, 1000 Hz | 27 | 9 | 7.533e-8 | 0 | |
| Range, band 4, 1000 Hz | 27 | 9 | 7.519e-8 | 0 | |
| Sweep, band 1, 100 Hz | 246 | 1 | 3.119e-9 | 1.021e-4 | -60 |
| Sweep, band 1, 1000 Hz | 246 | 53 | 5.199e-8 | 0.640 | -60 to -30 |
| Sweep, band 2, 1000 Hz | 596 | 49 | 9.980e-8 | 0.540 | -60 to -30 |
| Sweep, band 3, 1000 Hz | 247 | 63 | 1.144e-7 | 0.634 | -60 to -30 |
| Sweep, band 3, 5000 Hz | 247 | 60 | 5.536e-5 | 0.628 | -60 to -30 |
| Sweep, band 4, 1000 Hz | 246 | 63 | 1.091e-7 | 0.636 | -60 to -30 |
| Sweep, band 4, 15000 Hz | 247 | 61 | 4.876e-5 | 0.590 | -60 to -30 |

- Every decrease is at most 5.536e-5 dB.
- In the range series, every decrease sits where the attenuation is at most 0 dB: the steps near
  the baseline, where both FETs are pinched off (ruling P5).
- In the sweep series, the highest attenuation at a decrease is 0.640 dB.
  - Band 1 at 100 Hz has one decrease, at -60 dBV, from 1.021e-4 dB.
  - In the other six series, the highest attenuation at a decrease equals, to four decimals, the
    baseline control voltage's own attenuationDb at -30 dBV: 0.6400, 0.5397, 0.6335, 0.6284,
    0.6359 and 0.5900 dB in table order.
  - So those decreases sit where attenuation has not yet moved from its baseline value. Their
    size is the decrease column, at most 5.536e-5 dB.

## Baselines, nodes and knee

These are taken from the range files and the fixture notes.

| Band | Baseline control (V) | Stimulus DC (V) | Vgs Qn01 (V) | Vgs Qn02 (V) | Control | Stimulus | Output net | Limiter TP |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2.98098 | 9.73461 | -3.48852 | -3.49016 | tp75 | tp78 | pin_b | tp71 |
| 2 | 2.98098 | 6.99498 | -3.38360 | -3.38500 | tp48 | tp51 | pin_h | tp44 |
| 3 | 2.95421 | 9.95600 | -3.47693 | -3.48525 | tp29 | tp32 | pin_l | tp25 |
| 4 | 2.95427 | 9.95198 | -3.47654 | -3.48818 | tp11 | tp14 | pin_r | tp7 |

The limiter knee is 0.26987 V: the voltage across the anti-parallel 1N914 pair at which the forward
diode's incremental conductance equals 1/Rn19 (operator decision 3, ruling P6).

## Regenerating

```
bun tools/cat22-reference/write-gain-stage.ts
bun tools/cat22-reference/report-gain-stage.ts
```

Commit the code first: the writer refuses a dirty tree.
