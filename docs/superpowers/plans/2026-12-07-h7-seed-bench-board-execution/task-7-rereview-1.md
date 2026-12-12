Re-review, Task 7 fix rounds 1 and 2 (a8d5decc..0c9dd02e)

Finding verdicts

- I-1 (heights cover about 218 of 319 parts) - ADDRESSED. PART_HEIGHTS now covers every footprint on the board: a coverage script run against the populated board (319 footprints) finds none missing from PART_HEIGHTS. OPEN_HEIGHTS is `{}` (heights.ts, near line 196 of the new file). Per ruling:
  - R8: chip MPNs cite fetched sheets with page and drawing (heights-smd.ts:50-85); the two fork THT entries (C_Disc 15.49, R_Axial 2.6) cite KEMET, TDK, Vishay and YAGEO (heights.ts:154-168); unnamed passives are marked UPPER BOUND (heights-smd.ts:90-109) and decisions.md states the later part must not exceed the bound (CR-BENCH-HEIGHTS-R8).
  - R10: 0603 capacitors take Samsung 0.90, with the Murata part's maximum stated unread, its 0.8 nominal cited as under the bound, and the entry to be raised if the sheet says more (heights-smd.ts:90-93; decisions.md CR-BENCH-HEIGHTS-R10).
  - R11: the ground loop is Keystone 5001, 4.6 above and 1.4 below (7.6-4.6 = 3.0 trimmed to 1.4), 1.0 mm hole matching the drill (heights.ts:170-173; parts.ts GROUND_LOOP mpn "5001"; decisions.md CR-BENCH-GROUND-LOOP).
  - Test pin: tests/circuits/h7-seed-bench-heights.test.ts:525-531 pins OPEN_HEIGHTS empty and no open body on the board. Every entry cites a fetched document (:533-540). All 462 tests in tests/circuits/h7-seed-bench-*.test.ts pass (run here).
  - Arithmetic: I recomputed the quoted figures against the text as quoted in each source string, and they are consistent. Examples: 0.350+0.260 = 0.610 in = 15.49 mm; 4.0+1.6 = 5.6; 5.8+0.3 = 6.1; 0.45+0.10 = 0.55; 0.55+0.10 = 0.65; 0.80+0.10 = 0.90; 0.85+0.15 = 1.00 and 1.6+0.20 = 1.80 for the 1206 case.
  - Limit: none of the cited PDFs is on disk here, so I could not compare the quoted passages to the documents themselves. Only the consistency of figure to quoted text is verified. sources.ts records each sha256 (truncated) and URL.

- m-2 (pair face refusal names pad positions) - ADDRESSED. seed.ts: `pads` is computed before the face check, and the face refusal includes `(${pads})` (diff hunk at seed.ts:236-254). New test "the face refusal names the pads' positions (R9)" in h7-seed-bench-seed.test.ts asserts the exact pad text. Decisions R9 is recorded.

- m-4 (RECORD.md stale project-file sentence) - ADDRESSED. RECORD.md:47-51 now says the pages' .kicad_pro (b114d7ad...) is the file the verdict cites and that it is no longer the committed file. The committed file is the same with board settings, sha 974f3f02...65eb8ec, and line 55 says the change is not covered by the verdict.

Specific checks

- GROUND_LOOP mpn change did not change any .kicad_sch byte. The fix diff touches no file under drafted/ other than RECORD.md. shasum of all 14 sheets equals the 14 hashes in RECORD.md:32-45 (root 51e9023d..., power 5e14eb34..., ..., io fca26b4e...).
- Rulings R8, R9, R10 and R11 are recorded in docs/h7-seed-bench/decisions.md.
- Box version untouched: no change under circuits/h7-seed-prototype in the diff, and the bench has no import from it.
- No any, as-casts or @ts-ignore in the added lines. The only grep hit was the word "as" in a comment. Files are under 500 lines (heights.ts 200, sources.ts 98, decisions.md 387).
- TDD RED: this is claimed in the report. I did not re-derive it.

New breakage in the fix diff

None Critical or Important.

Minor:
- The heights test pins OPEN_HEIGHTS empty, but it does not itself assert that every board footprint has a PART_HEIGHTS entry. A footprint missing from both records would not be caught by that test. It would be caught only if tools/pcb/height-check.ts refuses a footprint with no entry. I did not confirm that path, and my coverage script showed none missing today. Suggest one added assertion over readBoardFootprints.
- The 0603 capacitor bound (0.90) rests on the Samsung family. C44 and C45 (Murata GRM188R71H104KA93D) are admitted by nominal only. This is disclosed in the source string and in R10, so it is a known risk, not a defect.

Deferred (out of scope)

- Several documents come from distributor or mirror copies (chipdip, Farnell, CERN, sic-components, MAN Turbo). They are labelled as such in the registry. The sheets are not re-verified against the manufacturers' current revisions.
- The SOT-23 entry (Q2, AO3400A) takes the larger of two AOS outlines, because the sheet does not say which package outline applies. This is disclosed.

Verdict

Fix round: all three findings addressed; no new Critical or Important breakage.
