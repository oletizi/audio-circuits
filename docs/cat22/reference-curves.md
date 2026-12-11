# CAT22 reference curves: generation record

This records how the approved reference curves (C1-C6, `reference-curve-proposal.md`) were generated from the refitted card. The plan is `docs/superpowers/plans/2026-12-10-cat22-reference-curves.md`. Every figure here is Simulated, from models that include Estimated devices; every curve is Reconstruction agreement.

The fixtures and their regeneration commands are listed in `circuits/cat22/reference/fixtures/README.md`.

## Small-signal curves

C1, C2 and C5 are written directly by `tools/cat22-reference/write-ac.ts`. They are in `circuits/cat22/reference/fixtures/` (first written at commit 42883433).

Once C3 existed they were rewritten by `bun tools/cat22-reference/write-ac.ts --c5-check circuits/cat22/reference/fixtures/C3.json`, at writer commit a2e04006 (fixtures commit 4728bcb2). The C1 and C2 values are unchanged; only their commits moved. C5's "C3 check pending" note is replaced by the check (Simulated):

- **Stock.** The largest difference between C5 and C3's boost over C3's lowest 10 dB (-60 to -50 dBV, 8 frequencies, 88 rows) is 0.058 dB, at 15000 Hz and -60 dBV. No row was skipped as invalid.
- **Studio trick.** 0.114 dB, at 3000 Hz and -60 dBV; 88 rows, none skipped.

## Run

The large-signal measurements run detached:

```
mkdir -p build/cat22-reference
nohup bash tools/cat22-reference/run-all.sh > build/cat22-reference/run.log 2>&1 &
```

- Launch commit: 98fa6eba2085f4224e50449ffa2fef5b3e5276f0. Every job log records it with the measurement manifest: hashes of every measurement file, `package.json`, `bun.lock`, and the engine and Bun versions. Each job re-checks its measurement files against the launch commit before every write.
- Jobs: 147 in total.
  - C3: 24 (3 variants × 8 frequencies, 71 levels each).
  - C4: 93 (3 variants × 31 frequencies, 5 levels each).
  - C6: 28 (2 variants × 2 frequencies × 7 perturbations, 8 steps each).
  - Refined G4 sweep: 2 (stock and direct path, 1 kHz, 21 levels).
- No measurement file may change while the run is live. If a fix forces one, the affected logs are moved aside, the run is relaunched, and this section says so.
- Outcome: all 147 jobs finished; none failed, none was re-run, and no log was moved aside.

### C6 record contents (rulings during implementation)

- The approved timing is the raw pin 4 envelope, 10% and 90% of the whole change. Each crossing is labelled resolved, instantaneous, multiple or none.
- In the smoke step (1 kHz, up 20 dB, stock), the raw times were both instantaneous. In the first cycle pin 4 overshoots its final level by 133% of the change (`peakProgress` 2.33), and the detector then pulls it down. An `afterDrive` diagnostic, timed from the first cycle after the step, resolved: t10 0.74 ms, t90 16.4 ms.
- Each C6 record therefore stores its per-cycle envelope (the 40 cycles before the step and every cycle after it) and `peakProgress`. A later change to the timing definition is then a re-analysis of the logs, not a new run.
- Settling before and after the step uses the approved rule: the AC RMS of two whole 20-cycle windows of the trace.
- These rulings supersede the plan's Task 6 text for `stepTimes` and the record shape.

## Transient fixtures

`bun tools/cat22-reference/write-transient.ts` wrote C3, C4 and C6 from the logs, first at writer commit a2e04006 (fixtures commit 4728bcb2). It wrote them again at b9b1d818 (fixtures commit e481782a), after the writer-level resolution rule (below, "Timing sensitivity") was added. C3 and C4 changed only in their writer commit. Every log carried the launch commit and the current measurement manifest; the writer refuses any other.

All six fixtures and the sensitivity record were written once more at writer commit e68f27db, which moved the provenance statements into `tools/cat22-reference/writer-provenance.ts`: the level reference now states volts RMS and dBV at pin 10 and that the relation to Dolby Level is open (U37), and the card state names the Cat. 35 ranges. Tolerance edges are stated as grid points (the first in-band studio-trick row is 251.785 Hz; the AC grid ends at the 20 kHz grid point). Series rows are unchanged; only provenance, tolerance text, notes and commit fields differ.

- **C4's tolerance.** The approved ±0.5 dB names stock and studio trick only. The direct path is written, for internal correctness, but carries no C4 tolerance. C3's tolerance text is unchanged.
- **C6.** One series per (variant, frequency) at the nominal perturbation; one row per step. A time is written only where it is valid (resolved, preSettled, settled, not resolutionLimited, with the writer-level partner rule); otherwise it is null, with the crossing status and the flags beside it. No raw time cell holds a number. Nine cells became null under the partner rule: the eight nominal studio-trick raw t90 cells and stock 5000 Hz down10/back afterDrive t10. Their `resolutionLimited` column reads true. `afterDrive` is in the fixture as a diagnostic. The tolerance is the §9.7 10%, provisional. The method text states that each step is its own run, so a back step starts from a settled away level.

### Unsettled points

None. Every point settled under the 0.2% rule (Simulated):

| Curve | Points | Unsettled | Largest relative change |
| --- | --- | --- | --- |
| C3 | 1704 (24 series × 71 levels) | 0 | 0.192% |
| C4 | 465 (15 series × 31 frequencies) | 0 | 0.124% |
| C6 (nominal), before the step | 32 steps | 0 | 0.0217% |
| C6 (nominal), after the step | 32 steps | 0 | 2.8e-5% |

In C3, every boost row is valid (`boostValid` true): no variant point and no direct-path point is unsettled. The perturbed C6 runs, in the sensitivity record, also settled before and after every step (224 steps in all; largest relative change 0.0217% before the step, 3.0e-4% after it). No timing exclusion below is for settling.

## Timing sensitivity: a proposal for the operator

Record: `docs/cat22/data/sensitivity.json` (written by `bun tools/cat22-reference/write-sensitivity.ts` at e68f27db). It holds every C6 time at the seven perturbations (nominal, U33 leakage ×0.1 and ×10, FET VTO -2 and -4 V, IDSS 1 and 2 mA), valid or not, with each exclusion's reason.

**Validity.** A time counts only if Task 6's rule holds (resolved, preSettled, settled, not resolutionLimited), plus one writer-level rule (`writerValidTime`, `tools/cat22-reference/c6-curve.ts`), which applies the plan's existing 3-cycle resolution rule. When the partner crossing in the same measure (t10 for t90, t90 for t10) is not resolved, the 3-cycle span cannot be checked. A time under 3 cycles after the step is then resolution-limited. The envelope has one value per cycle, so such a time is an interpolation between the first cycle values, not a resolved motion. The C6 fixture uses the same rule.

Per (variant, frequency, step, measure, threshold) the record holds the spread over the valid times only:

- `spread`: Task 6's `relativeSpread`, the largest |perturbed - nominal| / nominal over the valid perturbed times.
- `range`: (largest - smallest) / nominal, over the nominal and the valid perturbed times.

A spread is undefined, with its reason, where the nominal time is invalid or no perturbed time is valid. There are 448 times per measure: 2 variants × 2 frequencies × 7 perturbations × 8 steps × 2 thresholds. There are 64 spreads per measure.

### raw (the approved timing)

| | Count |
| --- | --- |
| Times | 448 |
| Valid | **0** |
| Excluded | 448: instantaneous, crossed in the first cycle after the step (399); resolution-limited, partner crossing not resolved and time under 3 cycles after the step (49) |
| Spreads computed | 0 |
| Spreads undefined | 64: the nominal t10 is instantaneous (32), the nominal t90 is instantaneous (24), the nominal t90 is resolution-limited by the partner rule (8) |

**No raw time is valid at the run's per-cycle resolution.**

- Every raw t10 is instantaneous: the direct path carries most of the change in the first cycle.
- The 49 raw t90 times that resolve are all studio trick (12 at 1 kHz, 37 at 5 kHz). All lie 0.53 to 1.18 cycles after the step, with t10 instantaneous, so the partner rule excludes them.
- **No raw timing tolerance is proposed.** The rule (no tighter than the largest relative spread among valid raw times) has no valid time to apply to.

**Open question for the operator.** Should one of these stand in for raw?

- the `afterDrive` diagnostic below, or
- a finer-resolution re-analysis of the envelopes stored in the C6 logs (a re-analysis, not a new run).

C6's tolerance stays 10%, provisional, until the operator decides.

### afterDrive (a diagnostic, not the approved timing)

Shown separately and labelled as a diagnostic. It carries no proposal (`proposedPercent` is null in the record). Whether it may stand in for raw is the operator's decision.

| | Count |
| --- | --- |
| Times | 448 |
| Valid | 121 (0.61 to 742 cycles after the step) |
| Excluded | 327: resolution-limited, t90 - t10 under 3 cycles (302); multiple (17); resolution-limited by the partner rule (8) |
| Spreads computed | 18 |
| Spreads undefined | 46: the nominal is resolution-limited (42 by the span, 1 by the partner rule) or multiple (3) |

- **Largest spread.** 6571% (studio trick, 5000 Hz, up20/away, t10): nominal 4.2 cycles, VTO -4 V 282 cycles.
- **Above 500%.** Eight of the 18 computed spreads exceed 500%. In seven of those eight the largest deviation is at VTO -4 V; in the other it is at VTO -2 V.
- **U33 leakage ×0.1** also moves some times by large factors. In stock, 5000 Hz, up20/back, t90, the nominal is 96 cycles and leakage ×0.1 is 594.
- **Under 25%.** The only computed spread below 25% is studio trick, 5000 Hz, up10/away, t10: 4.9%, with 3 of 6 perturbed runs valid.
- **Down steps.** In all 16 nominal down steps, afterDrive is resolution-limited. In one of them (stock, 5000 Hz, down10/back) this comes from the partner rule: t90 is multiple and t10 lies at 0.51 cycles.

## Phase sensitivity

The C2 sweep at the seven perturbations, for stock and studio trick (AC, run by `write-sensitivity.ts`), against nominal. Changes are |perturbed - nominal|, wrapped to ±180 degrees. Simulated. The approved figures are not changed.

| Variant (band) | Largest relDeg change | Largest argNOverDDeg change | Approved | Exceeds it |
| --- | --- | --- | --- | --- |
| Stock (20 Hz-20 kHz) | 38.13 deg (VTO -4 V, 5024 Hz) | 38.14 deg (VTO -4 V, 5024 Hz) | ±3 deg | yes |
| Studio trick (252 Hz-20 kHz) | 1.13 deg (leakage ×0.1, 20 kHz) | 1.14 deg (leakage ×0.1, 20 kHz) | ±2 deg | no |
| Studio trick (20 Hz-20 kHz, for reference) | 3.31 deg (VTO -4 V, 20 Hz) | 4.45 deg (VTO -4 V, 20 Hz) | none below 252 Hz | not applicable |

By perturbation:

- **Stock.** VTO -4 V alone exceeds ±3 deg (38.1 deg). Leakage ×0.1 changes it by 1.11 deg (at 20 Hz), leakage ×10 by 0.03 deg. VTO -2 V and IDSS 1 and 2 mA change both by under 1e-8 deg.
- **Studio trick, 252 Hz-20 kHz.** Leakage ×0.1: 1.13 deg; VTO -4 V: 0.47 deg; leakage ×10: 0.03 deg; the others under 1e-8 deg (under 1e-6 deg over 20 Hz-20 kHz).

The VTO -2 V and IDSS results match nominal at small signal. This is consistent with the shunt FET being pinched off at rest at VTO -3 V and -2 V, and not at -4 V. This is an inference from the figures, not checked separately.

The minimum of `deltaDeg` (the phase error that moves |T| by 0.5 dB at worst alignment) at nominal is 3.86 deg for stock and 2.26 deg for studio trick (252 Hz up). The largest change is +6.02 deg for stock and +5.29 deg for studio trick, both at VTO -4 V. Leakage ×0.1 raises it by 0.18 and 0.32 deg. Every other change is under 0.001 deg.

## Refined G4 sweep (O1)

The g4-refined logs are written as `docs/cat22/data/g4-sim-boost-refined.json` by `bun tools/cat22-reference/write-g4-refined.ts --merged build/g4-merged.json`. The metrics are in `held-out-g4.md`, "Refined sweep (O1)".

## Vendored copy

The fixtures C1-C6 and their README, taken from audio-circuits commit c4f03090eeaf7b641624a871d2ec0e168112db2e, are vendored in acfx at commit 0dbacbc702052c4d149a481b0a3868de2bfa05c7 (branch feature/dolby-a-encoder), under `tests/fixtures/a-type-encoder/reference/`. The copies are byte for byte; `VENDORED.md` there records the source commit, the sha256 of each file, and the tolerances. Refreshing them is an explicit, committed step in acfx.
