# Final whole-branch review: SoundSketch enclosure 3D fit model

Range: b8ee915a..HEAD (HEAD = 6d4cfd3d, one commit past the dispatched 5a995623: the owner-decision entry G351 in docs/known-gaps.md).
Reviewed in passes: the deliverables the owner reads (fit report, drill README, proposed template, docs/cad.md), then the decision path (fit.ts, drill.ts, report.ts, fit-run.ts, fit-checks.ts, fit-reach.ts, fit-owner.ts, fit-face.ts, apply-models.ts, part-set.ts, vendor.ts, tools/soundsketch/enclosure.ts), then the spec, the ledger and the rulings.

## What I ran (each a check that could fail)

- `make soundsketch-enclosure PARTS=digikey` (no PUBLISH), 60 s. Regenerated `fit-report.md` is byte-identical to `docs/soundsketch/enclosure/fit-report-digikey.md` except line 14, the proposed-template path (build/ vs docs/), which is expected for a run without PUBLISH=1. The regenerated proposed template is byte-identical to `docs/soundsketch/drill/tayda-125B-soundsketch-proposed-digikey.txt`. Console counts: template 108 rows (13 pass, 32 fail, 39 not run, 12 no limit, 6 provisional, 6 owner decision); proposal 13/29/42/12/6/6. The only difference between the two is the three check-3 rows moving from fail to not run.
- `bun test tests/cad`: 199 pass, 0 fail, 19 files (240 s), in this worktree with .tools/cad, the fork and the vendor cache present.
- `bun run typecheck`: clean.
- `bun test tests/document-control-bytes.test.ts tests/not-source.test.ts`: 11 pass. I did not run the whole repo suite (see "Declined to judge").
- Greps: no private-repository name / "ported from" / "adapted" in the diff or in commit messages; no Co-Authored-By/Claude lines in commit messages; `.tools/` and `build/*` are gitignored; no third-party STEP committed (cad/models/generated and simple are this repository's own generators' output).

## Strengths

- The verdict vocabulary holds from end to end. `judgeOne` (fit.ts:180-210) cannot turn a missing tolerance or a missing limit value into a pass: a row that fails on the contributors it knows still fails, and otherwise it is "not run". `countLine` counts the six verdicts separately and says which ones are not passes. `decideDrill` marks a line kept only when every row on it is `pass`. `judgeOverlap` cannot pass a PROPOSED entry, or any entry while `status` is unconfirmed. I found no path anywhere from not run, no limit, provisional or owner decision to pass, to kept, or to a count of passes.
- R21 is enforced in code rather than in prose. `cleared()` (drill.ts:179) accepts only `pass`, or `not run` whose single missing item is `tayda-drill-diameter`. The changed rows say so in the report, and line 14 names the check-7 room it does not check. `placeRows` sends every row that reaches no line to "Rows that bear on no template line", so a failing row cannot drop out of the drill decision unseen.
- The proposed template changes only the diameter field and keeps every other byte (checked with od). It is written from the decided changes, not from the raw proposals (enclosure.ts:99-101).
- ISO 2768-m lives in one table (iso2768.ts), used by tolerance.ts and check-model.ts. The enclosure is read from one spec (cad/enclosures/tayda-125B.json) by both the Python generator and the TS checks. `innerHalfWidth` is the single TS copy of the cavity taper, and it is tested against the built body.
- The spec's "How the board sits" amendment agrees with the code. The build state moves every board-borne body by the face-part fit offset and raises the pots and toggles by their rise (fit-reach.ts:47-56). Check 5 reports the body-front gap as a no-limit finding row, and the engagement of the tensioned ferrule. The report's figures (3.897-3.973 gap, 2.615-2.692 engagement) match the amendment's "3.90-3.97" and "2.6-2.7".
- The refusals teach. Missing datums name the file to record them in. A manual-download vendor entry names the URL, the destination and the expected sha256.

## Issues

### Critical

None.

### Important

1. **G351 (the owner's decision, in HEAD) is carried into nothing, and its pointer is false.**
   - Where: docs/known-gaps.md G351 says *"Where it is recorded for the tool: docs/superpowers/specs/2026-12-20-soundsketch-enclosure-3d-design.md and the fit report"*.
   - What is wrong: neither file records it. The spec never mentions tab removal. The committed report still carries six "owner decision" rows and asks the tab question with all three options (fit-report-digikey.md:91-105). The model still builds the tab (fit-owner.ts, generated-parts.ts tab datums).
   - Why it matters: the report re-asks a question the owner has answered. CLAUDE.md treats a dead pointer as defeating the record ("A dead pointer here defeats the whole paragraph").
   - Fix: record the decision where the tool reads it. Either a part-set or enclosure.json field "pot tabs removed (G351)" that makes fit-owner emit the remove-the-tab consequence as the build state, or at minimum the spec. Then re-publish the report. The drill decision for lines 1-5 and 8 stays undecided either way, because F1, play-under-stack, the bushing-thread tolerance and min_pin_protrusion remain open.

2. **The incomplete tolerance stack on passing jack-clearance rows: the toggle's height contributor is dropped without a word.**
   - Where: fit-reach.ts:69-74 (`jackClearanceLimit`).
   - What is wrong: the part's height tolerance enters the stack only when `mounting_face_height` exists. The toggle (dailywell-1ms3t2b1m1) has no such datum; its rise comes from `body_height` instead (`riseOf`, fit-reach.ts:37-41). So "J4 to the nearest face part (SW3)" and "J2 to ... (SW3)" PASS (report line 224: stack 1.738, no toggle contributor). These are the passing rows on lines 13, 15 and 17.
   - Same pattern: check 8 (fit-reach.ts:225-234) drops the socket-insulator and pin contributors when their datums are absent. `c.set.board[s.on[0] ?? ""]?.model ?? ""` is itself a silent fallback.
   - Why it matters: the spec says *"A contributor with no published tolerance is a loud gap in the report, not a zero."* The margins today (4.667 against 1.738) would survive a 0.2 contributor, so no verdict changes now. The code path is still a pass on a stack known to be incomplete.
   - Fix: take the tolerance from whichever datum `riseOf` used, and make an absent one a missing item rather than an omission.

3. **Check 3's "shortfall at most 0" passes any oversized hole, and the planned second part set lands on exactly that case.**
   - Where: fit-checks.ts:218-227.
   - What is wrong: the row measures `need - drilled`, so a hole larger than the part's stated hole always clears it. Only the missing Tayda diameter tolerance holds it back from pass, and from "kept" once that tolerance is known. The bushing rows (`at least 0` on `drilled - bushing`) behave the same way, and so does check 2 (more play, more pass).
   - Why it matters: the spec names the template-fitting 3 mm LED and bezel (A-261/A-661) as an expected part set. If that bezel's hole is smaller than 6.0, or than the proposed 7.7, the line reads "undecided: only tayda-drill-diameter missing". Nothing says the hole is too big for the bezel's flange or nut. The facility exists to keep a wrong hole off the order.
   - Fix: hold a stated-hole part to the stated hole two-sided (`|need - drilled|` at most the published tolerance), or add the flange/nut cover as its own row that is not run when its datum is missing. This is also a spec gap: check 3 states only the lower bound.

4. **The drill decision looks only at the changed line's own rows, and the re-run's results never reach the committed report.**
   - Where: drill.ts:193-210 compares `after` rows placed on that line only. A change that makes a row on another line fail, or an unplaced row fail, does not stop "changed". The report is written from `results` (the original template). The re-run's count is printed to the console only.
   - Why it matters: today the re-run differs only in the three proposer rows (fail 32 to 29, not run 39 to 42), so the output is right. But docs/cad.md and the report tell the owner that a change is kept only where the re-run clears it, and the committed record holds no evidence of what the re-run found anywhere else.
   - Fix: fail the change on any new fail in the whole re-run. Add the re-run's count line, and any row whose verdict changed, to the report.

5. **The STEP for Onshape and the renders are not in the build state the checks measured, and nothing says so.**
   - What is wrong: `a.step`, `soundsketch-125B-simple.step` and the contact sheet come from the assembly in the jack-centred pose, with the pots and toggles seated on the board. The checks measure a moved copy: the board shifted by the face-part fit, and the pots raised 1.32 and the toggles 2.37 to the face (buildMoves, measureGeometry `moves`).
   - Why it matters: the spec makes the STEP the owner's independent check. In Onshape he will see pots short of the face and a board offset that the report does not describe. The simple STEP also boxes all six pots and both relays into bounding boxes, and that list is printed on the console only.
   - Fix: export the build-state assembly, or state in docs/cad.md and the report header which pose the STEP is in and the moves that turn it into the measured state. Put the "boxed" list in the report.

6. **The plan's execution record is not committed.**
   - What is wrong: `docs/superpowers/plans/2026-12-20-soundsketch-enclosure-3d-execution/` does not exist at HEAD. The ledger (progress.md line 5) says it is mirrored and committed.
   - Why it matters: CLAUDE.md requires it whenever a plan produces rulings and reviews. This one produced 21 rulings, 10 task reviews, and owner decisions quoted verbatim in the ledger (R12, R16, R17), several of which exist nowhere else in the repository.
   - Fix: commit it before merge, with the README saying it is not findings. The ledger also names the private source repository's local path (progress.md line 6). **Strip that line before committing**, because the repository is public.

### Minor

- docs/soundsketch/drill/tayda-drill-convention.md, owner quote paragraph: *"a face's size is measured (here, from Hammond's 1590N1 STEP)"*. This is stale since R17: sizes now come from the A-5165 datasheet, as the same file says further down. The file contradicts itself.
- docs/cad.md tells a reader to run `make cad-models`. `vendor.ts --all` throws on the manual-download Hammond entry in a fresh clone, so `generated.ts` and `simple.ts` never run after it. tests/cad/enclosure-measure.test.ts also needs the hand-downloaded zip. This fails loudly, which is correct, but cad.md should say that the Hammond zip must be placed by hand and that only the comparison test needs it.
- docs/cad.md "42-44 s measured, 62 s": a figure in prose that the run already prints ("took N s"). Drop it.
- The spec still says, in "SoundSketch-specific parts" 1-2, that side letters and axes are "not yet confirmed" and that Hammond may replace Tayda. Check 5's line still reads "the jack's front against the inner wall". All three were superseded by R16/R17 and by the amendment. Only "How the board sits" was amended.
- part-set.ts:142: *"the enclosure comes from enclosure.json"*. The enclosure comes from cad/enclosures/tayda-125B.json. docs/soundsketch/enclosure/enclosure.json holds the overlap rules.
- report.ts:173: the enclosure-open question's options are fixed to "say how the outer wall really runs" for every `not_dimensioned` item. report.ts:145 takes the shared owner-decision question text from rows[0] (POT5's hole 8) for all six pots.
- fit.ts:156-159: a `fail` row's limit source starts "PROVISIONAL (...)" (the POTn x pcb and SWn x enclosure-body rows). A fail that reads "provisional" is confusing; keep the prefix for rows that are actually provisional.
- fit-checks.ts:303 types `iso2768m:10.35` (the Neutrik front_face_from_pin_centre datum) instead of reading it. place.ts:60 also types 10.35, but a test ties that copy. fit-owner.ts:70 re-derives the cavity taper along Y beside `innerHalfWidth`, and no test checks it against the built body.
- Three datum lookups: `datum` in assemble.ts:119 and in place.ts:257, and `datumOf` in fit-checks.ts:45.
- tests/cad/part-set.test.ts:31 and :107 use `as` casts, which the user's global rule forbids even in tests. Use a type guard.
- drill.ts:198: `before = rows.find((r) => r.subject === p.subject)` does not restrict to check 3, unlike `proposer`.
- Process breaches are recorded and cannot be fixed now: `sed -i` (Task 8), and Python string-replace edits (Tasks 9 and 10) instead of Edit/Write. TDD RED was skipped and replaced by mutation checks (R7 pattern, Tasks 2, 4, 6, 7, 8).

## Triage of the ledger's deferred minors

Fix before merge:
- T8 "KiCad model scale forced 1": apply-models.ts:97 writes `scale: [1,1,1]` for every kept KiCad model, while board.ts reads each model's scale. That is a silent override outside tests. Carry `m.scale`, or refuse a scale other than 1.
- T9 "datumCite/missingReason silent fallbacks": verified fixed (both throw now).
- T9 "provisional passes counted": verified fixed (fit.ts:165, countLine).
- T10 "tab-kept option lacks 'rest of fit not re-run'" and "F1 question does not say straight-in still fails POT1/POT3": the F1 table now says NOT CHECKED, and lines 3-4 say "it would FAIL". The tab-kept options are moot after G351 and go away with Important 1.
- T3 "stale test title 'three manufacturer parts'": verified gone.

Can stay (record beside the code where it is not already):
- T1 (all five): spawn error, Windows env case, untested stamp branches, tmp dirs, CAD_PYTHON version.
- T2: no check-model CLI; `triple()` KiCad-default fallback (this is KiCad's file-format default; add the comment); onSmdPad throwing on a rotated SMD pad (loud); seat default 0 (documented in the header and loud on mismatch); ISO-m seat tolerance.
- T3: extracted .step is re-extracted on every call (vendor.ts:202-204), so it is effectively fixed; rejected entry keeps its datums (lookups go by model name, so the rejected daisy-seed is never read).
- T4/T5: knob envelope, LED stand-ins (labelled), led.py docstring still naming A-7956 (fix when next touched), companions overstating volume (do not use them for volume), the panel-part quote check accepting a quote from any cited file.
- T6: lid_mm and comparison hand-typed; PlacedHole nominal origin; shared-edge basis (removed by R15/R16).
- T7: kicad branch of resolveModel untested; K1/K2 relay height from memory. The relays are boxed in the simple STEP and do not reach any passing row's limit, so this can stay, but say so in the report's unmodelled/approximate list.
- T8: facePlacement double call; probe rays at Y=0; front-face value in two places (see the Minor above).
- T9: thin option-3 margin, volume-only tab detector, the J5-POT1 stack question. The 0.606 row is now in the drill table and the open items.

## Recommendations

- Give the decision path one test that would fail if any non-pass verdict ever reached "kept" or "changed". It would take a synthetic results set with one row of each verdict on one line, plus a re-run that fails a row on another line (Important 4).
- After Important 1, re-publish with `PUBLISH=1` and commit the report and template together, so that the committed report's date and contents match one run.

## Declined to judge

- Whole-repository `bun test`: not run. Task 10 reported 160 failures "unverified vs base". In this worktree the CAD suite passes 199/199 and the two repo-wide document tests pass. The controller should run the full suite once in a worktree with `make cad`, `make soundsketch` and `make cad-models` done, and compare against b8ee915a.
- The renders and contact sheet: they are drawings (EVALUATING-DRAWINGS.md). I did not look at them or evaluate them. Important 5 is about which pose they show, not about the drawings themselves.
- Geometric correctness of the CadQuery generators against their datasheets (Tasks 4-6 reviewed those with the datasheets in hand), and the Neutrik axis-height measurement (settled by the STEP measurement in Task 3).
- Whether the 12 mm hole on side B at y=7 clears the rim or the lid lip: the spec has no wall-edge check. Line 14 already says the room behind it is not checked; a rim-margin row would be a spec addition, not a defect.
- Whether the toggle and pot spacing findings should be judged at all: the owner ruled control spacing aesthetic. The template-vs-board spacing rows are no-limit findings, which keeps them outside that ruling.

## Assessment

**Ready to merge: With fixes.**

The verdict and drill-decision core is sound. R21 is enforced in code, and the committed deliverable regenerates exactly from one command. Before the owner orders from this, fix Important 1 (the owner's decision is in HEAD but not in the tool or the report) and Important 6 (the execution record, with the private path stripped). Important 2-5 are latent correctness and transparency gaps on the path the facility exists for. Each is small, and none changes today's template proposal.
