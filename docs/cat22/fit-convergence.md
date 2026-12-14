# CAT22 fit: convergence of every stage

This continues `fitting.md` ("The fit record"). It gives, for every Nelder-Mead search the fit
ran, whether it converged and how many evaluations it used. Every figure here is read from the
fit run's own output; nothing was re-run.

## Source and how it was produced

- **Source.** The done line each band stage printed last to its stdout,
  `build/cat22-fit/stage-<a|b|c>-band<n>.out` (gitignored, beside the stage logs). `run.ts`'s
  `summary()` writes, per point: `converged` and `nmEvaluations` (from `nelderMead`),
  `performed` (evaluations run in that process) and `replayed`.
- **Committed copy.** `circuits/cat22/fit/cat35-fit-result.json`, field `convergence`, added by
  `bun tools/cat22-fit/convergence.ts --dir build/cat22-fit --result circuits/cat22/fit/cat35-fit-result.json`.
  The script evaluates nothing; it reads the twelve done lines and appends the field.
- **`extract.ts` cannot reproduce this field.** It reads the `.jsonl` stage logs, which do not
  carry the Nelder-Mead status. Re-running `extract.ts` drops the field; `convergence.ts` must
  then be run again against the same run's `.out` files.
- **Budgets** (`stage-config.ts`, `STAGE_OPTIONS`): 300 evaluations in stages a and c, 100 per
  grid point in stage b; tolerance 1e-3 in ln(ohms). "Converged" is Nelder-Mead's own stop on
  that tolerance before the budget. It says the simplex shrank, not that the optimum is
  global.
- **Performed and evaluations.** `performed` is below `nmEvaluations` only where the simplex
  proposed a candidate already in the log, which was served from the log: band 3, stage b,
  at the three VTO -1 V points (99 run of 100).

Cells give: converged, Nelder-Mead evaluations (feasible F, or x with the violation).

## Stage a (stand-in FET, VTO -3.058 V, IDSS 3.0 mA)

| Band | Status |
| --- | --- |
| 1 | **not converged**, 300, the cap (x/1.14) |
| 2 | converged, 237 (F) |
| 3 | converged, 247 (x/1.12) |
| 4 | converged, 258 (x/1.12) |

## Stage b (each band at each grid point, 100 evaluations per point)

| VTO (V) | IDSS (mA) | Band 1 | Band 2 | Band 3 | Band 4 |
| --- | --- | --- | --- | --- | --- |
| -1 | 1 | no, 100 (x/4.58) | no, 100 (x/0.281) | no, 100, 99 run (x/2.11) | no, 100 (x/0.330) |
| -1 | 3 | no, 100 (x/5.58) | no, 100 (x/0.267) | no, 100, 99 run (x/0.293) | no, 100 (x/0.397) |
| -1 | 5 | no, 100 (x/5.60) | no, 100 (x/0.265) | no, 100, 99 run (x/5.54) | no, 100 (x/0.288) |
| -2 | 1 | no, 100 (x/0.651) | no, 100 (F) | no, 100 (x/0.594) | no, 100 (x/0.477) |
| -2 | 3 | no, 100 (x/3.80) | no, 100 (F) | no, 100 (x/3.75) | no, 100 (x/3.75) |
| -2 | 5 | no, 100 (x/4.82) | no, 100 (F) | no, 100 (x/4.76) | no, 100 (x/4.77) |
| **-3** | **1** | **yes, 95 (F)** | **no, 100 (x/1.64)** | **yes, 87 (F)** | **yes, 93 (F)** |
| -3 | 3 | no, 100 (x/1.27) | yes, 79 (F) | no, 100 (x/1.25) | no, 100 (x/1.26) |
| -3 | 5 | no, 100 (x/2.88) | yes, 89 (F) | no, 100 (x/2.85) | no, 100 (x/2.86) |
| -4 | 1 | no, 100 (x/0.662) | no, 100 (x/13.2) | no, 100 (x/0.587) | no, 100 (x/0.617) |
| -4 | 3 | no, 100 (x/1.05) | no, 100 (x/0.268) | no, 100 (x/0.930) | no, 100 (x/0.922) |
| -4 | 5 | no, 100 (x/2.22) | no, 100 (x/0.441) | no, 100 (x/2.08) | no, 100 (x/2.08) |
| -5 | 1 | no, 100 (x/15.1) | no, 100 (x/33.7) | no, 100 (x/14.8) | no, 100 (x/14.8) |
| -5 | 3 | no, 100 (x/15.4) | no, 100 (x/6.24) | no, 100 (x/15.3) | no, 100 (x/15.3) |
| -5 | 5 | no, 100 (x/26.0) | no, 100 (x/5.59) | no, 100 (x/25.8) | no, 100 (x/25.8) |
| -6 | 1 | no, 100 (x/99.9) | no, 100 (x/106) | no, 100 (x/100) | no, 100 (x/100) |
| -6 | 3 | no, 100 (x/31.3) | no, 100 (x/77.6) | no, 100 (x/31.0) | no, 100 (x/31.0) |
| -6 | 5 | no, 100 (x/20.5) | no, 100 (x/62.7) | no, 100 (x/20.2) | no, 100 (x/20.2) |

- **5 of the 72 point searches converged:** bands 1, 3 and 4 at the chosen point (VTO -3 V,
  IDSS 1 mA), and band 2 at VTO -3 V, IDSS 3 and 5 mA. The other 67 stopped at the
  100-evaluation cap.
- **Band 2 at the chosen point did not converge** (100, the cap, x/1.64). Stage c continued
  it there.
- **So the grid's claims rest on 100 evaluations per point.** "No point has four feasible
  bands" (`fitting.md`, "Grid table") means: no point of the 18-point grid, at 100
  evaluations per point, made all four feasible. At 67 of the 72 searches the search had not
  converged when it stopped, so an infeasible cell is the best found within the budget, not a
  shown infeasibility.

## Stage c (chosen FET, VTO -3 V, IDSS 1 mA)

| Band | Status |
| --- | --- |
| 1 | **not converged**, 300, the cap (F) |
| 2 | converged, 230 (x/1.62) |
| 3 | converged, 230 (F) |
| 4 | converged, 215 (F) |

- **Band 1 reached the cap in stages a and c.** Cat. 35 determines only the parallel
  equivalents Rn01‖Rn02 and Rn11‖Rn12, not how each pair splits (`fitting.md`, "Result and
  the values that ship"). The objective is flat along those two split directions, and the
  simplex can keep moving along them without shrinking. That plausibly explains band 1 using
  its 300 evaluations; it is not shown. Bands 3 and 4 have the same two directions and
  converged, so it is not the whole account.
- **Band 2 converged to its infeasible candidate** (violation 1.622). Convergence here is the
  simplex's stop, a local result. Why band 2 sits there is in `fitting.md`, "Band 2".
