# CAT22 encoder composition: bias diagnostic

Every figure here is **Simulated** and is diagnostic evidence only: **logged, not asserted**.
It is recorded by `tests/circuits/cat22-encoder.test.ts` ("operating point"), the first
operating point of the connected noise-reduction path. Summary and the other encoder
figures: `transcription-simulated.md`, "Encoder composition".

**Caveat: placeholder AOT values.** The 20 compressor AOT resistors (Rn01, Rn02, Rn11, Rn12,
Rn17) take the test-only STRUCTURAL PLACEHOLDER, 10k each
(`tests/circuits/cat22-placeholder.ts`); their values come from the fitting plan. R502 is
22K (Estimated) from `CAT22_WORKING_VALUES`. The devices are stand-ins (`devices.md`):
BC168/BC169 and 2N4058 Estimated, SPF321 and SPF321_SHUNT Estimated, SFD108 Estimated. So
these figures show how this model biases with these values; they are not the card's bias,
and the isolated fixtures of the previous plan stay the bias gate. The last section, "Fitted
values", uses the fitting plan's fitted values instead.

## Conditions

- Network: `cat22Card({ composition: "encoder", mode: "record", bandsOff: [] })`, 422
  components (the stock card's 494 less the 72 parts of the line amplifier, the power supply
  and the meter amplifier), with the model additions (U33).
- Rails: ideal DC sources at `CAT22_ENCODER_RAILS`, the sheet's labels: 18, 10, 9.1, 3.8 and
  3.2 V.
- Input pin 10 held at 0 V by an ideal source; pin 4 read at 1e12 ohm.
- The operating point converged.

## Bipolar transistors

Bounds used only to flag, from the previous plan: |Vbe| 0.45-0.80 V and |Vce| > 0.3 V.
50 BJTs, **none flagged**.

| Designator | Model | Vbe (V) | Vce (V) | Flag |
|---|---|---|---|---|
| Q500 | BC169 | 0.556 | 8.118 | - |
| Q501 | 2N4058 | 0.670 | 8.563 | - |
| Q502 | 2N4058 | 0.647 | 10.132 | - |
| Q503 | BC169 | 0.654 | 8.577 | - |
| Q520 | BC169 | 0.595 | 7.793 | - |
| Q521 | BC169 | 0.585 | 9.411 | - |
| Q522 | 2N4058 | 0.701 | 10.112 | - |
| Q181 | 2N4058 | 0.642 | 7.605 | - |
| Q182 | BC168 | 0.654 | 8.273 | - |
| Q280 | 2N4058 | 0.659 | 8.590 | - |
| Q281 | BC168 | 0.655 | 5.604 | - |
| Q282 | BC168 | 0.614 | 8.786 | - |
| Q283 | BC168 | 0.643 | 11.014 | - |
| Q380 | BC169 | 0.645 | 8.699 | - |
| Q381 | 2N4058 | 0.633 | 9.943 | - |
| Q480 | BC169 | 0.645 | 8.704 | - |
| Q481 | 2N4058 | 0.634 | 9.939 | - |
| Q100 | BC168 | 0.602 | 16.331 | - |
| Q104 | 2N4058 | 0.610 | 14.402 | - |
| Q105 | BC168 | 0.526 | 14.926 | - |
| Q106 | 2N4058 | 0.622 | 0.792 | - |
| Q107 | BC169 | 0.638 | 4.437 | - |
| Q108 | BC168 | 0.672 | 10.482 | - |
| Q109 | BC169 | 0.542 | 14.973 | - |
| Q200 | BC168 | 0.602 | 16.331 | - |
| Q204 | 2N4058 | 0.610 | 14.403 | - |
| Q205 | BC168 | 0.590 | 14.918 | - |
| Q206 | 2N4058 | 0.622 | 0.787 | - |
| Q207 | BC169 | 0.638 | 4.437 | - |
| Q208 | BC168 | 0.672 | 10.482 | - |
| Q209 | BC169 | 0.542 | 14.973 | - |
| Q300 | BC168 | 0.602 | 16.331 | - |
| Q304 | 2N4058 | 0.610 | 14.402 | - |
| Q305 | BC168 | 0.508 | 14.910 | - |
| Q306 | 2N4058 | 0.622 | 0.793 | - |
| Q307 | BC169 | 0.638 | 4.437 | - |
| Q308 | BC168 | 0.672 | 10.482 | - |
| Q309 | BC169 | 0.542 | 14.999 | - |
| Q400 | BC168 | 0.602 | 16.331 | - |
| Q404 | 2N4058 | 0.610 | 14.402 | - |
| Q405 | BC168 | 0.508 | 14.910 | - |
| Q406 | 2N4058 | 0.622 | 0.793 | - |
| Q407 | BC169 | 0.638 | 4.437 | - |
| Q408 | BC168 | 0.672 | 10.482 | - |
| Q409 | BC169 | 0.542 | 14.999 | - |
| Q530 | BC168 | 0.590 | 15.528 | - |
| Q531 | BC168 | 0.658 | 8.900 | - |
| Q540 | BC169 | 0.577 | 5.736 | - |
| Q541 | BC169 | 0.577 | 11.008 | - |
| Q542 | 2N4058 | 0.660 | 7.585 | - |

## JFETs

Recorded with their signs, gate and drain against source; no bounds are applied.

| Designator | Model | Vgs (V) | Vds (V) |
|---|---|---|---|
| Q180 | SPF321 | -2.506 | 6.963 |
| Q101 | SPF321_SHUNT | 0.477 | 0.002 |
| Q102 | SPF321_SHUNT | 0.477 | 0.001 |
| Q103 | SPF321 | -2.701 | 13.018 |
| Q201 | SPF321_SHUNT | 0.477 | 0.002 |
| Q202 | SPF321_SHUNT | 0.477 | 0.001 |
| Q203 | SPF321 | -2.701 | 13.018 |
| Q301 | SPF321_SHUNT | 0.477 | 0.002 |
| Q302 | SPF321_SHUNT | 0.476 | 0.001 |
| Q303 | SPF321 | -2.701 | 13.018 |
| Q401 | SPF321_SHUNT | 0.477 | 0.002 |
| Q402 | SPF321_SHUNT | 0.476 | 0.001 |
| Q403 | SPF321 | -2.701 | 13.018 |

**Re-run with the fitted SPF321_SHUNT** (VTO -3 V, BETA 1.11e-4; the fitting plan's
Task 3). Only the FET's parameters changed. The two tables above and the sweep below are
from that run. The figures that moved, with the stand-in's values, are in
`fitted-fet-moves.md`. The largest move is 1 mV.

## Readings

These are readings of the figures above, not separate checks.

- **The shunt FETs are fully on at rest.** In every band, Qn01 and Qn02 (SPF321_SHUNT) sit at
  Vgs about +0.48 V with Vds near 0, so each compressor's attenuator is at its lowest
  resistance with no signal. Whether these FETs should be off at rest in the real card is an
  open expectation (Estimated, from reading the circuit; no record in this repo establishes it).
  The FET
  sources sit on Qn00's emitter (test point 30 in band 3, 1.67 V). Qn00's base is set by
  Rn00 15K from the 9.1 V rail against Rn01 and Rn02, two placeholder AOTs. Qn01's gate
  reaches the control line (test point 29 in band 3, 2.79 V) through Rn04 330K. Qn02's gate
  reaches it through Rn13 and the Rn10-Rn12 divider, where Rn11 and Rn12 are placeholders.
  The placeholder sweep below tests whether the placeholder values account for it.
- **DC levels that differ from the manual's.** The compressor outputs (pins B, H, L, R)
  sit at 3.07-3.09 V and the common line at 3.06 V. The 360 manual gives 6.8 V for Qn05 e
  (p. 61) [ed-360-manual]. Q531's collector (test point 60) sits at 8.90 V against 3.0 V
  ± 0.5 V (p. 60, note 2, and p. 61; see U34). Which part of the model causes each gap is
  not established. The placeholder AOT values are one candidate, because they set the
  compressors' bias; the sweep below moves the common source.
- **Other levels.** tp33 (the reference point) 7.89 V; pin 8 0 V (AC-coupled through C533,
  returned by R534 and, in record, R544).

## Placeholder sweep (Simulated, logged, not asserted)

Recorded by `tests/circuits/cat22-encoder-bias-sweep.test.ts`. It uses the same encoder
(mode record, bandsOff []) and the same rails, input and load. The AOTs on the shunt FETs'
source and gate paths are scaled: Rn01 and Rn02 (Qn00's base to ground, which sets the common
source) and Rn11 and Rn12 (the Qn02 gate divider). They are scaled ×0.1 and ×10 from the
placeholder 10k, first all four together and then one pair at a time, in all four bands at
once. Every other value is unchanged, and no part is added or changed. The figures are Vgs in
volts, gate against source. The off count compares Vgs with SPF321_SHUNT's VTO, read from
`lib/sim/models/SPF321_SHUNT.spice` (now the fitted -3 V; -3.058 V for the stand-in). A Vgs
below VTO is pinched off.

| Setting | Q101 | Q102 | Q201 | Q202 | Q301 | Q302 | Q401 | Q402 | band 3 source (V) | Vgs < VTO (off) |
|---|---|---|---|---|---|---|---|---|---|---|
| placeholder (×1) | 0.477 | 0.477 | 0.477 | 0.477 | 0.477 | 0.476 | 0.477 | 0.476 | 1.669 | 0 |
| Rn01, Rn02, Rn11, Rn12 ×0.1 | 0.508 | 0.508 | 0.508 | 0.508 | 0.508 | 0.507 | 0.508 | 0.507 | 0.074 | 0 |
| Rn01, Rn02 ×0.1 | 0.508 | 0.507 | 0.508 | 0.507 | 0.508 | 0.507 | 0.508 | 0.507 | 0.074 | 0 |
| Rn11, Rn12 ×0.1 | 0.477 | 0.477 | 0.477 | 0.477 | 0.477 | 0.476 | 0.477 | 0.476 | 1.669 | 0 |
| Rn01, Rn02, Rn11, Rn12 ×10 | -3.337 | -3.391 | -3.337 | -3.391 | -3.364 | -3.417 | -3.364 | -3.417 | 6.319 | 8 |
| Rn01, Rn02 ×10 | -3.338 | -3.343 | -3.338 | -3.343 | -3.364 | -3.370 | -3.364 | -3.370 | 6.319 | 8 |
| Rn11, Rn12 ×10 | 0.478 | 0.472 | 0.478 | 0.472 | 0.477 | 0.471 | 0.477 | 0.471 | 1.669 | 0 |

These are with the fitted FET. The rows that moved did so by at most 2 mV; the stand-in's
figures are in `fitted-fet-moves.md`. The off counts are the same against either VTO.

**Verdict: the placeholder values are sufficient to explain the bias (sweep); the cause is
not established.**
- Raising Rn01 and Rn02 ×10 (100k each) lifts the common source to 6.32 V in band 3. Every
  shunt FET then goes to Vgs -3.34 to -3.42 V, past VTO, so all of them are off at rest.
- Rn11 and Rn12 alone move Vgs by at most 0.005 V.
- At ×0.1 every FET stays on.

So Rn01 and Rn02 at ×10 alone are sufficient to turn every shunt FET off. The forward-biased
gates at the placeholder values are not evidence of a fault in gate polarity, the SPF321_SHUNT model or the
control-divider topology. The sweep does not test those three: it shows only that the
placeholder values are enough to turn the FETs off. It did not show that the card's fitted
values do so. They do: at the fitted values every shunt FET rests off ("Fitted values",
below). That is consistent with the placeholder values explaining the bias. It does not test
gate polarity, the model or the divider either.

## Fitted values

Two fits are recorded here. The first, under "Original fit", is the card as first fitted
(VTO -3 V, BETA 1.11e-4). The second, "Refit card", is the card that ships now (VTO -3 V,
BETA 1.67e-4, IDSS 1.5 mA; `refit.md`). The refit's figures are the current ones.

### Refit card

Recorded by `tests/circuits/cat22-encoder-fitted.test.ts`, "diagnostics". Logged, not
asserted. Same network, rails, input and load as below; the AOT values and FET are the
refit's (`circuits/cat22/fitted-values.ts`). Simulated, from models that include Estimated
devices; the fitted values are Estimated.

**Shunt FETs at rest, against VTO -3 V.** All eight Qn01 and Qn02 are below VTO, so all are
off.

| Band | Qn01 Vgs (V) | Qn02 Vgs (V) | Vds (V) | Common source (V) |
|---|---|---|---|---|
| 1 | -3.489 | -3.490 | 0.010 | 6.470 |
| 2 | -3.384 | -3.385 | 0.002 | 6.365 |
| 3 | -3.477 | -3.485 | 0.011 | 6.431 |
| 4 | -3.477 | -3.488 | 0.011 | 6.431 |

**Pin 8 / pin 10 at 1 kHz** (per volt in): 1.5073 (3.56 dB) in mode record, 1.5426 (3.76 dB)
in mode none. Pin 4 per volt: 5.1308 in record, 1.6786 in none, 9.705 dB apart (the U36 1 dB
check passes). Pin 7 is 1.5073 in record and 3.1204e-4 in none.

**tp60: 2.725 V**, against 3.0 V +/- 0.5 V (p. 61) [ed-360-manual]: inside. tp59 is 6.948 V
(p. 61: 6.6 V) and tp58 is 2.746 V.

**Compressor output DCs, against 6.8 V (p. 61):** pin B 7.624 V, pin H 7.505 V, pin L
7.588 V, pin R 7.588 V, with the common line at 7.571 V: 0.70-0.82 V above 6.8 V and inside
the Cat. 35 output-DC range of 6-8 V.

### Original fit

The figures in this subsection are the original fit's (VTO -3 V, BETA 1.11e-4). They are kept
as the record of that fit and are superseded by the refit card's above.

Recorded by `tests/circuits/cat22-encoder-fitted.test.ts`, "diagnostics" (the fitting plan's
Task 4). Logged, not asserted: each figure is checked to be finite and counted.
- **Network.** The same encoder (mode record, bandsOff []), the same rails, input and load.
- **Values.** The fitted AOT values (`CAT22_SUPPLIED`, `circuits/cat22/fitted-values.ts`) in
  place of the placeholder, and the fitted SPF321_SHUNT (VTO -3 V, BETA 1.11e-4).
- **Evidence.** Simulated, from models that include Estimated devices. The fitted values are
  Estimated, and band 2's fail the Cat. 35 printed ranges (`fitting.md`).

**Shunt FETs at rest, against the fitted VTO (-3 V).** Every Qn01 and Qn02 is below VTO, so all
eight are off at rest. Under the placeholder values all eight were on (Vgs about +0.48 V).

| Band | Qn01 Vgs (V) | Qn02 Vgs (V) | Vds (V) | Common source (V) |
|---|---|---|---|---|
| 1 | -3.238 | -3.462 | 0.011 | 6.223 |
| 2 | -3.324 | -3.324 | 0.002 | 6.305 |
| 3 | -3.237 | -3.454 | 0.012 | 6.195 |
| 4 | -3.233 | -3.454 | 0.012 | 6.191 |

**Pin 8 / pin 10 at 1 kHz** (small signal, the NR signal per volt in): 1.4450 (3.20 dB) in
mode record, 1.4792 (3.40 dB) in mode none. With the placeholder values it was 0.06325 and
0.06568 (`transcription-simulated.md`).

| Per volt at pin 10, 1 kHz | Mode record | Mode none |
|---|---|---|
| pin 4 | 4.9882 | 1.6786 |
| pin 8 | 1.4450 | 1.4792 |
| pin 7 | 1.4450 | 0.000312 |
| common line | 1.4867 | 1.4873 |
| pins B, H, L, R | 0.0489, 8.734, 0.937, 0.0853 | 0.0489, 8.732, 0.936, 0.0853 |

Pin 4 in record differs from none by 9.460 dB, and the U36 1 dB check passes. With mode none,
pin 7 is 73.5 dB below pin 8.

**tp60 (Q531's collector, U34): 2.993 V**, against 3.0 V ± 0.5 V (p. 60, note 2, and p. 61)
[ed-360-manual]: inside the tolerance. tp59 (Q530 e) is 6.756 V, against 6.6 V on p. 61, and
tp58 is 3.012 V. With the placeholder values tp60 was 8.90 V in this network. The
full-summing-node fixture, with its outputs held at 6.8 V, gave 3.81 V.

**Compressor output DCs, against 6.8 V (p. 61, Qn05 e)** [ed-360-manual]: pin B 7.387 V,
pin H 7.447 V, pin L 7.361 V and pin R 7.357 V, with the common line at 7.379 V. All are
0.56-0.65 V above 6.8 V and inside the Cat. 35 output-DC range of 6-8 V. Under the
placeholder values they were 3.07-3.09 V.
