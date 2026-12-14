# CAT22 reference curves: the proposals for the operator

The fitting plan (Task 6) ends here. This document proposes, for the operator to approve or
change before any curve is generated:

1. the set of reference curves the acfx DSP is tested against;
2. the §9.7 fidelity tolerances;
3. the phase tolerance the design record's §4 asks for;
4. the G4 tolerance, carried unchanged from Task 5;
5. what the following plan does once these are approved.

Design record (acfx), §4 and §5:
https://github.com/audiocontrol-org/acfx/blob/feature/dolby-a-encoder/docs/superpowers/specs/2026-12-08-a-type-encoder-acfx-design.md.
§9.7 is in the input spec, `2026-12-08-dolby-a-encoder-design.md`, in the same directory.

**Every figure marked "proposed" in this document is proposed, for operator approval.** No
test asserts any of them. An agent never authors the acceptance criteria for its own
artifact; these figures take effect only when the operator approves them.

## The state of the fitted card

The card the curves would come from is the refitted card: `circuits/cat22/fitted-values.ts`
(`CAT22_SUPPLIED`), with the fitted FET in `lib/sim/models/SPF321_SHUNT.spice` (VTO -3 V,
BETA 1.67E-4, IDSS 1.5 mA), one shared parameter set for all four bands (operator decision 2).
`refit.md` records it. Every figure below is Simulated.

- **All four bands pass the Cat. 35 printed ranges** (operator decision 4), in the per-band
  harness and in the whole encoder, 12 of 12 conditions each. **Band 2 now passes**: its AC
  outputs are 16.421 / 55.686 / 76.632 mV (encoder) against 16-18 / 55-65 / 67-77 mV.
- **What it cost.** Law 1 for bands 1, 3 and 4 is 64.710 / 64.565 / 64.855 mV (encoder), at
  the 65 mV edge and outside p. 68's 55-63 mV; the original fit had them inside (59.4-59.7
  mV). The refit's G4 width moved away from G4 (-3.993 dB of input, the original -0.431
  dB), and the boosts at -10 and +10 dB from the 50% point now differ by +0.409 and -0.415
  dB, where the original fit was within tolerance (`held-out-g4.md`, "The refitted card").
- **The original fit's state, kept as history.** Band 2 failed all three ranges
  (15.814 / 51.986 / 82.949 mV in the encoder); 67 of its 72 grid searches stopped at their
  cap (`fitting.md`, "Grid table"; `fit-convergence.md`). The evidence run then showed that a
  shared FET at VTO -3 V, IDSS 1.5 mA places all four bands (`band2-evidence.md`).
- **Ruling 7 is discharged** by the operator; the readiness rule holds (`refit.md`).

The approved figures below (fit residuals, p. 68 check, phase record, G4 differences) are the
original fit's figures, unchanged, with some wording updated; the refit's figure is reported
beside each it bears on.

## 1. The curve set

### The level reference

- **Proposed: every level is stated in volts RMS of a sine at pin 10 (the card input),
  driven by an ideal source (series 0 ohm).** It is also given in dB re 1 V RMS (dBV).
  These are the same terms the fit (`cat35.ts`, `CAT35_MEASUREMENT_ASSUMPTION`) and the G4
  sweep (`held-out-g4.md`) used.
- **The relation to Dolby Level is open: U37** (`unresolved-card-model.md`). The records
  give Dolby Level as 300 mV at the reference point, test point 33 (`src-360-manual` p. 41).
  The Cat. 35 check feeds 290-310 mV into pin 10 and reads 290-310 mV at tp33 (pp. 57, 68).
  The simulated tp33 / pin 10 ratio is +0.025 dB at 1 kHz (`transcription-simulated.md`,
  "Why the card-input figures differ"; 0.02-0.03 dB in the phase record, below). So at
  850 Hz, Dolby Level is about 300 mV RMS at pin 10, -10.46 dBV. This does not settle the
  relation:
  - the manual does not say its mV figures are RMS (U4);
  - the pin 10 to tp33 path includes R502, which has only a working value (U6);
  - the tp33 / pin 10 ratio varies with frequency, from -0.11 dB at 20 Hz to +1.47 dB at
    20 kHz.
- Until U37 closes, a curve states pin 10 volts. It does not state dB re Dolby Level.

### Validation class

**Every proposed curve is Reconstruction agreement** (design record §4, "What each fixture
records", item 4). Material inputs to every curve are Estimated:

- the fitted AOT values and the fitted SPF321_SHUNT (fitted through Estimated devices);
- SFD108 (Estimated);
- the U33 leakage additions (Estimated);
- R502 and ?M9-1 (working values, Estimated).

No curve can be Circuit fidelity while any of these is Estimated. The only Held-out
published measurement in this work is the G4 comparison (`held-out-g4.md`). It is a
comparison, not a reference curve, and it stays as Task 5 recorded it.

### Variants

- **Stock:** `bandsOff: []`, mode `"record"`. The all-on encoder is the baseline
  configuration (design record §5a).
- **Studio trick:** `bandsOff: [1, 2]`, mode `"record"`. It is decision 4's traced change
  (R109/R209 lifted), and decision 5's "off" rule applied to bands 1 and 2. Label: "Studio
  trick (estimated)".
- **Direct path:** `bandsOff: [1, 2, 3, 4]`, mode `"record"`. It is decision 5's rule on
  every band, which leaves the direct path. It is the denominator of every boost and the
  anchor of the phase argument. It is a non-reference combination (§5a), and the label says
  so.
- **Single bands:** band n alone (the other three off), for §9.1's individual band
  responses. These are non-reference combinations under the Estimated "off" rule (§5a). They
  are validated for internal correctness, not for fidelity, and are kept apart from the
  stock and studio-trick curves.

### Common settings

- **Network:** `cat22Card({ supplied: CAT22_SUPPLIED, composition: "encoder", mode:
  "record", bandsOff })`, rails ideal at `CAT22_ENCODER_RAILS`.
- **Output node:** pin 4, read at 1e12 ohm, unless stated.
- **Frequencies, where a curve sweeps frequency:** 20 Hz to 20 kHz, the base-ten
  third-octave series (20 x 10^(k/10), k = 0..30, 31 points). This is the series the phase
  record used.
- **Large-signal curves:** settled as in the G4 sweep. The 20-cycle window ends at the stop
  time and again 20 cycles earlier, and the two AC RMS values must agree within 0.2% (the
  Cat. 35 rule), or the stop time doubles from 0.5 s up to 4 s. A level that does not settle
  is recorded as unsettled, not dropped.
- **Levels, where a curve sweeps level:** proposed 1 dB steps from -60 dBV (1 mV) to +9.5 dBV
  (3 V) at pin 10. Task 5 used 2.5 dB steps, and its width difference cannot be separated from
  that sampling at the sharp knee (open item O1, below). The G4 sweep's measured cost was 3.9 to
  6.9 s per level, settled (`held-out-g4.md`).

### The curves

| Id | Quantity | Stimulus and levels | Frequencies | Variants | Output | Analysis | §4 class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C1 | Small-signal frequency response: magnitude (dB) and phase (deg) of pin 4 / pin 10 | AC, 1 V at pin 10, rest operating point | 31 third-octave points | stock, studio trick, direct path, single bands | pin 4 | small-signal AC | Reconstruction agreement; direct path and single bands are also non-reference combinations (§5a), for internal correctness |
| C2 | Relative phase, direct path against correction: arg(V(tp33) / V(pin 8)); with N = T - D at pin 4, arg(N / D) | as C1 | as C1 | stock, studio trick | tp33, pin 8, pin 4 | small-signal AC | Reconstruction agreement |
| C3 | Static gain curve: pin 4 AC RMS against pin 10 RMS; boost = 20 log10 (on / direct path) | sine; -60 to +9.5 dBV in 1 dB steps | 40, 80, 200, 1000, 3000, 5000, 9000, 15000 Hz | stock, studio trick, direct path | pin 4 | transient, settled | Reconstruction agreement; direct path also non-reference (§5a) |
| C4 | Frequency response at several levels: pin 4 / pin 10 (dB) | sine at -50, -40, -30, -20, -10 dBV | 31 third-octave points | stock, studio trick, direct path | pin 4 | transient, settled | Reconstruction agreement; direct path also non-reference (§5a) |
| C5 | Maximum enhancement: boost (dB) at the lowest level, against frequency | read from C1 (stock / direct path) and checked against C3's lowest 10 dB | as C1 | stock, studio trick | pin 4 | derived from C1, C3 | Reconstruction agreement |
| C6 | Detector timing: pin 4 envelope after a level step; time to 90% and to 10% of the change | sine stepped up and down by 10 and 20 dB from -50 dBV, and back | 1000, 5000 Hz | stock, studio trick | pin 4 | transient | Reconstruction agreement |

Notes on the curves:

- **C3's frequencies** sit inside each band and at the band edges (§9.1: below, above and
  around each boundary). The edges are 80 Hz and 3 kHz (band 2's limits) and 9 kHz (band 4's
  lower edge). 40 Hz is inside band 1, 1 kHz inside band 2, 5 kHz inside band 3, and 15 kHz
  inside band 4. 1 kHz is also the G4 frequency.
- **C4's levels** span the region where Task 5's simulated boost falls from B0 to near 0 at
  1 kHz: the 90% point is -44.1 dBV and the 10% point -23.5 dBV (`held-out-g4.md`).
- **C6's evidence is the weakest.** The fit is static, so nothing in this plan characterises
  timing (see §9.7, "Dynamic response timing", below). C6 is proposed so that a timing
  reference exists. Its step sizes and frequencies are a starting proposal, not derived from
  evidence.
- **Every fixture records** the card state (the refit: all four bands inside the Cat. 35
  ranges, Law 1 near the 65 mV edge for bands 1, 3, 4), the level reference and U37, the
  fitted-values commit, and its evidence class, as §4 asks.

### Band 2 and the curve set

Band 2 is derived by subtraction (`manuals.md`, "Band 2: subtraction"), and it carries the
mid band, 80 Hz to 3 kHz. **Resolved by the refit: band 2 passes its printed ranges**
(`band2-evidence.md`, "What this means for O3"), so the stock curves in its range carry no
failed-gate state. The options below were the operator's choices before the refit; option (a)
was taken, at the shared-FET point the evidence run found (VTO -3 V, IDSS 1.5 mA).

At the original fit, band 2's AC outputs were 15.81 / 51.98 / 82.93 mV, 0.63 dB below the
range centre at Gain and 1.25 dB below and 1.23 dB above it at Law 1 and Law 2. How far that
error reached pin 4 was never measured; band 2 is now inside its ranges.

Options before the refit (history): (a) refit first, taken (`refit.md`); (b) generate as
fitted with band 2's state recorded; (c) generate the unaffected set first. (b), (c) not taken.

## 2. The §9.7 tolerances

The tolerances apply to the DSP against the approved reference curves. The evidence below
bears on how well those curves stand for a CAT22. It sets the scale below which a tighter
tolerance would buy no fidelity.

### The evidence from this plan

**Fit residuals** (Cat. 35, whole encoder, `fitting.md`), in dB from the printed range
centre (17, 60, 72 mV):

| Band | Gain | Law 1 | Law 2 |
| --- | --- | --- | --- |
| 1 | -0.045 | -0.095 | -0.014 |
| 2 | -0.628 (0.102 below the range) | -1.245 (0.490 below) | +1.230 (0.646 above) |
| 3 | -0.007 | -0.056 | -0.025 |
| 4 | +0.018 | -0.071 | -0.007 |

The harness and the encoder agree within 0.021 dB at the fitted values (`fitting.md`, "Cat.
35 gate in the whole encoder").

**Beside it, the refit** (whole encoder, `refit.md`; Simulated), same centres:

| Band | Gain | Law 1 | Law 2 |
| --- | --- | --- | --- |
| 1 | +0.130 | +0.656 | -0.592 |
| 2 | -0.301 | -0.648 | +0.542 |
| 3 | +0.082 | +0.637 | -0.604 |
| 4 | +0.087 | +0.676 | -0.571 |

All twelve are inside their ranges. **Crossing:** the approved text says the passing bands
land within 0.10 dB of the range centres. At the refit the residuals reach 0.676 dB (Law 1,
band 4) and 0.604 dB (Law 2, band 3); band 2's largest is 0.648 dB. Harness and encoder
agree within 0.021 dB (0.041 mV), as at the original fit.

**Cat. 35 range widths**, around the centre: Gain -0.53 / +0.50 dB, Law 1 -0.76 / +0.70 dB,
Law 2 -0.63 / +0.58 dB. These are the band-output spreads Dolby's own test accepted between
cards. They are the only documented figure for card-to-card variation.

**Leakage uncertainty (U33):** 0.041 dB on the summing node's line response, from x0.1 to
x10 of the Estimated leakage resistors (`unresolved-card-model.md`). It is Simulated and
covers one node.

**The p. 68 check:** at 40 mV in, Law 2's output is 70.49 / 70.31 / 70.33 mV for bands 1,
3 and 4. At 50 mV it is 71.94 / 71.90 / 71.91 mV (harness, `fitting.md`). So the open
discrepancy between pp. 57 and 68 moves Law 2 by 0.18-0.19 dB. Law 1 is inside p. 68's
55-63 mV for bands 1, 3 and 4 and outside it for band 2 (51.98 mV).
**At the refit:** Law 2 at 40 mV in is 67.087 / 72.957 / 67.007 / 67.249 mV (bands 1-4); the
50 mV run was not repeated, so the 0.18-0.19 dB figure has no refit counterpart. Law 1 is
outside 55-63 mV for bands 1, 3 and 4 (64.673 / 64.553 / 64.846 mV, harness) and inside it for
band 2 (55.678 mV). **Crossing:** the approved statement is reversed.

**G4 differences** (descriptive only; they set no tolerance, see item 4): simulated minus G4
pass 1 is B0 -0.489, width -0.431, and boost at -20 / -10 / 0 / +10 dB from the 50% point
-0.353 / -0.047 / -0.245 / +0.038 dB. **At the refit** (`held-out-g4.md`, "The refitted
card"): B0 -0.245, width -3.993, and -0.108 / +0.409 / -0.122 / -0.415 dB. **Crossing:**
the width is -3.993 dB against a 0.182 dB tolerance; the original's -0.431 was already outside
it (as were B0, and the boosts at -20 and 0 dB). The boosts at -10 and +10 dB (tolerances
0.131 / 0.142) were inside it originally and are now outside. Descriptive; no pass/fail is given.

### Row by row

| §9.7 row | Provisional | Evidence that bears on it | Proposed, for operator approval |
| --- | --- | --- | --- |
| Static gain response | ±0.5 dB | Fit residuals ≤ 0.10 dB (bands 1, 3, 4) and up to 1.25 dB (band 2), at band outputs, at 850 Hz. Range widths ±0.50-0.76 dB. U33 0.041 dB. p. 68 input discrepancy 0.18-0.19 dB at Law 2. G4 differences up to 0.49 dB (descriptive). At the refit: bands 1-4 residuals up to 0.68 dB, band 2 included; G4 B0 difference 0.245 dB. | **±0.5 dB**, DSP against C3, at every level and frequency of C3. Not to be read as fidelity to hardware (Reconstruction agreement). |
| Frequency response | ±0.5 dB over the characterised range | Fit residuals are at 850 Hz only. The frequency shape comes from the filters, whose sections are within 0.12 dB of their Derived corners (`transcription-simulated.md`). The input path rises to +1.47 dB at 20 kHz, and that rise is part of the reference. U33 0.041 dB. | **±0.5 dB over 20 Hz-20 kHz**, DSP against C1 and C4. The characterised range is the 31 third-octave points. |
| Maximum enhancement | ±0.5 dB | B0 at 1 kHz is 9.462 dB (Simulated). It is 0.49 dB below G4, and that difference is descriptive. The Gain range width is ±0.5 dB at band outputs. Band 2's Gain is 0.63 dB below centre. At the refit B0 is 9.707 dB (0.245 dB below G4) and band 2's Gain is 0.30 dB below centre. | **±0.5 dB**, DSP against C5. |
| Dynamic response timing | Within 10% of characterised reference | None. This plan fitted static levels only and characterised no timing. Nothing bounds the reference's own timing uncertainty (detector parts, FET, U33 leakage). | **±10%**, approved by the operator on 2026-12-11 as a model-agreement figure on valid afterDrive times (`reference-curves.md`, "Timing sensitivity and the C6 tolerance"). It was first held as provisional, with no figure proposable from this plan's evidence; the C6 sensitivity spreads are kept as evidence of hardware uncertainty, not as the tolerance. |
| Direct-path unity response | Within floating-point precision | This plan does not bear on it. It is the DSP's bypass check (§9.3: all correction off, unity gains). The circuit's direct path is not unity: pin 10 to pin 4 with every band off is 4.489-4.496 dB at 1 kHz (`held-out-g4.md`), and tp33 / pin 10 runs from -0.11 to +1.47 dB over 20 Hz-20 kHz. | **Carry unchanged** as a DSP-internal check. The circuit's direct path is compared as the "direct path" variant of C1 and C3 under the rows above, not under this row. |
| Block-size dependence | No material difference | This plan does not bear on it (a DSP property). | **No figure from this plan's evidence.** Suggested for the acfx plan: output identical to floating-point precision across block sizes at one sample rate, for stationary parameters. That is a DSP design call, outside this evidence. |

Why ±0.5 dB rather than tighter or looser, for the three dB rows:

- **Tighter would not buy fidelity to hardware.** The documented spread between cards alone
  is as large: the Cat. 35 ranges accept ±0.5-0.76 dB at band outputs. Band 2 sat 1.25 dB
  off at the original fit (0.65 dB at the refit), and the 50 mV against 40 mV discrepancy alone is 0.18-0.19 dB.
- **Nothing here argues for looser.** The passing bands land within 0.10 dB of the range
  centres, so the reference is not what would force a wider figure for them. A DSP error
  above 0.5 dB would exceed the Gain range Dolby accepted between cards.
  **Crossing:** at the refit the bands sit up to 0.68 dB from the range centres (Law 1), above
  the proposed ±0.5 dB. Whether this bears on the tolerance is the operator's call.
- **This does not bound the DSP's distance from hardware.** Under Reconstruction agreement,
  ±0.5 dB says how closely the DSP tracks this reconstruction, nothing more.
- **The proposal does not stack the margins.** The reference's uncertainty and the DSP
  tolerance are not added into one figure, because no combined uncertainty of the reference
  has been estimated.

## 3. The phase tolerance

### The phase record (Step 1)

`tests/circuits/cat22-phase-record.test.ts`. Simulated, Reconstruction agreement.

- **Run.** Small-signal AC of the fitted encoder, mode `"record"`, at the rest operating
  point. Pin 10 carries an ideal source (DC 0 V, AC 1 V, series 0 ohm), as in
  `cat22-encoder-fitted-fixture.ts`. Pin 4 is read at 1e12 ohm.
- **Points.** 20 Hz to 20 kHz at 10 points per decade, the base-ten third-octave series (3
  points per octave, the octave taken as 10^0.3), 31 points.
- **Phase convention.** Phases are unwrapped along the sweep from the principal value
  (-180, 180] at 20 Hz. A step of more than 180 degrees between adjacent points counts as a
  wrap.
- **Columns:**
  - **rel** is arg(V(tp33) / V(pin 8)): the direct path against the noise-reduction signal.
  - **pin 8** is |V(pin 8)| per volt at pin 10.
  - **pin 4** is the pin 10 to pin 4 phase and magnitude.
  - **N / T** and **arg(N / D)** are taken at pin 4:
    - T is pin 4 in the variant;
    - D is pin 4 with `bandsOff: [1, 2, 3, 4]` (the direct path);
    - N = T - D is the correction contribution.
  - **delta** is the phase error in the correction path whose error vector, 2|N| sin(delta/2),
    could move |T| by 0.5 dB at worst alignment, up or down; the downward case binds
    (180 means none can).
- **tp33.** Its magnitude is -0.11 dB at 20 Hz, 0.02-0.03 dB from 100 Hz to 1.26 kHz, and
  +1.47 dB at 20 kHz in both variants. It is logged by the test and not repeated here.

**Stock (`bandsOff: []`):**

| Hz | rel (deg) | pin 8 (dB) | pin 4 phase (deg) | pin 4 (dB) | N / T (dB) | arg(N / D) (deg) | delta (deg) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 20.0 | -12.82 | 4.07 | 23.86 | 14.36 | -3.15 | 19.22 | 4.61 |
| 25.2 | -9.40 | 4.18 | 18.44 | 14.51 | -3.17 | 14.49 | 4.62 |
| 31.7 | -6.45 | 4.21 | 13.93 | 14.58 | -3.19 | 10.49 | 4.63 |
| 39.9 | -3.86 | 4.19 | 10.16 | 14.59 | -3.22 | 7.08 | 4.64 |
| 50.2 | -1.65 | 4.08 | 7.04 | 14.54 | -3.26 | 4.20 | 4.67 |
| 63.2 | -0.02 | 3.90 | 4.64 | 14.42 | -3.33 | 2.05 | 4.70 |
| 79.6 | 0.65 | 3.67 | 3.15 | 14.27 | -3.40 | 0.97 | 4.74 |
| 100 | 0.38 | 3.50 | 2.49 | 14.16 | -3.46 | 0.90 | 4.77 |
| 126 | -0.17 | 3.45 | 2.16 | 14.13 | -3.47 | 1.19 | 4.78 |
| 159 | -0.49 | 3.47 | 1.79 | 14.14 | -3.47 | 1.30 | 4.78 |
| 200 | -0.53 | 3.51 | 1.32 | 14.16 | -3.46 | 1.17 | 4.77 |
| 252 | -0.41 | 3.53 | 0.78 | 14.18 | -3.45 | 0.91 | 4.77 |
| 317 | -0.20 | 3.54 | 0.22 | 14.19 | -3.45 | 0.60 | 4.77 |
| 399 | 0.04 | 3.53 | -0.36 | 14.18 | -3.45 | 0.28 | 4.77 |
| 502 | 0.27 | 3.50 | -0.95 | 14.16 | -3.46 | -0.02 | 4.77 |
| 632 | 0.45 | 3.44 | -1.56 | 14.12 | -3.48 | -0.25 | 4.79 |
| 796 | 0.52 | 3.34 | -2.15 | 14.06 | -3.51 | -0.37 | 4.80 |
| 1000 | 0.33 | 3.20 | -2.66 | 13.96 | -3.56 | -0.20 | 4.83 |
| 1260 | -0.43 | 2.99 | -2.93 | 13.82 | -3.63 | 0.53 | 4.87 |
| 1590 | -2.28 | 2.75 | -2.68 | 13.66 | -3.72 | 2.35 | 4.92 |
| 2000 | -5.74 | 2.59 | -1.61 | 13.56 | -3.76 | 5.79 | 4.94 |
| 2520 | -10.38 | 2.75 | -0.01 | 13.64 | -3.69 | 10.42 | 4.90 |
| 3170 | -14.17 | 3.28 | 0.83 | 13.96 | -3.49 | 14.19 | 4.79 |
| 3990 | -16.23 | 3.86 | 0.15 | 14.35 | -3.29 | 16.24 | 4.68 |
| 5020 | -18.65 | 4.37 | -0.87 | 14.68 | -3.12 | 18.64 | 4.59 |
| 6320 | -23.00 | 5.22 | -1.06 | 15.25 | -2.83 | 22.98 | 4.44 |
| 7960 | -25.51 | 6.97 | -2.99 | 16.53 | -2.36 | 25.48 | 4.21 |
| 10000 | -20.39 | 9.10 | -12.10 | 18.28 | -1.97 | 20.34 | 4.02 |
| 12600 | -8.95 | 10.70 | -28.95 | 19.68 | -1.78 | 8.89 | 3.93 |
| 15900 | 4.48 | 11.63 | -50.82 | 20.51 | -1.68 | -4.57 | 3.89 |
| 20000 | 17.96 | 12.13 | -77.48 | 20.95 | -1.62 | -18.09 | 3.86 |

**Studio trick (`bandsOff: [1, 2]`):**

| Hz | rel (deg) | pin 8 (dB) | pin 4 phase (deg) | pin 4 (dB) | N / T (dB) | arg(N / D) (deg) | delta (deg) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 20.0 | -7.69 | -45.14 | 10.72 | 4.43 | -42.44 | 14.20 | 180 |
| 25.2 | 2.83 | -44.99 | 8.45 | 4.47 | -42.32 | 2.32 | 180 |
| 31.7 | 14.74 | -45.07 | 6.61 | 4.50 | -42.42 | -10.66 | 180 |
| 39.9 | 29.44 | -45.43 | 5.10 | 4.51 | -42.78 | -26.24 | 180 |
| 50.2 | 49.45 | -46.13 | 3.88 | 4.51 | -43.46 | -46.97 | 180 |
| 63.2 | 78.58 | -46.98 | 2.91 | 4.49 | -44.29 | -76.68 | 180 |
| 79.6 | 117.40 | -46.93 | 2.18 | 4.46 | -44.19 | -115.93 | 180 |
| 100 | 152.79 | -44.93 | 1.67 | 4.43 | -42.15 | -151.57 | 180 |
| 126 | 173.82 | -41.91 | 1.29 | 4.39 | -39.09 | -172.81 | 180 |
| 159 | 183.67 | -38.56 | 0.97 | 4.35 | -35.70 | -182.86 | 180 |
| 200 | 187.91 | -34.97 | 0.71 | 4.28 | -32.04 | -187.26 | 180 |
| 252 | 190.05 | -31.19 | 0.54 | 4.16 | -28.15 | -189.54 | 91.29 |
| 317 | 191.77 | -27.30 | 0.52 | 3.98 | -24.08 | -191.36 | 53.14 |
| 399 | 193.78 | -23.36 | 0.81 | 3.67 | -19.83 | -193.45 | 31.84 |
| 502 | 196.42 | -19.39 | 1.78 | 3.19 | -15.38 | -196.17 | 18.91 |
| 632 | 199.95 | -15.42 | 4.32 | 2.40 | -10.62 | -199.75 | 10.90 |
| 796 | 204.61 | -11.46 | 10.85 | 1.20 | -5.46 | -204.45 | 6.01 |
| 1000 | 210.74 | -7.52 | 27.52 | -0.17 | -0.15 | -210.61 | 3.26 |
| 1260 | 218.78 | -3.65 | 58.55 | 0.56 | 2.99 | -218.68 | 2.27 |
| 1590 | 229.28 | 0.08 | 80.32 | 4.90 | 2.38 | -229.20 | 2.44 |
| 2000 | 242.75 | 3.53 | 82.72 | 9.70 | 1.02 | -242.68 | 2.85 |
| 2520 | 259.11 | 6.44 | 73.93 | 13.59 | 0.05 | -259.06 | 3.19 |
| 3170 | 276.89 | 8.55 | 59.74 | 16.33 | -0.57 | -276.85 | 3.42 |
| 3990 | 293.35 | 9.85 | 44.52 | 18.00 | -0.95 | -293.32 | 3.58 |
| 5020 | 306.17 | 10.65 | 31.23 | 19.00 | -1.15 | -306.15 | 3.66 |
| 6320 | 315.25 | 11.48 | 20.33 | 19.89 | -1.21 | -315.25 | 3.69 |
| 7960 | 323.88 | 12.76 | 8.87 | 21.13 | -1.17 | -323.89 | 3.67 |
| 10000 | 336.33 | 14.21 | -7.55 | 22.53 | -1.12 | -336.36 | 3.65 |
| 12600 | 352.40 | 15.22 | -29.54 | 23.52 | -1.10 | -352.46 | 3.64 |
| 15900 | 369.29 | 15.66 | -55.33 | 23.95 | -1.09 | -369.39 | 3.63 |
| 20000 | 385.63 | 15.70 | -85.19 | 23.96 | -1.06 | -385.77 | 3.62 |

**The refit's phase record** (same test and settings; full tables in `refit.md`, "The phase
record at the refit"; Simulated). The tables above are the original fit's and are unchanged.
The largest change at any of the 31 points, refit minus original:

| Column | Stock | Studio trick |
| --- | --- | --- |
| rel (deg) | +1.67 at 3.17 kHz | +0.32 at 79.6 Hz |
| pin 8 (dB) | +0.40 at 2.00 kHz | +0.09 at 796 Hz |
| pin 4 phase (deg) | -1.04 at 3.17 kHz | +0.82 at 1.26 kHz |
| pin 4 (dB) | +0.27 at 1.59 kHz | +0.09 at 1.59 kHz |
| N / T (dB) | +0.14 at 1.59 kHz | +0.13 at 1 kHz |
| arg(N / D) (deg) | -1.67 at 3.17 kHz | -0.32 at 79.6 Hz |
| delta (deg) | -0.08 at 1.59 kHz | -1.20 at 252 Hz (finite values only) |

**The largest phase change is 1.67 degrees (stock rel and arg(N / D), 3.17 kHz).** The
smallest delta is 3.86 degrees (stock, 20 kHz) and 2.26 degrees (studio trick, 1.26 kHz),
against 3.86 and 2.27: the proposed ±3 and ±2 degrees stand. **Crossings of the text below:**
stock rel is within 0.74 degrees from 79.6 Hz to 1.26 kHz and 0.98 at 63 Hz (approved: 0.7 from
63 Hz); it reaches -13.36 degrees at 20 Hz, -24.89 at 8 kHz and +18.12 at 20 kHz (approved:
-12.8, -25.5, +18.0).

What the record shows (the original fit's):

- **Stock.** The direct path and the correction signal are within 0.7 degrees of each other
  from 63 Hz to 1.26 kHz. They part to -12.8 degrees at 20 Hz and to -25.5 degrees at
  8 kHz, and they reach +18.0 degrees at 20 kHz. At pin 4, arg(N / D) follows -rel within
  0.4 degrees from 317 Hz up. Below that the two part, by 2.0 degrees at 63 Hz and 6.4
  degrees at 20 Hz, so the summation adds a phase of its own at low frequencies.
- **Studio trick, below about 250 Hz.** The correction signal at pin 8 is 35 to 47 dB below
  pin 10. The relative phase there is the phase of a residue, and the unwrapped value climbs
  through 180 degrees.
- **Studio trick, above about 250 Hz.** The unwrapped relative phase runs from 190 to 386
  degrees. Its principal value is -170 degrees at 252 Hz, -131 degrees at 1.59 kHz, -45 degrees
  at 6.3 kHz and +26 degrees at 20 kHz. That is consistent with bands 3 and 4, the only
  bands left, being high-pass sections working below their corners; the record does not
  separate them.
- **The studio trick's dip near 1 kHz.** The two paths partly cancel at 1 kHz, where pin 4 is
  -0.17 dB, about 4.6 dB below the direct path (4.49 dB at 1 kHz, `held-out-g4.md`), and |N|
  exceeds |T| from 1.26 to 2.52 kHz. This is where the studio trick's magnitude is most sensitive to phase.

### Proposed phase tolerance

**Basis.** A phase error delta in the correction path adds an error vector of magnitude
2|N| sin(delta/2) to the output. At worst alignment it moves |T| by
20 log10(1 + x) upward or 20 log10(1 - x) downward, with x = 2|N| sin(delta/2) / |T|. The
downward case reaches 0.5 dB first: it needs x = 1 - 10^(-0.5/20) = 0.0559, against
10^(0.5/20) - 1 = 0.0593 upward. Setting the downward move equal to the frequency-response
figure (-0.5 dB, item 2) gives the delta column. The phase tolerance is then the phase error
that, by itself, could use up the frequency-response tolerance in either direction. That
keeps it consistent with the dB rows rather than adding an independent figure. The
worst-alignment rule is this proposal's own construction, offered for approval; it is
conservative, because for a pure phase rotation the error vector's direction relative to T
is fixed by arg(N / T), so the actual move is at most the worst-alignment one.

- **Stock: ±3 degrees** on the relative phase (rel, and arg(N / D) at pin 4), 20 Hz to
  20 kHz, at small signal. The smallest delta is 3.86 degrees (20 kHz), rounded down. At
  ±3 degrees the worst-case move at 20 kHz is -0.386 / +0.369 dB. ±4 degrees would exceed the
  rule there (-0.518 dB).
- **Studio trick: ±2 degrees** on the same quantity, from 252 Hz to 20 kHz. The smallest
  delta is 2.27 degrees (1.26 kHz), rounded down. At ±2 degrees the worst-case move at
  1.26 kHz is -0.439 / +0.418 dB. At and below 200 Hz, the last sampled point with delta
  180 degrees, no phase error can move |T| by 0.5 dB, so no tolerance applies there. The
  lower limit is set by the grid: the onset lies between 200 and 252 Hz, and the limit runs
  from 252 Hz, the first point with a finite delta (91.29 degrees).
- **Pin 4's own phase (C1)** is recorded as a reference curve. No tolerance is proposed for
  it: a phase common to both paths does not change the sum, and the design record's
  criterion is the relative phase.

Both figures, their ranges, and the choice of no tolerance on pin 4's own phase are
proposed, for operator approval.

Limits of this basis:

- **It covers small signal only.** At higher levels the correction signal is compressed, and
  the bound should loosen as |N| / |T| falls. That has not been computed. If the operator
  wants the phase checked at level, delta can be read from C4 the same way.
- **It scales with the frequency-response figure.** If the operator approves another dB
  figure, delta scales nearly in proportion. For example, ±0.25 dB gives 1.96 degrees in
  place of 3.86 (stock, 20 kHz) and 1.15 in place of 2.27 (studio trick, 1.26 kHz), about
  half.
- **The reference's own phase uncertainty is not estimated.** U33, the FET and R502 may move
  the phase. A sensitivity run, the phase record repeated at U33 x0.1 and x10 and at the
  neighbouring FET grid points, would show whether ±2-3 degrees is finer than the reference
  can support.
- **Band 2 affected the stock figures** between about 80 Hz and 3 kHz at the original fit
  (item 1); at the refit it is inside its ranges.

## 4. The G4 tolerance

**Carried unchanged from Task 5 Step 3a** (`held-out-g4.md`, "Proposed G4 tolerance";
committed in 2305bf71, before the sweep script bce90899 and before any simulated figure).
It is prospective: it was set before the comparison. The observed differences are shown
beside it, and they were not used to set it.

| Metric | Proposed G4 tolerance (prospective) | Observed, simulated minus G4 pass 1 (descriptive) | At the refit |
| --- | --- | --- | --- |
| B0 | 0.139 dB | -0.489 dB | -0.245 dB |
| 50% point | 0.199 dB of input | not compared (no common input reference) | not compared |
| Width, 90% to 10% | 0.182 dB of input | -0.431 dB | -3.993 dB |
| Boost at 50% point -20 dB | 0.144 dB | -0.353 dB | -0.108 dB |
| Boost at 50% point -10 dB | 0.131 dB | -0.047 dB | +0.409 dB |
| Boost at 50% point +0 dB | 0.122 dB | -0.245 dB | -0.122 dB |
| Boost at 50% point +10 dB | 0.142 dB | +0.038 dB | -0.415 dB |

Proposed, for operator approval, as Task 5 set it. G4 is reported without pass/fail
(operator decision 3).

- **If the operator wants a threshold informed by the observed differences,** it must be
  labelled **retrospective**. A later pass against it would not count as an independent
  check, because the threshold was chosen after seeing the result. An independent check
  then needs new evidence: another held-out published curve, a measured unit, or a fresh
  digitization procedure (O2, below).
- The tolerance is the digitization uncertainty only. It does not say how closely a CAT22
  should track a drawn A301 characteristic (`held-out-g4.md`).

## Open items carried to the operator

Deferred items (U37, SPF321 real parameters) and their reopening conditions are listed in `reference-curves.md`, "Open items".

- **O1. The G4 width and the sweep's sampling.** The width difference (-0.43 dB) cannot be
  separated from the 2.5 dB sampling of the simulated sweep at its sharp knee (90% point
  -44.1 dBV). Proposed: a refined sweep from -50 to -40 dBV, at 0.5 dB steps for example,
  recorded as a sensitivity figure for the width (at the refit the width difference is -3.99
  dB; its separation from the sampling is untested). It would not
  revise the tolerance. C3's
  proposed 1 dB steps reduce the same error in the reference curves.
  **Status: refined sweep run.** The width moves by -0.035 dB of input (16.993 to 16.958 dB);
  Simulated (`held-out-g4.md`, "Refined sweep (O1)"). The tolerance is not revised.
- **O2. The G4 tolerance is likely too small.** It rests on one pair of digitizations that
  share the scan, the threshold and the tracing rules. It measures rendering, calibration
  and scan direction, not the draftsman's accuracy. So it is likely smaller than the real
  reading uncertainty. Ways to widen the evidence:
  - digitize with a different method, or by a different person;
  - use another print of the figure;
  - find the same characteristic in another source.
  Any figure from these would be new evidence, set before any comparison.
- **O3. Band 2's failed gate (item 1): resolved by the refit; closed by the operator.** Band 2 passes its printed
  ranges (`refit.md`; Simulated), option (a) taken. **Ruled: evidence first**
  (`band2-evidence.md`). The refit regressed the p. 68 check for bands 1, 3, 4 and moved the
  G4 width away from G4 (item 2). **Ruling 7** is discharged (`refit.md`).
- **O4. U37**, the level reference (`unresolved-card-model.md`).
- **O5. The timing and block-size rows.** Timing is resolved: ±10%, approved by the operator on
  2026-12-11 as a model-agreement figure (`reference-curves.md`, "Timing sensitivity and the C6
  tolerance"). The block-size row has no figure from this evidence (item 2).
  **Status: timing resolved by operator decision (2026-12-11). afterDrive is C6's timing basis
  (raw is kept as a reference measurement; it times the drive step). C6's tolerance is ±10%,
  approved, a model-agreement figure on the valid afterDrive t10/t90 times of stock and studio
  trick, like C1-C5's ±0.5 dB (Reconstruction agreement).** The sensitivity figures A 875%
  (without VTO -4 V) and B 6572% (all six perturbations; Simulated) are not approved; they are
  kept as evidence of hardware uncertainty (`reference-curves.md`, "Timing sensitivity and the
  C6 tolerance"). A C6 pass means the timing matches the nominal model, not a real CAT22, until
  the SPF321's real values are known; the 38.1 deg stock phase change at VTO -4 V carries the
  same note. The block-size row is unchanged: it is a DSP property.

## 5. What the following plan does once these are approved

**Status: C1-C6 generated** (`circuits/cat22/reference/fixtures/`, `reference-curves.md`); the
timing and phase sensitivity runs and O1's refined sweep are recorded
(`docs/cat22/data/sensitivity.json`, `docs/cat22/data/g4-sim-boost-refined.json`). The fixtures
are vendored in acfx at commit d31f378cf886799280d5dcfa4cb3b93cce6f862e
(`tests/fixtures/a-type-encoder/reference/`), from audio-circuits 3c6bf874, with C6 at ±10%
approved as model agreement (O5).

- **Starts only when the readiness rule holds** (`refit.md`): both twelve-test gates pass
  (they do), and the operator has disposed of ruling 7 (discharged). The rule holds. O3 is
  resolved.
- **Generates the approved curves** (the approved subset of C1-C6, at the approved levels,
  frequencies and variants) from the refitted card.
- **Writes each as a fixture file in the §4 format.** The format is to be settled in that
  plan (design record §4 and §11). Each fixture records:
  - the audio-circuits commit and the schematic source and revision (AOC441/3 Issue 4, the
    LoC sheet);
  - the simulation method: analysis, solver settings, stimulus, settling rule;
  - every material model input with its provenance and evidence class: the fitted values and
    FET, SFD108, the U33 additions, R502, ?M9-1;
  - its validation class, Reconstruction agreement;
  - the band 2 state and the level reference (U37).
- **Hands the fixtures over to acfx** (`tests/fixtures/a-type-encoder/reference/`). Refreshing
  them there is an explicit, committed step. The approved tolerances go with them.
- **Leaves to the operator:** the sensitivity runs proposed for the timing
  and phase rows, and O1's refined sweep, unless the operator folds them into that plan.
