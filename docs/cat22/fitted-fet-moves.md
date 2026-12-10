# CAT22: figures moved by the fitted SPF321_SHUNT

The fitting plan's Task 3 replaced SPF321_SHUNT's VTO and BETA with fitted values
(`lib/sim/models/SPF321_SHUNT.spice`; `fitting.md`).

| | VTO (V) | BETA (A/V²) |
| --- | --- | --- |
| Stand-in (2N5457 basis) | -3.058 | 3.207e-4 |
| Fitted | -3 | 1.11e-4 |

LAMBDA, CGS and CGD did not change. Every test that builds a compressor from the card model
reads the model file, so these tests now run with the fitted FET, including the ones with
placeholder AOT values.

Some checks pass a FET explicitly. Those that record how something was made keep the 2N5457
stand-in (`STAND_IN_FET`, read from `SPF321.spice`, which carries the same derivation):
- the R5 DC record, its producer and its re-check;
- Task 2's termination check and cost run;
- the fit's stage a.

Their figures do not move.

This page records every logged figure that moved, as the full suite at commit a3fb18bc
(stand-in) and at the model update (fitted) logged them. The cause of every move is the
FET's parameters: nothing else changed between the two runs.

Figures that did not move:
- the DC records (`CAT35_PIN_DC`, `CAT35_OUTPUT_DC`, `CAT35_SUMMING_DC`), checked to 1 µV
  with the stand-in;
- the termination check, also run with the stand-in;
- every figure without an SPF321_SHUNT in its network.

The wall-clock timings vary from run to run and are not counted as moves.

All figures are Simulated.

## Band 3 compressor fixture (`transcription-simulated.md`)

These use the placeholder AOT values.

| Node | Stand-in x0.1 / x1 / x10 (change) | Fitted x0.1 / x1 / x10 (change) |
| --- | --- | --- |
| compressor_band3_input_coupling_mid | 0.827124 / 0.833864 / 0.834544 V (0.89%) | 0.827130 / 0.834115 / 0.834820 V (0.92%) |
| compressor_band3_attenuator_input | 1.654247 / 1.667728 / 1.669088 V (0.89%) | 1.654260 / 1.668230 / 1.669639 V (0.92%) |
| compressor_band3_output_base | 3.531831 / 3.560770 / 3.563815 V (0.90%) | 3.532503 / 3.561519 / 3.564572 V (0.90%) |
| compressor_band3_limiter_coupling_mid | 1.839308 / 1.788217 / 1.782694 V (3.17%) | 1.839657 / 1.788593 / 1.783073 V (3.16%) |
| tp25 | 0.146785 / 0.015663 / 0.001574 V (927.09%) | 0.146812 / 0.015666 / 0.001574 V (927.06%) |
| tp29 at 20 ms | 2.786829 / 2.786872 / 2.786877 V (0.0017%) | 2.786858 / 2.786936 / 2.786943 V (0.0031%) |
| tp29 at 30 ms | 2.862387 / 2.862887 / 2.862901 V (0.018%) | 2.874331 / 2.875053 / 2.875070 V (0.026%) |
| tp29 at 70 ms | 2.975860 / 2.976715 / 2.976737 V (0.030%) | 2.995679 / 2.996845 / 2.996871 V (0.040%) |

## Encoder composition (`transcription-simulated.md`, `unresolved-card-model.md` U36)

These use the placeholder AOT values. Per volt at pin 10, 1 kHz.

| Quantity | Stand-in | Fitted |
| --- | --- | --- |
| pin 4, record / none | 1.7526 / 1.6786 | 1.8226 / 1.6786 |
| record-none difference | 0.375 dB | 0.715 dB |
| pin 8, record / none | 0.03266 / 0.03391 | 0.06325 / 0.06568 |
| common line, record / none | 0.03451 / 0.03450 | 0.06686 / 0.06684 |
| pin 7 below pin 8, none | 40.72 dB | 46.46 dB |
| pins B, H, L, R (record) | 0.0025, 0.166, 0.0022, 0.0041 | 0.0051, 0.318, 0.0046, 0.0081 |
| pin 4 transient, peak about mean (mean) | 0.1752 V (-0.0002 V) | 0.1822 V (0.0004 V) |

Reading: the shunt FETs rest fully on at the placeholder values. A lower BETA makes each
of them a higher resistance, so the attenuators pass about twice the signal.

Response, pin 4 / pin 10, record (dB), at 20, 43, 93, 200, 431, 928, 2000, 4310, 9280 and
20000 Hz:

| Row | Stand-in | Fitted |
| --- | --- | --- |
| bandsOff [] | 4.47, 4.63, 4.85, 4.88, 4.86, 4.87, 4.90, 4.78, 4.96, 6.11 | 4.49, 4.73, 5.18, 5.22, 5.19, 5.21, 5.26, 4.95, 5.01, 6.15 |
| bandsOff [1, 2] | 4.36, 4.46, 4.49, 4.49, 4.49, 4.48, 4.47, 4.65, 5.06, 6.19 | 4.36, 4.46, 4.49, 4.49, 4.49, 4.47, 4.46, 4.68, 5.14, 6.28 |
| largest difference between the rows | 0.40 dB | 0.80 dB |

## Encoder bias (`encoder-bias-diagnostic.md`)

These use the placeholder AOT values. Operating point, in V.

| Part | Stand-in | Fitted |
| --- | --- | --- |
| Q104, Q304, Q404 Vce | 14.403 | 14.402 |
| Q205 Vce | 14.919 | 14.918 |
| Q206 Vbe | 0.621 | 0.622 |
| Q305, Q405 Vbe / Vce | 0.507 / 14.911 | 0.508 / 14.910 |
| Q530 Vce | 15.529 | 15.528 |
| Qn01 Vgs / Vds (n = 1-4) | 0.477, 0.477, 0.476, 0.476 / 0.001 | 0.477 / 0.002 |
| Qn02 Vgs / Vds (n = 1-4) | 0.476, 0.476, 0.475, 0.475 / 0.000 | 0.477, 0.477, 0.476, 0.476 / 0.001 |
| Qn03 Vds | 13.019 | 13.018 |

Placeholder sweep: the ×1, ×0.1 and Rn11/Rn12 ×10 rows moved by at most 2 mV in Vgs (for
example, Q101 at Rn01/Rn02 ×0.1: 0.507 then 0.508). The ×10 rows of Rn01/Rn02 did not move,
and the off counts are the same: 8 at Rn01/Rn02 ×10, 0 elsewhere.

## Termination check at the fitted FET (not a move; kept for reference)

The termination check (`fitting.md`) runs with the stand-in and reproduces its Task 2
table.

At commit 5368ea2e it ran with the fitted FET by mistake: `STAND_IN_FET` then read
`SPF321_SHUNT.spice`. Fix round 1 corrected this. The figures from that run are kept below,
since they show the fitted FET at the stage-a start values. The Gain rows match the stand-in
run. The Law 1 and Law 2 outputs, harness against encoder composition (mV):

| Band | Law 1, stand-in | Law 1, fitted | Law 2, stand-in | Law 2, fitted |
| --- | --- | --- | --- | --- |
| 1 | 41.0299 / 41.0453 | 50.4301 / 50.4416 | 39.7329 / 39.7085 | 62.4497 / 62.3619 |
| 2 | 43.5504 / 43.5534 | 54.3886 / 54.3958 | 54.8632 / 54.8796 | 86.2241 / 86.2119 |
| 3 | 44.2758 / 44.2845 | 53.3723 / 53.3741 | 42.3188 / 42.3128 | 64.8009 / 64.7770 |
| 4 | 44.2762 / 44.2762 | 53.3737 / 53.3777 | 42.3216 / 42.3280 | 64.8054 / 64.8147 |

With the fitted FET the criterion (0.05 dB AC, 10 mV DC) also passes:
- the largest AC difference is 0.0213 dB (band 3 Gain);
- the largest Law 1 or Law 2 difference is 0.0122 dB (band 1 Law 2);
- output DCs agree within 0.01 mV.
