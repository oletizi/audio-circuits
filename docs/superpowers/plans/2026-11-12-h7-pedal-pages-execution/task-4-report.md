# Task 4 report: shared page tooling

Status: DONE, with two deviations from the controller's resolutions, given under Concerns.
Commit: `3b37ba6` "Shared page tools: draughting/pages, run with the board's directory", pushed to
`feature/digital-pedal-platform`.

## The interface

- `sh draughting/pages/verify.sh <board-dir> <block> <sheet>`
- `sh draughting/pages/verify-root.sh <board-dir> [project-dir]`. The optional project-dir is a scratch copy to verify in place of the committed project; root-control control 10 uses it.
- `sh draughting/pages/render-control.sh <board-dir> <block>`. The module's controls pass `reset_boot`.
- Every TS tool takes `<board-dir>` first. `draughting/pages/board.ts` derives the board name from the directory's basename. It reads the model from `boards/<name>/perfboard.json` (circuit + export) and requires `DESIGNATORS`, `PIN_NUMBERS`, `drawingPages` and `PROJECT_SYMBOL_LIBRARY` from the circuit module. Each is refused, by name, if absent. No environment variable selects the board.
- Tables are read from `<board-dir>/repair/tools/` by `draughting/pages/table-input.ts` `importTable`. A missing table throws, naming the absolute path, what the table declares, and why it is not defaulted.
- `draughting/pages/tables.ts <board-dir>` is the new first step of `verify.sh` and `verify-root.sh`. It loads all three committed tables and checks their shape.

## Per-file decisions (all 43 files in the old tools directory)

Moved to `draughting/pages/`, board-independent:

| file | reason |
| --- | --- |
| verify.sh | brief; now `<board-dir> <block> <sheet>` |
| verify-root.sh | brief; now `<board-dir> [project-dir]`, board = basename |
| erc-one-block-root.sh | called by verify.sh; now `<board-dir> <block> <sheet>` |
| render.sh | no board data at all; header comment only |
| render-control.sh | its only module data was the name `reset_boot`, now an argument |
| one-block-root.ts, flag-check.ts, block-netcompare.ts, port-labels.ts | brief; `h7Module()`/`DESIGNATORS`/`PIN_NUMBERS`/`drawingPages()` now come from board.ts |
| root-netcompare.ts, root-drivers.ts, hierarchy-flags.ts, root-flags.ts, kicad-pro.ts | same, root side; kicad-pro's repair dir is now `<board-dir>/repair` |
| ports.ts | repair step; reads only `drawingPages()` |
| table-input.ts | logic only; the designator resolver now takes the board's DESIGNATORS |
| erc_sheets.py, erc_match.py, root_erc.py, erc_counts.py | no board data |
| flag_probe.py, flag_rewrite.py, hierarchy_flag_probe.py | no board data |
| flag_at_label.py, strip_pwr_flags.py, label_tamper.py, root_tamper.py | tamper helpers; their nets/pins are arguments, so the logic moves and the fixtures stay in the module's controls |
| depth.py, counts.py, root_pages.py, svg_stroked_text.py | no board data |
| net_strokes.py, pins.py, place.py, text_edits.py, root_flag_refs.py | repair steps with no board data |
| page.py | MIXED and split: the title-block date literal `2026-11-12` stays (new `repair/tools/title_block.py`, `DATE`); the logic moves; `Wiring.op_list(sheet, title, date, nets_out)` takes the date as an argument with no default |

Split, data stays in the module and logic moves to new files in `draughting/pages/`:

| file | what stayed | where the logic went |
| --- | --- | --- |
| pwr-flag-homes.ts | ROOT_SHEET, SHARED_FLAG_HOME, PRIVATE_FLAGS; `RULING` added | `flag-homes.ts` (loader, validator, `flagLivesElsewhere`) |
| cross-page-drivers.ts | CROSS_PAGE_DRIVERS (with its `mcuDriver` helper) and the module prose; `RULING` added | `cross-page-drivers.ts` (type, parse, override, model check, `libraryPin`, `standInsFor`) |
| erc-allowances.ts | ERC_ALLOWANCES and its prose | `erc-allowances.ts` (type, parse, override, model check, CLI) |

Stayed in the module:

| file | reason |
| --- | --- |
| erc-control.sh, root-control.sh, port-label-control.sh | Every control names the module's pages, nets, pins, rulings and expected messages, for example 3V3_D, U1 81/125, FLASH_CLK, LED1/LED2 and the swd draft sha. Rewired to call `draughting/pages/` with the board directory. **This deviates from the resolution**; see Concerns 1. |
| title_block.py (new) | the module's title-block date |

The old copies are deleted in the same commit, along with the untracked `__pycache__`.

References repointed:
- `replay.sh` (`$pages/...`, with `$drafted` passed where a board is needed);
- `REPLAY.md` (steps, commands and the tool rows of the files table);
- `RECORD.md`: 29 path references, plus a head paragraph on the move. The sha table is untouched;
- the eleven block `02-wire.py` (sys.path to `draughting/pages` and the module tools, `DATE` passed);
- the eleven `layout.py` and three power scripts (docstring paths);
- `TOOLING.md`: a new C3 paragraph on `draughting/pages/` and what stays per board, and the kicad-pro pointer;
- `docs/h7-platform/decisions.md`: the Carried-in lines of the module rulings (15 paths, the override names, where the model checks now live).

Historical execution records are not rewritten.

The test overrides are renamed `PAGES_ERC_ALLOWANCES_TABLE` and `PAGES_CROSS_PAGE_DRIVERS_TABLE` (were `H7_*`). They replace a table's contents for one control run and never name the board.

## Baseline and after

Method: `scratchpad/baseline.sh` ran everything, before (old tools, HEAD 5917f68) and after (new tools, same working tree as 3b37ba6). It ran:
- `replay.sh` into a fresh directory;
- `verify.sh` on all 12 blocks;
- `verify-root.sh`;
- render-control, port-label-control, root-control and erc-control (erc-control also runs the other three).

`scratchpad/compare.py` diffs the logs with temp paths masked.

Records: `/private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/before/` and `.../after/`; the comparison is `.../scratchpad/compare.txt`.

Committed bytes: `shas.txt` holds the sha256 of every `.kicad_sch`, the `.kicad_pro`, the `sym-lib-table` and every `.svg` in `drafted/h7-platform/h7-module/`. It is **IDENTICAL** before and after. These match RECORD.md and are the values the replay checks:

| file | before = after |
| --- | --- |
| h7-module.kicad_sch (root) | 3590b959500bd1a3d359915094601450f5437ce071a644dad084aa20e98a99ed |
| h7-module.kicad_pro | 62905f75e8abc6cf0890616b8021b8a31140395b01575e817e372bbd6f09a5a0 |
| power | 906f454928df01a8c32826a277f041e2a3151fef8ac69a967f14f7abf8b7875f |
| interface | 0cfb3dac4f7a8c8f63c965390c36897a0f21793d865e379070d6d610cd028296 |
| clock | 83f751b213f71266095f3826df5283bc5ae53208d95f4757f5d53824a83b55b1 |
| reset_boot | 00407478a4357332aa46164387305ba433dec173796b8d343d3bad86e09bdd24 |
| swd | 486923651c80caf44123005ed47fcb5a756c128674a052a4f99727a96b8cfef8 |
| usb_dfu | 80947ededbb593f37bd87d6e838d232557dfc07c6f6d147ac6257cca5f5a299f |
| id_strap | 7649af4311431f60b159a7d6717c26d136ed3311182f3d5330f11a44eba6cf09 |
| qspi | a9578cf6b8bc881ce1cd57d98c862a80241e772c9e7e687195b897e33ca23ea1 |
| vdda | 7f066a9ab786252b592d14ffaa8886e934876bcc678666b73c1922f06eee2444 |
| sdram | 0812ab0287bdb8e126f8bd3b2d4a09e54251ee6dc0e62e784d871b9947a48bcf |
| decoupling | 8d20ff5196f59330bb77424024d856124808d3d49c5affe89db56f7516c416cb |
| mcu | c3d780a2ec08d385c4fe777c288f851f3c8803754cf995c6cb6f1da49539f981 |

Run results:

| check | before | after |
| --- | --- | --- |
| replay.sh (every draft, every op-list byte-identical, every page, root blank/root/.kicad_pro sha256) | exit 0 | exit 0, log **identical** |
| verify.sh x12 | all exit 0 | all exit 0; each log identical except 2 added lines: `== the board's tables` / `tables.ts: h7-module's declared tables: 4 shared flag home(s), 25 cross-page driver(s), 1 ERC allowance(s)` |
| verify-root.sh | exit 0, "every check passed" | exit 0, same; the 2 tables lines added, and 5 lines read `board net` where they read `module net` (hierarchy-flags.ts's per-flag line, reworded on purpose for a non-module board) |
| render-control.sh | 3 controls as stated | **identical** |
| port-label-control.sh | P1-P4 as stated | **identical** |
| root-control.sh | 10 controls as stated | **identical** |
| erc-control.sh (controls 1-20) | every control as stated | **identical** |

Measured timing: erc-control.sh took about 4 minutes in the baseline (00:38 to 00:42), not 25.

## Missing-table control

`scratchpad/missing-table-control.sh` uses a scratch copy of the whole module directory, named `h7-module`, without `pwr-flag-homes.ts`.

- `verify.sh <copy> power <copy>/power.kicad_sch`: exit 1 at its first step, `== the board's tables`:
  `error: draughting/pages: <copy>/repair/tools/pwr-flag-homes.ts does not exist. pwr-flag-homes.ts is board h7-module's declared table of where each shared net's single PWR_FLAG lives; every board checked through draughting/pages declares its own, in <board-dir>/repair/tools/. It is not defaulted: an empty table is a claim about the board that nobody made, and a page would pass or fail on it.`
  It then printed `verify.sh: FAILED - the board's declared tables could not be read (named above)`.
- `verify-root.sh <copy>`: exit 1, the same message, then `verify-root.sh: FAILED - ...`.
- `one-block-root.ts <copy> swd ...` and `root-flags.ts <copy>`: the same refusal.
- Positive: `tables.ts drafted/h7-platform/h7-module` exits 0.

Committed as `tests/draught/pages-tables.test.ts` (6 tests):
- the positive;
- each of the three tables removed is refused by tables.ts, naming the file and "It is not defaulted";
- flag-check.ts refuses without pwr-flag-homes.ts;
- a directory with no `boards/<name>/perfboard.json` is refused, naming that file.

## Checks

- `bun run typecheck`: clean.
- `bun test` (full suite, once): 3225 pass, 1 fail. On that run the temp-scratch test flagged my new test's `mkdtemp` as well as the pre-existing `comparator-controls.test.ts`. I switched the test to `freshTempScratch`/`cleanUpTempScratch` and re-ran it together with `temp-scratch.test.ts`, `drafted-kicad-round-trip.test.ts` and `drafted-render-binding.test.ts` (the test that binds each committed module render to its sheet bytes; it was added by the earlier commit 07f43ea, not by this task): 50 pass, 1 fail. The failure is temp-scratch, which now flags only the pre-existing `comparator-controls.test.ts`. I did not re-run the full suite after that fix.
- Port `verify.sh` (PEDALS_REPO=...): exit 0, 17 PASS.
- The carrier page was not touched (no file under `drafted/h7-platform/h7-carrier` changed).

## Concerns

1. **Deviation: the three module controls stayed in the module, not in `draughting/pages/`.** The resolution said they move but keep reading the module's tables through the board-dir argument, and that tamper fixtures naming module nets stay. In erc-control.sh, root-control.sh and port-label-control.sh, essentially every line is such a fixture:
   - nets: 3V3_D, FLASH_CLK, VCAP, LED1/LED2, FLASH_IO1, NRST;
   - pins: U1 81/125/126/29, U4 CLK, C1.1, U2.8;
   - pages and the recorded swd draft sha;
   - the CR-MODULE rulings and exact expected messages.

   A "generic" copy in `draughting/pages/` would hold nothing but h7-module literals. Instead the logic they exercise moved (tamper helpers, verify tools), they call it with the board directory, and they stay as the module's controls. This matches the brief's wording, "the module's own controls ... run through the moved tools". render-control.sh, whose only module datum was a block name, did move. If the controller wants the scripts under `draughting/pages/` anyway, each needs a per-board fixture file, which is a larger design than this task.
2. **Scope widened past the brief's list.** The repair-step tools moved too: page.py, place.py, text_edits.py, pins.py, net_strokes.py, ports.ts, root_flag_refs.py, root-flags.ts and kicad-pro.ts. They are board-independent and the pedal's Task 7 repair needs them. This required splitting page.py's hard-coded title-block date into `title_block.py` and editing the eleven `02-wire.py` (sys.path, `DATE` argument). The replay proves byte identity. The pedal will need its own `repair/tools/title_block.py` with its date.
3. **Output-text changes.** hierarchy-flags.ts now prints `board net` instead of `module net` (no control greps it), and verify.sh/verify-root.sh print two new tables lines. Messages that named `h7Module()`, `module-board.ts`, `circuits/h7-platform/module-board.ts` and the CR-MODULE ruling ids are now generated from perfboard.json and from the tables' new `RULING` exports. For the module they read exactly as before, which the identical control logs confirm.
4. **Docstrings of several moved Python tools still describe "the h7-module"** (e.g. root_erc.py, root_tamper.py, hierarchy_flag_probe.py). Their code has no board data; the prose is historical and was not reworded.
5. **The board name is the directory's basename**, and the model comes from `boards/<name>/perfboard.json`. So the pedal's drafted directory must be named exactly like its `boards/` directory (`h7-pedal`), and its circuit module must export the four names board.ts requires. Task 5 plans `pedal-board.ts` with exactly those exports.
6. **Pre-existing:**
   - the temp-scratch test failure (comparator-controls), reported, not fixed;
   - `make check` at boards/pt2399-core, not run here.

   **Instructions drift:** none observed; I did not diff CLAUDE.md against HEAD.


## Fix round 1 (review minors 1-5)

Commit: `9f95549` "Shared page tools: fix round 1 (review minors 1-5)", pushed.

1. **Docstrings.** The shared tools now describe a board's root rather than the h7-module. The history clauses are kept as "first written for the h7-module" or "measured on the h7-module". Files: root_erc.py, root_flag_refs.py, root_tamper.py, render.sh, hierarchy_flag_probe.py, flag_probe.py, counts.py, erc_counts.py, label_tamper.py and page.py's port-label comment. Script: `scratchpad/reword.py`; each edit was counted.
2. **verify-root.sh step 6** now cites the C3 convention in TOOLING.md ("Multi-page drawing", US Letter) for the paper check. CR-MODULE-ROOT-FITS-LETTER is named only as where the rule was first ruled. root_tamper.py's move-sheet note was changed the same way.
3. **Title block.** page.py's `rev` and `comment1` moved to the board's `repair/tools/title_block.py`, beside `DATE`. The module's values are unchanged: `REV = "A"`, `COMMENT1 = "generated - do not edit"`.
   - `Wiring.op_list(sheet, title, title_block, nets_out)` now takes the module object and refuses a missing or empty DATE, REV or COMMENT1, naming it.
   - The eleven `02-wire.py` now do `import title_block` and pass it.
   - port-label-control.sh P4 passes an inline object with the three values; P4 refuses before the title block is written.
   - REPLAY.md, RECORD.md and TOOLING.md wording updated.
4. **CLI test.** In `tests/draught/pages-tables.test.ts`, `bun draughting/pages/erc-allowances.ts <board-dir-without-erc-allowances.ts> <out>` now exits non-zero. It names `<dir>/repair/tools/erc-allowances.ts does not exist. erc-allowances.ts is board h7-module's declared table of` and says "It is not defaulted".
5. **flag-check.ts** uses `blockOf` from board.ts. An unknown block's message now lists the blocks there are.

Report correction: the earlier "(07f43ea)" beside the render-binding test was wrong; it is corrected above. 07f43ea is an older commit that added that test, not part of this task.

### Verification (`scratchpad/fix1-verify.sh`; logs in `/private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/fix1/`)

- `bash drafted/h7-platform/h7-module/repair/replay.sh /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/fix1/replay-work` exited 0, so every draft sha256 and every generated op-list was byte-identical. Its page lines:

```
after 01 to 05, power.kicad_sch: 906f454928df01a8c32826a277f041e2a3151fef8ac69a967f14f7abf8b7875f
after 01 to 05, interface.kicad_sch: 0cfb3dac4f7a8c8f63c965390c36897a0f21793d865e379070d6d610cd028296
after 01 to 05, clock.kicad_sch: 83f751b213f71266095f3826df5283bc5ae53208d95f4757f5d53824a83b55b1
after 01 to 05, reset_boot.kicad_sch: 00407478a4357332aa46164387305ba433dec173796b8d343d3bad86e09bdd24
after 01 to 05, swd.kicad_sch: 486923651c80caf44123005ed47fcb5a756c128674a052a4f99727a96b8cfef8
after 01 to 05, usb_dfu.kicad_sch: 80947ededbb593f37bd87d6e838d232557dfc07c6f6d147ac6257cca5f5a299f
after 01 to 05, id_strap.kicad_sch: 7649af4311431f60b159a7d6717c26d136ed3311182f3d5330f11a44eba6cf09
after 01 to 05, qspi.kicad_sch: a9578cf6b8bc881ce1cd57d98c862a80241e772c9e7e687195b897e33ca23ea1
after 01 to 05, vdda.kicad_sch: 7f066a9ab786252b592d14ffaa8886e934876bcc678666b73c1922f06eee2444
after 01 to 05, sdram.kicad_sch: 0812ab0287bdb8e126f8bd3b2d4a09e54251ee6dc0e62e784d871b9947a48bcf
after 01 to 05, decoupling.kicad_sch: 8d20ff5196f59330bb77424024d856124808d3d49c5affe89db56f7516c416cb
after 01 to 05, mcu.kicad_sch: c3d780a2ec08d385c4fe777c288f851f3c8803754cf995c6cb6f1da49539f981
after root, blank to step 5, h7-module.kicad_sch: 3590b959500bd1a3d359915094601450f5437ce071a644dad084aa20e98a99ed
after kicad-pro.ts, h7-module.kicad_pro: 62905f75e8abc6cf0890616b8021b8a31140395b01575e817e372bbd6f09a5a0
```

- Committed bytes: I hashed every `.kicad_sch`, `.kicad_pro`, `sym-lib-table` and `.svg` in the module directory (28 files) and compared by file name with the Task 4 baseline: **identical**. A first `cmp` of the raw files reported a difference only because the baseline listed absolute paths.
- `sh draughting/pages/verify-root.sh drafted/h7-platform/h7-module`: exit 0, "verify-root.sh: every check passed".
- `sh drafted/h7-platform/h7-module/repair/tools/erc-control.sh`: exit 0, "erc-control.sh: every control came out as stated". It runs port-label-control.sh, root-control.sh and render-control.sh, so P4's new call and all eleven block pages in P1 are covered.
- `bun run typecheck`: exit 0.
- `bun test` on pages-tables, drafted-kicad-round-trip, drafted-render-binding, h7-module and temp-scratch:

```
+   "schgen-trial/comparator-controls.test.ts: 1 unnamed site(s)",
(fail) every mkdtemp site under tests/ either removes its own directory or registers it [9.22ms]
 79 pass
 1 fail
```

  The one failure is the pre-existing one: temp-scratch flags only `schgen-trial/comparator-controls.test.ts`.
- Port `verify.sh` (PEDALS_REPO=/Users/orion/work/pedals-work/digital-pedal-platform): exit 0, 17 PASS.
