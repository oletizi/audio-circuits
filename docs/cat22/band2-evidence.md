# CAT22 band 2: the evidence run before the ruling

## The operator's rulings

- **The proposals in `reference-curve-proposal.md` are approved.**
- **Band 2 (O3): evidence first.** Before any ruling on how the provisional fit may be used,
  run the two searches offered in option (a):
  - the band 2 diagnostic map;
  - the shared-point refinement.
  The operator then rules on O3 with their results in hand. No fixture is generated before
  that ruling.

## Pre-registration

The parameters below are fixed before either search runs. No result changes them. The
feasibility test is the existing gate: `bandFeasible` against the printed Cat. 35 ranges
(`objective.ts`, `CAT35_P57`), with the fit's harness, run settings and scoring unchanged.

### The diagnostic map (band 2)

- **FET:** the chosen point, VTO -3 V, IDSS 1 mA, BETA = IDSS / VTO² (`selection.json`).
- **Held:** R211 and R212 at band 2's stage-c values (`cat35-fit-result.json`); R211‖R212
  is 171 ohm.
- **Mapped:** two axes.
  - R201‖R202: 10 log-spaced equivalents from 50 ohm to 5 Mohm, with R201 = R202 = twice the
    equivalent. This spans the fit's bounds of 100 ohm to 10 Mohm per resistor.
  - R217: 10 log-spaced values from 100 ohm to 10 Mohm.
- **Size:** 100 cells, one harness evaluation each.
- **Reading:**
  - A feasible cell shows that band 2 is feasible at this FET, and that the stage-b and
    stage-c searches stopped short.
  - No feasible cell is consistent with infeasibility at this FET over these two knobs,
    with the third knob held. It does not prove it.
  - The record gives the lowest violation on the map and where it lies.

### The shared-point refinement (all four bands)

- **FET points:** VTO -3 V at IDSS 1, 1.5, 2, 2.5 and 3 mA, with BETA = IDSS / 9.
- **Starts:** three per band per point, each an independent Nelder-Mead search:
  - **S1:** the band's stage-b best at VTO -3 V, IDSS 1 mA;
  - **S2:** the band's stage-b best at VTO -3 V, IDSS 3 mA;
  - **S3:** the ruling R1 start, `CAT35_STAGE_A_START`.
- **Search:** as in stage c, except the budget. That means ln(ohms) on [100, 1e7], initial
  step ln 3 and tolerance 1e-3, with a budget of 300 evaluations per search.
- **Size:** 60 searches (5 points × 4 bands × 3 starts), each with its own append-only log.
  They run up to 8 at a time.
- **Reading:**
  - A point is **jointly feasible** when every band has at least one feasible candidate
    logged at it, from any start.
  - A jointly feasible point shows that a shared FET can place all four bands inside their
    ranges. It does not by itself replace the fitted card: any refit is for the operator to
    order.
  - No jointly feasible point leaves shared-FET feasibility not found within this budget.
    It does not show it infeasible.
  - The record gives, per point and band, the best violation, whether it was feasible, and
    which starts converged.

## Results

- **Run:** 2026-12-10 23:40 to 2026-12-11 02:48 UTC, at commit 6ac32ba6. All 61 jobs
  finished.
- **Summary:** `band2-evidence-summary.json`, written by `evidence-report.ts` from the
  logs, written to the gitignored `build/cat22-fit/evidence/` and archived unchanged in
  `circuits/cat22/fit/evidence/`. Every figure below is read from it.

### The shared-point refinement

**A shared FET places all four bands inside their printed ranges: VTO -3 V, IDSS 1.5 mA.**
Every band is feasible there from all three starts, and all twelve searches converged. Shared-FET
feasibility, open after the fit, is shown by example.

Best violation per band (0 = feasible; F = feasible from all three starts):

| IDSS (mA) | Band 1 | Band 2 | Band 3 | Band 4 | Jointly feasible |
| --- | --- | --- | --- | --- | --- |
| 1 (the fit's chosen point) | F | 1.621 | F | F | no |
| **1.5** | **F** | **F** | **F** | **F** | **yes** |
| 2 | 0.204 | F | 0.198 | 0.198 | no |
| 2.5 | 0.724 | F | 0.705 | 0.711 | no |
| 3 | 1.265 | F | 1.245 | 1.245 | no |

- **Band 2 at the chosen point.** The three independent starts end at violations 1.622,
  1.625 and 1.621. All three drive R217 above 750k (effectively open) and pull R211‖R212
  toward the 100-ohm bound. This agrees with the fit's stage-c result. It is consistent
  with band 2 being infeasible at IDSS 1 mA, but it does not prove it.
- **The feasible values at IDSS 1.5 mA are not unique.** Each start reached a different
  feasible set; for example, band 1's R111‖R112 is 1.46k, 1.89k and 8.39k across S1-S3. As
  `fitting.md` records, only the parallel equivalents and Rn17 are determined, and here
  even those vary within the feasible region. Choosing among them needs a selection rule.
  The fit's own rule is `compareCandidates`: feasible first, then violation, then cost.
- **Off-grid.** IDSS 1.5 mA is not a stage-b grid point. The fit's grid ran 1, 3 and 5 mA,
  which is why the fit did not find it.

### The diagnostic map (band 2, VTO -3 V, IDSS 1 mA)

- No cell of the 100 is feasible.
- The lowest violation is 65.3, at R201‖R202 30k and R217 100 ohm. The output there is
  13.7 / 48.3 / 129.7 mV at Gain / Law 1 / Law 2.
- The map is coarser than the searches: its best is far worse than the stage-c result
  (1.622). So the map adds little beyond the three refinement starts.
- Cells with R201‖R202 at 5k or below have violations near 24,700: the output DC is far out
  of range.

### What this means for O3

- **Outcome: O3 is resolved by the refit, and the operator confirmed it closed.** The
  p. 68 regression and the G4 width are recorded as consequences of the 1.5 mA point, not
  as band 2 items. The provisional fit's failure was a choice of FET
  point, not a limit of the shared-FET model. The refit at VTO -3 V, IDSS 1.5 mA
  (`refit.md`) gives a card whose four bands all pass the gate, in the harness and in the
  whole encoder, 12 of 12 each (Simulated). **Band 2 passes** (Gain 16.421, Law 1 55.678,
  Law 2 76.617 mV in the harness).
- The refit also moved things the other way, and they are recorded plainly. The p. 68 check
  regressed: Law 1 for bands 1, 3 and 4 is outside p. 68's 55-63 mV (64.673 / 64.553 /
  64.846 mV; the original fit was inside). The refit's G4 width moved away from G4: -3.993 dB
  of input against the original's -0.431 dB (`held-out-g4.md`, "The refitted card").
- The operator discharged ruling 7 (the stage-a record's drift), so the readiness rule
  holds (`refit.md`).
- This evidence run itself changed no fitted value; the refit was ordered afterwards by the
  operator.
