Task 9b fix round 1 re-review (6342436..260703d, head 2484f75)

### Finding Verdicts

- **I1, flag matcher keyed on #PWR only** - ADDRESSED. draughting/pages/erc_match.py FLAG_ITEM is now `^Symbol #(?:PWR|FLG)\d+ Pin 1 \[Power output[,\]]`, matching the controller ruling: #PWR<n> and #FLG<n>, pin 1, Power output, nothing else. The comments in erc_match.py and draughting/pages/erc-allowances.ts state those two forms. The decisions.md "Not settled here" line is edited in place; the diff hunk is one line (-2233 +2233, same line count) with nothing added or moved. It now says the pedal root needs only the flag's .kicad_pro uuid. tests/draught/erc-match-flag.test.ts runs the real matcher.
  - Positive cases: #PWR01 and #FLG01.
  - Negative cases: pin 2, a Power input pin, and the #U01 prefix.
  - Control: I patched the old pattern `#PWR\d+` into erc_match in a scratch python process and fed it a #FLG01 violation. `pin_pairs` returned [('#FLG01','1'),('U12','5')], the unmatched raw form, so the allowance would match zero times. The #FLG01 case therefore fails against the old pattern.
- **M1, stale RECORD.md bullet** - ADDRESSED. drafted/h7-platform/h7-pedal/RECORD.md now reads "adopted by the controller, 2026-11-13 (commit 00a1bcc)". The tables bullet also mentions #FLG.
- **M2, no control for the missing flag-home refusal** - ADDRESSED. tests/draught/erc-allowances-flag-home.test.ts passes the committed allowance with the committed homes, and shows `checkErcAllowances` throwing "net GND has no declared PWR_FLAG home..." when GND is removed from `homes.shared`. The branch can fire.
- **M3, CLAUDE.md drift not diffed against HEAD** - ADDRESSED (process). The report describes a mechanical comparison of 14 passages against `git show HEAD:CLAUDE.md` with a MISSING control. I did not re-run it; the claim is plausible and I found no disagreement.

### Checks I ran

- The two new test files: 3 pass, 0 fail.
- `bun test tests/circuits/h7-pedal*` (the tests citing decisions.md; 140 tests across 18 files): 140 pass, 0 fail.
- `bash drafted/h7-platform/h7-pedal/repair/replay.sh <new empty dir>`: exit 0, "every sha256 reached", the replayed expr_ref.kicad_sch is byte-identical to the committed one, and the sym-lib-table matches.
- `draughting/pages/verify.sh drafted/h7-platform/h7-pedal expr_ref drafted/h7-platform/h7-pedal/expr_ref.kicad_sch`: exit 0, "every step ran", with the one allowance-excused error (U12 pin 5 / #PWR01 pin 1, CR-PEDAL-LM66100-ST-ERC).
- `drafted/h7-platform/h7-pedal/repair/tools/erc-control.sh`: controls 1-10 come out as stated, exit 0. Control 8 (no allowance) fails on exactly the U12 ST / #PWR01 pair.
- `bun run typecheck`: clean.
- No sheet changed in the fix diff (6 files: decisions.md, RECORD.md, erc-allowances.ts comment, erc_match.py, 2 new tests). The nine REVIEWED pages' bytes are untouched.
- I did not re-run the full port verify.sh or the full `bun test`. The diff touches only one regex, comments, docs and two new tests, and the implementer's report claims 17 PASS and 3321 pass with only the known temp-scratch failure.

### New Breakage in the Fix Diff

None. The regex widening changes behaviour only for items whose reference starts `#FLG`. The new test file spawns python3 from `cwd` draughting/pages with no temp files, so the temp-scratch check has nothing to flag.

### Out-of-Scope Observations

- kicad-pro.ts still refuses a PWR_FLAG partner. This is recorded in the ruling and is the pedal root task's work.
- M4 (the sheet-alone ERC omitting the third control position's label) remains undiagnosed, as recorded.

### Verdict

**Fix round:** All findings addressed, no new Critical/Important breakage.
