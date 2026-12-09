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
checks:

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
| 20 Hz | -0.109 dB |
| 1 kHz | +0.025 dB |
| 10 kHz | +0.413 dB |
| 20 kHz | +1.474 dB |
| 40 kHz | -1.459 dB |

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
