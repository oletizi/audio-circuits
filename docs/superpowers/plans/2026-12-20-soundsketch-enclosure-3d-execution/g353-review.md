G353 review: base 4342712d, head c9964fbf (read-only; nothing modified but this file)

### Findings

**Critical**

None. The six moved pot positions are right in direction and size. The re-run shows no new fail anywhere. The proposal file differs from the original only where it should.

**Important**

I1. The "board finding" rule is a proxy, and it misclassifies the two failing jack-to-pot rows: a drill line does change them.
- Where:
  - tools/cad/fit-checks.ts:220-221 (overlaps): `onBoard(a) && onBoard(b)`.
  - tools/cad/fit-reach.ts:108 (jackClearance): boardFinding is set unconditionally.
  - The test tests/cad/fit.test.ts:237 locks the proxy in.
- Both rows say "no hole's position or size moves either relative to the other". That is true in the plane of the board. It is false along the board-to-face axis:
  - The board's height is set by the side-hole lines 15-18. boardPose, tools/cad/place.ts:233-265, fits the jack axes to the holes' Z.
  - faceSeatZ comes from that pose (fit-checks.ts:423).
  - Each pot and toggle is raised by `faceInnerZ - (faceSeatZ + height)` (riseOf, fit-reach.ts:37-41; buildMoves).
  - The jacks are not raised.
  - So moving any of lines 15-18 up or down changes the pot's rise, and with it the jack-pin-to-pot distance.
- The row's own limit admits this. jackClearanceLimit, fit-reach.ts:78, stacks `tayda-drill-position-side`.
- Concrete failure: report lines 107 and 109 tell the owner that "J5 to POT1 / J9 to POT3: FAIL, 0.606 against 1.938" cannot be changed by any drill change. But the side-hole height is a drill lever on exactly that clearance.
- The rows were also taken off lines 16 and 18, where they belong. Line 16 had been listing it.
- drill.ts:212 now excludes these rows from the new-fail rule. A future proposal that moves a side hole could therefore make J5/POT1 worse without blocking.
- The owner's question was narrower than the rule built from it. He asked about moving the pot mounting holes, which is in-plane and true. The code generalises that to "no hole's position or size", which is false.
- A faithful rule: a row is a board finding only if both bodies have the same Z dependence on the pose. Either both are seated (jack/LED/Seed/pcb), or both are raised to the face.
  - Pot or toggle against a seated body or the pcb: it bears on lines 15-18.
  - On this run, J5/POT1, J9/POT3, J4/SW3 and J2/SW3 are misclassified.
  - J6/J7 x daisy-seed, J2/LED1, J4/LED2 and the six pins-to-pads rows are classified correctly.
- Effect on this order: none on the line outcomes, because 15-18 are undecided either way. The effect is on what the owner is told about them.

I2. The report does not plainly tell the owner that check 2 still FAILS on the moved holes. Its detail tables show old-position numbers without saying so.
- The moved lines' "what decides it" ends in "the collision is gone" (drill.ts:223).
- The R21 disclaimer, "changed is not a pass", is added only when the proposer is "not run" (drill.ts:225). The six moved lines carry no such disclaimer.
- The surviving check-2 FAIL appears on those lines only as "finding play-under-stack (see Findings)".
- The Findings table under it (report lines 171-176) shows "POT1 axis to hole 3 centre 1.381 mm ... fail, dY 1.38". That is the measurement against the OLD hole. Nothing in the report says that every table below the drill section was measured on the original template, not the proposal.
- The re-run's own check-2 values (about 0.06-0.08 nominal, still failing on the 0.575 stack) appear nowhere.
- From the counts it is certain they still fail:
  - Template run: 26 fails = 6 POT x body + 3 check 3 + 3 SW x body + 6 POT check 2 + 3 SW check 2 + 3 SW check 6 + 2 jack-pot.
  - Re-run: 17 = 26 - 9, and the re-run lists only those 9 verdict changes.
- An owner reading line 37 next to line 174 could take the moved hole to be 1.38 mm off, or the move to be fully proven. R21's recorded cost-if-wrong is exactly the second.
- Fix: on a moved line, state "check 2 POTn axis to hole: FAIL at both positions (x at the new one), on the stack alone". Label the detail tables as measured on the original template, or add the re-run's rows for the changed lines.

**Minor**

M1. The move keeps the template's pre-existing 0.161 mm row-spacing disagreement.
- tools/cad/fit-reach.ts:308-319 moves each hole by exactly the axis displacement. The template's two pot rows were already 0.161 closer together than the footprint circles (see the computation below), and the proposal keeps that.
- Proposed rows are 36.191 apart; the pin-seated shafts on the board are 36.352 apart. The report's spacing row 192 gives only the old-template 2.761 (= 2.6 + 0.161).
- The minimax fit splits it at about 0.08 per pot, which is within the 0.5 play.
- The datasheet-exact alternative would be the bottom row at 7.917 with the top row at 44.269. It is defensible either way, but the owner is not told.

M2. The 17.3 in place.ts:52, and footprintAxis [0,16,0] at :54, are literals rather than read from the footprint pads and the `axis_to_terminal_row` datum.
- The cite (:53) derives 17.3 correctly as 1.3 + 16.
- placementFor (:85) refuses a different footprint NAME. It does not catch an edited footprint under the same name, for example a fork that corrects the pads to 16.
- In that case the only guard is "POTn pins to pads". That row is now a board finding: it would FAIL visibly, but drill.ts:212 would not let it block the 1.3 mm hole move it invalidates.
- Either derive 17.3 from the pads and the datum, or let pins-to-pads block a proposeAt change.

M3. `dia(p.mm ?? NaN)` at drill.ts:44 and :138 is a silent fallback (forbidden by the global CLAUDE.md).
- `Proposal` allows neither `mm` nor `at`.
- proposals() never builds one like that today. If one were built, "NaN" would be written into a Tayda file.
- A discriminated union, or a throw, would close it.

M4. A collision row absent from the re-run is read as "cleared" (drill.ts:222).
- That is sound only if absence can mean nothing else, for example not a body that failed to load.
- I did not verify that the geometry pass throws on a missing body.

M5. Knobs are neither modelled nor listed under "Unmodelled parts".
- This change moves the top pot row 1.3 toward the end wall: 44.269, against a 61.05 half-length.
- The pot body (Ø16.5) still has about 6 mm to the inner wall, and no overlap appears. Knob-to-edge is simply unchecked, and the report does not say so.

M6. The G351/G353 decision texts (report lines 32-33, from parts-digikey.json) still name "the jack-pin clearance to POT1 and POT3" as a pot line's open item. The new section says no pot line holds it. These contradict each other, although I1 says the real home of that item is lines 16 and 18.

**Checked and clean**
- Item 5: the proposal differs from tayda-125B-soundsketch.txt only on lines 1-5 and 8 (y), 9 and 10 (6.0 to 7.7) and 14 (8.1 to 12.0). It is byte-identical elsewhere, with tab-separated fields, a trailing newline on both files, and the "0.0" text kept on lines 5 and 8.
- Item 2, the failing row: the pot line's deciding row is check 1 POTn x enclosure-body, 11.3-11.7 mm3 against a 0 collision limit at the old position. The bushing is 1.36-1.38 off a hole with 0.5 radial play, so it meets the wall. That is the right row:
  - It is the only pot row that a position can clear.
  - Check 2 fails at both positions on the 0.575 stack alone, so it could never be "no longer fails".
  - Under R21 plus the "no row fails that did not fail before" rule, a row failing at both positions correctly does not block.
- The re-run (120 rows) shows exactly 9 verdict changes, all fail to absent/not run, and no new row. That covers pot bodies against the walls, the toggles (the SW x body fails are unchanged), the end walls, check 8 lid (both pass, unchanged) and the jack rows. report.ts:44-51 compares every row, including board findings, so this is a whole-fit comparison. Footswitches are unmodelled (no solid), so nothing about them is checked either way.
- Jack-in-side-hole rows (check 5), the jack-body-to-wall finding rows, and part-to-wall/lid overlaps keep their lines. onBoard("enclosure-body"/"enclosure-lid") is false, and the check-5 rows carry `hole`.
- Item 6:
  - No private-repository name in the added lines.
  - The commit carries no Co-Authored-By, Claude or generated-with lines.
  - Every changed .ts file is 85-425 lines.
  - No `as` casts were added.

### The pot move, independently computed

From .tools/soundsketch/hardware/pcb/Soundsketch.kicad_pcb:
- All six POTn footprints are on B.Cu.
- Stored pads are at local (-5|0|5, 1.3). The stored shaft circle is at (0, 16), so the row-to-circle distance is 14.7.
- Alpha p.3 (generated-parts.ts:53, `axis_to_terminal_row` 16) puts the shaft 16 from the pins. With the pins in the pads, the shaft sits at local y 1.3 + 16 = 17.3, which is 1.3 beyond the drawn circle, purely along local y.

| pot | at (board, KiCad) | rot | drawn shaft y | pin-seated shaft y | board dy |
| --- | --- | --- | --- | --- | --- |
| POT1 | 163.4236, 71.531 | 180 | 55.531 | 54.231 | -1.3 |
| POT2 | 141.986, 71.5564 | 180 | 55.5564 | 54.2564 | -1.3 |
| POT3 | 120.5992, 71.5564 | 180 | 55.5564 | 54.2564 | -1.3 |
| POT4 | 163.4198, 73.283 | 0 | 89.283 | 90.583 | +1.3 |
| POT5 | 141.9352, 73.2744 | 0 | 89.2744 | 90.5744 | +1.3 |
| POT6 | 120.5484, 73.2744 | 0 | 89.2744 | 90.5744 | +1.3 |

**x is unchanged for every pot.** The displacement is along local y, the rotations are exactly 0 or 180, and the fit is a pure translation.

**The pads sit between the two shaft rows** (board y 70.26 and 74.57), so each shaft moves away from its pads and the two rows move apart.

**The board-to-Tayda-face map**, read off the original template against the drawn circles, is template = (C - x, C' - y) in KiCad numbers:
- POT1 to hole 3: 42.969 + 55.531 = 98.500. POT4 to hole 1: 9.378 + 89.283 = 98.661.
- Board y increasing therefore means template y decreasing, and the B.Cu flip shows as the mirrored x.

Hence:
- **Holes 3, 4, 5 (POT1, POT3, POT2): y +1.3**, 42.969 to 44.269.
- **Holes 1, 2, 8 (POT4, POT6, POT5): y -1.3**, 9.378 to 8.078.
- This matches the proposal exactly.

**Cross-check against the template run's own fit offsets.** These are pin-seated shafts measured at the old holes:
- POT1: dY +1.38, so the shaft is at 44.349 against 44.269 proposed.
- POT4: -1.381, giving 7.997 against 8.078.
- POT5: -1.372, giving 8.006.
- POT2 and POT3: +1.355, giving 44.324.

Every proposed hole is therefore within 0.055-0.081 of its shaft at the template-run fit. The pins-to-pads rows read 0, a pass, which confirms the sign on the board.

**Wording.** "Outward, toward the ends" is right as "the rows move apart, away from the toggles between them (y 26.262)". The top row moves toward the top end. The lower row moves toward the face centre, which is also toward the footswitch end.

**The 0.161 caveat (M1).** The template's two rows imply different constants: 98.50-98.53 for the top row and 98.65-98.66 for the bottom row. That disagreement is pre-existing and the move keeps it.

### Verdict

**The six moved positions are right and can be ordered on their geometry:**
- The sign is right (the rows move apart).
- The 1.3 is right (16 - 14.7, equal to 17.3 - 16).
- x is unchanged.
- The full re-run clears the six bushing collisions and introduces no new fail.
- Lines 9, 10 and 14 are as before.
- The file differs only where it should.

**Not ready to hand the owner as written, because of two Important report defects:**
- I1: the board-finding rule is a proxy. It tells him the J5/POT1 and J9/POT3 failures are untouchable by the drill spec, when the side-hole heights (lines 15-18) do move them. It also exempts them from blocking a future side-hole change.
- I2: the report never says plainly that check 2 still fails on the moved holes, and it shows old-position offsets (1.38 mm) unlabelled beside the moved lines.

Fix I1 and I2, or at minimum state them in the report, before the owner orders from it. The Minors can follow.
