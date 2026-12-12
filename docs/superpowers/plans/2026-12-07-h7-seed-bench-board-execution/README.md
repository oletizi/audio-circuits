Execution record: the 2026-12-07 h7 Seed bench board plan
=========================================================

**This is not findings. Do not cite it as evidence.** It is the plan's decision record and audit trail: what the
controller ruled during execution, why, and what survived review. What binds is elsewhere:

- [`docs/h7-seed-bench/decisions.md`](../../../h7-seed-bench/decisions.md), where each ruling this plan made is recorded
  as a `CR-BENCH-*` entry. **`decisions.md` binds**; where the ledger here and `decisions.md` disagree, `decisions.md` is
  what holds;
- the owner's decisions, verbatim, in `docs/known-gaps.md` (G333-G336 for the spec, G343-G346 for the codec path, the
  sizes and the approved layout);
- the approval records: `drafted/h7-seed-bench/h7-seed-bench/APPROVAL.md` (the layout criteria) and `LAYOUT-APPROVAL.md`
  (the routed layout, attempt 17 at 165 x 108 mm), each with the sha256 of what the owner saw, and
  [`docs/schematic/verdicts.md`](../../../schematic/verdicts.md) for the page verdicts;
- [`docs/h7-seed-bench/bring-up.md`](../../../h7-seed-bench/bring-up.md), the wiring and bring-up notes;
- the model, `circuits/h7-seed-bench/`, and the tests named in each `decisions.md` entry, which recompute every figure
  on every run.

The plan is [`../2026-12-07-h7-seed-bench-board.md`](../2026-12-07-h7-seed-bench-board.md) (its path is also in
`plan-path`). The spec is
[`../../specs/2026-12-05-h7-seed-bench-board-design.md`](../../specs/2026-12-05-h7-seed-bench-board-design.md).

**The final whole-branch review is here.** This record was copied at Task 12 and refreshed after the final review
(ledger ruling at Task 12): `final-review.md` is that review (d4009d15..52b47901), `final-fix-brief.md` is what the
fixer was asked to do and the controller's scope rulings, and `final-fix-report.md` is what the fixer says it did.

## Why it is committed

The plan workspace under `.superpowers/` is gitignored, so it is invisible to review and destroyed by `git clean -fdx`.
Two things this plan produced have no other home, because they are not findings: the **decision record** (the
controller's rulings in `progress.md`, each with what was decided, why and what it costs if wrong) and the **audit trail**
(the reviews that test each implementer's report). A report says what an implementer believes it established; the review
beside it says what survived someone trying to break it. `CLAUDE.md` requires a plan's record committed beside the plan
for this reason.

## What is here

- `progress.md`: the controller's ledger, one line per event, with every ruling (`Ruling R<n>` and the unnumbered ones)
  and every deferred minor finding.
- `task-<n>-brief.md` and the `*-dispatch.md` files: what each implementer or reviewer was asked to do.
- `task-<n>-report.md` and the other `*-report.md` files: what each implementer says it did.
- `task-<n>-review.md`, `*-rereview-<k>.md`: the reviews and the re-reviews after each fix round.
- `task-10-*`: Task 10, the layout, ran as a sequence of sub-changes (the placer, the edge and engine patches, routing,
  the via floor, the bisection, the 405 mm probe, G341, G343, R36, the text angle, the compact criteria and its result,
  promotion); each has its own brief or dispatch, report and review.
- `shown-180-sha256.txt`, `shown-165-sha256.txt`: the sha256 of each render shown to the owner for the two layout
  verdicts, taken before sending.

## What is not here, and why

- The `review-<base>..<head>.diff` packages each review read, and the final review's `final-review-source.diff`: they
  regenerate from `git diff <base>..<head>`.
- The `.log` files of the size searches and layout runs: they are large and regenerate by rerunning the run.
- The workspace's search directories (old or killed size-search runs, about 340 MB): run outputs, not decisions; the
  runs that bind are under `drafted/h7-seed-bench/h7-seed-bench/runs/` and `size-search/`.
- Three draft commit messages for the Task 10 bisection, and a scratch verification script: their content is in the
  commits and the reports.

## The tasks

Commit ranges are `base..head` as the ledger names them; `git log base..head` shows the work.

| Task | What | Commits |
| --- | --- | --- |
| 1 | Fork the model at 62f46517 | `d4009d1..6f2de72` |
| 2 | Junction footprints in the bench's own library | `6f2de72..3468d08` |
| 3 | Junction groups, the off-board rig and the equivalence check | `3468d08..dbe9f1b` |
| 4 | Test points | `dbe9f1b..fa7623c` |
| 5 | The bench's schematic pages, one owner verdict per page | `fa7623c..46e7eee` |
| 6 | An enclosure-free mechanical profile in the shared tooling | `46e7eee..435b569` |
| 7 | The bench board populated, the Seed pair and the bench layout data | `9cb35e7..0c9dd02` |
| 8 | Outline, mounting holes and the locked Seed pose | `0c9dd02..fcb5bb6` |
| 9 | The bench's intent, rules and policy, reviewed and owner-approved | `2070ff88..de322b6d` |
| 10 | Size search, place and route, and the owner's verdict (attempt 17 at 165 x 108, G346) | several sub-changes; see `progress.md` |
| 11 | Gerbers, gated on the recorded approval | `363f63de..8d183e8d` |
| 12 | Bench wiring and bring-up notes, and the execution record | the commit that adds this file |
| Final | Whole-branch review and its fix wave | review of `d4009d15..52b47901`; fixes from `52b47901` on |

The full suite's baseline is 16 known failures; `progress.md` names them and records each task's run against them.
