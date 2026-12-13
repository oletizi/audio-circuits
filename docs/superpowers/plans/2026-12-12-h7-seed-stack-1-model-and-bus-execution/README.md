# Execution record: h7 Seed stack, plan 1 (model and bus)

This is the audit trail of how plan 1 was executed, not a set of findings. It holds the ledger
(`progress.md`: every dispatch, review verdict, fix round and ruling, with what each ruling costs if
wrong), the binding constraints handed to every agent, and each task's brief, implementer report,
review and re-review, plus the final whole-branch review, its fix report and the scoped re-review.

What binds is elsewhere:

- owner decisions: `docs/known-gaps.md` (G348 approved the design, G349 approved the bus pinout drawing);
- decisions and open items about the stack: `docs/h7-seed-stack/decisions.md`;
- the checks: the tests under `tests/circuits/h7-seed-stack*` and `tests/stack/`.

Where this record and those disagree, those win. The review-package diffs are not kept; they
regenerate from `git diff` over the ranges the ledger names. Agent reports are relayed model output:
the ledger says where the controller confirmed a claim and where it refuted one.
