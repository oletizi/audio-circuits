# CAT22 P1 transcription: simulated checks

Simulated transcription checks of the card data in `circuits/cat22/sheet/`. Each check
compares the model with a derivation recorded in `docs/cat22/`. These checks are not the
design's acceptance criteria. The operator approves those separately. Evidence classes are
those of `README.md`.

## Input stages, filter driver and band filters

Every figure in this section is **Simulated**.

- **Network:** `cat22Filters()` (`circuits/cat22/blocks/filters.ts`). `buildBlock` builds it
  from the regions `input_stages`, `filter_driver`, `band1_filter`, `band2_derivation`,
  `band3_filter` and `band4_filter` of `circuits/cat22/sheet/io-and-filters.ts`. It has 87
  parts, each at its nominal printed value.
- **Models:** the stand-ins of `devices.md`, mapped by the table in "Type mapping" there.
  NPN parts use the Zetex BC414B parameter set and PNP parts the Zetex BC416A set. The
  SPF321's parameters are Estimated from the 2N5457 datasheet. None of these models is the
  part's own characterisation.
- **Environment:** an ideal source at the card input, pin 10. The rails are ideal DC sources
  at the sheet's values: `rail_18v` at 18 V and `rail_10v` at 10 V (test point 15, the +10 V
  line of `src-360-manual` p. 60). Outputs are read at high impedance (1e12 ohm). The
  simulator is ngspice, through eecircuit-engine 1.5.8.
- **Test:** `tests/circuits/cat22-filters.test.ts`.
- **R502:** every run uses **R502 = 22K, Estimated**, a test-only value. Its basis is the
  ADC 441 print (`transcription.md`, "R502 (U6)"). The note after the tables says which
  results are conditional on it.
- **R482:** taken as 4.75K, Estimated (`manuals.md`, "Band filters"). Every band 4 figure
  rests on it.

### Checks against the Derived corners (tolerance 0.5 dB, from the plan)

The analytic response is a two-pole low-pass or high-pass with the Derived f0 and Q of
`manuals.md`. The simulated and analytic responses are each normalised at the stated
frequency. "Worst" is the largest signed difference, simulated minus analytic, over the
range. The sweep runs at 40 points per decade and includes both ends of the range.

The Derived f0 and Q describe each section alone, so each check measures the section's
output against the section's own input (the plan's Task 6 Step 1, as corrected during
execution). The network is still driven at the card input.

| Check | Transfer measured | Range | Normalised at | Worst | At | Result |
|---|---|---|---|---|---|---|
| Band 1 LP, 80.8 Hz, Q 0.73 | tp78 / tp33 | 10-800 Hz | 10 Hz | -0.050 dB | 79.7 Hz | pass |
| Band 3 HP, 2.98 kHz, Q 0.70 | tp32 / tp33 | 300 Hz-20 kHz | 20 kHz | +0.120 dB | 300 Hz | pass |
| Band 4 HP, 9.58 kHz, Q 0.79 | tp14 / tp33 | 1-20 kHz | 20 kHz | +0.052 dB | 1000 Hz | pass |
| Input two-pole, 34.6 kHz, Q 1.31 | tp34 / stage input (Q502 emitter) | 1-40 kHz | 1 kHz | -0.346 dB | 35.6 kHz | pass |

The plan names no normalisation frequency for the input stage. It was normalised at 1 kHz,
and that choice was made before any run.

**Card-input-referred figures (Simulated, recorded, not asserted).** The same comparisons,
each output taken over the card input (pin 10). This was how the plan first worded the
checks. They were first produced by the checks as committed in 221df2fb (the checks) and
recorded in 0db576e8; the test "card-input-referred figures (logged, not asserted)" in
`tests/circuits/cat22-filters.test.ts` now logs them on every run, unasserted:

| Section | Transfer | Worst | At |
|---|---|---|---|
| Band 1 | tp78 / card input | +0.488 dB | 800 Hz |
| Band 3 | tp32 / card input | -1.510 dB | 2597 Hz |
| Band 4 | tp14 / card input | -1.404 dB | 1779 Hz |
| Input two-pole | tp34 / card input | -1.968 dB | 40 kHz |

These figures differ from the section figures because of the path from the card input to
the section. The input stage peaks at +1.47 dB at 20 kHz, where bands 3 and 4 are
normalised. The C500/R501 coupling stands at -0.46 dB at 10 Hz, where band 1 is normalised.
For the input stage, the passive R506/C503 and R507/C504 sections ahead of it are in the
path. See "Why the card-input figures differ" below.

### Band split (complex residual)

H(f) = (band 1 + band 2 + band 3) / filter-driver output, and k = H(1 kHz). The plan's
criterion is |H(f) - k| / |k| <= 0.06 from 20 Hz to 20 kHz.

- **Worst residual: 0.0123, at 20 Hz.** Pass.
- |k| = 0.9935, and **arg(k) = -0.01 degrees**. arg(k) is recorded and not asserted. The
  polarity of the correction path against the direct path is a full-path question.

### Operating point

`runOperatingPoint` of `cat22Filters()`. The criteria are 0.45 V <= |Vbe| <= 0.80 V and
|Vce| > 0.3 V for each BJT, and |Vds| > 0.5 V for the JFET. All pass.

| Part | Model | Vbe / Vgs (V) | Vce / Vds (V) |
|---|---|---|---|
| Q500 | BC169 | 0.556 | 8.118 |
| Q501 | 2N4058 | -0.670 | -8.563 |
| Q502 | 2N4058 | -0.647 | -10.132 |
| Q503 | BC169 | 0.654 | 8.577 |
| Q520 | BC169 | 0.595 | 7.793 |
| Q521 | BC169 | 0.585 | 9.411 |
| Q522 | 2N4058 | -0.700 | -10.112 |
| Q180 | SPF321 | Vgs -2.506 | Vds 6.963 |
| Q181 | 2N4058 | -0.642 | -7.605 |
| Q182 | BC168 | 0.646 | 8.262 |
| Q280 | 2N4058 | -0.659 | -8.588 |
| Q281 | BC168 | 0.655 | 5.606 |
| Q282 | BC168 | 0.614 | 8.771 |
| Q283 | BC168 | 0.637 | 11.006 |
| Q380 | BC169 | 0.645 | 8.699 |
| Q381 | 2N4058 | -0.647 | -9.962 |
| Q480 | BC169 | 0.645 | 8.704 |
| Q481 | 2N4058 | -0.647 | -9.958 |

**Sensitivity: Q180 near pinch-off.** Q180's Vgs is -2.506 V, against the stand-in
SPF321 model's VTO of -3.058 V. The band 1 follower's bias therefore depends on the model's
pinch-off, a parameter for which no SPF321 datasheet exists. It is Estimated, borrowed from
the 2N5457 (`devices.md`, "SPF321"). The operating-point criteria pass, but this margin is a
property of the borrowed parameters, not a reading of the card.

### Conditional on R502

**Every simulated figure in this section is conditional on R502 = 22K (Estimated).** That
covers the section checks, the card-input figures, the band split and the operating point.
The brief's instruction to run without a value could not be followed. R502 sits on the
only input path, so no network driven from the card input can be built without it.

The band-split result was measured to be insensitive to R502. With R502 at 11K and at 44K,
H(f) changes by at most 1.9e-6 and 3.8e-6 of |k|. These are probe values, not estimates of
R502.

### Why the card-input figures differ

**The plan correction.** Task 6 first worded the band checks with each output taken over
the card input. Read that way, band 3 and band 4 missed the tolerance by about 1 dB, while
against the filter-driver output both are within 0.12 dB. The Derived corners describe each
section alone, so the plan was corrected during execution: each check is referred to its
section's own input. The card-input figures are kept above as data.

**The cause.** The whole difference lies between the card input and test point 33. The
simulated transfer over that path is:

| Frequency | tp33 / card input |
|---|---|
| 10 Hz | -0.463 dB |
| 20 Hz | -0.108 dB |
| 1 kHz | +0.025 dB |
| 10 kHz | +0.410 dB |
| 20 kHz | +1.469 dB |
| 40 kHz | -1.459 dB |

These are the figures the same test logs, one single-frequency analysis per row. The first
record (0db576e8) gave -0.109, +0.413 and +1.474 dB at 20 Hz, 10 kHz and 20 kHz; how those
were computed is not in the repository, and the two differ by at most 0.005 dB.

Both high-pass bands are normalised at 20 kHz, where this path stands at +1.47 dB. That
pulls their card-input mid-band down by the same amount. Band 1 is normalised at 10 Hz,
where the input coupling (C500 into R501) stands at -0.46 dB.

**Re-read.** The parts that set this path were re-read on `src-loc-cat22-schematic` at
300 dpi, at 1.5x (E-H, 13-16). Every print agrees with the data:

- R506 1K (1%), C503 1500pF (1%), R507 6.65K (1%), C504 220pF (1%);
- R508 100, then Q502 BC214, a follower with R509 6.8K from 18 V;
- R510 4.75K (1%) and R511 4.22K (1%);
- C505 2700pF (1%), from the R510/R511 junction to test point 34;
- C506 390pF (1%) to ground;
- R512 100, then Q503 BC169C, with R513 5.6K.

No value was changed.

**Derived from the drawn values, offered for the reviewer.** The passive pair
R506/C503 and R507/C504 has a natural frequency of 1/(2π·sqrt(R506·C503·R507·C504)), which
is 107 kHz. The active stage sits at 34.6 kHz with Q 1.31, so its peak is left in the
response near 20-30 kHz. ADC 441 changes exactly R506 (to 2.74K) and R507 (to 12.1K)
(`transcription.md`, "R502 (U6)"). On the same arithmetic, that moves the passive pair to
about 48 kHz. Why the values differ between the drawings is not established here. The plan
sets no tolerance for the card-input path itself, and this record does not propose one.

## Card model

Every figure in this section is **Simulated** unless it says otherwise.

- **Network:** `cat22Card({ supplied, bandsOff, composition: "stock", mode: "none" })`
  (`circuits/cat22/index.ts`) joins every carried block. It has 494 components: the 476
  transcribed sheet parts, one per carried part, each id in `CAT22_DESIGNATORS` and each
  designator mapped to one id, plus the 18 model additions (U33; ids prefixed model_)
  (`tests/circuits/cat22-card.test.ts`). The structural tests build it with a test-only
  placeholder for every supplied value; no simulation uses that placeholder.
- **Band-off rule** (`decision.md`, "Operator decisions, as made", item 5): `bandsOff: [1, 2]`
  removes exactly R109 and R209; `[n]` removes exactly Rn09, for each band. Nothing else
  changes.
- **Not simulable yet:** the parts whose printed types have no model (`devices.md`, "Types
  with no model"): Q703, Q704, D600, D601, ZD600, ZD601 (Dn07, SFD108, now has an Estimated
  model). The routes to a whole-card simulation are U31 (`unresolved-card-model.md`). No
  run in this section reaches them; the encoder composition leaves them out ("Encoder
  composition", below).
- **Test:** `tests/circuits/cat22-card.test.ts` (asserted checks) and
  `tests/circuits/cat22-summing-node.test.ts` (the full-node figures, logged).

### Lift check (asserted; 5.22 dB ± 0.05 dB, from the plan)

Network: the four Rn09 taken from the sheet data into the common line, loaded by nothing else
(1e12 ohm). One band's emitter net is driven at 1 V AC; the other three are held at 0 V by
ideal sources, the derivation's assumption that compressor outputs are ideal voltage sources
(`modification.md`, lift row). The modified case removes R109 and R209 and their sources.
These are resistor-only figures, so they are exact up to the solver.

| Band driven | Stock, line / drive | R109, R209 removed | Rise | Result |
|---|---|---|---|---|
| 3 | 0.28392 | 0.51793 | 5.221 dB | pass |
| 4 | 0.26426 | 0.48207 | 5.221 dB | pass |

### R583 check (asserted; 1.85 V ± 2%, from the plan)

By the convention `R583_CHECK` records (`analysis: "ac"`): an AC analysis of the meter
amplifier alone, 300 mV at 850 Hz on test point 33, the AC voltage read on pin 2.

- R583 = 344 ohm, the Derived design-centre value (`transcription.md`, "R583 (U7)").
- ?M9-1 supplied as 2N4058, Estimated (the sheet's BC416LC note): the BC416A parameter set,
  BF 330. Q580 is a BC168, the BC414B set, BF 400. The derivation assumed hFE 250 and 150.
- Rails: ideal DC sources, 18 V and 10.2 V, the dc voltages `src-360-manual` p. 60 gives for
  the +18 V line and the +10 V line (test point 15) [ed-360-manual]. Pin 2 is read at
  1e12 ohm; the card's own R587 (100K) is in the network. R502 is not in this network.

**Result: pin 2 reads 1.859 V, +0.48% from 1.85 V. Pass.**

### Lift at the full summing node (recorded, not asserted)

The same excitation as the lift check, band 3 and then band 4 driven at 1 V, the other
outputs held by ideal sources, so the inactive paths have zero output impedance, as the
derivation assumes. The node is now the common line with the addition stage on it: Q530's
input, C530, C532-C531 to the clipper node (test point 58), D531, D532 and R537 back to Q531's
collector, Q531, and the output network to pin 8 (left open).

**The compressors' real output impedance is not included.** The compressors are open at their
outputs in this network; it is the summing node alone.

| Band driven | Frequency | Stock | R109, R209 removed | Rise |
|---|---|---|---|---|
| 3 | 1 kHz | 0.25133 | 0.41875 | 4.434 dB |
| 3 | 9 kHz | 0.24699 | 0.39952 | 4.177 dB |
| 3 | 20 kHz | 0.23166 | 0.34287 | 3.406 dB |
| 4 | 1 kHz | 0.23393 | 0.38975 | 4.434 dB |
| 4 | 9 kHz | 0.22988 | 0.37185 | 4.177 dB |
| 4 | 20 kHz | 0.21561 | 0.31913 | 3.406 dB |

Re-recorded with the card model's leakage resistors across C531 and C532 in place of the
earlier test-only 1e9 ohm to ground (see "A DC path the circuit lacks" below). The figures
first recorded with the stand-in were 0.25134, 0.41877, 4.434 dB (band 3, 1 kHz); 0.24699,
0.39954, 4.178 dB (9 kHz); 0.23166, 0.34288, 3.406 dB (20 kHz); 0.23393, 0.38977, 4.434 dB
(band 4, 1 kHz); 0.22989, 0.37187, 4.178 dB (9 kHz); 0.21562, 0.31914, 3.406 dB (20 kHz).
The largest move is 0.001 dB in the rise.

Assumptions, each stated in the test:

- **DC.** Every compressor output is held at 6.8 V, the dc voltage `src-360-manual` p. 61
  gives for Q105-Q405 e (pins B, H, L, R) [ed-360-manual]; without it Q530 would be cut off.
  The driven output gets its AC through a test bias tee (1 F in series, 1e9 ohm from 6.8 V).
- **Rail.** rail_18v at 18 V. D530 (tone switch) is left out: with the tone off it is
  reverse-biased.
- **A DC path the circuit lacks.** C532 and C531 are in series with nothing else on their
  junction, which makes the operating point singular. The network takes the card model's
  leakage resistors across C531 and C532, 5.33 Mohm each, labelled "numerical
  stabilization", Estimated (`model-additions.md`; U33, `unresolved-card-model.md`). They
  replace a test-only 1e9 ohm from the junction to ground. The operating point at tp58
  depends on their value by 3.5% over a hundredfold range ("Model additions: sensitivity",
  below).
- **Models.** Q530, Q531 BC168 (BC414B stand-in); D531, D532 1N914.

**Operating point, against the manual (not asserted).** Common line 6.792 V; tp59 (Q530 e)
6.173 V, where p. 61 gives 6.6 V; tp60 (Q531 c) 3.807 V, where p. 61 gives 3.0 V; tp58
3.820 V. (With the earlier 1e9 ohm stand-in: 6.793 V, 6.174 V, 3.806 V, and tp58 3.806 V.) The
manual's stated tolerance is ±0.5 V (p. 60, note 2), so tp60 lies outside it. Not resolved:
Q531's bias rests on the BC414B stand-in's gain and Vbe. Recorded, not adjusted (U34,
`unresolved-card-model.md`).

**Why the full node rises less than 5.22 dB.** A diagnostic run (a scratch script, not in this
repository) took parts out one at a time. Without R537 the rise is 5.201 dB at 1 kHz,
4.788 dB at 9 kHz and 3.663 dB at 20 kHz. Without C530 it is 4.438 dB at all three
frequencies. So R537, which returns the clipper node to Q531's inverted output, loads the
common line and takes about 0.77 dB off the mid-band rise. C530 makes the rise fall with
frequency. `modification.md` Derives +5.2 dB from the four Rn09 alone and +4.9 dB with
R537's far end taken as AC ground (lift row). R537's far end is in fact Q531's collector
(U11), which carries the inverted signal, so the load it puts on the common line is heavier
and the simulated rise lower: 4.43 dB.

## Output 2 amplifier

Every figure in this section is **Simulated**, and conditional on R502 = 22K (Estimated),
which sets the filter driver's DC level at test point 33.

- **Network:** the input stages, filter driver and band filters (`FILTER_BLOCKS`) joined with
  `OUTPUT2_AMPLIFIER`, built by `buildNetwork`. The filter driver is included so that test
  point 33 has its own DC level and source impedance: R541 runs from test point 33 to Q541's
  base, so the amplifier's bias depends on it. Not included: the compressors and summation
  (the NR signal reaches pin 7 only through S1, which is off the card), the oscillator's
  switch Q808 on the summing node (Dolby Tone off), and the power supply.
- **Rails:** ideal DC sources, 18 V and 10 V, as in Task 6.
- **Load:** pin 4 at 1e12 ohm; the card's own R549 (47K) is in the network.
- **Models:** Q540 (BC169C) and Q541 (BC169) on the BC169 model, Q542 on 2N4058
  (`devices.md`).
- **Test:** `tests/circuits/cat22-output2.test.ts`.

### Operating point (asserted; the Task 6 bounds)

The bounds, verbatim from Task 6: every BJT has 0.45 V <= |Vbe| <= 0.80 V and |Vce| > 0.3 V.
All pass.

| Part | Model | Vbe (V) | Vce (V) |
|---|---|---|---|
| Q540 | BC169 | 0.577 | 5.736 |
| Q541 | BC169 | 0.577 | 11.008 |
| Q542 | 2N4058 | -0.660 | -7.585 |

Node voltages (not asserted): test point 33 7.888 V, test point 61 (Q540 e) 1.174 V, test
point 62 (Q542 c) 10.415 V, the summing node (Q541 b) 6.910 V. They were not compared with
the 360 manual's test-point voltages here.

### AC transfers to pin 4 (recorded, not asserted)

- tp33 -> pin 4: the source at the card input (pin 10); the transfer is pin 4 over test point
  33, so the path to test point 33 drops out. Pin 7 has only the card's R544 and C540 on it
  (S1 in playback).
- pin 7 -> pin 4: the source at pin 7, an ideal source standing for S1 in record mode. Test
  point 33 is held only by the filter driver's output.

| Path | Frequency | abs(H) | Gain | Phase |
|---|---|---|---|---|
| tp33 -> pin 4 | 1 kHz | 1.6739 | 4.474 dB | -0.00 deg |
| tp33 -> pin 4 | 20 kHz | 1.6738 | 4.474 dB | -0.44 deg |
| pin 7 -> pin 4 | 1 kHz | 2.2908 | 7.200 dB | 0.11 deg |
| pin 7 -> pin 4 | 20 kHz | 2.2907 | 7.199 dB | -0.68 deg |

The main-path figure sits close to the feedback pair's nominal gain, 1 + R548/R547 = 1.682
(Derived from the printed values; the comment on `OUTPUT2_AMPLIFIER`). The record path is
in phase with pin 7: Q540 is common-base, so a rise at its emitter lowers the current it sinks
from the summing node. No tolerance or expected value is set for either path, and this record
does not propose one.

## Model additions: sensitivity

Recorded by `tests/circuits/cat22-model-additions.test.ts` (logged, not asserted; the test
asserts only that each run completes). The model additions are the leakage resistors across
C531, C532 and each compressor's Cn00, Cn01, Cn04 and Cn05, 5.33 Mohm each, "numerical stabilization",
Estimated (`model-additions.md`; U33). Each figure is taken with every addition multiplied by
0.1, 1 and 10 (`scaledAdditions`). The change is |value at x10 - value at x0.1| / |value at
x1|.

### Summation fixture, operating point

The network and its DC assumptions are those of "Lift at the full summing node" above
(`tests/circuits/cat22-summing-fixture.ts`), band 3 driven, all four Rn09 present. The two
capacitors' terminals are the common line (C532 +), the junction, and tp58 (C531 -).

| Node | x0.1 (533 kohm) | x1 (5.33 Mohm) | x10 (53.3 Mohm) | Change |
|---|---|---|---|---|
| summation_common_line | 6.783867 V | 6.792252 V | 6.793133 V | 0.14% |
| summation_clipper_coupling_mid (the junction) | 5.362958 V | 5.306212 V | 5.300176 V | 1.18% |
| tp58 | 3.942049 V | 3.820171 V | 3.807218 V | 3.53% |

tp58 moves most because the leakage current down the C532-C531 chain, from the 6.8 V common
line, flows on through R537 (47K) to Q531's collector: at 5.33 Mohm per capacitor it lifts
tp58 by about 13 mV over tp60, at 533 kohm by about 0.13 V.

### Band 3 compressor fixture, operating point

The isolated band 3 compressor (`tests/circuits/cat22-compressor-fixture.ts`): ideal rails,
tp32 driven at 0 V DC, R309 into a 0 V summing node, the AOT resistors at the test-only 10k
placeholder. The figures record sensitivity only, not behaviour. The nodes are both terminals
of each paralleled capacitor: C300 (tp32, input junction), C301 (input junction, attenuator
input), C305 (output base, limiter junction), C304 (limiter junction, tp25).

| Node | x0.1 | x1 | x10 | Change |
|---|---|---|---|---|
| tp32 (held by the source) | 0 V | 0 V | 0 V | 0% |
| compressor_band3_input_coupling_mid | 0.827130 V | 0.834115 V | 0.834820 V | 0.92% |
| compressor_band3_attenuator_input | 1.654260 V | 1.668230 V | 1.669639 V | 0.92% |
| compressor_band3_output_base | 3.532503 V | 3.561519 V | 3.564572 V | 0.90% |
| compressor_band3_limiter_coupling_mid | 1.839657 V | 1.788593 V | 1.783073 V | 3.16% |
| tp25 (limiter) | 0.146812 V | 0.015666 V | 0.001574 V | 927% |

This table, the detector table below and the encoder composition's figures are re-runs
with the fitted SPF321_SHUNT (VTO -3 V, BETA 1.11e-4). Only the FET's parameters changed;
`fitted-fet-moves.md` gives the stand-in figures they replace.

tp25 is the limiter node, returned to ground by R319 (47.5K) with D300 and D301 across it.
The only DC current into it is the leakage down C305-C304 from Qn05's base, so its voltage
is in proportion to that leakage: 1.6 mV at x10, 15.7 mV at x1, 0.147 V at x0.1. The relative
figure is large because the node sits near 0 V; in absolute terms it moves 0.145 V. The
limiter diodes clip at about one diode drop either side of that node, so at the low end of
the range the leakage offsets the clipping thresholds.

### Band 3 compressor fixture, detector transient

A 1 kHz burst at 0.1 V peak from 20 ms to 70 ms after 20 ms of silence, at tp32; traced at
test point 29, the control line (C306's + plate). Run to 100 ms, max step 20 µs; every trace
passes `validateTrace`.

| Time | x0.1 | x1 | x10 | Change |
|---|---|---|---|---|
| 20 ms | 2.786858 V | 2.786936 V | 2.786943 V | 0.0031% |
| 30 ms | 2.874331 V | 2.875053 V | 2.875070 V | 0.026% |
| 70 ms | 2.995679 V | 2.996845 V | 2.996871 V | 0.040% |

### Largest change

**927%**, at tp25 (the band 3 limiter node) in the compressor fixture: 0.145 V absolute on a
node that sits near 0 V. Next, 3.53% at tp58 in the summation fixture and 3.16% at the band 3
limiter junction. Each is over 1%, so the stabilization is material to those operating
points, and U33 stays open with these figures (`unresolved-card-model.md`). The detector
trace moves at most 0.040%.

### Summing-node AC response, x0.1 against x10 (asserted, 0.05 dB by operator ruling)

The summing-node fixture is where additions sit in a signal path: C531 and C532 couple the
common line to the clipper node. The band-split and Output 2 networks hold none of the
paralleled capacitors, so they cannot show an effect and are not the evidence here. The line
response is the common line with all four Rn09 (one band driven at 1 V); the rise is the
lift with R109 and R209 removed. The plan set 0.01 dB; the operator ruled 0.05 dB for this
check only, after the figures below.

| Band | Frequency | Line x0.1 | Line x10 | Difference | Rise x0.1 | Rise x10 | Difference |
|---|---|---|---|---|---|---|---|
| 3 | 20 Hz | 0.250247 | 0.251426 | 0.0409 dB | 4.41544 dB | 4.43839 dB | 0.0230 dB |
| 3 | 1 kHz | 0.250155 | 0.251339 | 0.0410 dB | 4.41133 dB | 4.43432 dB | 0.0230 dB |
| 3 | 20 kHz | 0.230735 | 0.231663 | 0.0348 dB | 3.39775 dB | 3.40586 dB | 0.0081 dB |
| 4 | 20 Hz | 0.232915 | 0.234014 | 0.0409 dB | 4.41503 dB | 4.43839 dB | 0.0234 dB |
| 4 | 1 kHz | 0.232830 | 0.233933 | 0.0411 dB | 4.41092 dB | 4.43432 dB | 0.0234 dB |
| 4 | 20 kHz | 0.214755 | 0.215619 | 0.0349 dB | 3.39748 dB | 3.40586 dB | 0.0084 dB |

**Leakage-value uncertainty (Simulated).** Across ×0.1 to ×10, the summing node's line
response is uncertain by 0.041 dB and the lift by 0.023 dB. Both are inside the ruled 0.05 dB
and over the plan's 0.01 dB.

Mechanism: the addition stage's DC bias moves with the leakage value (tp58 3.5%, above), and
that changes the small-signal loading of D531, D532 and R537 on the common line. The
resistors' own AC admittance is small beside the 10 µF capacitors' (16 ohm at 1 kHz against
533 kohm), and the difference is nearly flat from 20 Hz to 1 kHz, which fits a bias effect.
This is a reading of the figures, not a separate run.

## Encoder composition

Every figure in this section is **Simulated**. Recorded by
`tests/circuits/cat22-encoder.test.ts` and `tests/circuits/cat22-encoder-fixture.ts`. The 20
compressor AOT resistors take the test-only STRUCTURAL PLACEHOLDER (10k each), so every
figure records how the model behaves with those values, not how the card behaves.

- **Network:** `cat22Card({ composition: "encoder", mode })` (`circuits/cat22/index.ts`,
  `composition.ts`): the stock card (494 components) less the line amplifier, the power
  supply and the meter amplifier (72 parts), 422 components (asserted). The five rails
  (`rail_18v`, `rail_10v`, `rail_9v1`, `rail_3v8`, `rail_3v2`) are ports, driven at
  `CAT22_ENCODER_RAILS`, the sheet's labels (Documented; asserted that every rail has an
  entry). Mode `"record"` merges pin_7 into pin_8, S1's record position as an ideal closed
  contact. Input pin 10, output pin 4 read at 1e12 ohm.
- **Operating point:** converges (asserted). 50 BJTs, none outside |Vbe| 0.45-0.80 V or
  |Vce| > 0.3 V (logged, not asserted). The shunt FETs Qn01/Qn02 sit at Vgs about +0.48 V,
  fully on at rest. The placeholder values are sufficient to explain the bias (sweep); the
  cause is not established. Rn01 and Rn02 ×10 turn every shunt FET off (Vgs -3.34 to
  -3.42 V), and Rn11 and Rn12 barely move it. At the fitted values every shunt FET rests off
  (Vgs -3.23 to -3.46 V). The tables, the sweep and the readings are in
  `encoder-bias-diagnostic.md`.
- **Routing at 1 kHz (small signal), per volt at pin 10:**

| Quantity | Mode record | Mode none |
|---|---|---|
| pin 4 | 1.8226 | 1.6786 |
| pin 8 (NR signal) | 0.06325 | 0.06568 |
| pin 7 | 0.06325 | 0.000312 |
| common line | 0.06686 | 0.06684 |
| tp33 (direct path) | 1.0028 | - |

  pin 4 in record differs from none by **0.715 dB**, more than the 0.1 dB asserted. With
  mode none, pin 7 is **46.46 dB** below pin 8, against the 20 dB asserted, so the open link
  isolates. These two checks replace the brief's "more than 1 dB" by controller ruling
  (Task 6 fix round 1, a plan defect). The 1 dB expectation moved to the fitting plan (U36).
  At the fitted values the difference is 9.460 dB, and U36 is closed.
  In record, pin 7 follows pin 8. The NR signal is small, and the band outputs are low at
  rest (pin B 0.0051, pin H 0.318, pin L 0.0046, pin R 0.0081), with the shunt FETs fully on
  at the placeholder values. Pin 10 to tp33 is nonzero (asserted).

  With the fitted FET and the placeholder AOT values, the band outputs and the NR signal are
  about twice the stand-in FET's (`fitted-fet-moves.md`).
- **Response 20 Hz-20 kHz, pin 4 / pin 10, record (logged, not asserted):**

| Hz | 20 | 43 | 93 | 200 | 431 | 928 | 2000 | 4310 | 9280 | 20000 |
|---|---|---|---|---|---|---|---|---|---|---|
| bandsOff [] (dB) | 4.49 | 4.73 | 5.18 | 5.22 | 5.19 | 5.21 | 5.26 | 4.95 | 5.01 | 6.15 |
| bandsOff [1, 2] (dB) | 4.36 | 4.46 | 4.49 | 4.49 | 4.49 | 4.47 | 4.46 | 4.68 | 5.14 | 6.28 |

  Output 2's direct-path gain alone is 1 + R548/R547 = 4.50 dB (Derived from the printed
  values, not simulated). The two rows differ by at most 0.80 dB.
- **Transient smoke run:** 1 kHz sine, 0.1 V peak at pin 10, 20 ms, max step 20 µs. It
  completes, and the pin 4 and tp33 traces pass `validateTrace` (1009 samples each)
  (asserted). Over 10-20 ms, pin 4 peaks at 0.1822 V about its mean (0.0004 V), and tp33
  at 0.1002 V about 7.888 V (logged, not asserted).
