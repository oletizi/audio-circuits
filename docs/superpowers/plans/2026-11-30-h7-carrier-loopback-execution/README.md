# Execution record: the 2026-11-30 h7 carrier loopback plan

**This is not findings. Do not cite it as evidence.** It is the plan's decision
record and audit trail: what was ruled during execution, why, and what survived
review. What binds is elsewhere:

- [`docs/h7-platform/decisions.md`](../../../h7-platform/decisions.md), where the
  plan's rulings are recorded (CR-CARRIER-LOOPBACK-FORM, -ATTENUATOR,
  -UNUSED-DAC-LEG, -CODEC-SUPPLY, -PF-TRIP, -BLOCKS, -DESIGNATORS, -DUMMY-LOADS,
  and CR-CONTRACT-SOURCE-STRINGS);
- [`docs/h7-platform/open-items.md`](../../../h7-platform/open-items.md), where
  what stays open is recorded (the loopback's gain is read only at bring-up);
- `drafted/h7-platform/h7-carrier/RECORD.md`, with the sha256 each page's
  verdict would be bound to, and the measurements before and after each repair.

The plan itself is [`../2026-11-30-h7-carrier-loopback.md`](../2026-11-30-h7-carrier-loopback.md)
(its path is also in `plan-path`).

## Why it is committed

The plan workspace under `.superpowers/` is gitignored, so it is invisible to
review and destroyed by `git clean -fdx`. The register of findings has no place
for two things this plan produced: the **decision record** (the sixteen
controller rulings, each with what was decided, why and what it costs if wrong;
ruling 12 supersedes ruling 5, and ruling 16 is the decision to commit this
directory) and the **audit trail** (the reviews that test the implementers'
reports). A report says what an implementer believes it established; the review
beside it says what survived someone trying to break it.

## What is here

| path | what it is |
| --- | --- |
| `progress.md` | the controller's ledger: the numbered rulings (1 to 16) and the task dispatches, in execution order |
| `global-constraints.md` | the constraints every implementer and reviewer was given |
| `plan-path` | the path of the plan this records |
| `task-N-brief.md` | what each task was asked to do (tasks 1 to 7) |
| `task-N-report.md` | what the implementer says it did (tasks 1 to 4, 5a, 5b, 6; task 7's report is added when it is written) |
| `task-N-review.md` | the reviewer's findings on that report (tasks 1 to 4, 5a, 5b, 6) |
| `task-N-rereview-1.md` | the scoped re-review after a fix round (tasks 4, 5b, 6) |

Tasks 5a and 5b are the two halves of Task 5: the six block pages, then the root
sheet and the re-repair of cut one under ruling 12.

## What is deliberately not here

- **The review-package diffs** (`review-<base>..<head>.diff`). They regenerate
  exactly from `git diff <base>..<head>` for the ranges the ledger names.

## What is added afterwards

The final whole-branch review, and the fix wave that follows it, were added to
this directory after Task 7, once that review had run, and the ledger was
re-copied at the same time (controller ruling 16):

- `final-review.md` - the whole-branch review on the range 04705fd2..b709a75d,
  including the independent acceptance of the 21 derived contract nulls
  (controller ruling 15).
- `final-fix-report.md` - the one fix wave's report (e88d7b01..61e04b26).
- `final-rereview.md` - the scoped re-review of that fix wave.
- `progress.md` - the ledger as of the plan's end, rulings 1 to 17.

On that re-copy, absolute paths on the controller's machine were rewritten:
paths inside this repository are repository-relative, and the rest read
`<session scratchpad>`, `<pedals repository checkout>`,
`<pedals repository clone>`, `<superpowers plugin>` or `<home>`.
