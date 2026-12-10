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
    DC (`CAT35_OUTPUT_DC`).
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
  - `STAND_IN_FET` is read from the model file (VTO -3.058, BETA 3.207e-4).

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
  The output and common-line DCs do depend on the AOT values. Task 4 re-checks all three
  with the fitted values.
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
  encoder composition 1.85 s, a ratio of 3.79.
- **Other stimuli.** The band 3 Gain measurement at the 10k placeholder took 0.53 s.
- **Run length.** A measurement that needs a doubled run costs more: the run length doubles
  each time, up to 4 s.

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
- **What the check covers.** It is made at the stage-a start values only. Task 4 re-checks
  the fitted card in the encoder composition.
- **Not a fit result.** At the start values every Law 1 and Law 2 output is below its
  printed range (55-65 and 67-77 mV); fitting the values is Task 3's work.

## Fixture choice (controller ruling R3)

`CAT35_FIT_FIXTURE = "harness"`. Task 3 fits in the per-band harness.

- **The criterion passes.** At the start values the harness agrees with the encoder
  composition within 0.05 dB AC and 10 mV DC.
- **The encoder composition is not cheap enough to replace it.** It costs 3.79 times the
  harness per measurement. The brief moves the fit to the encoder composition only when
  that ratio is below 2.
