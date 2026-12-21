Task 10 report: the run, the report, the renders

Status: DONE_WITH_CONCERNS

Commits (pushed to origin feature/guitar-ml)
- 5357c103 CAD: the fit run end to end: drill-template proposal, report, renders
- 49a401ac SoundSketch fit model: first run on the Digi-Key part set

What was implemented

- `make soundsketch-enclosure PARTS=<set> [PUBLISH=1]` (make/cad.mk) runs `bun tools/soundsketch/enclosure.ts <set> [--publish]`. An unset PARTS is refused (exit 2, message names the file form). One run on the Digi-Key set took 42-44 s (printed by the run).
- Pipeline (tools/soundsketch/enclosure.ts): assemble on upstream's template, measure, judge; propose diameters (tools/cad/drill.ts); write the proposed template; re-assemble and re-judge on it (build/.../proposed/); decide every line; write the report; write the one-solid STEP; render; with --publish copy the report and proposed template to docs.
- Outputs in build/soundsketch-enclosure/digikey/: soundsketch-125B.step, soundsketch-125B-simple.step, tayda-125B-soundsketch-proposed.txt, fit-report.md, contact-sheet.png, views/*.png, proposed/.
- Committed: docs/soundsketch/enclosure/fit-report-digikey.md, docs/soundsketch/drill/tayda-125B-soundsketch-proposed-digikey.txt, docs/cad.md, docs/soundsketch/enclosure/README.md, docs/soundsketch/drill/README.md (rewritten), docs/soundsketch/README.md (pointer section).
- tools/cad/report.ts `writeReport(results, meta)`: the brief's meta plus date, reading, template, drill, proposedTemplate, rules, enclosureOpen. Order: header (fork commit, part set, date, reading) -> Drill template table (+ "What stands between this template and an order", each open item once with the lines it holds) -> count line -> Questions only you can answer -> Findings (each with its rows, still counted) -> one table per check for the rest, with an "omitted from the part's model" column on each row -> unmodelled parts -> layer overrides. `countLine` moved here; fit-run.ts uses it.
- tools/cad/drill.ts: `proposals`, `proposedTemplate` (only the diameter field of a changed line changes; position text kept byte for byte), `decideDrill`. Rules as the controller gave them; see deviation 1 below.
- tools/cad/fit-findings.ts: F1 (pot pins vs pads; the six POTn x pcb collisions attached), play-under-stack (check-2 face rows whose radial play is below Tayda's ±0.5 + PCBWay's ±0.075), spacing (template spacing rows + the SW1-3 x enclosure-body grazes), jack-premise (check-5 premise rows). Findings F1 and jack-premise carry an owner question with options.
- tools/cad/simple.ts `simpleAssembly` + py/simple_assembly.py: one-solid bodies kept, multi-solid bodies become their bounding box (same rule as the companions). On Digi-Key: K1, K2, POT1-6 boxed (printed by the run).
- tools/cad/render.ts + py/render_views.py (VTK off screen; enclosure see-through in outside views) + py/contact_sheet.py: face from above, end B, end D, side C, side E, cut along the length at X = 0. Rendered; not described or judged here.
- FitMeasurement gains `proposeDia`, `altPosition`, `finding`; FitResult gains `missing` (filled by judge).
- assemble takes `template` (AssembleOptions) and returns it; fit-checks `context` reads `a.template` (so the re-run checks the proposal).
- fit-reach F1 rows compute the hole position the pins-straight-in-pads build would need (`altPosition`), in face A's template frame.
- drill-check.py: fixed, not deleted (tests/cad/enclosure.test.ts runs it). With the pots on B.Cu it negates KiCad x as well as y (a 180-degree rotation) instead of mirroring; POT1->3, POT3->4, SW1->11, SW2->12, LED1->9, LED2->10 now match the 3D assembly; a test pins that. Comments in place.ts and the enclosure test updated.

Drill template result (Digi-Key, fork 3636d02d, reading half-body-height)
- Changed: line 9 and 10 (A, LED bezel A-660) 6.0 -> 7.7; line 14 (B, DC jack A-2237) 8.1 -> 12.0. Re-run on the proposal: each of those check-3 rows goes from fail to "not run" (only Tayda's drilled-diameter tolerance missing).
- Kept: none (no line has every row passing; Tayda's drilled-diameter tolerance alone stops check 3 on lines 1-14).
- Undecided: 1-8, 11-13, 15-18. Pots (1-5, 8): tab owner decision, play-under-stack, F1, missing M7x0.75 thread limits and min_pin_protrusion; the other position for each pot hole if the pins go straight into their pads is 1.3 mm away (top row y 42.969 -> 44.269, bottom row y 9.378 -> 8.078), reported, not chosen. Toggles (11-13): spacing (0.254 / 0.286), play-under-stack, and a check-6 FAIL: the toggle lugs end 0.037 short of the board's far side when raised to the face. Footswitches (6, 7): A-7904 thread_len and Tayda drilled diameter missing. Jacks (15-18): ferrule_shank_dia, nose_thread_len, jack-premise, the 2-degree axis row (no limit).
- Tab hole option runs 0.59 past the wall for POT1 (line 3) and POT6 (line 2), as the controller expected.
- Count line on upstream's template: 108 rows: 13 pass, 32 fail, 39 not run, 12 no limit, 6 provisional, 6 owner decision. On the proposal: 13 pass, 29 fail, 42 not run, 12 no limit, 6 provisional, 6 owner decision.

Owner questions (in the report's "Questions only you can answer"; not asked by me)
1. Confirm enclosure.json's allowed overlaps: 2 Daisy-socket entries and 4 PROPOSED LED-lead entries (LED1/LED2 into the lid, LED1 into J2, LED2 into J4). Options: confirm as is; confirm without the PROPOSED; amend.
2. The pot anti-rotation tab (6 rows): drill Alpha's Ø3 tab hole (template line given per pot; POT1 and POT6's would cut 0.59 into the wall root), remove the tab, or keep it with no hole (pot sits 1.2 lower; thread 3.0 against 2.7 still passes).
3. F1: with the boards already made, pins bent to the pads (holes stay) or pins straight in the pads (six pot holes move 1.3 mm, positions given), or another pot.
4. Builds: board held between the four jack ferrules, jacks tightened to the walls first, as the corrected design says? yes / no (say how).
5. A-5165 outer wall draft: drawn parallel to the inner wall, not dimensioned; confirm or say how it runs.
6. Missing datums listed with how many rows each stops: Tayda drilled-diameter tolerance (23), M7x0.75 thread limits (12), Neutrik ferrule_shank_dia (8) and nose_thread_len (4), Alpha and Dailywell min_pin_protrusion (6, 3), A-660 dimensions, A-7904 thread_len, A-2237 thread_len and body_len.
Also for the owner (plan step 5): import build/soundsketch-enclosure/digikey/soundsketch-125B.step (or -simple.step) into Onshape, and look at contact-sheet.png.

Tests and results
- `bun test tests/cad`: 196 pass, 0 fail (234.8 s).
- `bun run typecheck`: clean.
- `bun test` (whole repository): 5472 pass, 160 fail across 517 files (608 s). Every failure checked is an unbuilt tool in this worktree: the VeroRoute binary (72 errors), the krt routing engine (36), copperhead drafts, and assertions downstream of those. None is in tests/cad, and no test outside tests/cad imports tools/cad or tools/soundsketch/enclosure.ts. I did not confirm that the same 160 fail at the previous commit.

TDD evidence
- RED: `bun test tests/cad/report.test.ts` -> "error: Cannot find module '../../tools/cad/report.ts'", 0 pass 1 fail: expected, the module did not exist.
- GREEN: same command -> 11 pass, 0 fail (after one fix: the omitted-features test first matched the drill-table row, which also names the subject; the test now picks the check-table row, and the drill table's diameter is formatted as Tayda writes it).
- Tests: the report names the fork commit and part set; the drill template section comes before every check table; an unmodelled part appears; omitted features appear beside their part; "not run" and "no limit" are never counted as passes in the summary line; a missing datum is listed; kept only when every row passes; changed to the part's stated hole only when the re-run clears its row; a proposal without a re-run refuses; the proposed template changes only the diameter and keeps position text (B 8.1 0.0 7.0 -> B 12.0 0.0 7.0); another reading's position is reported, never chosen. fit.test.ts: need rows measure the shortfall and carry proposeDia; F1 rows carry finding F1, their POTn x pcb rows too, and an altPosition 1.3 from the hole. enclosure.test.ts: drill-check puts each of a left/right pair on its own hole.

Deviations and concerns
1. "Changed" cannot mean the check PASSES on the proposal: Tayda publishes no drilled-diameter tolerance, so no check-3 row on any hole can pass. A line is changed where the row fails at the old diameter and the re-run on the part's stated hole no longer fails it (it reads "not run", for that tolerance only); the report's "what decides it" cell says exactly that. The controller should confirm this reading of the rule.
2. Check 3's rows for a panel part's stated hole changed from "drilled minus need, at least 0" to "need minus drilled (shortfall), at most 0": under the at-least rule a hole drilled to exactly the stated size fails (a zero clearance is not above zero), which would condemn the part's own recommended hole. Measured values flip sign (1.7, 3.9); verdicts on upstream's template unchanged.
3. F1 alternative positions are new numbers derived by code from the pose (the shaft displaced 1.3 mm away from the pad row). They are reported as "other positions", never put in the proposal. They bear directly on the order: the boards are already made, so if the pins go straight in, the pot holes are 1.3 mm off.
4. Knobs are not in the Digi-Key part set, so the assembly has no knobs and check 1 cannot catch a knob collision (spec "What it checks"). Not changed here.
5. The Tayda face-tolerance finding (play-under-stack): every pot and toggle check-2 row fails on Tayda's ±0.5 alone. The report says plainly that this is worst-case drilling, not evidence a hole is misplaced, and no position fixes it.
6. The simple STEP boxes the pots and relays (their models have several solids), so in Onshape they appear as their bounding boxes.
7. The renders are drawings: shown to the owner, not described. Generated by VTK with the enclosure see-through (opacity 0.3) in the outside views.
8. docs/cad.md states the run is under a few minutes and prints its own time, rather than recording a figure.

Files changed
tools/cad/{assemble,drill,fit,fit-checks,fit-findings,fit-reach,fit-run,place,render,report,simple}.ts; tools/cad/py/{contact_sheet,render_views,simple_assembly}.py; tools/soundsketch/enclosure.ts; make/cad.mk; tests/cad/{report,fit,enclosure}.test.ts; docs/soundsketch/scripts/drill-check.py; docs/cad.md; docs/soundsketch/README.md; docs/soundsketch/drill/README.md; docs/soundsketch/drill/tayda-125B-soundsketch-proposed-digikey.txt; docs/soundsketch/enclosure/README.md; docs/soundsketch/enclosure/fit-report-digikey.md.

FIX ROUND 1 (commit 5a995623, pushed)

Status: DONE_WITH_CONCERNS

I1: drill.ts placeRows puts each row on the template lines of the parts it names, read off the rows that carry a hole for that ref. The J5/POT1 clearance (0.606 against 1.938, FAIL) is now on lines 3 and 16, and J9/POT3 on lines 4 and 18. Both appear in "What stands between this template and an order". Rows that reach no line are listed under a new heading, "Rows that bear on no template line" (today: the two provisional J6/J7 x daisy-seed rows). A test checks that every fail and not-run row's subject appears in the decision section, and that a row naming no part goes to the unplaced list. Measured alternatives (tools/cad/fit-alt.ts) re-run the geometric pass for the jack distances only:
- tab kept (pot 1.2 lower): POT1-J5 and POT3-J9 drop to 0 mm (the solids touch or overlap), so they would FAIL.
- F1 pins straight in: POT1-J5 and POT3-J9 stay at 0.606, so they would FAIL.
These are written into the tab option, the F1 other-position cell and the clearance row's note. Each is marked "measured with only this change, not judged as a row".
I2: the F1 option, the F1 meaning and the alternatives cell all say NOT CHECKED: the fit was not re-run at those positions; only the jack clearances were measured there.
Minor 3/4: decideDrill accepts a re-run row only if it passes, or if it is not run with missing exactly [tayda-drill-diameter]. The changed line says this is R21 and that "changed" is not a pass. Tests cover three cases: not run for the tolerance gives changed; not run for a missing datum gives undecided; no limit gives undecided.
Minor 5: the spacing row carries holes[] (every line in both groups), and placement uses it. A test covers this.
Minor 6: the line-14 row now says "NOT CHECKED: ... free depth behind hole 14 (check 7) is not run". The drill README says line 14 is the weakest of the three changes: check 7 is not run, body_len and thread_len are missing, and the build notes say the room is tight.
Minor 7: "8.0 pot hole". Minor 8: docs/cad.md timing reworded. The run now takes 61-62 s because of the two extra geometry passes, and the doc gives both figures.
Drill table, unchanged: lines 9 and 10 changed 6.0 -> 7.7; line 14 changed 8.1 -> 12.0; lines 1-8, 11-13 and 15-18 undecided.
Checks: tests/cad/report.test.ts 14 pass (RED first: the placeRows export was missing). bun test tests/cad: 199 pass, 0 fail (242 s). bun run typecheck: clean.
Concern: the tab-kept option now measures 0 mm between POT1/POT3 and their nearest jack. A least distance of zero cannot say how deep the overlap goes, and the report says so.

FINAL FIX WAVE (base 6d4cfd3d; commits c3552a34 code/tests, 52c33fc5 docs/report; pushed)

Status: DONE_WITH_CONCERNS

I1 G351: the pot generator no longer builds the tab, and the committed STEP is regenerated. GeneratedModel.asBuilt {decision G351} is the record. The part set carries "decisions" with the owner's words, plus "build": "G351" on POT1-6. part-set.ts refuses three cases: an uncited asBuilt model, a citation not in decisions, and a citation on a model not built to it (test). Deleted: the fit-owner tab code, the tab datums, and the fit-alt tab variant. The report has a "Your decisions this build follows" section, and its owner-decision rows went from 6 to 0. The spec (Each model is of the part actually ordered) and G351's pointer now name where it lives.
I2: Limit.stackMissing holds the contributors whose datum is absent, as MISSING. The jack clearance takes the seated height from riseOf's source: the toggle stack is now 1.938, it was 1.738 because it lacked the body+epoxy tolerance. Check 8 takes the insulator and pin heights. The silent "" model lookups there now throw.
I3: Check 3 now has upper bounds:
- Cover rows: the washer, nut or ferrule head must cover the hole with the part pushed to one side. The pots measure 1.5 and are not run (missing bushing-thread and tayda tolerances). The toggles measure 0.509, not run on tayda only. The jacks are not run (no ferrule_head_dia).
- Stated-hole panel parts (LED bezel, DC jack): an "oversize" row, not run because the part states no upper tolerance.
- Footswitch: a "nut covers" row, not run.
- New row "POTn hole N against the maker's stated mounting hole": Alpha Ø7.5 +0.2/-0 against 8.0 FAILS by 0.3 on all six pots. No diameter is proposed from it (stated in the row, the drill README and makerHole's comment).
I4: decideDrill holds every change back on any new fail in the whole re-run (any line, or a row on no line); tested. The report carries "Re-run on the proposed template: <count>" and each row whose verdict changed (tested).
I5: move_assembly.py + writeBuildState write soundsketch-125B-build-state.step, and the simple STEP and renders are made from it. The report header states the state, the offset (X 0.02, Y 0.13), the per-part raises and the boxed list (K2, K1, POT1-6). docs/cad.md and the spec say the same.
Minors: T8 KiCad model scale carried; no PROVISIONAL prefix on a failing overlap; `before` matched on check 3; part-set test without `as` casts; part-set.ts enclosure source text; tayda-drill-convention R17; cad.md Hammond/cad-models note and timing figure dropped; spec items 1-2, check 3, check 5 and outputs amended. fit-owner's re-derived cavity taper went with the tab code.
Counts: template 126 rows: 13 pass, 38 fail, 57 not run, 12 no limit, 6 provisional, 0 owner decision. Re-run: 13 / 35 / 60 / 12 / 6 / 0; only the three proposer rows changed (fail -> not run).
Drill table (unchanged): lines 9 and 10 changed 6.0 -> 7.7; line 14 changed 8.1 -> 12.0; the other 15 undecided. The proposed template file is byte-unchanged.
Checks: report/part-set tests went RED first (6 fails), then GREEN. bun test tests/cad: 205 pass, 0 fail (235 s). typecheck clean. make PUBLISH=1: 53 s.
Concern: the maker's-hole rows are new fails I added under I3's "the part's own stated hole tolerance". They say the template's 8.0 pot holes exceed Alpha's 7.5 +0.2/-0. Whether to act on that (smaller holes cost check-2 play) is the owner's call, and the report puts it on every pot line. Not done: Important 6 (coordinator's); the 10.35 typed datum and the three datum lookups (review minors left as is).

BUILD ORDER (G352) AND MAKER'S HOLE (R22) (commit a04d6a0f, pushed)

Status: DONE

A, G352: the owner's words are quoted verbatim in a new G352 entry at the end of docs/known-gaps.md, which has 0 control bytes (counted by script). The spec's "How the board sits" now:
- quotes build-notes.txt step 2;
- withdraws the jacks-first misreading;
- states the owner's order: top controls located across the face by the face-part fit, then the jacks with radial room in their holes (the check-2 jack rows), with the ferrules screwing on wherever the board puts them;
- records the board's height before the jacks go in as open.
Also changed:
- check-5 spec clause and the opening Intent sentence;
- code comments in fit-checks.ts, place.ts and assemble.ts;
- the check-5 row is renamed "body front to the wall's inner face, where the jack sits", with its note rewritten;
- the jack-premise finding: new title and meaning, and its question is now only what sets the board's height.
The report has no "tighten" left. The test asserts the finding is attached and the note has no "tighten".
B, R22 (RED first: the fit test failed with no row "…maker's recommended mounting hole"): makerHole rows are now no-limit findings. Each quotes the drawing title "PCB MOUNTING HOLE DETAIL" and points to "POTn bushing in hole N" and "POTn washer covers hole N" as the fit test. The mounting_hole_plus datum is removed, and the cite says it is a recommended layout. The spec's check-3 clause is narrowed to holes a maker states as a requirement, and the drill README is corrected.
Counts:
- template: 126 rows, 13 pass, 32 fail, 57 not run, 18 no limit, 6 provisional, 0 owner decision;
- re-run: 13 / 29 / 60 / 18 / 6 / 0.
Drill table (unchanged): lines 9 and 10 changed 6.0 -> 7.7; line 14 changed 8.1 -> 12.0; the other 15 undecided.
Checks: bun test tests/cad 205 pass, 0 fail; typecheck clean; make PUBLISH=1 took 52 s.

## G353 wave (pots seated by their pins) and the board-findings correction

Commit c9964fbf (pushed).

- G353 recorded at the end of docs/known-gaps.md with both owner quotes verbatim; control bytes 0 in 365444.
- Pot placement seats the pins on the pads (offset 17.3 = pad row 1.3 + Alpha 16); onPads records the footprint axis and decision G353. Part-set build is now a list; G351 and G353 both cited on POT1-6; refusal tests for missing, unrecorded and stray citations.
- The old-position failing row is the bushing collision with the template hole wall (check 1 POTn x enclosure-body, about 11.3-11.7 mm3); it carries proposeAt (hole carried by the axis displacement, from the model). The pins-to-pads row now passes (0) and is a board finding.
- Board findings (coordinator correction from the owner's question): rows between two board-mounted parts or a part and the board carry boardFinding, hold no line, are excluded from the new-fail rule, and have their own report section. J5/POT1 and J9/POT3 (0.606 against 1.938, FAIL) are there, not on lines 3, 4, 16, 18.
- Deleted: F1 finding and question, pins-bent option, altPosition / NOT CHECKED alternatives, fit-alt.ts, the alternatives column.
- Checks: bun test tests/cad 208 pass 0 fail; typecheck clean; make soundsketch-enclosure PARTS=digikey PUBLISH=1, 45 s.
- Template run: 126 rows: 19 pass, 26 fail, 57 not run, 18 no limit, 6 provisional, 0 owner decision. Re-run: 120 rows: 19 pass, 17 fail, 60 not run, 18 no limit, 6 provisional, 0 owner decision.
- Drill: lines 1, 2, 8 moved y 9.378 to 8.078; lines 3, 4, 5 moved y 42.969 to 44.269 (x unchanged, 0.0 text kept); 9, 10 changed 6.0 to 7.7; 14 changed 8.1 to 12.0; 6, 7, 11-13, 15-18 undecided.

## G353 review fixes (I1, I2, M1-M4, M6)

Commit c566eef8 (pushed).

- I1: boardRows (fit-reach.ts) classifies check-1 rows between board bodies by how each follows the board's height: board finding only when both are seated or both raised. J5/POT1, J9/POT3, J4/SW3, J2/SW3 now bear on side-hole lines 15-18 (not the pot lines) and count in the new-fail rule; J2/LED1, J4/LED2, J6/J7 x daisy-seed and the six pins-to-pads rows stay board findings. Fit test rewritten to the faithful rule.
- I2: each changed line lists the rows that still fail at the new position with values (pot lines: check 2 axis to hole, about 0.07-0.11 mm against the -0.075 effective limit, play-under-stack) and says "changed" is not a pass; the report labels everything below the drill section as measured on the original template.
- M1: the re-run's template-spacing rows are printed (pot rows 0.161: 36.191 against 36.352).
- M2: assertOnPads reads the pads every run and refuses an onPads part whose pins miss them; test with pads shifted by 1.3.
- M3: mmOf refuses a proposal with neither diameter nor position.
- M4: requireBodies refuses a body the geometry pass did not load; a collision absent from the re-run is not cleared when one of its bodies has no solid. Tests for both.
- M6: G351/G353 decision texts and the G353 known-gaps entry corrected (control bytes 0 in 365919).
- Checks: bun test tests/cad 214 pass 0 fail; typecheck clean; make PUBLISH=1 run. Template 126: 19/26/57/18/6/0; re-run 120: 19/17/60/18/6/0. Drill table unchanged: 1, 2, 8 y 9.378 to 8.078; 3, 4, 5 y 42.969 to 44.269; 9, 10 6.0 to 7.7; 14 8.1 to 12.0; rest undecided.
- Not addressed: M5 (knobs unmodelled, not listed) was not in the coordinator's list of minors to fold in.
