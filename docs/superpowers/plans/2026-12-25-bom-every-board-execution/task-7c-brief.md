# Task 7c brief: apply the owner's G382 choices (R127 PR01, C10/C15 KEMET, U2 LM2940CT-12 by substitution)

Plan: docs/superpowers/plans/2026-12-25-bom-every-board.md (parts lists for every board). Read docs/known-gaps.md
G382 first (and G381): the owner's rulings, verbatim; this task implements G382. Constraints for every task are in
.superpowers/sdd/2026-12-25-bom-every-board/constraints.md: read and follow it. Earlier research you can lean on:
.superpowers/sdd/2026-12-25-bom-every-board/task-7-report-47nF.md, task-7-report-lm2940.md, task-7b-report.md.

## 1. R127: the 5 % 1 W Vishay PR01 part

Replace the io board's R127 choice (currently parts entry for CPF110R000FKEE6) with a Vishay PR01 1 W 10 ohm 5 %
resistor (task-7b-report.md names PR01000101009JR500; confirm with `bun run parts lookup`, prefer a packaging sold at
both Digi-Key and Mouser). It must fit the line as `make bom` reports it (0.60031 W need, 0207 footprint and lead
spacing; check the body against the footprint and the lead-span test, as task 7b did). Write a catalog entry with
evidence. Leave the CPF1 catalog entry in parts/ only if something else uses it; if nothing does, delete it (supersede
means delete) and its lead-span test record with it if that record exists only for it.

## 2. C10 and C15: KEMET C315C473J3G5TA

Add a catalog entry for KEMET C315C473J3G5TA with evidence (task-7-report-47nF.md has the research) and choose it for
audio-in's 47 nF line. Mouser only: say so in the entry's why. Do not change any other audio-in line.

## 3. U2: a general per-line substitution record, then LM2940CT-12

Active parts match on the model's exact part number (fit.ts, `type` against part.mpn), and the stack's model is frozen,
so buying LM2940CT-12 for a line keyed on LM2940CT-12/NOPB needs a general tool addition, not a special case:

- A bom.json field (name it, e.g. `substitutions`), keyed by line key, each entry giving the stand-in part number and a
  required `why` (the owner's reason; for the stack, cite G382 and quote his words). Validate it like the other
  bom.json fields: a substitution for a line that does not exist, an empty why, or a stand-in equal to the model's part
  refuses with a teaching message.
- When a line carries a substitution, fit compares the catalog part against the stand-in part number instead of the
  model's; every other spec check stays.
- BOM.md says plainly, on that line or in its own short section, that the part bought stands in for the model's part,
  with the why. A substitution must never be silent.
- Nothing in tools/ names a board, project, footprint library or this part. Tests in tests/bom cover: the substitute
  fits; without the record it misfits; each refusal above; BOM.md shows it.

Then add a catalog entry for TI LM2940CT-12 (Digi-Key; task-7-report-lm2940.md has the research, including the
possibly tin-lead finish and the unconfirmed NRND claim, which go in the entry honestly) and choose it for the power
board's U2 line with a substitution record. Remove the LM2940CT-12/NOPB catalog entry only if nothing else uses it.

## 4. Regenerate and check

`make bom` for io, audio-in, power and the set (boards/h7-seed-stack-set). The set should now be complete; report
whether it is, and each supplier's upload file and totals as BOM.md states them. Commit the regenerated BOM.md and
upload files. `bun test tests/bom` and `bun test tests/kicad/lead-span-parts.test.ts` pass; `bun run typecheck` clean;
`make check` on all six stack boards and the set, each result reported exactly. Run the unit tier (`bun run test` or
the repo's unit script) and report pass/skip/fail; the known baseline failures are print-pdf, h7-seed-bench-isolation
and the controls board root round-trip.

## Rules (also in constraints.md)

- Both freeze guards must exit 0 before every commit (commands in constraints.md). circuits/h7-seed-stack/*.ts and
  drawing/ are frozen; bom/ and boards/ are not.
- Commit with explicit paths, push after each commit; one commit for the tool change with its tests, one for parts and
  choices. No AI attribution in commit messages (no Co-Authored-By, no Claude-Session). Write messages with the Write
  tool and use `git commit -F`.
- No `#` inside Bash heredocs or multi-line quoted arguments; no sed writes; prefer a script file over long pipelines.
- Supplier credentials are read only by tools/suppliers/credentials.ts via `bun run parts`; never read, print, log or
  commit a key or anything under ~/.config. Never run `git remote -v` in .tools/krt.
- Never add or delete drafted/h7-seed-stack/h7-seed-stack-seed/fab/h7-seed-stack-seed-fab/ (the owner's folder).
- Do not edit docs/known-gaps.md. No memory files. Do not dispatch subagents. No any, no `as` (except as const), no
  ts-ignore, relative .ts imports, files under 500 lines, no fallbacks.

## Report

Write the full report with the Write tool to .superpowers/sdd/2026-12-25-bom-every-board/task-7c-report.md: the tool
change (shape, files, tests), each part (id, mpn, specs, Digi-Key and Mouser SKUs, stock, first price break), the set's
status and each supplier's total and what it lacks, every check result, commits. Reply in under 10 lines: status,
commits, test summary, concerns.
