Final whole-branch review: H7 pedal pages plan (04ce50e..e2d3c3b3, 87 commits, 431 files)

Reviewer: final whole-branch reviewer. Read-only on the checkout. Nothing tracked was changed and nothing was committed. Two scratch scripts went under the gitignored `build/`, and the rest under the session scratchpad.
Method: the superpowers code-reviewer template, with the project rules taking precedence (CLAUDE.md, CONSTITUTION.md, EVALUATING-DRAWINGS.md and the plan's constraints.md).
The diff was reviewed in passes by area, from `git diff --stat` and the source files. The 538k-line diff was not read whole.

No drawing is judged here. All nineteen pages and the root carry owner verdicts, and nothing below is about layout.


VERDICT

Approved with fixes: 0 Critical, 3 Important, 7 Minor.

None of the Important findings is in the circuit, the model or a drawing. All three are about the record:
- RECORD.md does not list every ruling five pages rest on (Task 13's own criterion).
- The execution record is not yet committed.
- Two measurement scripts that a ruling cites as its evidence were never committed.
All three are fixed by editing or adding documents, and no page's bytes change.


CHECKS RUN (at e2d3c3b3; `git status` was clean before and after)

- `bun run typecheck`: clean.
- `bun test`, the whole suite: 3407 tests across 325 files. 3406 pass and 1 fails.
  - The failure is the known pre-existing one: `tests/stripboard/temp-scratch.test.ts` flags `schgen-trial/comparator-controls.test.ts: 1 unnamed site(s)`.
  - The stripboard benchmark did not flake in this run.
- The port `verify.sh` (PEDALS_REPO=...): 17 PASS.
- The pedal `replay.sh` into a new scratch directory: exit 0, "every sha256 reached".
  - All 19 drafts and the intents matched their committed copies.
  - All 19 block sheets, `h7-pedal.kicad_sch` and `h7-pedal.kicad_pro` are byte-identical to the committed files: 21 of 21, by `cmp`.
  - No block sheet changed during the root's assembly.
  - **The first attempt failed. It was run while `bun test` was also running, not alongside another replay.** `akcli draw in_fe/02-wire.json --apply` exited non-zero, and the stderr file the failure message names was empty (0 bytes). The re-run alone passed. Not diagnosed; see M5.
- `sh draughting/pages/verify-root.sh drafted/h7-platform/h7-pedal`: exit 0, "every check passed".
  - Export against `h7Pedal()`: 0/0/0/0.
  - 6 PWR_FLAGs, one on each of the 6 flagged nets, each at its home.
  - 9 of 9 cross-page drivers are on their nets with their real drivers.
  - ERC: 0 errors. 2 violations are excluded, and they are exactly the two allowances: the MIDI_PIN4 `label_dangling` on `/`, and the U12 pin 5 against #FLG03 `pin_to_pin` on `/expr_ref/`.
  - Warnings: `isolated_pin_label` 12 and `lib_symbol_mismatch` 22, as RECORD.md's root table states.
  - The `.kicad_pro` regenerates identically; fits: yes.
- `sh draughting/pages/verify-root.sh drafted/h7-platform/h7-module`: exit 0, with the same figures as the module's precedent review.
  - 5 flags, 25 of 25 drivers, 1 exclusion (CR-MODULE-VCAP-ERC).
  - Warnings: `lib_symbol_mismatch` 3 and `ground_pin_not_ground` 1.
  - The `.kicad_pro` regenerates identically.
- The carrier sheet's sha256 is still `c9355a88d72d589edccc457b3648e0141baf9f5cceb231adb94c3af69061d8f8`.
  - `git diff 04ce50e..HEAD` touches no `.kicad_sch`, `.kicad_pro` or `.svg` under `drafted/h7-platform/h7-module` or `h7-carrier`.
  - The module changes are confined to `repair/` scripts and tools.
- sha256 cross-check (a scratch script): 104 recorded values, 0 mismatches. It covered:
  - `replay.sh`: PAGE_*, ROOT, ROOT_PRO, and the 19 `draft_sha` values against RECORD.md's three draft tables;
  - `REPLAY.md`: its `end:` rows;
  - RECORD.md: the sheets table, the `.kicad_pro` sha, and every page's status line;
  - `docs/schematic/verdicts.md`: its 20 pedal lines.
  - Also, for each of the 20 verdicts lines, `git show <cited commit>:<file>` hashes to the recorded sha256.
- decisions.md consistency (a scratch script):
  - 51 CR-PEDAL headings, no duplicates.
  - Each heading carries "Controller ruling (the owner may override)" and a Set-by line.
  - Every `decisions.md#anchor` link in RECORD.md, docs/h7-platform/, verdicts.md, TOOLING.md and the pedal sources resolves.
  - No CR-PEDAL id is referenced without being defined. The two hits were a test's deliberate `CR-PEDAL-NO-SUCH-RULING` and the `CR-PEDAL-SYMBOL-<part>` pattern.
- Every non-test `decisions.md:<line>` citation was read at its line. There are 11: 8 in `pedal-rulings.ts` and 3 in `pedal-population.ts`. Each still lands inside the entry it means (PW-CHASSIS, D15, O-9, CR-MODULE-ID-STRAP-VALUES, R-13, R-14, CR-CARRIER-USBSW-SELECT, CR-CARRIER-VBUS-SENSE-CAP, OWN-04, R-26). open-items' "R-57, lines 779, 891, 1273" and "R-18, line 930" also land inside R-57 and R-18.
- TypeScript rules over the plan's added or modified `.ts`:
  - No `any`, no `@ts-ignore`, no cast to a type, and every relative import ends in `.ts`.
  - `as const` appears 19 times (M1).
  - The one file at the size limit is `symbol-library.ts` (M2).
- Backticked repository paths in the pedal RECORD.md, REPLAY.md, TOOLING.md, verdicts.md and open-items.md: every one exists, except historical mentions of deleted tests (RECORD.md:2501, :2623, each describing its own deletion) and pre-existing TOOLING lines.
- The forbidden words, scanned in the plan's added prose (RECORD.md, verdicts.md, decisions.md, repair/): none is used about a drawing. The five hits are data-sheet quotes, "for good", and the owner's own question in verdicts.md.
- Not run: `erc-control.sh` and `root-control.sh`, which were not asked for and were run at their tasks; the module's `replay.sh`, since its sheets are unchanged in git and its verify-root passes; `make check` at `boards/pt2399-core`, the pre-existing failure.


STRENGTHS

- **Reproducible.** The model, the 19 pages, the root and the project file reproduce byte for byte from a fresh `make draw`, and every recorded sha256 agrees with disk and with the commit each verdict names.
- **The root is held to its real drivers.** No stand-in reaches the assembled root. VINL and VINR are cleared by R107.2 and R112.2, and `root-control.sh` control 6 shows a cut stub failing.
- **The allowances are narrow and bound to what they excuse:**
  - `root_erc.py` requires each allowance to match exactly one excluded violation, and the exclusion count to equal the allowance count.
  - `kicad-pro.ts` keys a root label allowance only at the stub point `assemble-root.ts` writes. This was the Task 11b review's I1, and it is now control 8.
  - `verify-root.sh` requires the `.kicad_pro` to be what `kicad-pro.ts` regenerates, so a stale exclusion cannot outlive its item.
- **Construction-state scaffolding was removed when its reason ended,** as CLAUDE.md's "supersede means delete" asks:
  - the one-item allowance support, AWAITING_NETS, and the temporary codec allowances (CR-PEDAL-CODEC-VIN-AWAITING-ERC-AMENDED, CR-PEDAL-NETS-AMENDED);
  - `kicad-pro-refusals.test.ts`, deleted at Task 11b together with the refusal it tested.
- **The block tests cannot cite a line that no longer says what they cite it for.** `expectBlock` (`tests/circuits/h7-pedal-expect.ts:78`) requires each cited line to contain the quoted text, so a shifted `decisions.md` line fails loudly. I spot-checked the relay pin map (`jacks-byp.ts:67-72`) against `bypass-relay.md:97-101`, and it agrees.
- **`checkDefaultPopulation` fails rather than passing in silence.** It refuses a network with no PCM3060 instead of returning no findings (the Task 8 I1 fix). The variant exemption is held to exactly `VARIANT_PART_IDS` by full id (`tests/circuits/h7-pedal-population.test.ts:91-94`), which closes the carried Task 3 item.
- **The carried hierarchy-flags concern (Task 10) is fixed and tested:**
  - `modelPinNets` now keys a unit pin with `pinKey` (`draughting/pages/hierarchy-flags.ts:46-48`);
  - `tests/draught/hierarchy-flags-multi-unit.test.ts` holds it;
  - the pedal root, with its multi-unit U5 and four OPA1688s, verifies.


ISSUES

Critical: none.

Important

I1. RECORD.md does not list every ruling five pages rest on (Task 13, criterion 1).
- What was measured: for each block, I collected the ruling and decision ids cited by the block's source file, by its components' provenance, and by the `CR-PEDAL-SYMBOL-*` ruling of each symbol it uses. I compared them with the ids in that block's RECORD.md section (`build/review-coverage.ts`, `build/review-symbols.ts`; both scratch, untracked). These are missing:
  - **codec_sup** (RECORD.md:2056-2236): D20, D21, D22. `circuits/h7-platform/pedal/codec-sup.ts:4` says the block rests on "the owner-approved D20, D21, D22", and U_CVDD's provenance (:43) cites D22.
  - **in_fe** (:2811-2946): OWN-02, which gives C_RF's 100 pF (`in-fe.ts:48`, analog.md:167).
  - **jacks_byp** (:2640-2810):
    - OWN-03, the ESD part (`jacks-byp.ts:12`, :46);
    - R-13, the gate resistors R_RELAY_EN and R_BPD (:76-77);
    - R-37, Q_PFG pulling the relay gate low on PF_TRIP (:79). This is the bypass failsafe, and the pf and codec_sup sections do cite R-37.
  - **expr_ref** (:1865-2055):
    - D19, U_EXP as an MCP6001 follower (`expr-ref.ts:76`);
    - R-17 and R-19, the back-feed blocking network (:12, :53);
    - OWN-03, d_esd_tip (:60).
  - **fsw_led** (:1471-1596): CR-PEDAL-SYMBOL-DIODES, for the LEDs on `Device:LED` (WP7113ID; `pedal-parts.ts:147`).
- The other 14 pages and the root cover every id their sources cite.
- Every page has its measurement table, draft before and page after, so criterion 1's second half holds.
- Failure scenario: the owner overrides R-37 or R-13, or revises D19, and a reader looks in RECORD.md for which pages rest on it. jacks_byp and expr_ref do not appear, so the ruling's change is not carried to those pages. Task 13's checkbox would be ticked over an unmet criterion.
- Fix: add one linked line per id to each section's "The rulings this page rests on". This is text only, and no page's bytes change. Note that RECORD.md lists R-xx and D-xx items as rulings on other pages, and as "sources, not rulings" nowhere, so the omission is not a classification decision.

I2. The plan's execution record is not committed.
- Where: `docs/superpowers/plans/2026-11-12-h7-pedal-pages-execution/` holds only `task-2/write-project-symbols.ts`. Task 13, criterion 3, and CLAUDE.md ("a plan's record is committed beside the plan") require the record there.
- What: the ledger, about 70 briefs, reports and reviews, the rulings log (`progress.md` holds 30+ controller rulings with their costs) and this review exist only in the gitignored `.superpowers/sdd/2026-11-12-h7-pedal-pages/`.
- Failure scenario: the workspace is cleaned and the audit trail is destroyed. That trail includes the controller's correction to the owner about the DS12110 "renumbering" (progress.md:201) and the Task 12 round 1 stall.
- Fix: commit the record with a README saying it is not findings. progress.md:204 already says this is the next step; it is listed so it is not skipped.

I3. Two probes that a ruling cites as its measurement were never committed.
- Where:
  - `docs/h7-platform/decisions.md:2323` (CR-PEDAL-ROOT-MIDI-PIN4-ERC, "What was measured") cites "the review's `midi_probe2.py`".
  - `:2329` (its "Alternatives, not taken" (2)) cites "the review's `alt2_probe.py`, re-run at fix round 1".
  - `drafted/h7-platform/h7-pedal/RECORD.md:3346` cites `midi_probe2.py` as well.
- What: neither file is in the repository (`git grep` finds only those citations). Neither is in the plan workspace either. The Task 11b review ran them from a `t11b-review/` scratch directory (task-11b-review.md:43). progress.md:187 says "probes committed", but only `repair/tools/exclusion_key_probe.py` was.
- Failure scenario: the diagnosis (error against warning by pin count) and the measured rejection of alternative (2) are the grounds for keeping a root label allowance in the shared tools. When the owner names the MIDI connector, or a kicad-cli update changes the behaviour, nobody can re-run either measurement. CLAUDE.md: "A gitignored scratch directory is never the only copy."
- Fix: rewrite both probes under `drafted/h7-platform/h7-pedal/repair/tools/`, as `exclusion_key_probe.py` was (with a recorded-result check that exits non-zero on drift), and repoint the three citations. If that is not done, change the citations to say the probe was not kept and the measurement cannot be re-run.

Minor

M1. `as const` is used 19 times; the plan forbids `as`, and the module's final review removed the same construct (commit c6922f7d, its M7).
- Source:
  - `circuits/h7-platform/pedal-rulings.ts` (15 lines, e.g. :845, :862);
  - `pedal-population.ts:122`, `:139`;
  - `pedal/build.ts:124`;
  - `pedal/controls.ts:68`;
  - `pedal/jacks-byp.ts:52`;
  - `pedal/population.ts:150`;
  - `pedal/sai-iso.ts:39`.
- Tests:
  - `h7-pedal-jacks-byp.test.ts:65`, `:148`;
  - `h7-pedal-sai-iso.test.ts:35`, `:39`;
  - `h7-pedal-population.test.ts:18`;
  - `h7-pedal-fsw-led.test.ts:78`;
  - `h7-pedal-rulings.test.ts:163`;
  - `tests/draught/text-edits-mirror-justify.test.ts:57`.
- Fix: annotate the types (`readonly [...]`, `satisfies`) as c6922f7d did, or record a ruling that `as const` is not a cast under the plan's rule. Precedent treats it as one.

M2. Files at or over the size limit.
- `lib/kicad/symbol-library.ts` is exactly 500 lines (458 at 04ce50e). The plan says "under 500", and Task 1's carried minor was to split the readers before adding to it. `unit-pins.ts` was split out, but the file still reached the limit.
- `draughting/measure/kicad_sheet.py` grew from 666 to 695 lines; it was over the limit before this plan.
- `draughting/measure/selftest.py` is 581 lines, unchanged and pre-existing.

M3. The line-number citation regime the controller parked for this review is still in place.
- Where: 90 `decisions.md:<n>` citations across 19 files.
- What: progress.md:120 rules that "the final review replaces those citations with heading+quote lookups". In tests they are guarded, because `expectBlock` requires the quoted text, so a shift fails loudly. In source provenance (`pedal-rulings.ts` 8, `pedal-population.ts` 3) they are checked only for a non-blank line (`tests/circuits/h7-pedal-provenance.ts:38`, and the rulings test's `cited`). All 11 are correct today.
- Failure scenario: a later mid-file insertion into decisions.md moves them, and every test stays green while the provenance points at an unrelated line. This is the "tests that could not fail" case for these 11.
- Fix: cite the heading id (already resolved by `HEADINGS`) instead of the line, or require each provenance line citation to fall inside the heading it names.

M4. Stale "awaiting the controller" in RECORD.md.
- Where: `:254` ("drafted ruling" CR-PEDAL-CROSS-PAGE-POWER-DRIVERS), `:2619` ("both mechanisms await the controller"), and `:3272`, `:3279`, `:3281` (three root rulings "drafted at Task 11b, awaiting the controller").
- What: decisions.md records all of them as adopted on 2026-11-13.
- Failure scenario: a reader takes the root's flag rule and both exclusions as unratified.
- Fix: text only.

M5. `replay.sh` throws away akcli's stdout on failure.
- Where: `drafted/h7-platform/h7-pedal/repair/replay.sh:114` captures akcli's stdout in `$log` and, on a non-zero exit, prints only "its stderr is in ...". The module's copy is the same.
- What was observed: in this review's first replay, `akcli draw in_fe/02-wire.json --apply` failed with a 0-byte stderr file, so the message named an empty file and the reason was lost. A re-run alone passed. Whether the cause was the concurrent `bun test` is not diagnosed.
- Fix: write `$log` to `$err.draw.out` and name it in the failure ("Refusals teach").

M6. Five private copies of `withMpn` survive.
- Where: `pedal/pf.ts:33`, and likewise in `entry.ts`, `modsw.ts`, `prail.ts` and `ldo-vmid.ts`, beside the shared export at `pedal/build.ts:28`. This is Task 8's deferred minor.
- Fix: import the shared one and delete the copies (supersede means delete).

M7. Task 12's parked citation minors.
- open-items.md, DATASHEET-REVISIONS-RECHECK: "`interface-analysis-results.json` (3 citations ...)". Measured: 4 occurrences of Table 21, 22, 60 or 61, on 3 lines (55, 95, 130). Say which count is meant.
- The "Table 9, pp. 64 to 86" end page is stated as unconfirmed in the ledger, but the row does not say so. Mark it unconfirmed there.


DEFERRED MINORS: DISPOSITION

| Task | Deferred minor | Still stands? | Disposition |
| --- | --- | --- | --- |
| 1 | symbol-library.ts at 500 lines | Yes, 500 | M2 |
| 1 | duplicate control trips the table refusal first (`multi-unit.test.ts:170-175`) | Yes | Record |
| 1 | optical-compressor two-unit op-amps carry no symbolPins | Yes; any lowering refuses loudly | Record (TOOLING C6) |
| 1 | `symbolUnitPins`' kept `pinsOf` call needs a comment | Yes | Fix now (one line) |
| 1 | `unit-pins.ts:40` `table[key] ?? {}` reports a missing unit per pin | Yes; it still refuses, naming the pin | Record |
| 2 | provenance revision regex accepts "Review"; line check does not check that the line names the part | Yes | Record, with M3 |
| 2 | RESISTOR/CAPACITOR generic specs cite one part's parts.md row | Yes | Record |
| 2 | LCSC-mirror pin tables not compared by a reviewer (carried) | Not verified here either (see Declined) | Record as unverified |
| 3 | citation test checks only non-blank | Yes | M3 |
| 3 | CA-033 MIDI ferrites not cross-referenced in CR-PEDAL-POPULATION | Yes; covered by CR-PEDAL-MIDI | Record |
| 3 | Task 8's check exempts exactly VARIANT_PART_IDS (carried) | Closed: `h7-pedal-population.test.ts:91-94` | Closed |
| 5 | SHARED_NETS block lists are claims (carried) | Closed: the board test holds every shared net to two or more pins with all 19 blocks built (CR-PEDAL-NETS-AMENDED) | Closed |
| 5 | VOUT nets cite a ruling because of U+2212 | Yes | Record |
| 6 | R_5VA carries no MPN | Not a defect (G245) | Closed |
| 7b | `standInKind` called twice | Yes | Record |
| 7c | `lib_pins` refuses an oddly named sub-symbol | Yes; it refuses loudly | Record |
| 8 | per-block `withMpn` copies | Yes | M6 |
| 8 | MIDI_PIN4/5 sheet pins going nowhere (carried) | Resolved by CR-PEDAL-ROOT-MIDI-PIN4-ERC (PIN4) and warnings (PIN5) | Closed, but see I3 |
| 9a | pedal pages absent from drafted-render-binding (carried) | Resolved: `drafted-render-binding.test.ts` lists h7-pedal | Closed |
| 9c | M2, one-item allowance support | Deleted at Task 10 | Closed |
| 9c | M5, CODEC-10 note typed twice | Yes; held by `h7-pedal-codec-note.test.ts` | Record |
| 10 | hierarchy-flags raw unit pin name (carried) | Fixed (`hierarchy-flags.ts:46-48`, with a test) | Closed |
| 10 | M9, the commit message's part count | History | Record in the execution record |
| 11a | `on_row` helper copied per page's repair script | Yes; ruled self-contained | Record |
| 11b | no call-site test of the `slotObstruction` throw | Yes. `root-flags-edge-slot.test.ts:40-51` tests the function, not `rootFlagPlacements`' refusal | Fix now (one control) or record |
| 11b | verify-root depends on kicad-pro.ts accepting each board | Yes; both boards pass today | Record in TOOLING beside verify-root |
| 12 | DS12110 table citations wrong when written | Recorded as freeze blocker (9) in CONTRACT-FREEZE | Closed here; the freeze work owns it |
| 12 | Table 9 end page; interface-analysis-results citation count | Yes | M7 |


DECLINED TO JUDGE

- Every page's and the root's arrangement, placement and text: EVALUATING-DRAWINGS.md. I am not a qualified reviewer of a drawing, and all twenty are owner-approved. That includes the six sheet names whose text crosses a sheet box edge, which verify-root reports and never judges.
- The root's sub-sheet page numbers (2, 11, 22 ... 276): reported by `root_pages.py`, as on the module, and visible to the owner at approval.
- The pin tables read from LCSC mirror copies (Nexperia, ST, Kingbright, Epson, Murata), carried from Task 2:
  - I fetched no data sheet, so I did not compare them;
  - they remain the implementer's reading, accepted under progress.md:54's ruling;
  - the tests hold the symbols to `DATASHEET_PIN_NAMES`, not to the documents.
  - Whoever next fetches those documents should compare them.
- The 22 `lib_symbol_mismatch` warnings: recorded per part in RECORD.md, warnings by kicad-cli's own classification. The PMEG4030ER description trap is already recorded (RECORD.md:505-510).
- Whether the six freeze blockers can close: Task 12's scope; the row records the attempts.


ASSESSMENT

Ready to close: with fixes. Fix I1 to I3 (all documentation or committed scripts), and preferably M1, M3 and M4.

Reasoning:
- Every check asked for is green apart from the known pre-existing failure.
- The pedal and module roots verify.
- Every sha256 is consistent with disk and with the commits its verdict names.
- The project replays byte for byte.
- No shared-tool defect that changes a result was found.
What remains is that the record is incomplete:
- five pages' ruling lists;
- the execution record itself;
- two probe scripts behind a ruling's measurements.
