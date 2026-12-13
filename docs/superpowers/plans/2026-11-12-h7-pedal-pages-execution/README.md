# Execution record: H7 pedal pages

This directory is the execution record of
[`../2026-11-12-h7-pedal-pages.md`](../2026-11-12-h7-pedal-pages.md). The plan
was run with subagent-driven development: a fresh implementer and a fresh
reviewer for each task, then a final whole-branch review.

**It is not findings.** It is the decision record and the audit trail, kept
under CLAUDE.md's rule that a plan's record is committed beside the plan. What
binds is:
- the code and the tests;
- `docs/h7-platform/decisions.md`, which holds the controller rulings, each
  labelled "Controller ruling (the owner may override)", and the owner's
  decision OWNER-STACK-HEIGHT;
- `docs/h7-platform/open-items.md`;
- the pedal's `drafted/h7-platform/h7-pedal/RECORD.md`;
- `docs/schematic/verdicts.md`, for the owner's verdicts.

Contents:
- `progress.md`: the ledger. It holds every controller ruling with what it
  costs if wrong, every parked finding and deferred minor, the owner verdicts
  and decisions as they arrived, and each task's completion line.
- `constraints.md`, `reviewer-instructions.md` and
  `rereview-instructions.md`: what every implementer and reviewer was told.
- `task-N-brief.md`: the task text each implementer worked from. Task 7 ran
  in parts 7a to 7c, Task 9 in 9a to 9c, and Task 11 in 11a (the analog pages)
  and 11b (the root).
- `task-N-report.md`, `task-Nx-report.md`: the implementers' reports,
  including fix rounds.
- `task-N-review.md`, `task-N-rereview*.md`: the task reviews.
- `task-1/`, `task-2/`: files the first two tasks wrote beside their reports.
- `task-12-stack-height-report.md`: the report sent to the owner as a message
  of its own. Their answer is OWNER-STACK-HEIGHT in decisions.md.
- `carried-to-final.txt`, `final-review.md`, `final-fix-report.md` and
  `final-rereview.md`: the items carried to the whole-branch review, the
  review, its single fix round and the scoped re-review.

Two things in the ledger are worth knowing before reading the reports:
- **Task 12's first implementer stalled** on data-sheet downloads and was
  stopped with nothing saved. The owner reported that it had been running
  for hundreds of hours. The second dispatch ran under hard limits: no browser
  fetching, two attempts per document, and each row committed before the
  next.
- **The controller told the owner something false and corrected it.** It said
  DS12110 Rev 11 "renumbers its tables". The Task 12 review showed from the
  data sheet's own revision history that the repository's table numbers were
  wrong when written. open-items.md DATASHEET-REVISIONS-RECHECK carries the
  corrected account.

The review diff packages are not committed. They regenerate from `git diff`
over the ranges the ledger names.

Every page, and the root, went to the owner with a question and nothing else
(EVALUATING-DRAWINGS.md §4). No verdict is recorded here.
`docs/schematic/verdicts.md` is the authority for each verdict, bound to each
sheet's sha256. The owner said they lack the electrical engineering expertise
to judge the codec domain, so the verdicts on codec_sup, sai_iso and codec are
recorded as verdicts on the drawing, not a clearance of the circuit.

One GitHub review ran alongside the plan: issue 33. Its finding and the reply
are on the issue. The fix is in commit 2b37aa8.

The contract is not frozen. CONTRACT-FREEZE in open-items.md lists the
blockers that hold it.
