Scoped re-review of the final fix wave: h7 carrier loopback plan, range e88d7b01..61e04b26 (7 commits)

Reviewer: read-only. Nothing in the tree, the index, HEAD or any branch was changed. Scratch scripts and the PDF text extraction are in the session scratchpad, outside the repository.

## Verdict

**All findings are ADDRESSED. There are no new Critical or Important issues.** Two nits and one observation are listed at the end. None of them blocks.

## Per-finding verdicts

| Finding | Verdict | Where (file:line at 61e04b26) | Checked |
| --- | --- | --- | --- |
| Minor 1, TOOLING.md stale sentence | ADDRESSED | TOOLING.md:1104-1106 | The sentence now names the transistor-preamp staged board's one-page draft, held by tests/draught/draw-pages.test.ts. |
| Minor 2, pointers to deleted files | ADDRESSED | draughting/pages/erc_counts.py:4-6, render.sh:3, verify.sh:8-9 | `git ls-tree 2edf28c8` holds all three of erc_counts.py, render.sh and verify.sh. 89b08cf3 (parent 2edf28c8, Task 5a) holds none of them. |
| Minor 3, CR-CARRIER-BLOCKS "Decides" | ADDRESSED | docs/h7-platform/decisions.md:2437 | Amended within the line. It names R_PFTPD (R43) and TP10. The anchor `#cr-carrier-pf-trip` resolves to the heading at :2422. |
| Minor 4, layout.py parents[4] | ADDRESSED (carrier); pedal recorded | h7-carrier/repair/codec_5v/layout.py:36, loopback/layout.py:28; RECORD.md:1047-1066 | Both carrier files use parents[5], and from `<root>/drafted/h7-platform/h7-carrier/repair/<block>/layout.py` that is the root. The 02-wire.py files use `HERE.parents[4]` with `HERE = Path(__file__).resolve().parent`, which is also the root, so they are correct. `git grep` confirms 16 pedal layout.py files still use parents[4], matching the RECORD list. I did not re-run replay.sh. |
| Minor 4 recording | ADDRESSED, with a deviation | RECORD.md:1047-1066 | The review asked for "a comment beside them". The implementer put a section at the end of the carrier's RECORD.md instead, because pedal files are out of scope. The pedal layout.py files carry no comment, so a reader of a pedal file will not find the note. That is acceptable for scope, but it is not where the review placed it. |
| Minor 5, `as const` | ADDRESSED | circuits/h7-platform/module-buck-startup.ts:22-31, :50-61 | Replaced by the readonly interfaces `Slusea4dFigures` and `ModuleBuckInputs`. No `as` remains in the file. |
| Minor 6, cycle comment | ADDRESSED, and the implementer's correction stands | circuits/h7-platform/carrier-rulings.ts:12-16 | Checked the imports. pedal-rulings imports cut-one, module-parts, parts and pedal-parts. cut-one imports contract.ts and parts.ts, not carrier-rulings. carrier-rulings imports parts.ts plus a type from pedal-rulings. So the review's "carrier-rulings -> ... -> pedal-rulings" path was a chain, not a cycle. The new comment is accurate. |
| Minor 7, 2.15 mA basis | no fix asked | - | Unchanged, as directed. |
| Minor 8, copied title blocks | no fix asked | - | Unchanged, as directed. |
| Item 5, rulings test "minimum VIN_MOD" title | ADDRESSED | tests/circuits/h7-carrier-rulings.test.ts:243 | The title now says VIN_IN, compared with the contract's VIN_MOD minimum. |
| Item 5, hard-coded 7.93 V | ADDRESSED | h7-carrier-rulings.test.ts:62-74, :247 | `contractVinModMinV()` reads rails[VIN_MOD].limits.minV and throws on any other shape (value not a number, unit not V). It uses no cast. |
| Item 5, swing+offset omits DAC gain error | ADDRESSED | h7-carrier-rulings.test.ts:205-207 | Multiplied by (1 + dacGainError). The comment says why the ADC gain error does not enter. |
| Item 5, SLAS533B 3 Vp-p | ADDRESSED as a nominal (see risk 2) | carrier-rulings.ts:72-77; h7-carrier-rulings.test.ts:172-178 | |
| Item 5, LDO dissipation | ADDRESSED | carrier-rulings.ts:154-159, :168; h7-carrier-rulings.test.ts:250-258 | The test pins the exact text of power.md:476, :477 and :482, takes the 0.8 mA IGND allowance from the load list by name, and asserts 56.18 mA < 60.75 mA. |
| Item 5, cwd-relative fixture | ADDRESSED | tests/circuits/h7-pedal-ldo-shared.test.ts:12 | The fixture is read through `join(import.meta.dir, "../fixtures/...")`. |
| Item 5, carrier_ prefix rule | ADDRESSED (pedal copy left, named) | lib/model/include.ts:27-49; rail-budget.ts:32-34; vbus-sense.ts:18; carrier-board.ts:67, :125-126; drawing-pages.ts:73-80; block-netcompare.ts:60; three test files | The bare `"sai_iso_"` literal is gone. `carrierBlockPrefix` (carrier-rulings.ts:203-208) refuses any block CR-CARRIER-BLOCKS does not rule. pedal/population.ts:117 and :213 are left out of scope and named in the commit message. |
| Item 5, FB-AN2606 pointer | ADDRESSED | docs/h7-platform/firmware-facing-requirements.md:146 | Amended within the line. It points at open-items.md line 20, which is the FB-AN2606 row. |
| Item 5, absolute paths in the execution record | not in this range | - | The review deferred this to ruling 16's re-copy. No execution-record file is in this diff, so I cannot verify it here. It is still open, or it is done elsewhere. |
| Blocker 10, 21 derived nulls | ADDRESSED | docs/h7-platform/open-items.md:39; tools/h7-contract/contract-null-classes.ts:9-12, :69-82, :101-108; tests/circuits/h7-contract-nulls.test.ts:48-50, :77-82 | Pins 38 and 39 carry power.md:31 and :55 plus ARCH:191. I read all three lines: their text matches what is quoted. Both pinned lists are unchanged, and the contract-nulls test passes. The SPLIT 764 strengthening for 16-19 was not done. NO_PORT already names line 764, so the citation is present, though not as a direct citation. |
| DAC full-scale cross-check | ADDRESSED | h7-carrier-rulings.test.ts:143-149 | The test asserts the exact text of analog.md:73 for both DAC (8.038 Vp-p) and ADC (3.014 Vp-p), and checks perVcc x vcc against each figure to 5e-4. |

## Named risks

### 1. include.ts: behaviour, inverses, tests

- **Separator and port nets are unchanged.**
  - `rename()` still returns `bound[c.net]` first (port nets go to the parent net untouched). Only the fallback changed, from `${prefix}_${c.net}` to `prefixedName(prefix, c.net)`, which returns exactly `${prefix}_${local}`.
  - Component ids changed the same way.
  - `nc` connections are untouched.
- **One edge is not byte-for-byte.**
  - An empty prefix was already refused by `includeNetwork` itself (include.ts:72), so that is no change.
  - An empty component id is already refused by validate.ts:154 before `done()` returns, so no change in practice.
  - An **empty net name** is the one difference. I found no refusal of it in lib/model/validate.ts. Before, it would have produced the net `<prefix>_`. Now it throws "empty local name". The change is strictly a new refusal, and it applies to input that is already malformed. No circuit in the suite hits it: the model tests pass, and so does the implementer's full run.
  - I accept it under "refuse rather than guess", but it is a behaviour change, and the commit does not state it.
- **The inverses throw rather than fall back.**
  - `localName` throws on a name that `isPrefixedBy` rejects.
  - `isPrefixedBy` throws on an empty prefix. It returns false for `blk_` (empty local part), which is consistent with `prefixedName` refusing an empty local.
  - No call site uses `localName` without first guarding with `isPrefixedBy`, where the guarded fallback is intended: a port net is returned as is, and that was the prior behaviour at every converted site.
- **The tests could fail.**
  - tests/model/include.test.ts:181-191 finds the included component by `prefixedName("blk","r")`. That lookup yields undefined, and the `toEqual` fails, if include() names differently.
  - It also pins `prefixedName("blk","Y")` to the literal `"blk_Y"`, so a separator change fails.
  - Lines 193-198 assert all four refusals by message.
- **Run once:** `bun test tests/model` gave 68 pass, 0 fail.

### 2. SLAS533B 3 Vp-p column placement

- **VERIFIED independently.**
  - PDF: scratchpad task1-dl/pcm3060/pcm3060.pdf. Its p. 1 carries "SLAS533B – MARCH 2007 – REVISED MARCH 2008".
  - Method: `pdftotext -bbox -f 1 -l 4`, parsed with a `python3 -I` script. No PDF library is installed, so the positions come from pdftotext's bbox output.
- **Page 2, Recommended Operating Conditions:**
  - Header: MIN xMax 447.964, NOM xMax 483.564, MAX xMax 519.276.
  - Analog supply voltage row: 4.5 at 448.020, 5 at 483.548, 5.5 at 519.320.
  - Analog input level row: a single figure, "3" at xMax 483.548, then Vpp. No MIN or MAX figure appears on the row.
- **So 3 Vpp is in the NOM column.** The implementer's reading is right, and so is the review's original "recommended maximum" label being wrong.
- **Is the assertion sound for a nominal figure?** It is true (2.25 Vp-p <= 3) and harmless. The cite and the comment are honest that 3 Vpp is NOM. But a nominal is not a limit, so `toBeLessThanOrEqual(nominalVpp)` verifies no requirement. The test title calls it "within SLAS533B's recommended 3 Vpp", which a reader may take as a ceiling.
- **The real ceiling is the ADC full scale (0.6 VCC = 3.014 Vp-p).** It is already enforced by the bound test (0.806 FS < 1) and by the swing+offset test.
- I would not ask for a change. If the test is touched again, its title should say "below the nominal level the device is specified at" rather than "within", so that nobody later reads 3 Vpp as a maximum.

### 3. Line discipline

| File | Lines at e88d7b01 | Lines at 61e04b26 | Change |
| --- | --- | --- | --- |
| open-items.md | 146 | 146 | numstat 1/1, one hunk `@@ -39 +39 @@` (row 39 is the CONTRACT-FREEZE row) |
| decisions.md | 2483 | 2483 | 1/1, `@@ -2437 +2437 @@` |
| firmware-facing-requirements.md | 217 | 217 | 1/1, `@@ -146 +146 @@` |

- A word-diff shows the changes are additions and rewordings inside those single lines.
- Control bytes (C0 other than tab and newline, plus DEL), counted with `tr`: 0 in all three files, and 0 in CLAUDE.md.

### 4. Forbidden paths

`git diff --name-only e88d7b01..61e04b26` contains no `.kicad_sch`, no `.svg`, no module-interface.json, and nothing under drafted/h7-platform/h7-pedal or drafted/h7-platform/h7-module.

### 5. Casts, file sizes, attribution

- **Casts.** The added .ts lines contain no `as` cast, no `as const`, no `any` and no `@ts-ignore`. The regex hits were all English "as" inside comments and strings.
  - `contractVinModMinV` narrows with `in` checks. `raw.rails.find` is called on the `any[]` that `Array.isArray` yields, and its result is typed `unknown` at once, so no `any` escapes.
- **Sizes.** The largest changed code file is tests/circuits/h7-carrier.test.ts at 404 lines. The files over 500 lines are all markdown: decisions.md 2483, TOOLING.md 1255 and RECORD.md 1066. Those are outside the rule, as the final review noted.
- **Attribution.** `git log e88d7b01..61e04b26 --format=%B` has no Co-Authored-By, Claude-Session, "Generated with" or "anthropic" line. There are 7 commits.

## New issues

- **Critical / Important:** none.
- **Nit, carrier-rulings.ts:78.** The fix wave rewrote the `adcFullScale` line and dropped the space after `cite:` (`cite:\``). Every sibling line has `cite: \``. It is cosmetic.
- **Nit, include.ts.** The empty-net-name refusal (risk 1) is a new behaviour in core model code, and nothing records it: not the commit message and not the docblock. The docblock says "Refuses an empty prefix or local name", which covers it implicitly. Not blocking.
- **Observation.** The Minor 4 note for the 16 pedal files lives in the carrier's RECORD.md, not beside the pedal files, as recorded in the table above.

## Checks run

- I read final-review.md, final-fix-report.md, and every code hunk of `git diff e88d7b01..61e04b26` for lib/, tests/, tools/, draughting/, and the circuits files.
- I used `git diff --word-diff` on docs/h7-platform/, plus the RECORD.md tail hunk.
- I read power.md:31 and :55, architecture.md:191, open-items.md:20 and decisions.md:2422 to confirm the cited lines and the anchor.
- Tests:
  - `bun test tests/model`: 68 pass, 0 fail.
  - `bun test` on h7-carrier-rulings, h7-contract-nulls and h7-pedal-ldo-shared: 38 pass, 0 fail.
- I ran pdftotext -bbox on PCM3060 pp. 1-4 and parsed the column positions with `python3 -I`.
- A scratch script (scratchpad rr-scripts/checks.sh) took the line counts at both ends, the numstat and hunk headers, the control-byte counts, the forbidden-path list, the cast grep, the file sizes and the attribution grep.
- Not run: the full suite (as instructed), replay.sh, make check, and the port verifier. No drawing was opened.
