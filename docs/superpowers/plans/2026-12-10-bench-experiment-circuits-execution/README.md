# Execution record: the two off-board bench experiment circuits

**THIS IS NOT FINDINGS.** Nothing in this directory binds. It is the decision
record and the audit trail of one plan's execution — what was ruled, why, and
what it would cost if the ruling were wrong — kept because `CLAUDE.md` requires
it:

> *"a plan's record is committed beside the plan, at
> `docs/superpowers/plans/<plan-name>-execution/`, with a README saying plainly
> that it is not findings and that the register is what binds."*

**What binds instead.** The circuits and their tests are the deliverable and
they are in `circuits/` and `tests/circuits/`. The two drafted pages and their
repair records are under `drafted/cmos-chaos-lfo/` and
`drafted/vco-current-drive/`. The owner's verdict on those pages is in
`docs/schematic/verdicts.md`, which is the authority for a verdict and the only
place one may be read from. An owner decision or declination goes in
`docs/known-gaps.md`, which is otherwise FROZEN.

**Why this directory exists at all, rather than the workspace being deleted.**
The execution skill's default is to delete a plan's workspace once its final
review is clean. That default is right when the diff is the record. It was wrong
here, and `CLAUDE.md` says why: *"That default is right when the diff IS the
record and wrong when the plan's product is knowledge."* This plan's product
includes a body of knowledge that the diff does not carry and that cost real
work to find:

- **Nine unfalsifiable assertions**, across nine tasks — tests and comments that
  could not fail in the case they named. The ledger records each one, what it
  claimed, and what the falsification run printed once it was repaired. The
  eighth had an audible consequence: a ports test that allowed the audio input
  and output to be swapped, with every test green.
- **The pattern behind them, which is the most reusable thing here.** Every one
  of the five comment-says-more-than-the-code defects found in the drawing
  repair directory was found by *running* a check to see whether it could fail,
  never by reading it. Reading finds a claim you agree with. The shape to
  distrust was named by the implementer that kept producing it: **a guard named
  by what it is for rather than by what it compares.**
- **Two defects in repository tooling that reach far outside this plan.**
  `draughting/pages/counts.py` matched `power:` while copperhead emits
  `copperhead_power:`, so every copperhead-drafted page in the repository had
  been reporting zero power symbols and zero flags and counting them among its
  parts. `draughting/pages/pins.py` applied one component mirror to every unit
  of a multi-unit part — and the first fix committed for it was wrong in a way
  that would have wired an error amplifier's inputs backwards. Both arcs are in
  those files' own headers; the ledger carries how they were found.
- **Two defects in the verdict handover itself**, found by a reviewer and not by
  the agent applying the rule: the owner was sent whole-page renders without the
  region crops `TOOLING.md` step 6 requires, when the records themselves said
  all three repairs were invisible at whole-page zoom; and a figure in
  `verdicts.md` had gone stale in the direction that silently widened one of his
  own rulings.
- **A refusal whose own suggested remedy was the wrong action.** `make
  krt-preflight` would have re-recorded the routing invocations against an
  unpatched engine and reverted a correct committed record, because the local
  binary was a month older than the patch it was supposed to carry. The record
  was right and the binary was stale — the opposite of what the staleness
  message implied.

**What is in here.**

- `ledger.md` — the execution ledger as it stood at the end, including every
  `Ruling:` with its reasoning and its cost if wrong. This is the file to read if
  you are about to re-decide something this plan already decided.
- `RULINGS.md` — just the rulings, extracted in the order they were made, so the
  decision record can be read without the surrounding bookkeeping.
- `reviews-*.md` — the reviews that were written to files: tasks 7, 8 and 9, Task
  9's two re-reviews, the final whole-plan review and its re-review. **The reviews
  of tasks 1 to 6 are NOT here**, because those reviewers returned their findings
  in their hand-backs rather than to a file, and a hand-back lives only in the
  session. What survives of them is in `ledger.md`: each task's findings, the
  ruling on each, and the fix rounds. Said plainly because "the task reviews" would
  otherwise read as all nine.
- `reports/task-N-report.md` - each task implementer's own report: the commands it
  ran, their output, the falsification runs and what each printed. **This is the
  audit trail that makes the ledger's claims checkable**, which is the half
  `CLAUDE.md` asks for alongside the decision record. The task BRIEFS are not here
  on purpose: each is an extract of the plan document, which is committed beside
  this directory.
- `final-fix-report.md` — the fix wave's own report, including the falsification
  runs and what each printed.

**What is deliberately NOT in here.** The review-package diffs, because they
regenerate from `git diff`. And no findings: a defect worth keeping is beside the
code it is about, in a comment, a refusal message, or a test — which is where
`CLAUDE.md` sends it, and where this plan put them.
