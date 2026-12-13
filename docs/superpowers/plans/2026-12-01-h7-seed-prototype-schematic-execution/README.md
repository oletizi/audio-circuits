# Execution record: the 2026-12-01 h7 Seed prototype schematic plan

**This is not findings. Do not cite it as evidence.** It is the plan's decision
record and audit trail: what was ruled during execution, why, and what survived
review. What binds is elsewhere:

- [`docs/h7-seed-prototype/decisions.md`](../../../h7-seed-prototype/decisions.md),
  where every ruling this plan made is recorded as a `CR-SEED-*` entry, each a
  controller ruling the owner may override. **Those rulings bind**; where the
  ledger here and `decisions.md` disagree, `decisions.md` is what holds;
- [`docs/h7-seed-prototype/bring-up.md`](../../../h7-seed-prototype/bring-up.md)
  and [`docs/h7-seed-prototype/firmware-notes.md`](../../../h7-seed-prototype/firmware-notes.md),
  what the board asks of its builder and its firmware;
- `drafted/h7-seed-prototype/`, the fourteen drawn sheets, each `RECORD.md`
  carrying the sha256 its verdict is bound to, and
  [`docs/schematic/verdicts.md`](../../../schematic/verdicts.md), the authority
  for the owner's verdicts (all fourteen sheets approved, verbatim);
- the model, `circuits/h7-seed-prototype/`, and the tests named in each
  `decisions.md` entry, which recompute every figure on every run.

The plan itself is [`../2026-12-01-h7-seed-prototype-schematic.md`](../2026-12-01-h7-seed-prototype-schematic.md)
(its path is also in `plan-path`). The spec is
[`../../specs/2026-12-01-h7-seed-tht-prototype-design.md`](../../specs/2026-12-01-h7-seed-tht-prototype-design.md).

## Why it is committed

The plan workspace under `.superpowers/` is gitignored, so it is invisible to
review and destroyed by `git clean -fdx`. Two things this plan produced have no
other home, because they are not findings: the **decision record** (the
controller's rulings in `progress.md`, each with what was decided, why and what
it costs if wrong, including the preflight rulings A to G and the ruling to
commit this directory) and the **audit trail** (the reviews that test the
implementers' reports). A report says what an implementer believes it
established; the review beside it says what survived someone trying to break
it. `CLAUDE.md` requires a plan's record committed beside the plan for this
reason.

## The tasks

Commit ranges are `base..head` as the ledger names them; `git log base..head`
lists each task's commits. "Clean" is the reviewer's outcome on the final
state of the task.

| Task | What | Commits | Review outcome |
|---|---|---|---|
| 1 | footprint tooling: `withFootprints`, pad kinds, through-hole check | 6e486543..a8815822 | clean after fix round 1 (reopened by the controller's full-suite run: a footprint-sweep regression both implementer and reviewer missed) |
| 2 | population manifest and audio-path check | a8815822..da0b4ce2 | clean |
| 3 | the prototype socket pads and interface check | da0b4ce2..cc6a49c6 | clean |
| 4 | part choices (through-hole substitutes) | cc6a49c6..28d31d4a (contains the plan amendment 2a978af9, below) | clean after fix round 1 (the through-hole oscillator found, not orderable, not placed; the op-amp's zero supply margin recorded) |
| 4b | project footprints for the pot and the DC jack (inserted, plan amended at 2a978af9) | 28d31d4a..14f6803d | clean after fix round 1 (the pot's panel holes dropped) |
| 5 | supplies | 14f6803d..6e351f72 | clean after fix round 1 (the LM2940's dropout current allowance, the five-op-amp allocation, a bound computed, not returned) |
| 6 | the board codec's path | 6e351f72..71d1460e | clean |
| 7 | the audio input | 71d1460e..7f25e3a6 | clean after fix round 1 (a series coupling capacitor and bleed at the Seed's input pins; R_S raised to 2.2 kOhm; two parts replaced) |
| 8 | the audio output and the bypass relays | 7f25e3a6..a862ad75 | clean after fix round 1 (this board's power-down step computed; flyback compared at matching temperature) |
| 9 | panel, I/O and the Seed sockets | a862ad75..26e31cbf | clean after fix round 1 (R_TXS bounds the back-feed with the board off; C_SHLD fits its footprint) |
| 10 | the board, its manifest and designators | 26e31cbf..ff358db1 | clean |
| 10b | KiCad symbols for every part (inserted, plan amended at 60840b49) | 60840b49..069a90b6 | clean |
| 11 | drawing the thirteen pages and the root, and the owner's verdicts | 069a90b6..8567b7f7 | phase A reviewed (spec pass, quality approved; one important and three minor findings), fix round 1 at cee09b34 re-reviewed by the controller; phase B: all fourteen sheets approved by the owner, verbatim, committed at 8567b7f7 |
| 12 | bring-up notes and this record | 8567b7f7..3353254a | clean after fix round 1 (6448e515, 80d629c2, 3353254a); re-review 1: all nine findings addressed, one new minor fixed by the controller at 3353254a |
| final review | the whole branch | 6e486543..3353254a | fixes needed: one important (I1, `pinSafety` quoted the first failing corner, so `decisions.md` stated -0.66 V where the worst Rev7 corner is -1.06 V) and five minor (M1 to M5); `final-review.md` |
| final fix round | all six findings | from 3353254a | `final-fix-report.md`; I1 corrected in code, test and `decisions.md`; M3 added CR-SEED-PIN21-LOAD and bring-up 7.2 |

## What is here

| path | what it is |
|---|---|
| `progress.md` | the controller's ledger: the preflight scan and its rulings A to G, then every dispatch, ruling, carried item, deferred minor, fix round and verdict, in execution order |
| `constraints.md` | the binding constraints every implementer and reviewer was given |
| `plan-path` | the path of the plan this records |
| `task-N-brief.md` | what each task was asked to do (1 to 4, 4b, 5 to 10, 10b, 11, 12) |
| `task-12-carried.md` | the sixteen items earlier tasks carried to the bring-up notes, given to Task 12 with its brief |
| `task-N-report.md` | what the implementer says it did (1 to 4, 4b, 5 to 10, 10b, 11, 12); `task-11-fix1-report.md` is Task 11's fix round |
| `task-N-review.md` | the reviewer's findings on that report (1 to 4, 4b, 5 to 10, 10b, 11, 12) |
| `task-N-rereview-1.md` | the scoped re-review after a fix round (1, 4, 4b, 5, 7, 8, 9, 12) |
| `final-review.md` | the final whole-branch review, 6e486543..3353254a |
| `final-fix-report.md` | what the implementer of the final fix round says it did |

Task 11's fix round was re-reviewed by the controller inline (five files, 29
lines; the ledger records it), so there is no `task-11-rereview-1.md`. Tasks 2,
3, 6, 10 and 10b were clean at first review and had no fix round.

## What is deliberately not here

- **The review-package diffs** (`review-<base>..<head>.diff`). They regenerate
  exactly from `git diff <base>..<head>` for the ranges above.

## Plan amendments outside the task ranges

Two commits amend the plan rather than do task work:

- `2a978af9` ("Plan 1: Task 4b inserted"), which falls inside Task 4's range;
- `60840b49` ("Task 10b inserted for KiCad symbols; pin-38 load in the
  board-codec build ruled"), which falls between Task 10 (ending ff358db1) and
  Task 10b (starting after it).

## What was added afterwards

Task 12's review was added with its fix round 1, and its re-review with the
ledger at 3353254a. The final whole-branch review (`final-review.md`), the
ledger as it stood after it (`progress.md`) and the final fix round's report
(`final-fix-report.md`) were added with that fix round.

## A caution about this directory's contents

Everything here is **model output**, written by agents under instruction. It is
useful because the reviews were adversarial and figures were re-driven rather
than relayed, but it is not a primary source, and several documents here carry
claims that a later document in the same directory corrects. **Where a report
and a review disagree, the review drove it; where a review and `progress.md`
disagree, the ledger adjudicated it; where any of them and
`docs/h7-seed-prototype/decisions.md` disagree, `decisions.md` is what binds.**
