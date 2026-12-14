# CAT22 source search

This directory records the search for the Dolby A CAT22 encoder schematic. It ends in a
decision record (`decision.md`). Each document here files evidence for that decision.

Design record (acfx), see its section 4:
https://github.com/audiocontrol-org/acfx/blob/feature/dolby-a-encoder/docs/superpowers/specs/2026-12-08-a-type-encoder-acfx-design.md

## Evidence classes

Quoted verbatim from section 5.3 of the input spec
(`2026-12-08-dolby-a-encoder-design.md`, "5.3 Evidence classification"):

> Every material DSP design decision must be classified as one of:
>
> - **Documented:** Established by original technical documentation.
> - **Derived:** Mathematically derived from documented circuitry.
> - **Measured:** Established through physical hardware measurements.
> - **Simulated:** Established through circuit simulation.
> - **Estimated:** An engineering approximation pending further evidence.
>
> Estimated parameters must be explicitly identified. They must not silently become authoritative reference values.

## Public and private

- Copyrighted material lives only in the private repository `oletizi/cat22-sources`. That
  means service-manual scans and pages, and anything copying their expression, such as a
  page-faithful redraw.
- Public documents here cite those sources (title, revision, page) and never reproduce them.
- Patent documents are public. They may be cited and quoted, and their figures may be
  reproduced under `docs/cat22/patents/`.
- The circuit itself is not subject to copyright. Topology, part values and connections may
  be recorded here, each with its citation.
- `tools/cat22-leak-check.sh` is run before every public push. It is a command run on
  purpose, not a git hook.

## Source ids

Every source has an id of the form `src-<short-name>` (for example `src-361-manual`). Every
document in this directory uses these ids. The private repository files material under
`manuals/<model>/<file>`, `scans/<source-id>/` and `transcription/`.

## Index

| Document | Task | Contents |
| --- | --- | --- |
| `sources.md` | 2 | Source inventory |
| `patents.md` | 3 | Patent circuit disclosures |
| `patents/` | 3 | Extracted patent figures |
| `manuals.md` | 4 | Manuals |
| `revisions.md` | 4 | Revisions |
| `published-curves.md` | 4 | Published curves |
| `modification.md` | 5 | The studio-trick modification |
| `coverage.md` | 6 | Block coverage matrix |
| `decision.md` | 7 | Decision record: outcome per candidate pairing, studio-trick definition, the operator decisions |
| `transcription.md` | P1 plan, 2-7 | P1 transcription of the LoC sheet: the designator inventory (method, regions, counts, unreadable designators), the per-region readings, R502 and R583, the card model's checks, and the Estimated list |
| `transcription-outputs.md` | P1 plan, 5 | P1 transcription, continued: addition stage and clipper, tone switch, Output 2, meter, line amplifier, power supply; what of the oscillator is not carried |
| `transcription-simulated.md` | P1 plan, 6, 7 | P1 transcription, simulated checks: input stages and band filters against their Derived corners, band split, operating point, the finding on the card-input reference; the card model, the lift check, the R583 check and the lift at the full summing node; the Output 2 amplifier's operating point and transfers; the model additions' sensitivity record; the encoder composition's operating point, routing and transient smoke run |
| `encoder-bias-diagnostic.md` | Large-signal plan, 6; fitting plan, 4 | The encoder composition's operating point: every transistor's bias, flagged against the previous plan's bounds, with the placeholder-AOT caveat, and the placeholder sweep of the shunt-FET bias; at the fitted values, the shunt FETs' Vgs, pin 8 / pin 10, tp60 and the compressor output DCs (Simulated, diagnostic, not asserted) |
| `model-additions.md` | Large-signal plan, 5 | Parts the card model adds that are not on the sheet: the leakage resistors across the series electrolytics (U33), their cited basis, arithmetic and label |
| `devices.md` | P1 plan, 1, 6, 7 | The card's semiconductor types: identity, the stand-in models and their provenance, the printed-type to model table, and the types with no model yet |
| `unresolved.md` | 7 | Unresolved questions: one entry per open question, with what it blocks and what would close it |
| `unresolved-card-model.md` | P1 plan, final review; fitting plan, 6 | Unresolved questions, continued (U31-U37): what the card model needs before a whole-card simulation, per-designator models, the nodes with no DC path, the tp60 discrepancy (with the fitted card's figure), the drawing tools and the jfet kind, the encoder routing check (closed by the fitting plan), the level reference against Dolby Level (U37, closed by operator decision 2026-12-11) |
| `fitting.md` | Fitting plan, 2-4 | The Cat. 35 fixtures: the per-band harness and the encoder composition, their settling rule, the pin DC run, the measured cost per measurement, the termination check and the fixture the fit uses; the fit driver, how its stages run, and the launch record; the fit record (stage costs with convergence, grid table, fitted values and their parallel equivalents, gate, band 2's mechanism, control-DC and p. 68 records, shape check); the fitted card in the whole encoder (the Cat. 35 gate, the pin DC re-check and the fitted card's DC record, the U36 routing figure) |
| `refit.md` | Refit plan, 1-3 | The refit of the card at VTO -3 V, IDSS 1.5 mA: the five operator decisions, the selection history (cost, margin, margin-pass) with per-band picks and shipped values, the harness and whole-encoder gate tables, the control-DC and p. 68 records, the recomputed fitted-DC record and the stage-a record's drift at the refit (evidence for ruling 7, discharged by the operator), routing and diagnostics, the phase record at the refit, and the refit beside the original fit in `fitting.md` |
| `fit-convergence.md` | Fitting plan, 3 (final review) | The Nelder-Mead convergence status and evaluations of every fit search (stage a, stage b at each grid point, stage c), read from the stages' done lines, how the committed copy in `cat35-fit-result.json` was produced, and what the grid's claims rest on |
| `fitted-fet-moves.md` | Fitting plan, 3 | Every logged figure the fitted SPF321_SHUNT moved, stand-in against fitted, with the cause. Records the original fit's FET moves (IDSS 1 mA); not redone for the refit |
| `held-out-g4.md` | Fitting plan, 5 | The held-out G4 comparison: the definitions, the two digitizations of pc-10 curve A (method, tick residuals, metric differences), the proposed G4 tolerance set before the comparison, the comparison and its limits |
| `reference-curve-proposal.md` | Fitting plan, 6 | The proposals for the operator: the reference-curve set and level reference, the §9.7 tolerances with their evidence, the phase record and the proposed phase tolerance, the G4 tolerance carried unchanged, band 2's effect on the set, the open items, and what the following plan does |
| `gain-stage-sweep.md` | Gain-stage sweep plan, 7 | The gain-stage fitting-data fixtures (`gain-stage.json`, `gain-stage-range.json`): their columns, the departures from the approved decisions, acceptance (a)-(c) against the operator's criteria, the monotonicity report, the baselines, nodes and limiter knee |

Index checked against the files in this directory on 2026-12-10. Start with `decision.md`.
