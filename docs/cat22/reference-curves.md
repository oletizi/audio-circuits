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

- The approved timing was the raw pin 4 envelope, 10% and 90% of the whole change. For C6's basis this is superseded by the operator decision of 2026-12-11: afterDrive is the basis, and raw is kept as a reference ("Timing sensitivity and the C6 tolerance", below). Each crossing is labelled resolved, instantaneous, multiple or none.
- In the smoke step (1 kHz, up 20 dB, stock), the raw times were both instantaneous. In the first cycle pin 4 overshoots its final level by 133% of the change (`peakProgress` 2.33), and the detector then pulls it down. An `afterDrive` diagnostic, timed from the first cycle after the step, resolved: t10 0.74 ms, t90 16.4 ms.
- Each C6 record therefore stores its per-cycle envelope (the 40 cycles before the step and every cycle after it) and `peakProgress`. A later change to the timing definition is then a re-analysis of the logs, not a new run.
- Settling before and after the step uses the approved rule: the AC RMS of two whole 20-cycle windows of the trace.
- These rulings supersede the plan's Task 6 text for `stepTimes` and the record shape.

## Transient fixtures

`bun tools/cat22-reference/write-transient.ts` wrote C3, C4 and C6 from the logs, first at writer commit a2e04006 (fixtures commit 4728bcb2). It wrote them again at b9b1d818 (fixtures commit e481782a), after the writer-level resolution rule (below, "Timing sensitivity and the C6 tolerance") was added. C3 and C4 changed only in their writer commit. Every log carried the launch commit and the current measurement manifest; the writer refuses any other.

All six fixtures and the sensitivity record were written once more at writer commit e68f27db, which moved the provenance statements into `tools/cat22-reference/writer-provenance.ts`: the level reference now states volts RMS and dBV at pin 10 and that the relation to Dolby Level is open (U37), and the card state names the Cat. 35 ranges. Tolerance edges are stated as grid points (the first in-band studio-trick row is 251.785 Hz; the AC grid ends at the 20 kHz grid point). Series rows are unchanged; only provenance, tolerance text, notes and commit fields differ.

All six were written again at writer commit f66d7d53 (fixtures commit 6c66b68f), after the operator's decision to make `afterDrive` C6's timing basis ("Timing sensitivity and the C6 tolerance", below). A row comparison against the previous files shows every data row of C1-C6 identical. C6's quantity, tolerance, method text and notes changed. C1-C5 changed only in their commit fields.

All six and the sensitivity record were written again at writer commit 9b8b2865 (data commit ac972e76), after the operator approved C6's ±10% model-agreement tolerance. A row comparison against the previous files shows every data row and series header of C1-C6 identical. C6 changed only in its tolerance (status approved, appliesTo, note) and notes; C1-C5 only in their commit fields. In the sensitivity record, only the `what` text and the proposals' `status` field changed.

- **C4's tolerance.** The approved ±0.5 dB names stock and studio trick only. The direct path is written, for internal correctness, but carries no C4 tolerance. C3's tolerance text is unchanged.
- **C6.** One series per (variant, frequency) at the nominal perturbation; one row per step. A time is written only where it is valid (resolved, preSettled, settled, not resolutionLimited, with the writer-level partner rule); otherwise it is null, with the crossing status and the flags beside it. No raw time cell holds a number. Nine cells became null under the partner rule: the eight nominal studio-trick raw t90 cells and stock 5000 Hz down10/back afterDrive t10. Their `resolutionLimited` column reads true. By operator decision, `afterDrive` is the timing basis, and raw is a reference measurement (it times the drive step). The tolerance is ±10%, approved by the operator (2026-12-11) as a model-agreement figure on the valid afterDrive t10 and t90 times (non-null cells); see "Timing sensitivity and the C6 tolerance", below. The method text states that each step is its own run, so a back step starts from a settled away level.

### Unsettled points

None. Every point settled under the 0.2% rule (Simulated):

| Curve | Points | Unsettled | Largest relative change |
| --- | --- | --- | --- |
| C3 | 1704 (24 series × 71 levels) | 0 | 0.192% |
| C4 | 465 (15 series × 31 frequencies) | 0 | 0.124% |
| C6 (nominal), before the step | 32 steps | 0 | 0.0217% |
| C6 (nominal), after the step | 32 steps | 0 | 2.8e-5% |

In C3, every boost row is valid (`boostValid` true): no variant point and no direct-path point is unsettled. The perturbed C6 runs, in the sensitivity record, also settled before and after every step (224 steps in all; largest relative change 0.0217% before the step, 3.0e-4% after it). No timing exclusion below is for settling.

## Timing sensitivity and the C6 tolerance

Record: `docs/cat22/data/sensitivity.json`, written by `bun tools/cat22-reference/write-sensitivity.ts` at 9b8b2865. It holds every C6 time at the seven perturbations (nominal, U33 leakage ×0.1 and ×10, FET VTO -2 and -4 V, IDSS 1 and 2 mA), valid or not, with each exclusion's reason. Simulated.

### Operator decision: afterDrive is C6's timing basis

**Operator decision (2026-12-11).** C6's timing basis is `afterDrive`: the detector's own response after the drive change, timed from the first whole cycle after the step to the final value.

- **Why raw cannot serve.** The direct path carries the level step to pin 4 within the first cycle. So raw (10% and 90% of the whole change from the pre-step level) times the input step itself, at any resolution, not the detector.
- **raw stays in C6** as a reference measurement, labelled "reference (times the drive step)". It carries no proposal.

### Operator decision: C6's tolerance is ±10% model agreement

**Operator decision (2026-12-11).** C6's tolerance is ±10%, status approved. It is a model-agreement figure: it applies to the valid afterDrive t10 and t90 times of stock and studio trick (cells that are non-null, that is, that pass `writerValidTime`). It works as C1-C5's ±0.5 dB does: every curve is Reconstruction agreement, so acfx is tested against the nominal model, not against hardware.

Proposals A (875%) and B (6572%), below, are **not approved**. They are kept in the record as evidence of hardware uncertainty: C6 timing depends strongly on FET values that are Estimated.

**What a C6 pass means.** A C6 pass means the timing matches the nominal model, not that it matches a real CAT22. That holds until the SPF321's real values are known. The perturbed runs below show how far the timing could move with those values. The same holds for the 38.1 deg stock phase change at VTO -4 V ("Phase sensitivity", below): a C2 pass at ±3 deg means agreement with the nominal model, and the phase of a real unit could differ by more if its FET lies near VTO -4 V.

The C6 column order is unchanged (raw columns, then afterDrive). Readers select columns by name, and the acfx copy uses the same order. The fixture's notes and tolerance state which measure is primary.

### Validity and spread

**Validity.** A time counts only if Task 6's rule holds: resolved, preSettled, settled, and not resolutionLimited. One writer-level rule is added (`writerValidTime`, `tools/cat22-reference/c6-curve.ts`), applying the plan's existing 3-cycle resolution rule. When the partner crossing in the same measure (t10 for t90, t90 for t10) is not resolved, the 3-cycle span cannot be checked. A time under 3 cycles after the step is then resolution-limited. The C6 fixture uses the same rule.

**Spread.** Per (variant, frequency, step, measure, threshold), the record holds two figures over the valid times only:

- `spread`: Task 6's `relativeSpread`, the largest |perturbed - nominal| / nominal over the valid perturbed times, with the perturbation that sets it;
- `range`: (largest - smallest) / nominal.

There are 448 times per measure (2 variants × 2 frequencies × 7 perturbations × 8 steps × 2 thresholds) and 64 spreads per measure.

### Sensitivity figures A and B (not approved; evidence of hardware uncertainty)

**Not approved; evidence of hardware uncertainty.** These figures were proposed for C6's tolerance; the operator approved neither and chose the ±10% model-agreement figure above. Each figure is the largest afterDrive `relativeSpread` among valid times over its perturbation set, rounded up to a whole percent (`tools/cat22-reference/timing-proposal.ts`; `timingProposals` in the record). Simulated.

| | A: without VTO -4 V | B: all six perturbations |
| --- | --- | --- |
| Perturbations | leakage ×0.1, leakage ×10, VTO -2 V, IDSS 1 mA, IDSS 2 mA | the same, plus VTO -4 V |
| Figure (not approved) | 875% | 6572% |
| Largest spread | 874.5% | 6571.3% |
| Set by | stock, 1000 Hz, up20/away, t10: nominal 0.74 cycles, VTO -2 V 7.24 cycles | studio trick, 5000 Hz, up20/away, t10: nominal 4.2 cycles, VTO -4 V 282 cycles |
| Valid nominal times | 18 of 64 | 18 of 64 |
| Spreads computed | 18 (46 undefined) | 18 (46 undefined) |
| Valid perturbed times in the maximum's spread | 5 of 5 | 5 of 6 |
| Exclusions (nominal and the set's perturbed times) | resolution-limited by the span 268; multiple 16; resolution-limited by the partner rule 7 | resolution-limited by the span 302; multiple 17; partner rule 8 |

Both maxima come from up-step t10 times.

- **A.** VTO -2 V sets its two largest spreads: stock 1000 Hz up20/away t10 at 874.5%, and studio trick 5000 Hz up20/away t10 at 821.9%. Leakage ×0.1 sets 10 of A's 18 spreads; the third largest is 519.3% (stock, 5000 Hz, up20/back, t90). Three of A's 18 spreads are under 10%: 4.9%, 1.7% and 1.2%.
- **B.** VTO -4 V sets 13 of B's 18 spreads, including the four largest (6571.3%, 2775.6%, 2235.1% and 901.6%).
- **Few spreads.** Both figures rest on 18 spreads, all from up steps or from the steps back after an up step. Every down step is resolution-limited at nominal (see below). Some spreads rest on 3 valid perturbed times.
- **A's maximum sits on a short nominal time.** The nominal t10 there is 0.74 cycles after the step. It is valid because its t90 resolves 15.7 cycles later, but a time under one cycle makes the relative spread large for a small absolute change.
- **Counting.** `exclusionsByReason` counts every excluded time in every entry, including the perturbed exclusions of entries whose nominal is already invalid. So the exclusion counts are larger than the number of undefined spreads. Where two spreads tie for the maximum, the first one found is kept.

**Why neither could serve as a tolerance.** A (875%) is about 87 times the §9.7 10%, and B (6572%) about 657 times. Leaving out VTO -4 V does not close the gap. VTO -2 V and U33 leakage ×0.1 also move afterDrive times several-fold: VTO -2 V takes A's maximum from 0.74 to 7.24 cycles, and leakage ×0.1 takes stock 5000 Hz up20/back t90 from 96 to 594 cycles. At either figure, the C6 check would bound timing only loosely. That is the hardware uncertainty the approved model-agreement figure leaves out.

**The VTO -4 V question.** Whether VTO -4 V lies within the real SPF321's range no longer chooses a tolerance. It still bounds how far a real unit's timing, and its stock phase (the 38.1 deg change, "Phase sensitivity", below), could lie from the nominal model. One answer settles both.

**Partner rule note.** The partner rule excludes a time under 3 cycles after the step only when its partner crossing is not resolved. When both crossings resolve and lie 3 or more cycles apart, a time under 3 cycles after the step still counts. That is what sets A's maximum: a nominal t10 at 0.74 cycles, with its t90 at 16.4 cycles. The approved tolerance applies to the cells as written: such a time is a non-null cell, so it is checked at ±10%.

**Per-cycle envelope note.** C6 times are crossings of a per-cycle envelope: one AC RMS value per whole cycle of the test frequency (cycles start at multiples of the period, so the step falls on a cycle boundary), each placed at its cycle midpoint, with crossings interpolated linearly between adjacent cycle values (`tools/cat22-reference/timing.ts`). Times are counted from the step. The afterDrive reference point is the first whole cycle after the step (progress 0), and the final value is the mean of the last 20 cycles (progress 1). A reader must compute times the same way for the ±10% check to be meaningful. Some valid times lie under one cycle after the step: stock 1000 Hz up20/away t10 is 0.74 cycles, where ±10% is about 0.07 cycles, finer than one envelope sample. This is disclosed, not changed. The cells stay unless an implementation's tests show them fragile, and treating that as a reason to change them is an operator decision.

**VTO -2 V acts at large signal only.** It changes small-signal phase by under 1e-8 deg ("Phase sensitivity", below), yet it moves afterDrive times about 10-fold (A's maximum: 0.74 to 7.24 cycles).

### afterDrive counts (all six perturbations)

| | Count |
| --- | --- |
| Times | 448 |
| Valid | 121 (0.61 to 742 cycles after the step) |
| Excluded | 327: resolution-limited, t90 - t10 under 3 cycles (302); multiple (17); resolution-limited by the partner rule (8) |
| Spreads computed | 18 |
| Spreads undefined | 46: the nominal is resolution-limited (42 by the span, 1 by the partner rule) or multiple (3) |

In all 16 nominal down steps, afterDrive is resolution-limited. In one of them (stock, 5000 Hz, down10/back) this comes from the partner rule: t90 is multiple and t10 lies at 0.51 cycles.

### raw (reference measurement: times the drive step)

| | Count |
| --- | --- |
| Times | 448 |
| Valid | 0 |
| Excluded | 448: instantaneous, crossed in the first cycle after the step (399); resolution-limited, partner crossing not resolved and time under 3 cycles after the step (49) |
| Spreads computed | 0 |

Every raw t10 is instantaneous. The 49 raw t90 times that resolve are all studio trick, at 0.53 to 1.18 cycles after the step. The stored envelopes are per-cycle, so re-analysing them cannot resolve raw below one cycle. raw carries no proposal.

## Phase sensitivity

The C2 sweep at the seven perturbations, for stock and studio trick (AC, run by `write-sensitivity.ts`), against nominal. Changes are |perturbed - nominal|, wrapped to ±180 degrees. Simulated. The approved figures are not changed: like C6's timing, these changes are evidence of hardware uncertainty, and a C2 pass means agreement with the nominal model ("What a C6 pass means", above).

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

The fixtures C1-C6 and their README, taken from audio-circuits commit 3c6bf874968224c89cb9554f710bed9095d9fd0d, are vendored in acfx at commit d31f378cf886799280d5dcfa4cb3b93cce6f862e (branch feature/dolby-a-encoder), under `tests/fixtures/a-type-encoder/reference/`. The copies are byte for byte; `VENDORED.md` there records the source commit, the sha256 of each file, and the tolerances, with C6 at ±10% approved (model agreement on the valid afterDrive times). Refreshing them is an explicit, committed step in acfx.

This copy replaces the earlier one (acfx 0dbacbc7, from c4f03090), which predated the C6 basis change and the approval. Every data row and column of C1-C6 is identical between the two copies; only commit fields and C6's descriptive fields differ.

## Open items

- **U37, the relation to Dolby Level** (`unresolved-card-model.md`). Closed 2026-12-11 by operator decision: Dolby Level = 300 mV RMS at pin 10 at 850 Hz, -10.46 dBV (Documented at tp33, Simulated from pin 10 to tp33, Estimated for the RMS reading). The C1-C6 fixtures state pin-10 volts and were not rewritten; they record U37 as it stood when they were written.
- **SPF321 real parameters.** Deferred. The C6 and stock phase hardware-uncertainty notes stand until a measured part, or a datasheet range, bounds VTO, IDSS and leakage. Reopen when such data exists.
