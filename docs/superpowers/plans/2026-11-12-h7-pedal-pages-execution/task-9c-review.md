Task 9c review: the h7-pedal codec_sup, sai_iso and codec pages (2484f75..d3e0e95)

Reviewer: task reviewer, one pass over the diff's non-sheet hunks (decisions.md, RECORD.md, REPLAY.md, replay.sh, the codec layout.py and 02-wire.py in full, the sai_iso layout.py header, the four board tables, erc-control.sh, the five draughting/pages files, the two tests); the .kicad_sch and .svg hunks were not read line by line, and were judged through verify.sh, the export and a symbol listing instead. I am not a qualified reviewer of a drawing. Nothing below judges a layout. Only electrical faults (connectivity disagreeing with the model, or ERC errors) count as drawing defects, and none was found.

### Spec Compliance

- ✅ Spec compliant. The brief is Task 7 Step 2's procedure for codec_sup, sai_iso and codec, and all three pages are delivered:
  - repaired with akcli, with op-lists under repair/<block>/ and replay.sh extended (replay.sh hunk, lines 60761-60801 of the package);
  - verify.sh exits 0 on each;
  - rendered (committed SVGs);
  - each has a RECORD.md section with status UNREVIEWED and its rulings (RECORD.md new sections, package lines 165-706);
  - committed and pushed.
  - One departure from "0 ERC errors under the one-block root": the codec page carries 2 excused errors. That departure is CR-PEDAL-CODEC-VIN-AWAITING-ERC, which the controller adopted as temporary (d3e0e95). It is therefore not an Extra or Missing finding.
- ⚠️ Cannot verify from the diff: whether Task 10 actually deletes the one-item support and its controls and test, as the adopted ruling binds it to. The controller should carry this into the Task 10 brief.

### Checks run (by this reviewer, at d3e0e95)

1. **verify.sh on all 15 pedal pages: all exit 0.**
   - componentIdentity, netMembership, pinIdentity, values and footprints read 0 on every page.
   - Ports on the wrong net: 0 on every page.
   - Each block sheet under its one-block root has 0 errors and 0 warnings, with three exceptions:
     - expr_ref: 1 error, excused (CR-PEDAL-LM66100-ST-ERC);
     - codec: 2 errors, both excused, U9 pin 25 and pin 26 pin_not_driven, 0 warnings.
   - Logs are in scratchpad/t9c-review/verify-*.log.
2. **RECORD.md figures re-measured on the committed sheets.** codec_sup, sai_iso and codec all match the "page" columns:
   - crossings 0 / 0 / 4;
   - junctions 22 / 13 / 21;
   - wires 44 at 591.82 mm, 36 at 675.64 mm, 72 at 1115.06 mm;
   - corners 4 / 3 / 13;
   - labels 6 / 11 / 15;
   - export 11/7/29, 11/15/31, 13/24/52;
   - 0 orphan junctions, 0 tees without a dot, 0 collinear pairs, and each page fits US Letter;
   - ldo_vmid's `/` now reads 3 errors and 4 warnings, as the codec_sup section says.
3. **sha256.** The 12 owner-approved pedal pages match docs/schematic/verdicts.md lines 748-756 and 785-787 byte for byte. The three new pages match RECORD.md and replay.sh. The carrier is c9355a88…d8f8, unchanged. The range touches nothing under h7-module, h7-carrier or verdicts.md.
4. **Pedal replay into a new empty directory**, module replay into a new empty directory, module verify-root, typecheck, port verify and full bun test: results are in the section "Closing checks" at the end of this file.
5. **Pedal erc-control.sh: all 14 controls came out as stated** (scratchpad/t9c-review/erc-control-pedal.log). The new controls fail for the stated reasons:
   - 12 fails on exactly "pin_not_driven: Symbol U9 Pin 25/26";
   - 13 is refused with "U9 pin 15 is on net CODEC_RST_N in the model, not on VINL";
   - 14 is refused with the "exactly two" message.
   - Module erc-control.sh: see "Closing checks".
6. **Staleness guard, scratch copy (git archive of HEAD; nothing in the repository touched).**
   - Removing "VINL" from AWAITING_NETS alone made tests/draught/erc-allowances-one-item.test.ts fail. But it failed on the model's own validation ("net VINL has only one component pin and is not a declared port"), raised by loadBoard, not on the guard (see Minor 3).
   - With VINL still ported, so that the model builds as it will once adc_drv exists, the guard itself fires: "VINL is no longer in AWAITING_NETS … delete its CR-PEDAL-CODEC-VIN-AWAITING-ERC allowance".
7. **Matcher mutant, scratch copy.** erc_match.py was changed so that a one-item allowance matches on designator alone. The test "control: another pin, a second item, or another sheet is not matched" fails on it (Expected false, Received true), so the test kills that mutant.
8. **Factual claim of the ruling: holds.**
   - h7-platform.kicad_sym types PCM3060PW pins 25 and 26 `input`. Pin 15 is `input` too.
   - circuits/h7-platform/pedal-pin-tables.ts:67-77 gives VINL and VINR as IN, citing TI SLAS533B p. 8 Table 1. I relay that citation; I did not fetch the data sheet.
   - schematic-checklist.md line 110 is CODEC-12: "VINL (25) and VINR (26) from the ADC drivers (AIO-12)".
   - nets.ts:99-100 lists VINL and VINR between ["adc_drv", "codec"]. No block under circuits/h7-platform/pedal/ is adc_drv; the name appears only in nets.ts and build.ts.
9. **Codec note (CR-PEDAL-POPULATION class 1).**
   - The page's text lines (scratchpad/t9c-review/note_check.py) are byte-identical to `- <id>: <what>` for all five NOT_FITTED_PARTS.
   - The last line equals CODEC10_SHEET_NOTE byte for byte, and both equal the quote in schematic-checklist.md line 105.
   - None of the five ids appears in circuits/h7-platform/pedal/. componentIdentity is 0, and the 13 symbols on the page are C36-C41, R28-R33 and U9, so no class 1 part is drawn.
10. **Table additions.** Each cited model line names the stated pin on the stated net:
    - 3V3_CODEC: codec-sup.ts:42, u_cvdd pin 5 = V3_CODEC, typed power_out in the project symbol;
    - CODEC_RST_N: codec-sup.ts:51, u_crst pin 2, open_collector;
    - XO_OUT: codec-sup.ts:48, u_xo pin 3;
    - DIN_CODEC: sai-iso.ts:61, u_iso_c pin 4 "DIN_CODEC", output.
    - tables.ts accepted all of them on every verify run.
    - 5V_A_CODEC homed on the root agrees with the survey in pwr-flag-homes.ts: no power_out on the net.
11. **sai_iso sheet-alone omission.** I re-ran kicad-cli ERC on a copy of the sheet:
    - pin_not_connected names 9 hierarchical labels, without CODEC_LRCK and CODEC_BCK;
    - isolated_pin_label names all four one-pin ports, CODEC_LRCK and CODEC_BCK included, at their positions;
    - so KiCad sees both labels and reads each as attached to one pin.
    - Under the one-block root, /sai_iso/ reads 0/0 and the port-label check reads 0 of 11 wrong.
    - It hides no fault. The cause is still undiagnosed.
12. **Transcription.**
    - Values and connections equal the model (values 0, netMembership 0).
    - Symbol values on the three pages match the cited lines: analog.md 63, 374, 387 and 407; architecture.md 255 and 256 (47 k bias, 470 Ω, LVC3G34 and LVC1G34); checklist CODEC-02 to -09 (220 k, 4.7 k to VDD, 4.7 k to DGND, 100 nF + 10 µF).

### Strengths

- **The one-item support is narrow, and each point was checked by running something:**
  - ONE_ITEM_TYPES is {pin_not_driven}, and parsePins requires exactly one pin for that type and two for every other (draughting/pages/erc-allowances.ts:362, 373-381);
  - erc_match.py requires equal item counts and equal pairs (line 56);
  - the per-pin model check (pin in the block, on the net, with the library pin type) is reused unchanged (erc-allowances.ts:145-169);
  - a one-item PWR_FLAG partner is refused;
  - kicad-pro.ts refuses one-item entries.
- **The two-item path behaves as before.** For len(want) == 2 the matcher's condition reduces to the old `len(got) == 2 and got == want`. checkErcAllowances only adds `b !== undefined` guards. Module and pedal two-item controls 7-10 still pass.
- The controls fail for the reason they name, not merely non-zero: 12-14 grep the exact message.
- The codec note test builds the KiCad line break with String.fromCharCode, holds the page to the model's constants, and has a control page.
- RECORD.md sections are specific. Every ERC item is explained, the Q5 extends trap has a field table with library line numbers, and the 5V_A_CODEC home's effect on the already-approved ldo_vmid page is measured and stated.

### Issues

#### Critical (Must Fix)

None.

#### Important (Should Fix)

None.

#### Minor (Nice to Have)

1. **"Awaiting the controller" is stale in five places after d3e0e95 adopted the ruling.**
   - Where:
     - drafted/h7-platform/h7-pedal/RECORD.md:2365 ("ruling drafted by this task and **awaiting the controller**") and :2429;
     - drafted/h7-platform/h7-pedal/repair/REPLAY.md:88;
     - draughting/pages/erc-allowances.ts:38;
     - drafted/h7-platform/h7-pedal/repair/tools/erc-allowances.ts (header, "drafted, awaiting the controller");
     - tests/draught/erc-allowances-one-item.test.ts:3.
   - Why it matters: the adoption commit edited only decisions.md, so the page's own record still tells a reader the ruling is pending.
   - Fix: say "adopted by the controller as temporary (Task 10 removes it)".
2. **The one-item allowance's real limit is enforced only by a test keyed to one ruling string, not by the shared tool.**
   - checkErcAllowances (draughting/pages/erc-allowances.ts:175-200) accepts a pin_not_driven allowance for any `input` pin on any net under any ruling name. It does not check that the net is awaiting its block, or that the model has no driver for it.
   - The AWAITING_NETS guard (tests/draught/erc-allowances-one-item.test.ts:61-75) filters on `ruling === "CR-PEDAL-CODEC-VIN-AWAITING-ERC"`.
   - Why it matters: an undriven input is the ERC class most likely to be a real floating-input fault, and a later one-item entry under another ruling name would pass unguarded.
   - The adopted ruling is temporary and Task 10 deletes the support, so this is recorded rather than blocking.
   - Fix, if the support outlives Task 10: have the tool refuse a one-item allowance whose net the model drives or does not list as awaiting.
3. **The report's evidence for the staleness guard did not exercise the guard.**
   - task-9c-report.md and RECORD.md (package line 610) say a scratch edit removing VINL from AWAITING_NETS "made that test fail".
   - Reproduced: it fails in `loadBoard` on the model's own one-pin-net validation, before the guard runs (Check 6).
   - The guard does work once the model still builds (Check 6, second run), so the claim holds in substance. The evidence as recorded is a check that could not have told a working guard from a missing one.
4. **No test or control exercises kicad-pro.ts's one-item refusal** (draughting/pages/kicad-pro.ts:546-553 of the package).
   - It runs only after `sheetPath` has read the root, so it is reachable only once a root with the codec sheet exists.
   - The pre-existing PWR_FLAG refusal beside it is likewise untested.
   - The ruling names it as part of the narrowing, so a unit test calling exclusionKey with a one-item entry would make it a check that can fail.
5. **The CODEC-10 note is typed twice.** It is a literal in repair/codec/layout.py:58120-58131 of the package and also in pedal-population.ts. tests/circuits/h7-pedal-codec-note.test.ts holds the two together, so drift fails a test. It remains a second copy of the source's words, kept in sync by a test rather than generated.
6. **The REVIEWED ldo_vmid section of RECORD.md still records its one-block root's `/` as 6 warnings, where it now reads 4** (verify-ldo_vmid.log: "sheet /: errors 3, warnings 4"). The change is stated only in the codec_sup section (package lines 251-257). The page's bytes are unchanged, so this is bookkeeping, not a page change.
7. **Process.** The implementer handed back before full bun test and module replay finished. Its own closing log (scratchpad/t9c/final-checks.log) never reached DONE and has no bun test line. This reviewer ran both (see "Closing checks").

### Assessment

**Spec compliance:** ✅ Spec compliant. The codec page's two excused errors are covered by the adopted, temporary CR-PEDAL-CODEC-VIN-AWAITING-ERC.

**Task quality:** Approved

**Reasoning:** All three pages agree with the model, and the cross-page entries name real model drivers. The one-item allowance support excuses exactly U9 pins 25 and 26 for pin_not_driven on /codec/. Mutants of the matcher and of AWAITING_NETS are caught. The remaining items are a stale status word, a narrowing held by a test rather than the tool, and evidence wording.

### Closing checks

All closing checks were run by this reviewer at d3e0e95 (scratchpad/t9c-review/checks.log, finished DONE):

- **Pedal replay.sh into a new empty directory:** exit 0, "every sha256 reached". 15 byte-identical lines, so all 15 pages match their committed sheets, the 12 REVIEWED pages included.
- **Module replay.sh into a new empty directory:** exit 0. 14 byte-identical lines; .kicad_pro byte-identical; "every block sheet is unchanged by the root's assembly".
- **Module verify-root.sh:** exit 0, "every check passed".
- **Module erc-control.sh:** "every control came out as stated", exit 0.
- **Carrier sha256:** c9355a88d72d589edccc457b3648e0141baf9f5cceb231adb94c3af69061d8f8, unchanged.
- **bun run typecheck:** exit 0.
- **Port verify.sh:** 17 PASS, 0 FAIL.
- **bun test:** 3327 pass, 1 fail.
  - The one failure is the known pre-existing one: "every mkdtemp site under tests/ either removes its own directory or registers it", tests/stripboard/temp-scratch.test.ts:228.
  - No new failure.
