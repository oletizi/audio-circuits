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

Not yet run.
