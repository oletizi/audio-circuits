Final review fix wave: report

Status: done. Two commits on feature/digital-pedal-platform, both pushed: 59f01b24 (the fixes) and the
execution-record commit that carries this file.

What was done, by brief item

1. I1 - set checks in the root `make check`.
   - make/aggregate.mk `check` now asks the CLI for every set's directory (`bom --set-paths`) and runs each
     set's own `make -C <set> check` after the board sweep. The set sweep runs even when a board failed. A
     failed set sets the exit status and prints:
     "FAIL: a board set's check (make/bom-set.mk) failed; its BOM.md or upload files are stale. Run make bom
     in that set's directory."
   - Sets are found by the file name bom-set.json, never by a set's name. tools/perfboard/declaration.ts gained
     `discoverNamedFiles(root, fileName)`; `discoverDeclarations` is now that walk with "perfboard.json", so
     board and set discovery skip the same directories and refuse the same symlinks.
   - `bom --set-paths` (tools/cli/perfboard-bom-verb.ts) prints one directory per set and acts on none. It
     takes no other flag. Finding no set prints nothing and exits 0, because a subtree with no set is
     ordinary. `boards` still refuses on finding no board.
   - The flag is listed in the CLI's help. tools/cli/perfboard.ts is now 498 lines.
   - Tests: two in tests/cli/perfboard-bom-verb.test.ts. One finds a nested set, ignores a
     `not-a-set.bom-set.json`, and exits 0 with no set. The other refuses an extra flag.
   - Proof that the root target refuses: I appended the line "scratch stale line" to
     boards/h7-seed-stack-set/BOM.md and ran the repository root's `make check` (54 s). The tail of its output,
     verbatim:
       FAIL /Users/orion/work/audio-circuits-work/digital-pedal-platform/boards/h7-seed-stack-set/bom-set.json
         /Users/orion/work/audio-circuits-work/digital-pedal-platform/boards/h7-seed-stack-set/BOM.md is out of date with the circuit, bom.json or the catalog - run make bom and commit it.

       make[1]: *** [check] Error 1
       FAIL: a board set's check (make/bom-set.mk) failed; its BOM.md or upload files are stale. Run make bom in that set's directory.
       make: *** [check] Error 1
     Then I restored BOM.md with `git checkout`. The root run did NOT stop at the G356 controls failure. The
     board sweep never fails fast: xargs keeps going after a failure. My recipe records the board failure and
     still runs the sets, so the root target itself proved the change.
   - The same root run after the fixes, with nothing stale (exit 2): the set step prints
     "/Users/orion/work/audio-circuits-work/digital-pedal-platform/boards/h7-seed-stack-set/bom-set.json: BOM.md
     and upload files are current." The root still fails on failures that were there before this plan, all in
     layout or netlist checks with no BOM cause:
     - the controls board's netlist-agrees (G356);
     - pt2399-core ("Schematic delta: Net-(U1-Pad5) removed");
     - transistor-preamp-lab and transistor-preamp-loop (layout state incomplete).
2. M1: tools/bom/footprints.ts:8 now reads `<project_lib>:C_Disc_..._LaidDown`.
3. I2: tools/bom/rail-bound.ts, beside the pot power figure. The comment says three things:
   - The figure is compared with the board's resistor claim (or the bound's `rated`), not the pot's own
     rating.
   - Nothing reads the map entry: potentiometerInput sets no minWatts, and fit.ts has no watts check for a
     trimmer.
   - What would close it: put requiredResistorWatts(watts) on the pot line as minWatts, and give the catalog
     entries `specs.watts`.
4. Relay coil voltage: a bullet in tools/bom/line-input.ts RATING RULES (a relay is modelled as an ic on a
   Relay_* footprint). It says the spec's coil-voltage check is NOT BUILT and was parked in the plan, that a
   fitting relay line is not a checked coil, and what would close it.
5. Display: tools/bom/needs-text.ts `wattsText` now rounds UP at three significant figures, so the shown
   minimum is never below the real one.
   - R127 now reads "min 0.601 W" (io BOM.md). R35/R43 now read "min 0.501 W" (audio-out BOM.md).
   - The existing test's 0.51234 W case now expects 0.513 (it expected 0.512). I added a test: 0.60031 gives
     0.601, 0.6 gives 0.6, 0.9994 gives 1, 0.25 gives 0.25, 1.2341 gives 1.24.
6. Customer reference: tools/bom/upload.ts has `CUSTOMER_REFERENCE_LIMIT = 48` and `customerReference()`.
   - Why 48: it is the one figure on record, Digi-Key's label printing about 48 characters. Neither site
     documents its field limit. A longer reference is cut by the supplier where nobody sees it, or rejected.
   - How: a reference within 48 is written verbatim. A longer one is cut at a word and ends
     " ... see BOM.md", so the result is never over 48. The module comment's old sentence "nothing here
     truncates it" is replaced with this reasoning.
   - Why a cut reference is still safe: the row's identity is its supplier part number, so a cut reference
     cannot make the file order the wrong part.
   - BOM.md's upload section now adds: "A customer reference longer than 48 characters is cut and ends
     "... see BOM.md": the full designator list for every line is in this file."
   - Tests: three in tests/bom/upload.test.ts (verbatim within the limit; cut at a word and marked; the CSV
     carries the capped reference and BOM.md states the rule).
   - Regenerated with `make bom` on all eight boards with a bom.json, then the set. Every reference in every
     upload file is now at most 48 characters; the set's longest had been 938. No two references in one file
     are equal.
   - Example set rows: "h7-seed-stack-power: DIP-8 socket ... see BOM.md" and
     "h7-seed-stack-io: R115, R116 ... see BOM.md".
7. Spec: docs/superpowers/specs/2026-12-25-bom-every-board-design.md has a new section, "Left open after
   execution", with three items, each saying what was found, the evidence and what would settle it:
   - (a) live stock is not checked before the upload files are written;
   - (b) G381's 0.6 W is met but not enforced. It adds that the line now displays "min 0.501 W" since the
     display rounds up;
   - (c) the six DRC-parity integration tests that fail at HEAD and at 10d1fad8.
   The values are the brief's, verbatim.
8. Copied the ledger (progress.md, committed as ledger.md), final-review.md, final-fix-brief.md and this report
   into docs/superpowers/plans/2026-12-25-bom-every-board-execution/. Its README lists them.

Checks (run after the fixes, before commit)

- `make check` exit 0 on each of: h7-seed-stack-power, -io, -audio-in, -audio-out, -bypass, -seed, and the set
  (boards/h7-seed-stack-set).
- `bun tools/cli/perfboard.ts bom --check` exit 0 on pt2399-core and transistor-preamp-staged.
- `bun run typecheck`: exit 0.
- `bun test tests/bom`: 346 pass, 0 fail. With tests/cli/perfboard-bom-verb.test.ts: 358 pass, 0 fail.
- Unit tier (`bun run test`): 4684 pass, 6 skip, 2 fail. The failures are bench-isolation (timeout) and the
  controls round-trip (G356). print-pdf, the third known failure, passed on this run. The six new tests
  account for the difference from the 4677 baseline, plus print-pdf passing.
- Freeze guards: both exited 0 before the commit.
- Every tests/fixtures/*.net rewrite that the make runs produced was reverted; none was committed. The owner's
  untracked fab directory was not touched.

Concerns

- I broke the no-`#`-in-heredoc rule once: the spec section was appended with a Bash heredoc whose heading
  line starts with "##". It ran without a prompt, and the content is correct.
- 48 is a reading of one forum figure, not a documented limit. It cuts most of the set's multi-board
  references to their first board, so the bag labels carry less than before. Only a real upload can say
  whether a longer limit is safe.
- task-8-report.md is in .superpowers/ but not in the committed execution directory. It was not copied,
  because the brief listed only the ledger, the review and this report.
