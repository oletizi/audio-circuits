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

The refinement logs (`circuits/cat22/fit/evidence/`) hash the model files and the tools that wrote
them. Two of those changed after the runs: `evidence.ts` was edited so that `heldBand2Gate`
reads `originalFit`, and `SPF321_SHUNT.spice` carries the refit FET. So the logs' code-hash
manifests no longer match HEAD, by design, and the evidence-run tools reproduce only at their
own code state. Selection integrity rests on the per-log sha256 in
`refit-selection.json`, anchored at 8c6729ce (`digestCommit`): the selection verified each
log's manifest at that state, read each strictly (a malformed line anywhere throws, and the
file is never repaired), and cross-checked its `.done.json` against its best record.

The evidence run wrote its logs to the gitignored `build/cat22-fit/evidence/`. On the
operator's ruling, the whole directory (all 60 refinement logs with their `.done.json` and
`.out` files, the band 2 map, `jobs.txt`, `run.log` and `summary.json`) is archived unchanged
in `circuits/cat22/fit/evidence/`. It is Simulated output with no source-document content.
The 12 IDSS 1.5 mA logs there hash to the sha256 values in `refit-selection.json`, and the
margin rule below, run on that directory, gives 3dc17cdb's picks. So "complete pool" and
"first passing in rank order" can be checked from the repository. What reproduces, from the
repository root:

```
bun tools/cat22-fit/refit.ts --select --dir circuits/cat22/fit/evidence --out <out.json>
bun tools/cat22-fit/refit.ts --select --dir circuits/cat22/fit/evidence --rule margin --previous-selection <8c6729ce artifact> --previous-commit 8c6729ce --out <out.json>
bun tools/cat22-fit/refit.ts --select --dir circuits/cat22/fit/evidence --rule margin-pass --previous-selection <8c6729ce artifact> --digest-commit 8c6729ce --previous-commit 3dc17cdb --dc-record-commit 84dbffbf --out <out.json>
```

- The cost rule (first command, no anchor) reproduces only at 8c6729ce: the manifest check
  refuses at any later commit because `evidence.ts` and `SPF321_SHUNT.spice` changed.
- The margin rule (second) reproduces at HEAD through the sha256 anchor of the 8c6729ce
  artifact (`git show 8c6729ce:circuits/cat22/fit/refit-selection.json`). It gives 3dc17cdb's
  picks.
- The margin-pass rule (third) also runs at HEAD through that anchor, but it measures at the
  regenerated DC record, committed at 84dbffbf. Its `tried` figures therefore differ slightly
  from the committed ones, which were measured at 3dc17cdb's record. `--reproduce` (see
  `reproducedAtRegeneratedRecord`) covers that difference.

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
`cat22-encoder-fitted.test.ts`. Each file ran 20 of 20 tests passing in this record's run,
including the 12 gate conditions.

| Band | Gain: harness / encoder | Law 1: harness / encoder | Law 2: harness / encoder | Output DC, harness (V) | Output DC, encoder (V) |
| --- | --- | --- | --- | --- | --- |
| 1 | 17.286 / 17.257 | 64.673 / 64.710 | 67.253 / 67.258 | 7.6147-7.6238 | 7.6147-7.6238 |
| 2 | 16.421 / 16.421 | 55.678 / 55.686 | 76.617 / 76.632 | 7.5037-7.5055 | 7.5037-7.5055 |
| 3 | 17.203 / 17.162 | 64.553 / 64.565 | 67.193 / 67.163 | 7.5789-7.5884 | 7.5789-7.5884 |
| 4 | 17.172 / 17.172 | 64.846 / 64.855 | 67.405 / 67.420 | 7.5786-7.5881 | 7.5786-7.5881 |

All twelve conditions pass in the harness and in the whole encoder. The narrowest distances
to a range end are band 4 Law 1 in the encoder (64.855 mV, 0.145 mV below its upper end) and
band 3 Law 2 in the encoder (67.163 mV, 0.163 mV above its lower end). The encoder agrees with
the harness within 0.041 mV (0.021 dB, band 3 Gain) on every AC figure, and no condition that passes in the harness
fails in the encoder. Every whole-encoder run settled at 0.5 s.

**What this gate tests under decision 5.** Decision 5 picks the first margin-ranked candidate
whose shipped form passes the gate at 3dc17cdb's DC record. At that record the harness gate
therefore passes by construction: it is part of the selection, not an independent test of it.
The independent checks are the re-run at the regenerated DC record (84dbffbf), which moved
output DCs by about 0.2 V, and the whole-encoder gate. The encoder tracks the harness within
0.021 dB, so it is close to a restatement. The narrowest margins are 0.145 mV (band 4 Law 1,
encoder) and 0.163 mV (band 3 Law 2, encoder). Band 4's pick is rank 3: under decision 4 it
failed.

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
original fit had them inside (59.4-59.7 mV). This comes with the refit point (IDSS 1.5 mA),
not with the selection rule. Decision 2's cost-first picks (the 8c6729ce artifact) were
already outside, at Law 1 64.531 / 64.989 / 64.538 mV in bands 1 / 3 / 4. No feasible
candidate in those bands' pools has Law 1 at or below 63 mV: the minima are 64.456 / 64.367 /
64.303 mV over 93 / 192 / 177 feasible records (band 2: 64 of 64 are inside, minimum 55.023
mV). No selection rule over these pools could have avoided it. Reverting decisions 4 and 5
would not restore p. 68. Reported here and not repaired.

## The fitted-DC record and ruling 7

`CAT35_FITTED_DC` (`circuits/cat22/fit/cat35-dc-fitted.ts`) was regenerated for the final card
from the output of `bun run tools/cat22-cat35-dc-run.ts --fitted`. A test re-runs that
producer and checks the record to 1 microvolt. That test shows only that the record
reproduces. It is not a comparison against an independent reference and cannot stand in for
the original 1% re-check.

**Ruling 7, disposed of by the operator: discharged.** Recomputing the record discharges the
failed 1% re-check, for the original fit and for the refit. The basis:
- The whole-encoder gate computes its own operating point, uses no stored record, and passes
  12 of 12 (see "The gate").
- Recomputing the record moved the gate by at most 0.020 mV at the original fit. At the refit
  the gate passes at the regenerated record, with the narrowest margin 0.145 mV.

Accepted with it: the fit chose its values at a bias up to 1.94% from the card's own (the
drift table below), and no independent 1% bias check remains. The bias rests on the
whole-encoder gate.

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
new card, exceeds 1% on the same four figures.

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

## The phase record at the refit

`bun test tests/circuits/cat22-phase-record.test.ts` on the refitted card: 3 pass, 0 fail (the
test logs and does not assert, so it pins no figure). Simulated, Reconstruction agreement; the
settings, columns and phase convention are those of `reference-curve-proposal.md`, item 3 (small
signal, mode `"record"`, 20 Hz to 20 kHz, 31 points). The original fit's tables stay in the
proposal, unchanged. The tp33 magnitude is -0.11 dB at 20 Hz, 0.02-0.03 dB from 100 Hz to
1.26 kHz and +1.47 dB at 20 kHz (the original's figures).

**Largest change, refit minus original, over the 31 points:** 1.67 degrees (stock rel and
arg(N / D), both at 3.17 kHz; the refit's rel is -12.50 degrees there). The other columns:

| Column | Stock | Studio trick |
| --- | --- | --- |
| rel (deg) | +1.67 at 3.17 kHz | +0.32 at 79.6 Hz |
| pin 8 (dB) | +0.40 at 2.00 kHz | +0.09 at 796 Hz |
| pin 4 phase (deg) | -1.04 at 3.17 kHz | +0.82 at 1.26 kHz |
| pin 4 (dB) | +0.27 at 1.59 kHz | +0.09 at 1.59 kHz |
| N / T (dB) | +0.14 at 1.59 kHz | +0.13 at 1 kHz |
| arg(N / D) (deg) | -1.67 at 3.17 kHz | -0.32 at 79.6 Hz |
| delta (deg) | -0.08 at 1.59 kHz | -1.20 at 252 Hz (finite values only) |

The smallest delta is 3.86 degrees (stock, 20 kHz) and 2.26 degrees (studio trick, 1.26 kHz),
against 3.86 and 2.27 at the original fit.

**Stock (`bandsOff: []`), refit:**

| Hz | rel (deg) | pin 8 (dB) | pin 4 phase (deg) | pin 4 (dB) | N / T (dB) | arg(N / D) (deg) | delta (deg) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 20.0 | -13.36 | 4.24 | 24.31 | 14.47 | -3.09 | 19.76 | 4.58 |
| 25.2 | -9.98 | 4.35 | 18.91 | 14.63 | -3.11 | 15.08 | 4.59 |
| 31.7 | -7.11 | 4.40 | 14.44 | 14.70 | -3.13 | 11.15 | 4.60 |
| 39.9 | -4.62 | 4.38 | 10.73 | 14.73 | -3.16 | 7.84 | 4.61 |
| 50.2 | -2.53 | 4.31 | 7.68 | 14.69 | -3.19 | 5.08 | 4.63 |
| 63.2 | -0.98 | 4.16 | 5.32 | 14.60 | -3.24 | 3.01 | 4.66 |
| 79.6 | -0.25 | 3.98 | 3.78 | 14.48 | -3.30 | 1.87 | 4.69 |
| 100 | -0.31 | 3.85 | 2.97 | 14.39 | -3.34 | 1.59 | 4.71 |
| 126 | -0.61 | 3.82 | 2.47 | 14.37 | -3.36 | 1.63 | 4.72 |
| 159 | -0.74 | 3.83 | 1.98 | 14.38 | -3.35 | 1.55 | 4.72 |
| 200 | -0.68 | 3.86 | 1.43 | 14.40 | -3.34 | 1.32 | 4.71 |
| 252 | -0.49 | 3.88 | 0.85 | 14.41 | -3.34 | 1.00 | 4.71 |
| 317 | -0.25 | 3.88 | 0.26 | 14.42 | -3.34 | 0.65 | 4.71 |
| 399 | 0.01 | 3.87 | -0.34 | 14.41 | -3.34 | 0.31 | 4.71 |
| 502 | 0.26 | 3.84 | -0.95 | 14.39 | -3.35 | -0.01 | 4.71 |
| 632 | 0.47 | 3.79 | -1.57 | 14.36 | -3.37 | -0.27 | 4.72 |
| 796 | 0.58 | 3.70 | -2.19 | 14.29 | -3.40 | -0.43 | 4.74 |
| 1000 | 0.46 | 3.56 | -2.75 | 14.20 | -3.44 | -0.33 | 4.76 |
| 1260 | -0.17 | 3.37 | -3.10 | 14.07 | -3.50 | 0.26 | 4.80 |
| 1590 | -1.75 | 3.15 | -3.00 | 13.93 | -3.58 | 1.82 | 4.84 |
| 2000 | -4.78 | 2.99 | -2.18 | 13.82 | -3.63 | 4.83 | 4.87 |
| 2520 | -8.94 | 3.10 | -0.87 | 13.87 | -3.58 | 8.98 | 4.84 |
| 3170 | -12.50 | 3.53 | -0.21 | 14.15 | -3.42 | 12.52 | 4.75 |
| 3990 | -14.66 | 4.03 | -0.86 | 14.47 | -3.25 | 14.67 | 4.66 |
| 5020 | -17.34 | 4.46 | -1.73 | 14.76 | -3.10 | 17.34 | 4.58 |
| 6320 | -22.04 | 5.28 | -1.72 | 15.30 | -2.83 | 22.02 | 4.44 |
| 7960 | -24.89 | 7.02 | -3.43 | 16.58 | -2.36 | 24.86 | 4.21 |
| 10000 | -20.00 | 9.16 | -12.38 | 18.33 | -1.97 | 19.96 | 4.02 |
| 12600 | -8.68 | 10.77 | -29.16 | 19.74 | -1.77 | 8.62 | 3.93 |
| 15900 | 4.68 | 11.70 | -50.99 | 20.57 | -1.67 | -4.77 | 3.89 |
| 20000 | 18.12 | 12.21 | -77.64 | 21.01 | -1.61 | -18.25 | 3.86 |

**Studio trick (`bandsOff: [1, 2]`), refit:**

| Hz | rel (deg) | pin 8 (dB) | pin 4 phase (deg) | pin 4 (dB) | N / T (dB) | arg(N / D) (deg) | delta (deg) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 20.0 | -7.92 | -45.17 | 10.72 | 4.43 | -42.47 | 14.43 | 180 |
| 25.2 | 2.64 | -45.01 | 8.46 | 4.47 | -42.34 | 2.52 | 180 |
| 31.7 | 14.58 | -45.10 | 6.61 | 4.50 | -42.44 | -10.50 | 180 |
| 39.9 | 29.33 | -45.46 | 5.10 | 4.51 | -42.81 | -26.13 | 180 |
| 50.2 | 49.43 | -46.16 | 3.88 | 4.51 | -43.50 | -46.95 | 180 |
| 63.2 | 78.73 | -47.01 | 2.91 | 4.49 | -44.31 | -76.84 | 180 |
| 79.6 | 117.72 | -46.92 | 2.18 | 4.46 | -44.18 | -116.25 | 180 |
| 100 | 153.04 | -44.88 | 1.67 | 4.43 | -42.10 | -151.83 | 180 |
| 126 | 173.93 | -41.84 | 1.29 | 4.39 | -39.02 | -172.93 | 180 |
| 159 | 183.70 | -38.48 | 0.97 | 4.35 | -35.62 | -182.89 | 180 |
| 200 | 187.91 | -34.88 | 0.71 | 4.28 | -31.96 | -187.26 | 180 |
| 252 | 190.04 | -31.11 | 0.54 | 4.16 | -28.06 | -189.53 | 90.09 |
| 317 | 191.75 | -27.22 | 0.53 | 3.97 | -23.98 | -191.35 | 52.53 |
| 399 | 193.77 | -23.27 | 0.82 | 3.66 | -19.73 | -193.44 | 31.48 |
| 502 | 196.42 | -19.30 | 1.81 | 3.17 | -15.27 | -196.16 | 18.68 |
| 632 | 199.94 | -15.33 | 4.40 | 2.38 | -10.51 | -199.74 | 10.76 |
| 796 | 204.61 | -11.37 | 11.04 | 1.16 | -5.33 | -204.45 | 5.92 |
| 1000 | 210.74 | -7.43 | 28.02 | -0.22 | -0.02 | -210.61 | 3.21 |
| 1260 | 218.78 | -3.56 | 59.37 | 0.59 | 3.05 | -218.68 | 2.26 |
| 1590 | 229.28 | 0.17 | 80.87 | 4.99 | 2.39 | -229.20 | 2.44 |
| 2000 | 242.75 | 3.62 | 83.03 | 9.79 | 1.02 | -242.69 | 2.85 |
| 2520 | 259.12 | 6.53 | 74.12 | 13.67 | 0.05 | -259.07 | 3.19 |
| 3170 | 276.91 | 8.64 | 59.87 | 16.41 | -0.56 | -276.87 | 3.42 |
| 3990 | 293.37 | 9.94 | 44.61 | 18.08 | -0.94 | -293.34 | 3.57 |
| 5020 | 306.20 | 10.74 | 31.28 | 19.08 | -1.14 | -306.18 | 3.66 |
| 6320 | 315.29 | 11.57 | 20.36 | 19.97 | -1.20 | -315.29 | 3.68 |
| 7960 | 323.92 | 12.84 | 8.88 | 21.21 | -1.16 | -323.94 | 3.66 |
| 10000 | 336.37 | 14.29 | -7.56 | 22.61 | -1.11 | -336.40 | 3.64 |
| 12600 | 352.43 | 15.30 | -29.56 | 23.60 | -1.09 | -352.49 | 3.64 |
| 15900 | 369.31 | 15.74 | -55.36 | 24.02 | -1.08 | -369.41 | 3.63 |
| 20000 | 385.65 | 15.79 | -85.23 | 24.03 | -1.05 | -385.79 | 3.62 |

## Readiness for fixture generation

All three of the plan's conditions hold: the harness gate (12 of 12), the whole-encoder gate
(12 of 12), and the operator's disposition of ruling 7 (discharged; see "The fitted-DC record
and ruling 7"). Decision 5 changed what condition 1 tests (see "The gate"). The operator kept
the rule as written, with the whole-encoder gate as the check that is independent of the
selection. Fixture generation may start from the refitted card.
