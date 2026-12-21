# Execution record: SoundSketch enclosure 3D fit model

This is the working record of executing
`docs/superpowers/plans/2026-12-20-soundsketch-enclosure-3d.md` against
`docs/superpowers/specs/2026-12-20-soundsketch-enclosure-3d-design.md`.
**It is not findings.** What the fit model found about the drill template is in
`docs/soundsketch/enclosure/fit-report-digikey.md`, which a run regenerates; an
owner decision is in `docs/known-gaps.md`. Where this record and those disagree,
those bind.

What is here, and what it is for:

- `progress.md` - the ledger: every dispatch, every review outcome, and every
  ruling (R1-R22) the controller made on the owner's behalf, each with what it
  costs if wrong. The rulings are the part to read.
- `task-N-brief.md` / `task-N-report.md` - what each implementer was asked to
  do, and its report, including red/green test evidence and the fix rounds.
- `final-review.md`, `final-rereview.md` - the whole-branch review and the
  scoped review of its fix wave.
- `constraints.md`, `implementer-common.md`, `reviewer-instructions.md` - the
  standing instructions every subagent received.

**Edited before committing:** the location and name of the private repository
the owner's earlier CAD code lives in were removed from `constraints.md` and
`progress.md` (marked in place), because this repository is public and the
owner's rule is that it never names that repository. The review diffs are not
committed; they regenerate from `git diff` over the ranges the ledger names.
