G355 fix review

Reviewed: 5cf5985a..HEAD (bf44ca2c, 65646d78, e8bc971b) on feature/guitar-ml, against the fix brief as amended by G355 at HEAD (docs/known-gaps.md lines 5636-5711), the audit (g355-audit-report.md), the implementer's report, the review package and the published docs/soundsketch/enclosure/fit-report-digikey.md. Read-only; only this file was written. No render was looked at or evaluated.

What I ran: `bun run typecheck` (clean) and `bun test tests/cad` (222 pass, 0 fail, 239 s, including the Digi-Key integration test). That settles the implementer's open "last full run had 1 fail". I recomputed every margin in item 1 by hand from tools/cad/tolerance.ts, cad/tolerances.json, cad/enclosures/tayda-125B.json, tools/cad/iso2768.ts and the datums in tools/cad/generated-parts.ts.

---

## Verdicts

**Spec compliance: PASS.** Every section A-F, W2-W4 and U2-U6 is implemented. None of the three withdrawn items is left. The defects below are in how some stacks are made up and in the wording. None of them is a missing section.

**Quality: FAIL (changes requested).** 0 Critical, 5 Important, 10 Minor. Some stacks count a contributor twice or count one that does not affect the quantity measured. One row fails because of how its lift was chosen, not because of anything in the parts. The new wall rows judge a part against its own hole with the wrong stack, and they can pass without the drilled-diameter tolerance, which is missing. The mounting row's wording in the drill table is misleading.

**The headline survives the corrections.** "Every control fails in every mode on both templates" still holds after every stack correction below. No verdict depends on an over-count:
- Pots, two nuts: they fail at nominal (gap 1.32 is less than the 1.8 nut), with no tolerance at all.
- Toggles, body on the face: they fail at nominal (the lug tip ends 0.037 short of the board's far surface at lift 2.37).
- Toggles, two nuts: they fail on the stack, and they also collide nominally with the enclosure body (0.68 mm3 on the original template).
- POT2, POT4, POT5 and POT6, body on the face: the FAIL rests only on the worst-case board-height stack, which Tayda's ±1 side-hole position dominates. At nominal they fit with 1.32 mm to spare. The report says "at worst case", which is accurate, but the owner should read the FAIL as "not guaranteed under published tolerances", not "does not fit as drawn".

---

## Spec compliance, section by section

| section | verdict | evidence |
| --- | --- | --- |
| A board height, jack float missing | PASS | `fit-height.ts:20-34`. `heightStack` names the float as missing, and `jackFloat` throws if `ferrule_shank_dia` is ever recorded, so it cannot be left out silently. Rows carry it: mode rows, vertical wall rows, checks 7 and 8. Gap: the diagonal wall rows at the side-hole rims (I2) are classed as lateral and so do not carry it. |
| B control height is a range; riseOf/zRule/buildMoves removed | PASS | Grep finds none of the three names. Seated is the lower bound. The upper bound is the mounting face meeting the face or the pin tip reaching the minimum protrusion, which is not run because the minimum is missing (`rangesText`, `fit-modes.ts:236-243`). The toggles' bound is computed from `lug_len`, not assumed to be zero. |
| C two modes, each on its own; any mode fits means a fit | PASS (with I1) | `fit-modes.ts:145-206` (rows), `:292-308` (`resolveModes`), `displayLifts`. No mode is picked for the owner. The seated J5/J9-pot collisions are rows of the two-nut seated option and are no longer hidden by a lift. The second nut is "not stated by any source", and no lower washer is assumed. Both statements are in the report. |
| D-W2 LED leads | PASS (M6) | The LED-to-J2/J4 allowances are removed from `enclosure.json`, so those overlaps now fail as collisions. The LEDs are back in jack clearance (`fit-reach.ts:44-64`). `ledLeadRows` adds a counted row that is not run. |
| D-W3 wall clearance | PASS as specified (I2, I3, M5) | `fit-board.ts:46-66`. There is a row for every board-borne body and for the board outline. |
| D-W4 jack front to wall | PASS | `fit-checks.ts` check5 is "at most 0" with the stack, and all four jacks fail. "Tensioned" is gone. The finding is retitled. The spec now marks "not a premise that fails" as the recorder's gloss. |
| D-U2 bosses | PASS | `bossRows` gives four rows marked NOT CHECKED, with screw axes taken from `lid.screws.pitch_mm`. No boss size is invented. `not_modelled` is printed. |
| D-U3 panel parts | PASS | `panelRows` gives one counted not-run row for each footswitch, bezel and the DC jack. |
| D-U4/U5/U6 | PASS | Report section "What the model assumes, and leaves out". R22 is named as an agent ruling the owner has not endorsed. |
| D spec knob line | PASS | Amended per G354. |
| E outputs, both templates | PASS (M10) | `template-original/` and `template-proposed/` under build/. The state line names the files, the drilling and each control's height. Every control is shown seated because no mode fits. |
| F re-run, R21 | PASS | Mode rows are excluded from `placeRows` and `newFails` (`drill.ts`), and the mounting row stands in for them. The published template is unchanged, and the report explains why. |
| Withdrawn items (preferred build, board-height window, clip lengths) | PASS | Grep of tools/cad, tools/soundsketch, the report and the spec finds no "prefer", "window" (outside fit-face's search window) or "clip" (outside the render clip plane). bf44ca2c carried them; 65646d78 removed them. |
| Commit hygiene | PASS | No AI attribution in any of the three commits. All files are 500 lines or fewer (largest: fit-checks.ts at 405). Relative `.ts` imports throughout. |

---

## Item 1: margins recomputed from the datums

Tolerance values: a5165-general-0.0 = 0.1; tayda-drill-position-side = 1.0; iso2768m:8.14 = 0.2; pcbway-board-thickness:1.6268 = 0.163; iso2768m:10.7 = 0.2; iso2768m:9.65 = 0.2; iso2768m:6.5 = 0.2; iso2768m:8.89 = 0.2; iso2768m:1.8, 1.57, 0.4, 0.46, 5, 3.96, 4 = 0.1 each. `heightStack` = 0.1 + 0.1 + 1.0 + 0.2 + 0.163 = **1.563**.

What each row depends on (Z toward the face; the jacks sit on the board's lid side):
- The face's inner surface is outer face minus M.
- The side-hole axis is L/2 below the outer face (Tayda's origin is the centre of the side), ±1 for Tayda's drilling.
- The jack's axis is at the hole's axis, give or take the float (missing).
- The board's lid-side surface is the jack axis minus 8.14.
- The board's face-side surface is the lid-side surface plus the board's thickness.
- The mounting face is the face-side surface plus the seat height.

**Pot, body on the face, "face within reach" (gap ≥ 0).** The gap depends on L/2, M, Tayda side, the axis height, the board thickness and the seat height, so every contributor the tool lists is real for this quantity.
- Tool: 1.32 against 0 + 1.763 = **margin -0.443**. The arithmetic is correct.
- The two casting terms over-count by 0.05: L enters as L/2, so 0.05 + 0.1, not 0.1 + 0.1 (M2).
- Corrected: 1.32 against 1.713, **margin -0.393**. Still FAIL, with the float still missing on top.
- The limit form is right: gap_min ≥ 0 (a seated part already into the face cannot be built in any mode).

**Toggle, two nuts, lower nut (gap ≥ nut).** The gap depends on the same contributors with the 9.65 shoulder height, plus the nut's thickness.
- Tool: 1.57 + 1.563 + 0.2 + 0.1 = 3.433 against 2.37, **margin -1.063**. The arithmetic is correct.
- Two corrections:
  - casting 0.15 instead of 0.2 (-0.05);
  - the shoulder height is the sum of two stated dimensions, body 8.89 and epoxy 0.76, so ISO applies to each: 0.2 + 0.1 = 0.3, not 0.2 on the sum (+0.1, an under-count; M3).
- Corrected: 3.483 against 2.37, **margin -1.113**. Still FAIL.
- The limit form is right: the nut needs at least its own thickness in the gap. Making its tolerance adverse (`+iso(nut)`) is the correct sign. No lower washer is counted, and that is stated.

**Other margins**
- **Pot, two nuts, seated, thread above the face** (2.88 against 4.363, -1.483):
  - The arithmetic is correct.
  - M cancels in this quantity (thread above the outer face = thread - (outer - mounting face)), so only L/2 belongs: 0.05, not 0.2.
  - Corrected: 2.88 against 4.213, **-1.333**. FAIL.
- **Pot, two nuts, seated, lower nut** (1.32 against 3.663, -2.343): correct, and it fails at nominal anyway.
- **Toggle, two nuts, seated, thread** (4.22 against 4.193, +0.027):
  - Corrected for the casting (-0.15) and the shoulder (+0.1): 4.22 against 4.143, **+0.077**.
  - Not run (float). The verdict is unchanged.
- **Toggle, body on the face, "face within reach"** (2.37 against 1.763, +0.607):
  - Corrected: 2.37 against 1.813, **+0.557**.
  - Not run (float).
- **Pot, body on the face, thread** (4.2 against 2.7, +1.5): correct and independent of height. It passes.
- **Toggle, body on the face, pins** (-0.037 against 0 + 1.863):
  - Nominal: 3.96 - 1.627 - 2.37 = -0.037. This FAILS at nominal.
  - Board thickness cancels in this quantity: the tip relative to the lid-side surface does not involve thickness. So 0.163 of the stack is spurious (M1). The verdict is unchanged.
- **POT1/POT3 to J5/J9, body on the face** (0.606 against 2.1, -1.494): the stack is wrong (I1).
  - The clearance from the jack pin tip (lid-side surface + 4) to the pot can (face inner minus the can's depth) does not involve board thickness at all. The tool counts it **twice**: once explicitly, once inside `heightStack`.
  - `pcbway-hole-position` is a lateral tolerance on a vertical clearance.
  - Correct contributors: casting 0.15, Tayda 1.0, axis 0.2, jack pin 0.1, and the can's depth below the mounting face (the tool's stand-in iso(10.7) is 0.2), so about **1.65**. The float is missing.
  - Corrected: 0.606 against 1.65, **margin ≈ -1.04**. Still FAIL, but the reported -1.494 overstates it by about 0.45.
- **POT1/POT3 to J5/J9, two nuts, lifted 1.251** (0.537 against 2.1, -1.563): this row fails because of how its lift was chosen (I1). Corrected, it is 0.537 against 0.463-0.538, about 0 margin. The option still fails on its lower nut (0.069 against 3.663), so no verdict changes.

**Double counts and sign sense, in summary**
- No row is judged with the wrong sign sense: every "at least" row adds the stack to the limit, and the one "at most" row (W4) subtracts it.
- Double or irrelevant contributors:
  - board thickness, twice, in every lifted jack-clearance row (`fit-modes.ts:110`), and once spuriously in the body-on-the-face pins rows (`fit-modes.ts:128`);
  - the face-wall casting term M in the thread rows (`fit-modes.ts:169`);
  - `heightStack` on a two-nut lift that the code itself treats as board-relative (I1).
- One under-count: the toggle's shoulder height ISO (M3).
- None of them flips a verdict in this run.

---

## Item 2: is "body on the face" judged by the right condition?

Yes. Two conditions are needed, and both are tested:
- **The mounting face is never above the face's inner surface** (gap_min = gap - stack ≥ 0). This is the "face within reach" row (`fit-modes.ts:183-192`).
- **The face is reachable within the pin-tip range at every allowed height** (gap_max = gap + stack ≤ pin - board - minimum protrusion). This is the body-on-the-face pins row: measured at lift = nominal gap, with the height stack, the seat and the pin stacked, `fit-modes.ts:124-143`. It is not run for the pots because `min_pin_protrusion` is missing, which is honest. It fails for the toggles at nominal.

The thread row is height-independent and correctly stacks only M, thread, nut and washer.

The row's name is misleading: "face within reach" tests only the first condition, and the reach is the pins row (M9).

---

## Findings

### Critical

None.

### Important

**I1. The lifted jack-clearance stacks are wrong, and the two-nut "clear" option fails its clearance row because of how its lift was chosen.** `tools/cad/fit-modes.ts:110`, `:218-232`, `:258`; strict `>` at `tools/cad/fit.ts` (`judgeOne`, `measured > limit`).

Evidence:
- `st = [pcbway-board-thickness, pcbway-hole-position, iso(pin), iso(seatHeight), ...(lifted ? H.stack : [])]`. `H.stack` already contains `pcbway-board-thickness:1.6268`. The published row "POT1 to the nearest jack it does not touch (J5), lifted 1.32, body on the face" lists `pcbway-board-thickness:1.6268 +/-0.163` twice in its 2.1 stack.
- For body on the face, the pin-tip-to-can clearance does not depend on board thickness at all (the jacks set the lid-side surface, and the pins are measured from it).
- For two nuts lifted, `clearLifts`' own docstring (`:215-216`) says *"Both bodies sit on the board, so no board height changes it"*, yet the row adds `H.stack` because `lifted` is true. The lower-nut and thread rows at that same lift treat the lift as board-relative too.
- The lift is chosen as nominal overlap + S (S = 0.538). The clearance measured at that lift is therefore about S (0.537 after rounding). The row's limit is S + H = 2.1, so it can never pass. Even with H removed, 0.537 > 0.538 is false under the strict comparison.

The report shows this row as "0.537 against 2.1: margin -1.563", which the owner would read as a real shortfall of 1.56 mm.

Fix:
- Apply `H.stack` only where the quantity depends on the board's height off the face: body on the face, not two-nut lifts that are board-relative.
- Drop the explicit board-thickness term when `H.stack` is added, and for body on the face drop it altogether.
- Drop `pcbway-hole-position` from vertical clearances.
- Choose the clear lift so that the worst case clears with a stated margin (or report it as margin 0, clear by construction), rather than judging a lift built from S against S again.

**I2. Wall rows judge a part against its own hole, with the wrong stack, duplicating checks 2 and 5. They omit the missing drilled-diameter tolerance, and they pick one stack by the dominant direction.** `tools/cad/fit-board.ts:49-63`.

Evidence:
- **Pots in their own face holes.** On the proposal, "POT4 to the enclosure body (nearest point): FAIL, 0.287 mm against 1.1" is the bushing against its own hole's wall. Its stack is Tayda face 0.5 + PCBWay outline 0.2 + casting 0.1 + ISO on the pot's largest extent 0.3. The note admits "check 2 also judges [this] with its own stack".
  - The row now sits on every moved pot line in the drill table as a "still FAILS" reason, a second count of check 2.
  - Because `lateral` rows get no `stackMissing` and `tayda-drill-diameter` is not in the stack, a part with more than 1.1 mm of clearance in its hole would **pass** while its hole's drilled diameter has no tolerance. That is a pass on a missing contributor, against "refuse, never default".
- **Jack noses at the side-hole rims.** J4's nearest points are (-29.967, -26.106, 20.707) and (-30.701, -26.006, 21.142): dz 0.435, dxy 0.74. That is the jack's nose against the upper rim of its own 12.5 side hole. Because dxy ≥ dz, the row takes the "across the face" stack (Tayda face ±0.5, outline, casting, ISO). It leaves out Tayda's side position (±1), the axis height and the float, which are what set the nose against its own hole.
  - It fails anyway (0.859 against 1).
  - The rule `vertical = dz >= dxy` can under-count any diagonal contact.

Fix:
- Exclude a part's contact with its own hole (face or side) from the wall rows: checks 2, 3 and 5 own those.
- Otherwise give such a row its hole's own stack, including `tayda-drill-diameter` (and so "not run").
- For the other rows, stack both families whenever neither component of the nearest-point vector is negligible, or project each tolerance onto the vector.

**I3. The lateral wall-row stack leaves out how far the board can float across the face, and uses the board-outline tolerance for parts.** `tools/cad/fit-board.ts:54`.

Evidence:
- The board's lateral position is the face-part fit (`fit.t`, minimax): the best case the builder can reach.
- The nuts clamp each bushing wherever it sits in its hole, so the built board can stand off that fit by the remaining play. On the proposal the pots' bushings are 0.229-0.412 mm from their hole walls.
- J6 and J7 pass at 1.403/1.423 against 1.1, a margin of about 0.3, which is the same order as that play. Those passes are not shown to hold.
- `pcbway-outline` (±0.2) is the tolerance on the board's edge. A part's position on the board comes from its holes (`pcbway-hole-position`, ±0.075).
- I have not computed the directional play toward each wall, so this is a demonstrated omission, not a demonstrated false pass.

Fix:
- Add the board's remaining lateral play in the face holes (per direction, from the face parts' clearances at the fit), or name it as a missing contributor.
- Use `pcbway-hole-position` for parts and `pcbway-outline` only for the pcb row.

**I4. The mounting row prints "FAIL,  against a missing limit".** `tools/cad/drill.ts:78` (`rowPhrase`), fed by `tools/cad/fit-modes.ts:306` (`limit_mm: null`). Published at fit-report-digikey.md lines 45-58: for example "check 6 POT4 mounted at a height its pins allow (hole 1): FAIL,  against a missing limit".

Evidence:
- Every mode row behind it has a limit; nothing is missing. The row is an aggregate verdict, and the phrase tells the owner the opposite of what happened.
- There is a stray double space where the measurement would go.
- This text is the reason given for holding lines 1-5, 8 and 11-13, so it is the owner's main view of the result.

Fix: give `rowPhrase` a mounting case: "FAIL: no way of holding it fits (two nuts at lift 0: lower nut -2.343; body on the face: face within reach -0.443, ...)". Take the margins from the failing mode rows already in `limitSource`.

**I5. A stale decision gloss still points the jack-pin collision at the side holes.** `docs/soundsketch/enclosure/parts-digikey.json:8` (G351 "decides"), rendered at fit-report-digikey.md:39.

Evidence:
- The gloss reads *"nor the jack-pin clearance to POT1 and POT3 (which bears on the side-hole lines that set the board's height, not on the pot lines)"*.
- With every part seated (G355), J5/J9 x POT1/POT3 is a collision between two parts placed by their pads. No side-hole change cures it. This is the framing audit W1 flagged ("the tool's framing points the fix at the side holes, which is the wrong remedy").
- It is true only of the body-on-the-face option.
- The text predates this diff, but the brief's G355 scope is "no departure that hides a mismatch", and this survived the pass.

Fix: re-word the gloss to say that, seated, the jack pins enter POT1's and POT3's cans, which is a board finding, and that only with the pot lifted to the face does the clearance move with board height.

### Minor

**M1. Board-thickness tolerance in the body-on-the-face pins rows.** `fit-modes.ts:128`. The protrusion past the lid-side surface is independent of board thickness when the part hangs from the face, so the stack over-counts by 0.163. No verdict changes (pots: not run; toggles: fail at nominal).

**M2. Two casting terms in `heightStack`.** `fit-height.ts:23`. The side hole sits at L/2 (±0.05), and M cancels out of every "thread above the outer face" row. The stack over-counts by 0.05 in gap rows and by 0.15 in thread rows. Fix: split `heightStack` into what sets the board's height against the outer face and against the inner face, and use each where it belongs.

**M3. Toggle shoulder ISO on the sum.** `fit-height.ts:66`, and `iso(k.seatHeight)` at `fit-modes.ts:159, 169, 190`. The 9.65 shoulder is body 8.89 plus epoxy 0.76, two stated dimensions, so ISO 2768-m gives 0.2 + 0.1 = 0.3, not 0.2. This is an under-count of 0.1. Fix: carry the two contributors separately.

**M4. `clearLifts` stack.** `fit-modes.ts:229`. It includes `pcbway-hole-position`, which is lateral, for a vertical interference. `iso(seatHeight)` stands in for the can's depth below the seating plane, a dimension Alpha does not state. That stand-in is an agent choice and should be named as such in the row.

**M5. W3 part-size tolerance.** `fit-board.ts:38-44`. ISO 2768-m on the body's largest bounding-box extent is an agent-chosen nominal (the implementer says so). It is conservative but cites no dimension. It is on each row's note but not in the report's "What the model assumes" section. Fix: list it there, or use the dimension from the part's seating datum to the face nearest the wall.

**M6. LED-lead row stack.** `fit-board.ts:83`. It uses `iso2768m:<measured gap>`, a tolerance on a measurement rather than on a stated dimension. The contributors that set the gap (the jack's standoff over the pads, the LED's seat) are not stacked. Verdict unaffected (not run on the missing protrusion).

**M7. Sampled two-nut heights.** `fit-modes.ts:1-24`, `:242`. The report says "every way fails at every height checked" without saying why the unsampled heights cannot pass: the lower-nut room only shrinks as the lift rises, so seated is its best case. For SW1-3 the text "two nuts: nominal lifts 0 to 0.8" reads as a range that fits, though no height passes once the stack is applied. Fix: state the monotonic argument, and label the nominal range as nominal and failing under the stack.

**M8. The jack float is listed twice in "What is missing".** fit-report-digikey.md, "Questions only you can answer": once as the float ("stops 96 rows") and once as "neutrik-nmj6hcd2 datum ferrule_shank_dia (stops 8 rows)". It is the same datum, and the split understates what it stops. Fix: merge the entries by datum.

**M9. Row name.** `fit-modes.ts:185`. "face within reach above the seated part" tests only that the seated part is not into the face; whether the face can be reached is the pins row. Rename it to something like "seated mounting face below the face's inner surface".

**M10. Boxed bodies listed for one template only.** `tools/soundsketch/enclosure.ts:127`. `boxed` is taken from the original template's simple STEP only. The proposal's simple STEP may box a different set, and the report does not say which.

---

## Item 6: the implementer's interpretations

1. **R21 lets the pot holes change while their mounting row fails before and after.** This is the rule as written: the row is not a new fail. It is not an authored criterion. The owner should still see that "moved" pots still fail mounting.
2. **"Face within reach" carries the full height stack.** This is the owner's worst-case tolerance rule applied to a physical limit (the face). It is not authored.
3. **Two nuts sampled at seated, low and clear only.** This is a sampling choice, not a criterion. It is justified by monotonicity, which the report does not state (M7).
4. **Clear lift = overlap extent + stack.** This is a derived quantity, not a limit. Its use is defective (I1).
5. **ISO 2768-m on the largest extent (W3).** This is an agent-chosen stack contributor: not a limit, but part of what decides pass or fail, and not sourced. It is conservative. Record it as an assumption (M5).
6. **Five nearest bodies per boss.** This is a reporting cutoff, not a criterion.

Two unlisted choices of the same kind, also agent-authored stack contributors: `iso(seatHeight)` as the pot can's depth (M4), and ISO on the LED gap (M6). Neither is an acceptance limit. Every limit value in the new rows (0, nut, nut + washer, at most 0, the missing minimum protrusion) comes from a datasheet, the physical face, or Neutrik's rear-mount clamp.
