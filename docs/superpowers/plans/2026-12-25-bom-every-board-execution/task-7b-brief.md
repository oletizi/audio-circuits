# Task 7b brief: fit 0.6 W resistors on R35, R43 (audio-out) and R127 (io), per the owner's ruling G381

Plan: docs/superpowers/plans/2026-12-25-bom-every-board.md (parts lists for every board). Read docs/known-gaps.md
G381 first: it is the owner's ruling, verbatim, and it is what this task implements. Constraints for every task are in
.superpowers/sdd/2026-12-25-bom-every-board/constraints.md: read it and follow it.

## What to do

1. **Bound.** In circuits/h7-seed-stack/bom/audio-out.ts, replace the 30 mA judgement (TLC2272_SHORT_A) with the
   datasheet's absolute-maximum output current, 50 mA (TI SLOS190H p. 5 section 6.1, IO +/-50 mA), and rewrite the
   module comment and the basis text so they no longer say the bound is held pending the owner: say it follows G381.
   Leave circuits/h7-seed-stack/bom/io.ts's io_r_rc bound value as it is; change only the text that says it waits on
   the owner, pointing at G381. (bom/ is outside both freeze guards; nothing else under circuits/h7-seed-stack may
   change.)
2. **Parts.** Follow .claude/agents/part-researcher.md and docs/parts/sourcing-notes.md. Find a 100 ohm and a 10 ohm
   through-hole resistor rated at least 0.6 W (after the bounds above the tool needs 0.5 W for 100 ohm and 0.600 W for
   10 ohm; a 0.6 W rating meets 0.600 W exactly - check tools/bom/fit.ts compares with >=, and if it does not, choose
   a higher rating) that fits each line's footprint and lead spacing as `make bom` reports the requirement. Vishay
   MBB0207 is a candidate, not a requirement. Prefer a part sold at BOTH Digi-Key and Mouser with stock; confirm with
   `bun run parts lookup <mpn>`. Write parts/<id>.json with evidence for every spec fit.ts checks. Stock: true
   (commodity resistors; the owner buys 100 of small cheap parts). Never overwrite an existing parts file.
3. **Choices.** Record the choices in boards/h7-seed-stack-audio-out/bom.json and boards/h7-seed-stack-io/bom.json.
4. **io.** With R127 no longer refusing, run `make -C boards/h7-seed-stack-io bom`. io's other lines were written in
   Task 7 but never checked because the board refused; fix any misfit or unchosen line it now reports, by the same
   rules (research a part only where needed). Report every line you changed.
5. **Regenerate.** Run `make bom` for io and audio-out, and `make -C boards/h7-seed-stack-set bom`. Commit the
   regenerated BOM.md and any upload files. audio-in is expected to stay incomplete (its 47 nF line waits on another
   owner question) and so the set stays incomplete: do not touch audio-in's 47 nF line.
6. **Check.** `bun test tests/bom` and `bun test tests/kicad/lead-span-parts.test.ts` pass; `bun run typecheck` is
   clean; `make -C boards/h7-seed-stack-io check` and `make -C boards/h7-seed-stack-audio-out check` results reported
   exactly (pass or the refusal text).

## Rules (also in constraints.md)

- Both freeze guards must exit 0 before every commit (the commands are in constraints.md).
- Commit with explicit paths, push after each commit. No AI attribution in commit messages (no Co-Authored-By, no
  Claude-Session). Write commit messages with the Write tool and use `git commit -F`.
- No `#` inside Bash heredocs or multi-line quoted arguments; no sed writes; prefer a script file over long pipelines.
- Supplier credentials are read only by tools/suppliers/credentials.ts via `bun run parts`; never read, print, log or
  commit a key or anything under ~/.config.
- Never run `git remote -v` in .tools/krt.
- Never add or delete drafted/h7-seed-stack/h7-seed-stack-seed/fab/h7-seed-stack-seed-fab/ (the owner's untracked folder).
- Do not edit docs/known-gaps.md. No memory files. Do not dispatch subagents. No any, no `as` (except as const), no
  ts-ignore, relative .ts imports, files under 500 lines, no fallbacks.

## Report

Write the full report with the Write tool to .superpowers/sdd/2026-12-25-bom-every-board/task-7b-report.md: the bound
changes, each part chosen (id, mpn, rating, body size, lead spacing, Digi-Key and Mouser SKU, stock, first price
break), every io line changed and why, the check results, commits. Reply in under 10 lines: status (DONE,
DONE_WITH_CONCERNS, BLOCKED), commits, test summary, concerns.
