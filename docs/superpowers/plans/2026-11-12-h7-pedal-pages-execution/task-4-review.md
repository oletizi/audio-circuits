Task 4 review: shared page tooling (5917f68..3b37ba6)

Method: the diff file is 5,489 lines, so I reviewed it in passes. I used `git diff -M` per file group (new shared TS, the split tables, the moved TS, the shell scripts, the controls, replay.sh, TOOLING.md, decisions.md, RECORD.md sha lines), plus one focused check per named risk, listed under "Checks run". I made no change to the working tree. I ran no tests.

### Spec Compliance

- ✅ Spec compliant, with two departures from the brief's wording, both judged on the merits below.
  - Interface as the brief states it: `draughting/pages/verify.sh <board-dir> <block> <sheet>` (verify.sh:22, 35-38) and `draughting/pages/verify-root.sh <board-dir> [project-dir]` (verify-root.sh:32, 46-50). Each reads its tables from `<board-dir>/repair/tools/` through `table-input.ts:43-54` `importTable`, which refuses a missing table and names the absolute path (table-input.ts:45-50).
  - Tables stay with the board, as data only:
    - `pwr-flag-homes.ts` keeps ROOT_SHEET, SHARED_FLAG_HOME and PRIVATE_FLAGS, and `RULING` is added. `flagLivesElsewhere` moved to `flag-homes.ts:53-57`.
    - `cross-page-drivers.ts` and `erc-allowances.ts` hold only their tables and a type-only import from draughting/pages.
  - Modified files: replay.sh, REPLAY.md, RECORD.md and TOOLING.md are all repointed. In RECORD.md, no sha256 line is in the diff.
  - The module's controls run through the moved tools (erc-control.sh, root-control.sh and port-label-control.sh now call `$pages/...` with the board directory).
  - Control: a board directory without `pwr-flag-homes.ts` is refused, naming the file (tests/draught/pages-tables.test.ts:41-56).
  - Departure 1 (controller fact): erc-control.sh, root-control.sh and port-label-control.sh stayed in the module, against the brief's "Move ... the control scripts". On the merits this is right:
    - Nearly every line of these scripts is a module fixture: 3V3_D, U1 pins 81/125/126, FLASH_IO1, LED1/LED2, the NRST stub, and expected messages naming CR-MODULE rulings.
    - A copy in `draughting/pages/` would be module data that looks shared.
    - The brief's own Test line says "the module's own controls ... run through the moved tools", and they do.
    - render-control.sh, whose only module datum was `reset_boot`, moved and now takes that block as an argument (render-control.sh:17, 27-31).
  - Departure 2 (Extra, accepted): the repair-step tools also moved (page.py, place.py, pins.py, net_strokes.py, text_edits.py, ports.ts, root-flags.ts, root_flag_refs.py, kicad-pro.ts).
    - Each is board-independent, and the pedal's repair needs them, so leaving them would force a second copy (supersede means delete).
    - The one board datum, the title-block date, became `repair/tools/title_block.py` `DATE`. `Wiring.op_list` takes `date` with no default and refuses an empty one (page.py:140-145).
    - The replay proves the module's bytes are unchanged.
- ⚠️ Cannot verify from the diff alone:
  - The "after" run was taken on the uncommitted working tree. `scratchpad/after/head.txt` reads 5917f68, the same as `before/head.txt`. The logs therefore bind to "the tree before commit", not to 3b37ba6's bytes.
  - The test file changed after that run (mkdtemp to freshTempScratch). No tool did, by the report's account.
  - Re-running `bash drafted/h7-platform/h7-module/repair/replay.sh <fresh-dir>` at 3b37ba6 would close this. The controller's full-suite run after the commit covers the test half.

### Strengths

- **One way to read a table.**
  - Every table is read through one function, `importTable` (table-input.ts:43). The three loaders call it: flag-homes.ts:28, cross-page-drivers.ts:85 and erc-allowances.ts:88.
  - `crossPageDriverTable` and `ercAllowanceTable` load the committed table before any override is applied, so a missing table refuses even while a control sets an override.
  - A grep finds no other `import(` of a table under draughting/pages.
- **Refusals name what is missing and why it is not defaulted:**
  - the missing perfboard.json (board.ts:93-98);
  - a missing module export (board.ts:103-110);
  - each malformed table key (flag-homes.ts:31-49).
  This matches the repository's refusal rule.
- **No environment variable selects the board.** The board is always argv[0] (board.ts:152-157). The `PAGES_*` variables replace only a table's contents, and are announced on stderr (table-input.ts:84-93).
- **The before/after evidence is a real comparison that could have failed.**
  - `compare.py` diffs every log line by line, masking only temp paths, run directories and timings. It byte-compares `shas.txt`.
  - Most logs came out identical; the rest differ only by the two `tables.ts` lines, plus five `module net` → `board net` lines in verify-root.log.
  - progress.log shows all 18 runs exit 0.
  - The erc, root, render and port-label control logs each end "every control came out as stated".
- **Supersede means delete is honoured.**
  - At HEAD the module's `repair/tools/` holds only the three tables, three controls and `title_block.py`.
  - No live reference to an old tool path remains outside the historical execution records. The one hit is the "Moved from" note at table-input.ts:21.

### Issues

#### Critical (Must Fix)

None.

#### Important (Should Fix)

None.

#### Minor (Nice to Have)

1. **Docstrings in shared tools still describe the h7-module as their subject.** Examples:
   - root_erc.py:1 "The verdict on the h7-module ROOT's ERC";
   - root_flag_refs.py:1 "Give the h7-module ROOT's PWR_FLAGs references";
   - root_tamper.py:1;
   - render.sh:9 "the h7-module root: 13".

   The code holds no board data (risk 1 check below), but a reader of a shared tool is told it is the module's. The report admits this (Concern 4). Reword them as "a board's root", keeping the history clause.
2. **A module ruling is applied by the shared root check.** verify-root.sh:17-18 and step 6 judge every board's root against US Letter (`root_sheets_fit.py`) and cite the module's ruling CR-MODULE-ROOT-FITS-LETTER. TOOLING.md around line 1105 treats US Letter as the C3 convention, so this is probably intended. Even so, the comment should cite that convention rather than a module ruling, or the pedal will inherit a ruling it was never given.
3. **page.py:205-206 hard-codes the title block's `rev: "A"` and `comment1`.** These were already in the module's copy and the date was split out, but the revision is as much the board's datum as the date. If the pedal ever needs another revision, move it to `title_block.py` beside `DATE`.
4. **The test covers each table loader, but only one consuming tool.**
   - tests/draught/pages-tables.test.ts:41-48 proves that each of the three loaders refuses (tables.ts calls all three), and :50-55 proves one consumer, flag-check.ts.
   - No test runs root-drivers.ts or kicad-pro.ts against a missing table. Every consumer goes through the same three loaders, so the risk is low.
   - One more case running `erc-allowances.ts <dir-without-erc-allowances>` would pin the CLI path the shell scripts actually use.
5. **flag-check.ts:39-42 repeats the block lookup** that board.ts:143-149 `blockOf` provides, with a less informative message (no list of the blocks there are). Use `blockOf`.
6. **The report has two small inaccuracies.**
   - It cites `(07f43ea)` for the test re-run. 07f43ea is an unrelated older commit ("tests: bind each committed h7-module render ..."), not part of this task.
   - It says "verify.sh x12", which is correct (11 blocks + mcu), while the commit message says "all twelve blocks". Consistent; noted only because the block list in port-label-control.sh P1 has eleven entries and omits mcu, as it did before.

### Checks run (one per named risk)

- **(1) Module-specific values hard-coded in moved files.**
  - I ran `git grep -i` over `draughting/pages` at 3b37ba6 for: h7, VDDA, VCAP, QSPI, SDRAM, 3V3, FLASH, reset_boot, usb_dfu, id_strap, 2026-, the quoted block names swd/mcu/power/root, U1 and U2. I then excluded comment lines.
  - In code there is one hit, board.ts:108, an example inside an error message.
  - Every .sh and .py hit is in a comment or docstring (Minor 1).
  - There is no literal block list. Blocks come from `board.network.blocks` and `drawingPages()`. The date was split to `title_block.py`.
  - The module's own block list remains only in the module's controls and replay.sh, which is correct.
- **(2) Missing-table refusal.**
  - `importTable` is the only path that reads a table (grep for `await import`/`importTable(`).
  - The test removes each of the three tables in turn and asserts the refusal names the file and says "It is not defaulted" (pages-tables.test.ts:41-48). It also covers flag-check (:50-55) and a missing perfboard.json (:57-63).
  - The report's scratch control adds verify.sh, verify-root.sh, one-block-root.ts and root-flags.ts.
  - Adequate. Minor 4 is the residual gap.
- **(3) Supersede.**
  - `git ls-tree` of the module's `repair/tools/` at 3b37ba6 shows no moved file left.
  - I grepped for every old `tools/<moved-file>` path across the repository, excluding `*-execution/` and `.superpowers`. The one hit is the "Moved from" note.
  - No Makefile, test or boards/ file references `h7-module/repair/tools` except the new test, which reads the tables.
  - The untracked `__pycache__` on disk is not in git.
- **(4) PAGES_* variables.**
  - At 5917f68, `H7_CROSS_PAGE_DRIVERS_TABLE` (cross-page-drivers.ts:117) and `H7_ERC_ALLOWANCES_TABLE` (erc-allowances.ts:80) existed, read through `table-input.ts:42`, and were used only by erc-control.sh.
  - At 3b37ba6 the same two variables are renamed, have the same scope, and are used only by erc-control.sh. No new variable was added and none selects a board.
  - This is a rename, and acceptable.
  - The limitation the code carries (an override left set outside a control is not refused; table-input.ts:15-19) predates this task.
- **(5) Before/after evidence.** I read `scratchpad/compare.py`, `compare.txt`, `before/` and `after/progress.log`, and the tails of the control logs. These are line diffs of the logs with only temp paths, run directories and timings masked, plus a byte comparison of shas.txt, so the check could have failed. Its binding to the commit is the ⚠ above.
- **(6) Size and typing.**
  - The largest code file touched is erc-control.sh at 260 lines. The largest new TS is cross-page-drivers.ts at 183.
  - A grep for `: any`, `<any>`, `as <Type>`, `as unknown`, `as const` and `@ts-ignore`/`@ts-expect` over draughting/pages/*.ts, the module's tables and the test finds no match.
  - tsconfig includes `**/*.ts`, so typecheck covers draughting/pages.

### Assessment

**Task quality:** Approved

**Reasoning:** The tools are now taken out of the module along a clean line. Each board's data stays in its own directory, behind a single loader that refuses when a table is missing. The board is named by its directory, never by an environment variable. The replay and the control logs were diffed line by line against the baseline and come out identical apart from the intended additions. What remains is stale wording in the shared tools' docstrings and some narrow gaps in test coverage.
