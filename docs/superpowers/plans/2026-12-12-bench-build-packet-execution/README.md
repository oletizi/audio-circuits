# Execution record: bench build packet

This directory is the decision record and audit trail of the plan
`docs/superpowers/plans/2026-12-12-bench-build-packet.md`, kept because a plan's
record is committed beside the plan (see `CLAUDE.md`).

**It is not findings.** The committed spec
(`docs/superpowers/specs/2026-12-12-bench-build-packet-design.md`) and the
committed plan are the binding documents. Where anything here disagrees with
them, they win.

## What it contains

- `progress.md`: the ledger kept while the plan ran.
- `task-<N>-brief.md`: what each implementing task was told.
- `task-<N>-report.md`: what each task reported back.
- `rulings.txt`: decisions made during execution, with their reasons.
- `deferred-findings.txt`: items raised during execution and set aside.

The per-review diffs are not kept; they regenerate from `git diff`.

## Currency

Figures, line numbers and file states inside these files were true when they
were written and are not maintained. Re-measure before relying on one.

**ONE POINTER IN HERE NOW RESOLVES TO THE WRONG ENTRY, and it is left that way
on purpose.** `progress.md` and `task-8-brief.md` cite the owner's *"looks good
means approved"* decision as `docs/known-gaps.md` **G342**, which is what it was
numbered while this plan ran. Merging `main` on 2026-12-12 brought in a separate
`G342` — an unrelated declination about vias on the h7 Seed bench board, written
on the same day on another branch — so this plan's three entries were renumbered
**G348**, **G349** and **G350**, and the approval is now **G350**. The briefs
and the ledger are the record of what agents were actually told, so they are
not rewritten; the spec, the plan and `docs/schematic/verdicts.md` carry the
live number.
