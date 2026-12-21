# Final re-review: fix wave 6d4cfd3d..52c33fc5

Scope: Important 1-5 and the cheap minors in final-review.md; the fix diff only. Important 6 belongs to the controller and is out of scope. This review was read-only. I ran `bun test tests/cad/report.test.ts tests/cad/part-set.test.ts` (32 pass, 0 fail) and did not re-run the full CAD suite or `make soundsketch-enclosure`.

Alpha's datasheet: I fetched https://static.rapidonline.com/pdf/571098_v1.pdf. Its sha256 is 95660142b0fb10d5…323c, which matches the hash in generated-parts.ts, so it is the same copy. I found no copy cached in the repository's gitignored trees. I rendered p.3 and read the RV16AF-41 row.

### Finding Verdicts

**Important 1, G351: ADDRESSED.**
- The generator no longer builds the tab. TAB_R, TAB_W, TAB_H and TAB_PROUD are gone with their union, and the committed STEP is regenerated.
- `GeneratedModel.asBuilt {decision: "G351"}` records the change. The part set carries `decisions` with the owner's words verbatim, and `"build": "G351"` on POT1-6.
- `checkBuild` (part-set.ts) refuses three cases: a model used without its citation, a citation not recorded in `decisions`, and a citation on a model that is not built to it. tests/cad/part-set.test.ts tests all three, and they pass.
- The tab code is deleted: `tabDatums`, `tabOnFace`, `tabDecision`, the five tab datums, the "tab" variant in fit-alt.ts, and fit-owner's re-derived cavity taper. A grep finds no live tab code. The only remaining tab text is the record of the omission and the synthetic generic owner-decision fixture at fit.test.ts:110, which is legitimate.
- The report has 0 owner-decision rows and a "Your decisions this build follows" section quoting G351.
- G351's pointer in known-gaps.md now names the part set and `asBuilt`. The spec quotes the decision. The pointer is no longer false.

**Important 2, missing contributors: ADDRESSED.**
- `Limit.stackMissing` is added. `missingOf` and `judgeOne` include it, so a row that would pass on its known contributors reads "not run" with the contributor named under MISSING. A row that fails on its known contributors still fails, which is correct. `cleared()` in drill.ts cannot pass such a row as R21, because R21 requires the missing list to be exactly `[tayda-drill-diameter]`.
- `jackClearanceLimit` now takes the height from `seated()`, the same source `riseOf` uses. The toggle rows are now stack 1.938, up from 1.738, and still pass at 4.667 and 4.704.
- check8 lists the insulator height and the pin length as MISSING when absent.
- Both `?? ""` model lookups now throw.
- A report.test.ts case shows a passing row with stackMissing becoming "not run" with the item named.

**Important 3, oversized holes: PARTLY ADDRESSED. One new false fail; see Judgement 1.**
- Cover rows were added: pot washer, toggle nut, jack ferrule head, and the footswitch nut (this last one not run).
- Stated-hole panel parts (A-660, A-2237) get an "oversize" row that is not run because the part states no upper tolerance.
- Together these meet the review's criterion: an oversized hole is never a pass by default.
- The added `makerHole` row is the problem. See Judgement 1.

**Important 4, whole re-run: ADDRESSED.**
- `newFails` is now computed over the whole re-run against every fail before, so any line and any unplaced row count.
- The test covers a new fail on another line, a new fail on no line, and the clean case.
- The committed report carries the re-run's count line (126 rows: 13 pass / 35 fail / 60 not run / 12 no limit / 6 provisional / 0 owner decision) beside the template's (13/38/57/12/6/0). It also lists the three verdicts that changed, all fail → not run. These agree with the implementer's figures.
- The `before` lookup is now restricted to check 3.

**Important 5, STEP and render state: ADDRESSED.**
- `writeBuildState` reuses `buildStateMoves`, which is the same `context` + `faceFit` + `buildMoves` path that `measureFit` uses. `move_assembly.py` refuses a move that names an unknown body.
- The simple STEP and the contact sheet are made from the build-state STEP.
- The report header states the state, the offset (X 0.02, Y 0.13), the raise of each part (toggles 2.37, pots 1.32), the boxed list (K2, K1, POT1-6) and the path.
- docs/cad.md and the spec say the same.
- The jack-centred `soundsketch-125B.step` is still written. The header names the build-state file explicitly, so this does not mislead.

**Cheap minors.** Fixed:
- KiCad model scale is now carried (board.ts reads it, apply-models.ts uses it).
- A failing overlap no longer carries the PROVISIONAL prefix.
- `before` is matched on check 3.
- The part-set test no longer uses casts; it uses type guards instead.
- part-set.ts:142 names the enclosure source correctly.
- tayda-drill-convention.md now says the size came from Hammond's STEP in an earlier reading.
- cad.md has the Hammond/`make cad-models` note, and the timing figure is dropped.
- The spec's items 1-2 and check 5 are amended.

Moot: report.ts:145 (no owner-decision rows remain). Left as is and acknowledged by the implementer: the typed 10.35 datum, the three datum lookups, and report.ts:173. These are low-value and acceptable.

### The judgements

**1. makerHole: Alpha's Ø7.5 is a recommendation, not a fit limit. The row should be "no limit" with a note, not "fail".**

How Alpha presents it (571098_v1 p.3, RV16AF-41 row):
- The Ø7.5 +0.2/-0 bushing hole and the Ø3 +0.2/-0 tab hole 7.8 beside it appear in a drawing titled **"PCB MOUNTING HOLE DETAIL"**, together with the 3-Ø1.2 pin holes 16 below.
- It is the maker's layout drawing for the holes to make. No note says a larger hole does not fit, and nothing else on the page states a fit condition for the bushing hole.
- The +0.2/-0 band is the tolerance on that recommended layout, drawn as a pair with the tab hole that locates the anti-rotation tab.
- G351 removes that tab, so the pairing that a tight bushing hole serves no longer applies.

The fit conditions an oversized hole actually affects are:
- the bushing passing the hole (lower bound, already a row);
- the washer or nut still covering the hole with the bushing pushed to one side. That is the new cover row: Ø12 washer, far edge 4.5 from the axis, margin 1.5. It is not run only for the Tayda diameter and bushing-thread tolerances.

Those rows are the published-source test. The cover row is the honest upper bound.

Does the fail mislead? Yes, and in exactly the way the purpose statement warns about ("a false fail sends him to change a fine hole"):
- All six pot lines list "maker's stated mounting hole: FAIL, 0.5 mm against 0.2" under "what would settle it".
- The drill README says the 8.0 is "0.3 over the largest hole Alpha's own mounting detail **allows**". Alpha's sheet does not say "allows".
- The fail contradicts the check-2 rows. Those fail the same holes for too little play, so the report now fails 8.0 both for being too big and for giving too little play.
- With `decideDrill`'s kept-only-if-all-pass rule, this fail keeps every pot line undecided permanently, even after F1, play-under-stack and the thread tolerance are settled. It also proposes no diameter to escape it, so nothing on the report could ever clear it.
- It adds 6 of the 38 template fails.

The cite also paraphrases Alpha's label as "mounting hole detail", which hides that Alpha titles it "PCB MOUNTING HOLE DETAIL".

What the row should be:
- **no limit**: measured 0.5 over Alpha's recommended Ø7.5 (+0.2/-0), from the "PCB MOUNTING HOLE DETAIL" (quote the title verbatim) that pairs it with the Ø3 tab hole G351 makes unneeded; the fit of an oversized hole is judged by the bushing row and the washer-cover row.
- It should not be "not run", because nothing is missing; it is a finding.
- The README sentence should change in the same way.

The spec amendment's clause "where the maker states its panel hole with a tolerance, the hole against that tolerance" should be narrowed. It should apply to a hole the maker states as a fit requirement, for example a panel cut-out with "max" or "must not exceed". Alpha's layout recommendation is not that.

If the controller considers this a judgement call, it is a candidate owner question. But the datasheet's own framing answers it, so I would not raise it.

**2. G351 end to end: complete.** It is built without the tab, cited where the tool reads it (the part set against `asBuilt`, checked at load), its three refusals are tested, and the dead code is deleted. See Finding Verdicts.

**3. MISSING, never zero: complete through to the verdict and to R21.**
Minor: the toggle's seated height enters the stack as one ISO-m contributor on the sum body+epoxy (iso2768m on 8.14 → ±0.2). Stacked separately, those two drawn dimensions would add slightly more, roughly +0.1. That does not move any verdict at 4.667 against about 2.04.

**4. Drill decision and re-run counts: complete.** As stated above. The committed counts are internally consistent: the 3 rows that changed account exactly for fail −3 and not run +3.

**5. Build-state outputs: complete.**
Minor: the stated X/Y offset is read from the first moved body, and "raised" is computed as `v[2] > 0`. Both rely on the face-part fit having no Z component and the rises being pure +Z. That holds for `buildMoves` as written. Nothing asserts it.

**6. Hygiene: clean.**
- No private-repository name anywhere in the diff.
- Neither commit has Co-Authored-By, Claude or session lines. A grep hit on "generated with" is the prose "regenerated with PUBLISH=1".
- Files changed in this wave are under 500 lines; the largest code file is fit-checks.ts at 422. docs/known-gaps.md is the register and exempt.
- No `as Type` casts. One new `as const` const-assertion in `coverRow` (`check: 3 as const`, `"mm" as const`) follows the file's three existing uses. A const assertion is not a type cast; I flag it only for visibility.

### New Breakage in the Fix Diff

- **Important: the makerHole rows (fit-checks.ts `makerHole`, 6 rows) are a false FAIL on every pot line of the deliverable**, as set out in Judgement 1. They overstate Alpha's recommendation as a limit, contradict the check-2 rows, and permanently block "kept" on lines 1-5 and 8 with no exit the tool can offer. The fix:
  - give the row no limit, with the note above;
  - quote Alpha's drawing title in the cite;
  - reword the drill README bullet;
  - narrow the spec's check-3 clause;
  - update the fit.test.ts expectation (`maker.verdict` "fail" → "no limit");
  - regenerate and re-publish the report.
- Minor: the toggle height tolerance is taken as one contributor on the summed body+epoxy (Judgement 3).
- Minor: the offset and raise in the build-state header rest on unasserted assumptions (Judgement 5).
- Minor: the pot's washer_od is cited from the RV16AF-10 drawing ("same bushing"). This is disclosed in the cite; acceptable, noted for the record.

### Verdict

**Findings remain open:**
- **Important 3**: the cover rows meet the criterion, but the added maker's-hole rows introduce a false fail on all six pot lines. They should become a no-limit finding and the report should be re-published.

Important 1, 2, 4 and 5, and the cheap minors, are addressed with no other new Critical or Important breakage.
