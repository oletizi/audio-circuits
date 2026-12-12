# CAT22 card model: model additions

Parts the card model adds that are not on the sheet (`src-loc-cat22-schematic`, AOC441/3
Issue 4). They are listed in `circuits/cat22/model-additions.ts` (`CAT22_MODEL_ADDITIONS`),
kept apart from the sheet data in `circuits/cat22/sheet/`, and applied by `cat22Card`
(`circuits/cat22/index.ts`). Every id is prefixed `model_`. They answer U33
(`unresolved-card-model.md`).

## Leakage resistors across series electrolytics

**Why.** Series pairs of electrolytics leave their junction with no DC path, so a whole-card
operating point or transient is singular there (U33).

**Topology.** One resistor in parallel with each capacitor of the pair, between that
capacitor's own two terminals, which is where real leakage flows. A shunt from the junction
to ground would add a path the circuit does not have.

| Addition | Across | Junction | Value |
|---|---|---|---|
| `model_leakage_summation_clipper_coupling_c1` | C531 | `summation_clipper_coupling_mid` | 5.33 Mohm |
| `model_leakage_summation_clipper_coupling_c2` | C532 | `summation_clipper_coupling_mid` | 5.33 Mohm |
| `model_leakage_compressor_band<n>_gain_element_input_c1` | Cn00 (n = 1-4) | `compressor_band<n>_input_coupling_mid` | 5.33 Mohm |
| `model_leakage_compressor_band<n>_gain_element_input_c2` | Cn01 (n = 1-4) | `compressor_band<n>_input_coupling_mid` | 5.33 Mohm |
| `model_leakage_compressor_band<n>_limiter_coupling_c2` | Cn04 (n = 1-4) | `compressor_band<n>_limiter_coupling_mid` | 5.33 Mohm |
| `model_leakage_compressor_band<n>_limiter_coupling_c1` | Cn05 (n = 1-4) | `compressor_band<n>_limiter_coupling_mid` | 5.33 Mohm |

Eighteen additions in all, one per capacitor across nine junctions. A census of the card for
nets reached only by capacitors finds exactly these nine without the additions and none with
them; the test asserts both, so a new floating pair or a stale entry fails. The pins of each are the two nets of its capacitor as the sheet data
carries it; the test checks that.

**Value basis.** Every paralleled capacitor is printed "10/16" (10 µF, 16 V). The cited limit
is that of a present-day general-purpose aluminium electrolytic, standing for the class, not
for the part Dolby fitted: Panasonic, Aluminum Electrolytic Capacitors, Radial Lead Type,
M-A series (85 °C 2000 h, 6.3 V to 100 V), datasheet dated 1-Sep-25,
<https://industrial.panasonic.com/cdbs/www-data/pdf/RDF0000/ABA0000C1218.pdf>,
Specifications, "Leakage current": I ≤ 0.01 CV or 3 µA, the greater, 2 minutes after
reaching rated voltage, at 20 °C (C in µF, V the rated voltage). (The English edition prints
the clause without "whichever is greater"; Panasonic's other radial-lead sheets, such as
FC-A, print it with, and the Chinese edition of M-A has the equivalent.)

Arithmetic: 0.01 × 10 µF × 16 V = 1.6 µA, below 3 µA, so the limit is 3 µA;
16 V / 3 µA = 5.33 Mohm. The module computes this from each capacitor's print and rating.

**Label and class.** A leakage limit bounds the current from above and so the resistance from
below. It does not give the real conductance at the operating bias. Each addition is labelled "numerical stabilization" and classed Estimated. No result
may be read as depending on the exact value.

**Sensitivity.** `transcription-simulated.md`, "Model additions: sensitivity". Over a
hundredfold range (×0.1 to ×10), the band 3 limiter node tp25 moves 0.145 V (927% of its
0.016 V at ×1), the summation fixture's tp58 moves 3.53%, and the band 3 limiter junction
3.17%. The value is material to those operating points, so U33 stays open with those figures.
The detector trace (test point 29) moves at most 0.030%. The summing node's AC response
moves up to 0.041 dB, the lift 0.023 dB, inside the 0.05 dB the operator ruled for that
check (the plan set 0.01 dB).
