SDD ledger - plan: docs/superpowers/plans/2026-12-28-shared-rate-limit.md
Spec: docs/superpowers/specs/2026-12-28-shared-rate-limit-design.md (approved)
Preflight: plan written this session against the spec; no conflicts found. Task 2 is controller-run (docs + live check).
Task 1: dispatched, BASE 487f31e5
Task 1: DONE_WITH_CONCERNS c31f1c81 (WAL p-retry on SQLITE_BUSY; deleted queue-hold test). Review dispatched.
Task 1: complete (commits 487f31e5..c31f1c81, review clean, 5 minor deferred: see task-1-review.md)
Ruling: accept p-retry on SQLITE_BUSY at the WAL switch - p-retry is a configured engine, retry limited to that one error code - cost if wrong: a slower open under contention
Task 2: complete (controller), CLAUDE.md + live check
