Part selection: execution record

This directory is the record of how the part-selection plan was carried out. It is not findings. docs/known-gaps.md is
what binds; nothing here overrides it.

What the plan built

Before this plan, a board's parts list named whichever part the circuit file asked for, and nobody checked whether a
cheaper part would do the same job, whether the supplier regularly stocked it, or whether the order could stay at one
site. The plan built a tool that does those things. Each position on a board now has a role (for example "audio
signal path" or "supply decoupling") with limits on what may sit there. The tool looks at every catalog part that
fits the position and the board's footprint, keeps only parts that are active and normally stocked, and chooses the
set of parts that makes the whole order cheapest under the existing buying rule, preferring one site. It then checks
live stock at the supplier before it writes the upload files. The search is a disclosed local search; it does not
claim the cheapest possible order.

What the first live use chose

The staged preamp selected on Mouser alone, 83.05 USD.

The h7 Seed stack set (six boards) selected with Mouser as the main site, 182.05 USD, plus two lines Mouser has no
qualifying part for, bought at Digi-Key for 6.62 USD: the 12 V regulator (an alternate order code, after the live
check found the first Digi-Key choice out of stock) and the 4.7 nF high-voltage disc capacitor. The order costs
188.67 USD in all. The order built before the plan comes to 217.40 USD. That figure was not priced by the tool's
procedure: it was added up by hand from two figures in the old BOM.md, the Mouser file's total and the one regulator
bought at Digi-Key, as comparison.md says. The difference is 28.73 USD on this set. The old prices were checked
2026-12-25 and 2026-12-26 and the new ones 2026-12-27, so the difference includes any price movement between those
dates as well as the change of parts. The biggest single saving is the Seed's 20-pin socket strips (15.18 USD); the 1 nF capacitor
the owner questioned, and the 1.5 MOhm resistors with no Mouser stock, were both replaced. comparison.md has every
line and the command that reproduces it. The part the owner remembered as not regularly stocked could not be
identified from the repository.

What is still open

Five questions for the owner are in owner-questions.md. Three are about the delay board (pt2399-core): what tolerance
its two 0.1 uF capacitors were and whether the delay sounded right, whether ordinary small ceramics are acceptable
there if no audio-grade part fits the stripboard, and whether the PT2399 chip is bought outside Mouser and Digi-Key.
Until they are answered pt2399-core writes no upload files.

The other two are about the h7 Seed stack. The final review found that the 12 V regulator's stability check compared
the wrong side of its output capacitor's (C5's) resistance rating. Once fixed, no 100 uF part fitting C5 states a
resistance that shows the regulator's lower limit is met, so the power board and the six-board order now write no
upload files until the owner chooses (question 4). The order figures above are from the selection at ce9a7ea4, before
that fix. Question 5 asks whether to keep preferring one site now that two lines go to Digi-Key anyway.

Decided deviation: a part that is the same device as the one a position names (tier 1) is admitted on device
equality, as the plan says; its listed parameters are not compared one by one, as the spec's wording would ask. The
regulator coupling checks the one place this matters on these boards.

Two layout-state failures in the lab and loop transistor-preamp boards, and three unit-test failures (print-pdf,
bench-isolation, controls round-trip), were already failing and are not part of this plan.

Files here

- comparison.md: the old and new h7 set orders, and the command that re-derives it.
- owner-questions.md: the open questions above.
- reviews/, proposals/, migrations/: per-board requirement proposals and the reviewers' verdicts.
- ledger/: the controller's ledger (progress.md, every ruling), each task's brief and report, the task reviews and the
  final whole-plan review. The diff files the reviewers read are not kept; they regenerate from `git diff`.
- The four scripts under ledger/task-11b-height-pass/ were renamed from .ts to .ts.txt on 2026-12-28 because they are records, not code, and the repository typechecks every .ts file.
