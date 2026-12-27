# Final review fix wave

Read .superpowers/sdd/2026-12-25-bom-every-board/final-review.md (the findings) and constraints.md (the rules). Fix
these, and only these, in one or two commits:

1. **I1.** Make the repository's root `make check` (make/aggregate.mk) also run every board set's check: any directory
   under boards/ holding a bom-set.json, which already has a `check` target (make/bom-set.mk). It must be general (find
   sets by bom-set.json, never by name), and a set's failure must fail the root check loudly. Verify by making a set's
   BOM.md stale in a scratch way (then restore it) and seeing the root target refuse; report the exact output. Note the
   root check already stops at the known G356 controls-board failure: if that makes the root target unusable to prove
   the change, show the set step running in isolation via the aggregate's own mechanism and say so.
2. **M1.** Replace the `h7_seed_stack` library name in the comment at tools/bom/footprints.ts:8 with a generic example.
3. **I2.** Add a comment beside the pot power computation in tools/bom/rail-bound.ts (about lines 284-313) saying the
   figure is compared with the board's resistor claim, not the trimmer's own rating, and what would close it.
4. **Relay coil voltage.** Add a comment where the relay kind's needs are derived (tools/bom/line-input.ts or wherever
   it lives) saying the spec's coil-voltage check is not built (parked), so a reader does not take it as covered.
5. **Display.** BOM.md shows a minimum rating rounded so that 0.60031 W reads "min 0.6 W", hiding why a 0.6 W part
   misfits. Show enough digits that the shown minimum is never below the real one (e.g. round up, or 3 significant
   figures when rounding would understate). Regenerate affected BOM.md files.
6. **Customer reference length.** One set Mouser upload row has a ~978-character customer reference. Mouser and
   Digi-Key truncate or may reject long references (BOM.md already warns Digi-Key prints about 48). Cap the reference
   in the upload writer, in a general way, to a stated limit with a stated reason, keeping it unambiguous (for example
   the catalog id or a short board-and-designator summary plus "see BOM.md"), and say in BOM.md's upload section that
   the full designator list is in BOM.md. Test it. Regenerate the upload files.
7. **Spec open item.** In docs/superpowers/specs/2026-12-25-bom-every-board-design.md, under the section that records
   what is left open (add one if absent, titled "Left open after execution"), record two items, each saying what was
   found, the evidence, and what would settle it:
   (a) the tool does not check live stock against buy quantity before writing upload files: on 2026-12-27 the
   controller found Mouser stock 0 for S472M47Z5UP63K7R (io C87) and MFR-25FBF52-1M5 (audio-in R13, R22) while
   mouser-upload.csv lists them; Digi-Key had 5868 and 1874; settled by a stock check at generation time that refuses
   or flags a line;
   (b) G381's "at least 0.6 W" for R35/R43 is met by the chosen part but not enforced: the bound needs 0.5 W, so a
   0.5 W part would pass; settled by a PartBound.rated claim of 0.6 W on those lines, or a ruling that the bound is the
   requirement.
   (c) six integration tests, "DRC parity with the schematic" in integration/circuits/h7-seed-stack-boards-populated.test.ts,
   fail at HEAD and also at the pre-plan commit 10d1fad8 (controller ran it in a temporary worktree); not caused by
   this plan; on the seed board they are "No corresponding pin found in schematic" on J2/TP14 pin 18 and J39 pins
   51-54; settled by diagnosis.
8. After the fixes, copy the updated ledger, final-review.md and your report into
   docs/superpowers/plans/2026-12-25-bom-every-board-execution/ (the committed execution record) and commit.

Checks: `bun test tests/bom` passes, `bun run typecheck` clean, `make check` exit 0 on the six stack boards and the
set (report each), unit tier at baseline (4677 pass, 6 skip, 3 known failures: print-pdf, bench-isolation, controls
round-trip).

Rules: everything in constraints.md (freeze guards before every commit, explicit-path commits, push, no AI
attribution, Write tool plus `git commit -F`, no `#` in heredocs or multi-line quoted args, no sed writes, never read
~/.config or print a key, never `git remote -v` in .tools/krt, never touch the owner's untracked
drafted/h7-seed-stack/h7-seed-stack-seed/fab/h7-seed-stack-seed-fab/, do not edit docs/known-gaps.md, no memory files,
no subagents, no any/as/ts-ignore, files under 500 lines, no fallbacks). Never commit tests/fixtures/*.net rewrites
that make check produces (date and tool line only): revert them.

Report to .superpowers/sdd/2026-12-25-bom-every-board/final-fix-report.md with the Write tool; reply in under 10 lines.
