# CAT22 refit: the card at VTO -3 V, IDSS 1.5 mA

The card has been refitted. `fitting.md` records the original fit (VTO -3 V, IDSS 1.0 mA,
band 2 outside its printed ranges); this document records the refit that replaced it, how its
values were selected, and how the refitted card behaves in the harness and in the whole
encoder. The plan is `docs/superpowers/plans/2026-12-10-cat22-refit.md`. Its evidence run
for band 2's FET is `band2-evidence.md`.

Every figure here is Simulated, from models that include Estimated devices (SPF321_SHUNT,
SFD108, the U33 additions). Every fitted value stays Estimated. The mV figures are the RMS of
an 850 Hz sine at the drive pin and at the output pin (`CAT35_MEASUREMENT_ASSUMPTION`).
Code: `tools/cat22-fit/refit.ts` and `refit-publish.ts` (selection and publication),
`circuits/cat22/fitted-values.ts` (the values), `circuits/cat22/fit/refit-selection.json`
(the selection artifact; no card code reads it), `circuits/cat22/fit/cat35-fit-result.json`
(fields `refit` and `originalFit`). Tests: `tests/circuits/cat22-refit.test.ts`,
`cat22-fitted.test.ts` (harness gate) and `cat22-encoder-fitted.test.ts` (whole encoder).

## The operator decisions

1. **Refit at VTO -3 V, IDSS 1.5 mA**, shared across the four bands. BETA = IDSS / VTO^2 =
   1.67E-4 after rounding (`SPF321_SHUNT.spice` and `CAT22_FITTED_FET`).
2. **Selection rule: the fit's own.** Per band, the best candidate by `compareCandidates`
   (feasible first, then violation, then cost), from the pool of every record logged at
   IDSS 1.5 mA by the band's three refinement searches (S1, S2, S3).
3. **No new search.** All twelve searches at 1.5 mA converged. Stage c's polish is not repeated.
4. **Pick by margin.** Decision 2's picks sat 0.008-0.136 mV inside an AC range edge, and
   rounding to 3 significant figures moved them 0.07-0.27 mV, so the gate failed in all four
   bands. The rule became: among feasible candidates whose rounded values pass
   `assertInterior`, take the largest worst-case AC margin (the minimum over Gain, Law 1 and
   Law 2 of the distance from the logged AC output to the nearer end of its printed range),
   ties by `compareCandidates`. Rounding and the gate were unchanged.
5. **The first by margin that passes when rounded.** Under decision 4, bands 1-3 passed and
   band 4 failed Law 1 at 65.251 mV (rounding moved it 0.57 mV). The rule: walk the decision 4
   ranking and take the first candidate whose shipped form (3-significant-figure values, BETA
   1.67E-4, at the committed `CAT35_FITTED_DC`) has AC and output DC inside the printed
   ranges at all three conditions. The DC record is then regenerated for the new card and the
   gate re-run.

## Selection history

| Step | Commit | Rule | Result |
| --- | --- | --- | --- |
| Select | 8c6729ce | Decision 2 (cost-first) | Picks recorded; log digests anchored here |
| Publish | d57fcab0 | Decision 2 values published | Gate failed in all four bands at 3 s.f., one AC condition each: band 1 Law 2 66.745, band 2 Law 2 77.009, band 3 Law 1 65.249, band 4 Law 2 66.999 mV |
| Margin | 3dc17cdb | Decision 4 | Bands 1-3 passed; band 4 failed Law 1 at 65.251 mV |
| Margin-pass | 84dbffbf, fix 66ccf147 | Decision 5 | Gate 12 of 12 in the harness and in the whole encoder |

Controller attribution of the first failure (read-only): the picks sat 0.008-0.136 mV inside
a range edge, and value rounding moved them 0.07-0.27 mV. BETA rounding moved them by at most
0.05 mV and the recomputed DC record by at most 0.002 mV.

### The pool and the picks

Each band's pool is its three searches at IDSS 1.5 mA. Every search converged with violation
0 (`refit-selection.json`, `starts`). No candidate was skipped by `assertInterior`.

| Band | S1 evaluations | S2 evaluations | S3 evaluations | Pick | Rank walked | Worst-case margin (logged, mV) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 84 | 90 | 146 | S1 | 1 | 0.255 |
| 2 | 127 | 155 | 99 | S1 | 1 | 0.421 |
| 3 | 220 | 88 | 106 | S3 | 1 | 0.323 |
| 4 | 177 | 80 | 114 | S1 | 3 | 0.303 |

**Band 4's walk** (shipped form, AC in mV against the printed ranges):

| Rank | Start | Margin (mV) | Gain | Law 1 | Law 2 | Result |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | S3 | 0.319 | 17.230 | 65.251 (above 65) | 67.804 | fails |
| 2 | S2 | 0.312 | 17.182 | 64.220 | 66.913 (below 67) | fails |
| 3 | S1 | 0.303 | 17.172 | 64.846 | 67.405 | passes, shipped |

Ranks 1 and 2 still fail at the regenerated DC record (`reproducedAtRegeneratedRecord` in the
selection artifact). Bands 1, 2 and 3 pass at their rank 1, so no walk was needed.

### How the selection can be checked

The refinement logs (`build/cat22-fit/evidence`) hash the model files and the tools that wrote
them. Two of those changed after the runs: `evidence.ts` was edited so that `heldBand2Gate`
reads `originalFit`, and `SPF321_SHUNT.spice` carries the refit FET. So the logs' code-hash
manifests no longer match HEAD, by design, and the evidence-run tools reproduce only at their
own code state. Selection integrity rests on the per-log sha256 in
`refit-selection.json`, anchored at 8c6729ce (`digestCommit`): the selection verified each
log's manifest at that state, read each strictly (a malformed line anywhere throws, and the
file is never repaired), and cross-checked its `.done.json` against its best record.

## The values that ship

AOT values rounded to 3 significant figures. FET: VTO -3 V, BETA 1.67E-4 (IDSS 1.5 mA).
Pair equivalents are from the unrounded fit (`PAIR_EQUIVALENT` in `fitted-values.ts`); only
each pair's equivalent is determined by Cat. 35, and the split within a pair is arbitrary
(`fitting.md`, "Result and the values that ship").

| Band | Rn01 | Rn02 | Rn11 | Rn12 | Rn17 | Rn01 parallel Rn02 | Rn11 parallel Rn12 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 83.3k | 163k | 1.91k | 6.72k | 6.30k | 55.2k | 1.49k |
| 2 | 134k | 83.6k | 1.27k | 8.16M | 14.9k | 51.4k | 1.27k |
| 3 | 108k | 107k | 13.4k | 17.7k | 6.42k | 53.8k | 7.62k |
| 4 | 84.7k | 147k | 31.3k | 16.2k | 6.58k | 53.7k | 10.7k |

Band 2's R212 (8.16 Mohm) is inside its 10 Mohm bound, with `assertInterior` holding on every
shipped value.

## The gate

Operator decision 4 of the fitting plan, unchanged: AC 16-18 / 55-65 / 67-77 mV and output DC
6-8 V, at Gain / Law 1 / Law 2 (`CAT35_P57`), at `CAT35_FITTED_DC`, on the rounded values and
rounded FET. AC in mV; the harness is `cat22-fitted.test.ts`, the encoder is
`cat22-encoder-fitted.test.ts`. Both ran 20 of 20 passing in this record's run.

| Band | Gain: harness / encoder | Law 1: harness / encoder | Law 2: harness / encoder | Output DC, harness (V) | Output DC, encoder (V) |
| --- | --- | --- | --- | --- | --- |
| 1 | 17.286 / 17.257 | 64.673 / 64.710 | 67.253 / 67.258 | 7.6147-7.6238 | 7.6147-7.6238 |
| 2 | 16.421 / 16.421 | 55.678 / 55.686 | 76.617 / 76.632 | 7.5037-7.5055 | 7.5037-7.5055 |
| 3 | 17.203 / 17.162 | 64.553 / 64.565 | 67.193 / 67.163 | 7.5789-7.5884 | 7.5789-7.5884 |
| 4 | 17.172 / 17.172 | 64.846 / 64.855 | 67.405 / 67.420 | 7.5786-7.5881 | 7.5786-7.5881 |

All twelve conditions pass in the harness and in the whole encoder. The narrowest distances
to a range end are band 4 Law 1 in the encoder (64.855 mV, 0.145 mV below its upper end) and
band 3 Law 2 in the encoder (67.163 mV, 0.163 mV above its lower end). The encoder agrees with
the harness within 0.05 mV on every AC figure, and no condition that passes in the harness
fails in the encoder. Every whole-encoder run settled at 0.5 s.

## The records

**Control DC** (V, harness; logged, not asserted), against targets 3.1 (Gain), 3.5 (Law 1)
and 3.7 (Law 2), which have no printed tolerance:

| Band | Gain | Law 1 | Law 2 |
| --- | --- | --- | --- |
| 1 | 3.0749 | 3.4888 | 3.6579 |
| 2 | 3.0687 | 3.4120 | 3.7383 |
| 3 | 3.0474 | 3.4569 | 3.6250 |
| 4 | 3.0473 | 3.4595 | 3.6268 |

**The p. 68 check** (operator decision 1 of the fitting plan: Law 2 at 40 mV in, and Law 1's
output against p. 68's 55-63 mV; logged, not asserted):

| Band | Law 2 at 40 mV: AC (mV) | Output DC (V) | Control (V) | Law 1 AC (mV) against 55-63 |
| --- | --- | --- | --- | --- |
| 1 | 67.087 | 7.6149 | 3.6199 | 64.673, outside |
| 2 | 72.957 | 7.5037 | 3.6701 | 55.678, inside |
| 3 | 67.007 | 7.5791 | 3.5871 | 64.553, outside |
| 4 | 67.249 | 7.5788 | 3.5891 | 64.846, outside |

The gate selects for the 55-65 mV range of Cat. 35 (p. 57), and the refit places Law 1 near
that range's upper end. So bands 1, 3 and 4 sit outside p. 68's narrower 55-63 mV range. The
original fit had them inside (59.4-59.7 mV). That is a cost of the margin rules, reported
here and not repaired.

## The fitted-DC record and ruling 7

`CAT35_FITTED_DC` (`circuits/cat22/fit/cat35-dc-fitted.ts`) was regenerated for the final card
from the output of `bun run tools/cat22-cat35-dc-run.ts --fitted`. A test re-runs that
producer and checks the record to 1 microvolt. That test shows only that the record
reproduces. It is not a comparison against an independent reference and cannot stand in for
the original 1% re-check.

**Ruling 7 is still open:** does recomputing the record discharge the original failed 1%
re-check? That is the operator's call. This document adds the evidence below and settles
nothing.

### The stage-a record's drift at the refit (logged, not asserted)

The R5 record (`CAT35_R5_DC`, stage-a start values, stand-in FET) against the encoder
operating point at the refit card (`cat35EncoderOperatingPoint`, the refit AOT values and
FET), in the format of `fitting.md`'s drift table. The difference is relative to the R5
record. Measured with a scratchpad script; there is no 1% assertion.

| Band | Drive pin: R5 / refit (V), difference | Output: R5 / refit (V), difference |
| --- | --- | --- |
| 1 | 10.383216 / 10.383285, 0.0007% | 7.478667 / 7.623793, **1.94%** |
| 2 | 7.630540 / 7.630561, 0.0003% | 7.460649 / 7.505471, 0.60% |
| 3 | 9.312882 / 9.312963, 0.0009% | 7.480137 / 7.588426, **1.45%** |
| 4 | 9.308527 / 9.308609, 0.0009% | 7.480115 / 7.588105, **1.44%** |

The common line is 7.468958 / 7.571314 V, **1.37%**. At the refit the stage-a record drifts by
more than 1% on the outputs of bands 1, 3 and 4 (1.94 / 1.45 / 1.44%) and on the summing DC
(1.37%), as it did at the original fit (1.23 / 1.59 / 1.65% and 1.21%). The drive pins stay
within 0.001%. The largest drift is band 1's output, 1.94%. The 1% re-check, repeated on the
new card, would fail again on the same four figures.

## Routing (U36) and the diagnostics

Pin 10 to pin 4 at 1 kHz, small signal, per volt in: 5.1308 in mode record and 1.6786 in mode
none, **9.705 dB** apart. That is more than 1 dB, so U36 stays closed. Pin 8 is 1.5073 per
volt in record (3.56 dB) and 1.5426 in none (3.76 dB); pin 7 is 1.5073 in record and 3.1204e-4
in none.

**Shunt FETs at rest** (VTO -3 V): all eight are below VTO, so all are off.

| Band | Qn01 Vgs (V) | Qn02 Vgs (V) | Vds (V) | Common source (V) |
| --- | --- | --- | --- | --- |
| 1 | -3.489 | -3.490 | 0.010 | 6.470 |
| 2 | -3.384 | -3.385 | 0.002 | 6.365 |
| 3 | -3.477 | -3.485 | 0.011 | 6.431 |
| 4 | -3.477 | -3.488 | 0.011 | 6.431 |

**tp60** is 2.725 V against 3.0 V +/- 0.5 V (p. 61), inside the tolerance (U34 stays open).
tp59 is 6.948 V (p. 61: 6.6 V) and tp58 is 2.746 V. **Compressor output DCs** (p. 61: 6.8 V):
pin B 7.624 V, pin H 7.505 V, pin L 7.588 V, pin R 7.588 V, with the common line at 7.571 V,
all inside the Cat. 35 output-DC range of 6-8 V.

## The refit beside the original fit

| | Original fit | Refit |
| --- | --- | --- |
| FET | VTO -3 V, BETA 1.11E-4 (IDSS 1.0 mA) | VTO -3 V, BETA 1.67E-4 (IDSS 1.5 mA) |
| Search | Stages a, b, c, with a grid of FET points | None: the twelve refinement searches of the evidence run, selected from |
| Band 2 | Outside the printed ranges at all three AC conditions | Inside every printed range |
| Bands 1, 3, 4 | Inside | Inside, with Law 1 near the 65 mV edge |
| Law 1 against p. 68 (55-63 mV) | Inside, bands 1, 3, 4 | Outside, bands 1, 3, 4 |
| Routing, pin 10 to pin 4 | 9.460 dB | 9.705 dB |
| tp60 | 2.993 V | 2.725 V |

What changed: the FET's IDSS, the values of all 20 AOT parts, the selection rule (a pool and a
margin walk instead of a stage-c polish), and the DC record. What did not: the gate, the
bounds, weights and ranges, the harness and encoder fixtures, and the evidence class of every
value. The original result is kept in `cat35-fit-result.json` under `originalFit`, and
`fitting.md` still records it, including its drift table and its gate. Re-running `extract.ts`
or `convergence.ts` against the committed result refuses a result that carries a `refit` field,
so the refit cannot be overwritten by the original fit's tools.

## Readiness for fixture generation

Of the plan's three conditions, the harness gate (12 of 12) and the whole-encoder gate (12 of
12) hold. The third, the operator's disposition of ruling 7 with the drift table above, is
open.
