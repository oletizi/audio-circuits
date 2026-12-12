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
