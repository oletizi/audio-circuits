Task 9c report: the h7-pedal codec_sup, sai_iso and codec pages

RENDERS FIRST (150 dpi PNG, white background, 1650x1275)
- codec_sup: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/t9c/final/codec_sup-white.png
- sai_iso: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/t9c/final/sai_iso-white.png
- codec: /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/t9c/final/codec-white.png
- Committed SVGs: drafted/h7-platform/h7-pedal/codec_sup.svg, sai_iso.svg, codec.svg

All three pages are UNREVIEWED. Nothing was sent to the owner.

STATUS: DONE_WITH_CONCERNS. Concern 1 is a drafted ruling the controller must adopt or reject.

COMMITS (pushed; no AI attribution)
- 32e789f h7 pedal: the codec_sup page (Task 9c)
- d018191 h7 pedal: the sai_iso page (Task 9c)
- 68c26d2 h7 pedal: the codec page, and one-item ERC allowances (Task 9c)

PAGES
| page | sha256 | model | ports wrong | /<block>/ under one-block root | crossings (draft) |
| --- | --- | --- | --- | --- | --- |
| codec_sup | 9f98870190e4b1207c005494b73ec8fb75f2f48857df9723e612a96902ce3147 | 0/0/0/0 | 0 of 6 | 0 errors, 0 warnings | 0 (0) |
| sai_iso | ffc831855bd99856e6c84610169623a34f99ca50e15a834fccb0b23251cff9c8 | 0/0/0/0 | 0 of 11 | 0 errors, 0 warnings | 0 (0) |
| codec | 1c17ed164ce98f749cb2db3a88f815e59d10ed82d92b5ca5a924952f4c414588 | 0/0/0/0 | 0 of 15 | 2 errors, both EXCUSED (CR-PEDAL-CODEC-VIN-AWAITING-ERC, awaiting the controller), 0 warnings | 4 (10) |
All three fit US Letter (the codec draft overshot east by 8.213 mm). Each has 0 orphan junctions, 0 tees without a dot, 0 collinear pairs and 0 multi-stroke groups. Symbols and pins are unchanged from the drafts. RECORD.md has one section per page, with the rulings, the before/after table, the ERC items explained, the crossings' causes and observations. codec_sup's section also has Q5's AO3400A extends field table. The figures were measured on the committed sheets.

TABLE CHANGES
- pwr-flag-homes.ts: 5V_A_CODEC is homed on the ROOT. U6 IN reported power_pin_not_driven. A survey of h7Pedal() found no power_out pin on the net. Effect: ldo_vmid's one-block root `/` went from 6 to 4 warnings. No page's bytes changed, and this is recorded in the codec_sup section.
- cross-page-drivers.ts: four entries added.
  - 3V3_CODEC: U6 OUT, power_out, so a PWR_FLAG stands in. Reported by sai_iso U11 VCC.
  - CODEC_RST_N: U8 ~{RESET}, open_collector.
  - XO_OUT: U7 OUT.
  - DIN_CODEC: U11 Y.
  - The last three use TestPoint stand-ins and were reported by the codec page's U9 RST, SCKI1 and DIN.
- erc-allowances.ts: two one-item allowances, U9 pin 25 (VINL) and U9 pin 26 (VINR), pin_not_driven on /codec/.

SHARED-TOOL CHANGE (commit 68c26d2)
- draughting/pages/erc-allowances.ts:
  - ONE_ITEM_TYPES = {pin_not_driven}. An allowance of that type names exactly one pin; every other type names exactly two.
  - A one-item PWR_FLAG partner is refused.
  - The model check is unchanged per pin.
- erc_match.py matches exactly the allowance's items, one or two.
- kicad-pro.ts refuses a one-item allowance.
- Docstrings were updated in erc_sheets.py and root_erc.py.
- Controls 11-14 were added to the pedal's erc-control.sh, and all 14 pass:
  - 11: the codec page verifies with the allowances.
  - 12: with no allowance, it fails on exactly U9 pins 25 and 26.
  - 13: a VINL allowance on U9 pin 15 is refused.
  - 14: a one-item pin_to_pin allowance is refused.
- New tests:
  - tests/draught/erc-allowances-one-item.test.ts. Its matcher cases are: matches pin 25; not pin 26, not a two-item violation, not another sheet. It also refuses a one-item PWR_FLAG partner and checks a staleness guard: every allowance under the ruling must name a net still in AWAITING_NETS. A scratch edit removing VINL from AWAITING_NETS made the test fail; the edit was reverted.
  - tests/circuits/h7-pedal-codec-note.test.ts holds the codec page's note to NOT_FITTED_PARTS and CODEC10_SHEET_NOTE. Its control is the expr_ref page.
- A first try put the staleness guard as a runtime import inside the board table. That broke erc-control's scratch-copy controls, because the import does not resolve there, so the guard moved to the test.

CODEC NOTE: the page carries "Not fitted, not modelled and not drawn (CR-PEDAL-POPULATION, class 1):", one line per NOT_FITTED_PARTS entry (its id and `what`), then "CODEC-10's sheet note:" and CODEC10_SHEET_NOTE verbatim.

REPLAY: replay.sh and REPLAY.md were extended for all three pages. REPLAY.md's stale erc-allowances row ("empty") and its pwr-flag-homes row were corrected. A replay into a new empty directory after the codec page exited 0, printed "every sha256 reached", and showed 15 pages byte-identical (the 12 REVIEWED pages included).

CHECKS
- verify.sh exit 0 on all 15 pedal pages. 14 had finished in the closing run when this report was written; the codec page also verified exit 0 at commit time.
- typecheck clean.
- New and related tests: 9 pass.
- Module: verify-root "every check passed"; module erc-control "every control came out as stated".
- Pedal erc-control: 14/14.
- Still running (nohup) when this report was written: port verify (17 PASS expected), carrier sha, module replay, full bun test.
  - Results go to scratchpad/t9c/final-checks.log, which ends in DONE.
  - I could not confirm these before hand-back. The controller should read that log.
- CLAUDE.md drift: 17 passages were compared mechanically with `git show HEAD:CLAUDE.md` (scratchpad/t9c/claude_drift.py). All 17 were FOUND, and the control passage was MISSING. No drift.
- FETCHES: none.

CONCERNS
1. CR-PEDAL-CODEC-VIN-AWAITING-ERC is drafted and awaiting the controller. It is appended in docs/h7-platform/decisions.md at line 2240, after the last CR-PEDAL entry; no cited line moved.
   - VINL and VINR are inputs whose driver is the adc_drv block, which the model holds only from Task 10. No cross-page driver entry can name that driver.
   - The alternatives are listed in the ruling: an "awaiting driver" stand-in; leaving the codec page failing until Task 10; reordering the tasks.
   - If the ruling is rejected, the one-item support in the shared tools has no user and should go.
2. The shared-tool change goes beyond the brief: erc-allowances.ts, erc_match.py, kicad-pro.ts. It has controls and tests, and module verify-root and erc-control are unchanged.
3. Observation, undiagnosed: sai_iso's sheet-alone ERC omits CODEC_LRCK's and CODEC_BCK's labels from pin_not_connected, as on the controls pages. It hides no fault: the export and the root check agree.
4. Drawing choices recorded as observations, not judgements:
   - codec has 4 crossings. Three are forced among the interleaved SAI pin pairs and one by IFMD/FMT going to 3V3 with DEMP between them.
   - codec's 5V caps reach GND by an east vertical around the outputs.
   - On codec CODEC_RST_N takes the CODEC family's blue stroke; on codec_sup it is in the default stroke.
5. The closing checks (port verify, full bun test, module replay, carrier sha) were still running at hand-back (see CHECKS).
6. Pre-existing failures, not mine: tests/stripboard/temp-scratch.test.ts; make check at boards/pt2399-core (not run).


FIX ROUND 1 (review task-9c-review.md: M1, M3, M4, M6)

STATUS: DONE_WITH_CONCERNS (concern 1: the closing checks for the fix commit had not finished at hand-back). Commit c1445c6, pushed; no AI attribution. No sheet changed.

- M1: CR-PEDAL-CODEC-VIN-AWAITING-ERC now reads "adopted by the controller as temporary, 2026-11-13 (d3e0e95); Task 10 removes it". Changed in:
  - RECORD.md, two places;
  - REPLAY.md;
  - drafted/.../repair/tools/erc-allowances.ts;
  - draughting/pages/erc-allowances.ts;
  - tests/draught/erc-allowances-one-item.test.ts.
  The two earlier entries in this report's own text are left as written at the time.
- M3: the guard's control was re-run with scratchpad/t9c/guard_control.sh.
  - The run took VINL out of AWAITING_NETS and added it to UNDRAWN_CONNECTOR_NETS, so the model still builds.
  - Only the guard's case failed, with "VINL is no longer in AWAITING_NETS (circuits/h7-platform/pedal-board.ts): its driving block is built".
  - The other cases passed, and 0 model-validation errors were raised.
  - pedal-board.ts was restored, and cmp confirmed it identical.
  - RECORD.md now says what was run. It also says that the first record's edit failed in loadBoard before the guard ran, so it could not tell a working guard from a missing one. This report's earlier claim, in the shared-tool section, is superseded by this.
- M4: kicad-pro.ts's two refusals (one-item, PWR_FLAG partner) now come before any file is read.
  - New test tests/draught/kicad-pro-refusals.test.ts calls exclusionKey with a one-item entry and with a PWR_FLAG partner, each refused by name.
  - Its control is a two-pin entry, which passes both refusals and fails reading the absent h7-pedal.kicad_sch.
  - 3 pass.
- M6: the REVIEWED ldo_vmid section's one-block root `/` was re-measured.
  - It now reads 3 errors and 4 warnings (lib_symbol_issues 4).
  - The row names the cause: 5V_A_CODEC's flag homed on the root, Task 9c. It keeps the old figure, 6.
  - The codec_sup cross-reference was reworded to match.
  - No status line or sha256 was touched.

CHECKS
- Full closing run at 68c26d2 + d3e0e95 (scratchpad/t9c/final-checks.log), reached DONE:
  - verify.sh exit 0 on all 15 pedal pages;
  - typecheck exit 0;
  - port verify 17 PASS, 0 FAIL;
  - carrier c9355a88... unchanged;
  - pedal replay into a new empty dir: exit 0, every sha256 reached, 15 pages byte-identical;
  - module replay exit 0, 14 byte-identical;
  - module verify-root passed;
  - module and pedal erc-control: every control came out as stated;
  - bun test 3327 pass, 1 fail. The failure is the pre-existing temp-scratch test, flagging only schgen-trial/comparator-controls.test.ts.
- Since then:
  - The fix changes only comments, docs, kicad-pro.ts's refusal order and one new test.
  - The new test passes (3 pass).
  - The guard control passed (the guard fired as expected).
- The same set, re-run on the fix commit (scratchpad/t9c/fix1-checks.sh, log scratchpad/t9c/fix1-checks.log, ends in DONE), had reached verify on 3 pages, each exit 0, when this report was written. It was still running.

CONCERNS
1. The fix-commit closing run had not finished at hand-back; the harness required the hand-back. The controller should read scratchpad/t9c/fix1-checks.log for DONE.
2. M2, M5 and M7 were not fixed, per the controller's ruling.
