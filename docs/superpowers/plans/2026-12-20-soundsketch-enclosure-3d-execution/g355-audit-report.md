G355 audit: fit workarounds in the SoundSketch enclosure model

Repository at 036c34c1, branch feature/guitar-ml. Read-only audit. Only this report was written.

How this was measured. Code and the published report were read. Three throwaway probe scripts were also run in the pinned CAD environment (`.tools/cad/.venv`) against the existing build artifacts under `build/soundsketch-enclosure/digikey/`. The scripts are in the session scratchpad and are not committed:

- `seated_probe.py` re-measures every overlap and the jack-to-control distances twice: once with the build-state moves as the tool applies them, and once with the same XY face-part fit and the Z rise set to 0, so the pots and toggles sit seated on the board.
- `boss_probe.py` asks what a hypothetical lid-screw boss would touch.
- `dist_probe.py` measures the least distance from chosen bodies to the enclosure body.

The "raised" run reproduces the tool's own numbers: J5-POT1 0.606 mm, the pot-bushing overlaps 11.3-11.7 mm3, J7/J6 x daisy-seed 49.152 mm3. That checks that the probe reads the same geometry the tool reads.

Owner clarification taken into account (G355, second quote): *"gaps under the face arent necessarily a fail. The threaded bushings on the controls allow for some freedom-- but there must be enough thread to screw in the top mounting nut, or the part can't be fit"*. For the controls, then, an honest check does not measure the gap itself. It measures the thread above the face at the SEATED height (board at the jacks' height) against nut plus washer, with the tolerances that set that height stacked against it.

---

## WORKAROUND (hides or softens a mismatch)

### W1. Pots and toggles raised to the face (the known instance), and everything downstream of it

- **Where:** `tools/cad/fit-reach.ts:37-41` (`riseOf`), `:47-56` (`buildMoves`, which adds the rise as +Z for every face part with a height datum), `:188-193` (`zRule`), `:204-215` (`boardRows`). `tools/cad/fit-run.ts:31-44, 50` passes the moves to the geometric pass (`writeBuildState`, which calls `tools/cad/py/move_assembly.py`). `tools/cad/fit-checks.ts:10-15` is the module comment stating the premise, and `:212` is the "build state" note on every check-1 row.
- **What the model does:** it lifts the six pots 1.320 mm and the three toggles 2.370 mm off the board, up their own pins, until each mounting face sits on the face's inner surface (Z 37.0). The move file is `build/soundsketch-enclosure/digikey/build-state-moves.json`.
- **What the assembly does:** the parts are soldered seated. The board's height is set by the jacks in their side holes. The mounting face sits 1.32 mm (pots) or 2.37 mm (toggles) below the inside of the face. The top nut has to find enough thread above the face.
- **Can it hide a mismatch? YES.** Measured effects, raised against seated:
  - **J5 x POT1 and J9 x POT3 become collisions.** Seated, each shares 0.655 mm3: the jack's pins come up through the board (to Z 27.29) into the pot's can (from Z 26.58). The report shows these as a 0.606 mm *clearance*, failing only against the 1.938 tolerance stack. The real state is an interpenetration of about 0.71 mm.
  - **J4/J2 to SW3:** 4.667/4.704 mm raised, against 2.887/2.948 mm seated. Both still clear the 1.938 stack.
  - **J5/J9 to SW1/SW2:** 1.263 mm raised, 1.262 mm seated. No change.
- **Check 4 (`fit-checks.ts:314-326`, `threadReach`)** computes thread beyond the face as `thread_len - floor`, "with the mounting face on the face's inner surface". It overstates every control's thread by its rise:
  - The report shows the pots at 4.2 mm and the toggles at 6.59 mm.
  - Seated, the pots have 6.5 - 1.32 - 2.3 = 2.88 mm and the toggles 8.89 - 2.37 - 2.3 = 4.22 mm.
  - The stack is also wrong for the seated state. It holds only the casting, thread, nut and washer tolerances (0.5 mm). It leaves out everything that sets the seated height: Tayda side-hole position (+/-1), jack axis height (iso2768m:8.14, +/-0.2), board thickness (+/-0.16), the part's seated height (iso2768m:10.7 or 9.65, +/-0.2), and a second casting term.
  - My estimate with the tool's own tolerance names, not a tool run:
    - Pots: limit about 2.2 + 2.16 = 4.36 against 2.88 measured. This **FAILS by about 1.5 mm**. The report shows a pass at 4.2 against 2.7.
    - Toggles: limit about 2.03 + 2.06 = 4.09 against 4.22. This passes by about 0.13.
  - That is the owner's "enough thread to screw in the top mounting nut" check, and at the seated height it is the decisive fail for all six pot lines.
- **Check 6 (`fit-reach.ts:114-142`)** measures pin protrusion "with the part on the face":
  - For the toggles it gives -0.037 mm, a FAIL that holds lines 11-13 undecided. Seated, the protrusion is 3.96 - 1.6 = 2.36 mm, which clears the 1.863 stack. So the toggle check-6 fail is created by the rise. It is not a real problem.
  - For the pots it gives 2.053 raised against 3.373 seated. Both are "not run" on the missing minimum.
- **`jackClearanceLimit` / `jackClearance` (`fit-reach.ts:69-112`)** describe the pot as "raised ... off the board to the face".
- **`boardRows` (`fit-reach.ts:204-215`)** marks J5-POT1 and J9-POT3 as "raised vs seated" pairs, says they "bear on the side-hole lines 15-18 only", and holds those lines undecided. Seated, they are a board-to-board collision: the jack's pins against the pot can, both placed by their pads. No side hole changes them. The tool's framing points the fix at the side holes, which is the wrong remedy. The report repeats this at lines 59-62, 73-74 and 110.
- **The build-state STEP, its one-solid twin and the renders (`tools/soundsketch/enclosure.ts:106-117`)** are all made from the raised state. An Onshape check by the owner would show the controls touching the face and no jack-pin-into-pot collision.
- **What an honest version would measure:**
  - No Z move for any part. Each body gets only the board's XY face-part offset.
  - Check 4 becomes thread above the face's outer surface at the seated height, `thread_len - (faceInnerZ - (faceSeatZ + seated height)) - floor`. Its limit is nut + washer, with the seated-height contributors stacked: side-hole position, axis height, board thickness, seated height, casting.
  - Report the gap under the face as a measurement with no verdict of its own, per the owner.
  - Check 6 measures protrusion with the part seated.
  - Check 1 and the jack clearances run on the seated geometry, so J5/J9 x POT1/POT3 come out as collisions and as board findings.
  - `riseOf`, `zRule`'s "raised" class and the rise half of `boardRows` are deleted.
  - Note: the pot-hole moves (G353) are unaffected. The pot x enclosure-body overlaps are identical seated and raised: 11.736, 11.335, 11.352, 11.736, 11.613 and 11.600 mm3.

### W2. LED leads "trimmed at assembly": a full-lead allowance into the jack bodies

- **Where:** `docs/soundsketch/enclosure/enclosure.json` entries LED1 x J2 and LED2 x J4 (PROPOSED, R20, max 13.5 mm3, sized to the whole 27 mm lead). `tools/cad/fit-reach.ts:63-66` (`jackPairs` drops the LEDs from the jack-clearance rows). `fit-checks.ts:60-61` (`LEADS_TRIMMED`).
- **What the model does:** it models the LED seated with uncut leads. The leads pass through J2/J4 (overlaps 4.590 and 4.596 mm3, "provisional"). The allowance excuses any overlap up to the whole lead's volume, and the LEDs are excluded from the jack clearance rows.
- **What the assembly does:** the measured common region of LED1 and J2 runs from Z 7.66 up to Z 23.074. The board's lid-side surface is at Z 23.379. So J2's body sits 0.305 mm off the board directly over LED1's pads, and LED2/J4 is the same. A lead trimmed to any normal protrusion (about 1-2 mm), plus its solder fillet, still enters the jack body. The leads also cannot be reached to solder or trim with the jack fitted.
- **Can it hide a mismatch? YES.** The allowance is sized to the uncut lead, so it accepts the trimmed lead's collision too. The rows read "provisional, awaits your confirmation", and the report's boardFinding text calls them pairs that "stay where the board puts them" with nothing wrong.
- **What an honest version would measure:** model or measure the lead as built: protrusion from the board to the trim length, plus a fillet, or at least the board surface to the jack body's underside over the pads. Check that against zero with board thickness and the jack's seat in the stack. Put the LEDs back into the jack clearance pairs. Report the pads-under-the-jack-body overlap as a board finding.

### W3. Check 1 is nominal-only, and a near-miss produces no row at all

- **Where:** `tools/cad/fit.ts:296-310` (`overlapRows` emits a row only for a shared volume). `tools/cad/py/fit_check.py` (overlap list only). No body-to-wall clearance pairs are requested, apart from the lid pairs in `lidPairs`.
- **What the model does:** the board and the bodies on it are checked against the enclosure body only for overlap at nominal, with no tolerance stack. A body that clears the wall by 0.1 mm gets no row and counts nowhere.
- **What the assembly does:** measured least distances to the enclosure body in the build state:
  - pcb 0.539 mm to the end wall (at Y 57.58, Z 24.9);
  - daisy-seed 0.450 mm to the side wall;
  - J5 0.843 mm and J2 0.886 mm to the side walls.
  - The board's position carries Tayda face drilling (+/-0.5, through the face-part fit), the PCBWay outline (+/-0.2) and the A-5165 casting tolerance. Every other clearance in the tool is judged against a stack of that kind.
- **Can it hide a mismatch? YES.** A 0.45-0.54 mm nominal clearance against a stack of 0.7 mm or more would fail if it were judged like the jack-to-pot clearance. As things stand it is invisible.
- **What an honest version would measure:** a clearance row from every board-borne body to the enclosure body (as check 8 does to the lid), at least for each body's nearest point. Use limit "at least 0" with the face-drilling, outline, casting and part tolerances stacked.

### W4. Jack body 3.9 mm off its wall, reported as "no limit"

- **Where:** `tools/cad/fit-checks.ts:363-413` (`check5`, rows `limit: null`). `tools/cad/fit-findings.ts:34-44` (finding "jack-premise"). Report lines 205-216.
- **What the model does:** the four NMJ6HCD2 bodies' fronts sit 3.92-3.98 mm short of their side walls. The rows are "FINDING ... limit null", counted as "no limit". The engagement row calls itself "tensioned", computing ferrule engagement on the nose with the ferrule head on the outer wall.
- **What the assembly does:** the NMJ6HCD2 mounts from the rear (spec "How the board sits"). The ferrule clamps the wall between its head and the jack body's front. With the body 3.9 mm off the wall, nothing is clamped: the ferrule cannot tension, and the jack is held only by its solder joints. Tightening it would load those joints. "Tensioned" describes a state that cannot occur.
- **Can it hide a mismatch? YES, though partly owner-framed.** G352's "WHAT IT DECIDES" says the gap is "a finding on where the jacks sit, not a premise that fails". Those are the recorder's words, not the owner's. His quote is only about build order. G355 now says any departure that hides a mismatch is a defect. A "no limit" verdict is not a fail, so the four rows read as context.
- **What an honest version would measure:** body-front to inner wall against "at most 0" (the ferrule must clamp), with the cavity, outline, jack and pad-position tolerances stacked. Or put the question to the owner: does a rear-mount jack that cannot clamp count as a fail? Drop "tensioned" from the engagement row unless the jack bears on the wall.

---

## UNSTATED ASSUMPTION (may be right, but not cited or not stated in the report)

### U1. Board height: the jack-centred Z, with no range from the jacks' radial float

- **Where:** `tools/cad/place.ts:233-266` (`boardPose`, least-squares fit of the four jack axes to the hole axes, Z included). The stacks at `fit-reach.ts:78, 122` and `fit-checks.ts:324`.
- **What the model does:** it takes the board's height from the four jack axes centred on their 12.5 mm holes, and the residual Z per jack is 0.157-0.207 mm. The stacks include Tayda side-hole position and the jack axis height. They do not include the jack's radial float in the 12.5 hole: ferrule_shank_dia is missing, so the float is unknown.
- **What the assembly does:** G355 says the jacks set the height, but within the radial play of the nose and ferrule in the hole, which is unknown and could be up to (12.5 - 11.4)/2 = 0.55 mm or more.
- **Can it hide a mismatch? YES**, for every row that depends on height: check 4 seated, check 6, the jack-to-control clearances, check 8.
- **Honest version:** add the float as a stackMissing contributor, named as ferrule_shank_dia / nose diameter missing, on every height-dependent row, so those rows read "not run" or "fails on known contributors" rather than pass.

### U2. The body's screw bosses and inner corner radii: omitted, and not in the report

- **Where:** `cad/enclosures/tayda-125B.json` `not_modelled` ("the four screw bosses inside the body", "inner and outer vertical corner radius"). `tools/cad/report.ts` prints `not_dimensioned` only (`enclosure.ts:132`, `enclosureOpen`). The published report never mentions bosses ("boss" matches only "embossing").
- **What the model does:** a cavity with sharp corners and no bosses.
- **What the assembly does:** the A-5165 has four internal screw bosses at the lid-screw pitch (112 x 57). A probe cylinder of the spec's own boss_radius_mm 2.5 at (+/-28.5, +/-56), from the rim (Z 4) to the floor (Z 37):
  - reaches R10, R14 and R21 (distance 0; the boolean returned no volume, so the overlap is unconfirmed);
  - comes within 1.92 mm of the pcb and within 2.57 mm of J5/J9.
  - The real boss diameter is not recorded, and a 2.5 mm radius is a lid figure, so the real boss may be larger.
- **Can it hide a mismatch? YES.** This is the spec's first anti-goal, "a pass from a missing dimension", and the report does not disclose it.
- **Honest version:** model the bosses from a cited figure, or report "board and parts against the screw bosses: not run, boss diameter not stated". Also print `not_modelled` in the report beside `not_dimensioned`.

### U3. Panel parts with no solid (footswitches A-7904, bezels A-660, DC jack A-2237)

- **Where:** `tools/cad/assemble.ts:186-191`. Report "Unmodelled parts".
- **What the model does:** it lists them as unmodelled. No row says that their collisions with the board, the jacks or each other are unchecked, and the count does not carry them.
- **What the assembly does:** FS2 at (-19.5, -45.3) has a 3PDT body hanging from the face. J4's body runs to Y -36.49 and the board to Y -37.44. A typical 3PDT half-width (about 8.5 mm) puts the footswitch within about 0.3 mm of J4 in Y. This is my estimate; the body size is not recorded.
- **Can it hide a mismatch? YES.**
- **Honest version:** a "not run" check-1 row per unmodelled panel part ("FS1 body against board, jacks and parts: not run, body size missing"), counted.

### U4. Alpha's recommended panel hole demoted to "no limit" by a controller ruling (R22)

- **Where:** `tools/cad/fit-checks.ts:183-202` (`makerHole`). Spec "What it checks" 3.
- **What the model does:** Alpha's "PCB MOUNTING HOLE DETAIL" Ø7.5 +0.2/-0 is reported as no limit. The 8.0 hole is 0.3 mm over its upper bound.
- **Can it hide a mismatch? UNCLEAR.** The washer cover row (Ø12 against the hole) tests the real consequence, so the reasoning may be right. But R22 is an agent ruling on an acceptance criterion, which CLAUDE.md forbids, and the owner has not endorsed it.
- **Honest version:** keep the row as it is and put the classification to the owner.

### U5. Side holes drilled normal to the drafted wall

- **Where:** `cad/enclosures/tayda-125B.json` `cite.outer_draft` ("holes drilled normal to the face") and the C/E frames.
- **Assumption:** no Tayda statement is cited for the drill direction on a drafted wall.
- **Effect:** 2 degrees of tilt. Lateral 0.077 mm across the 2.2 wall (check 2), plus the "no limit" tilt rows in check 5.
- **Can it hide a mismatch? UNCLEAR.** The effect is small, but it bears on ferrule seating against the tilted face.
- **Honest version:** cite Tayda, or report the direction as an assumption with both cases.

### U6. Daisy Seed socket allowances are a tautology

- **Where:** `enclosure.json` daisy-seed x J6/J7, 49.152 mm3, which equals the pins' full inserted volume. The socket is a plain box (`generated-parts.ts` sullins).
- **Effect:** the Seed is posed from the socket centres (`place.ts:281-301`). The overlap therefore always equals the bound and cannot detect a pin-row misalignment smaller than about 0.95 mm across the row, or any misalignment along it.
- **Spacing measured:** the sockets are 15.25 mm apart against the Seed3's 15.24, so the risk is low.
- **Can it hide a mismatch? YES in principle, NO here.**
- **Honest version:** a row comparing the socket pitch and spacing against the Seed3's 15.24/2.54 datums.

---

## CLEAN (examined; one line each)

- **Face-part fit `fit.t` (`fit-face.ts:26-68`):** the minimax XY offset is the best case the builder can reach, and it is stated. Check 2 still stacks Tayda face drilling. It is consistent with G352 controls-first.
- **Jack X pose (`place.ts:258`):** the least-squares fit is symmetric and does not pick a jack. The ±3.9 mm residual is reported (its framing is W4).
- **Pots placed by their pins (`place.ts:49-55`, `onPads`):** owner decision G353, guarded by `assertOnPads`.
- **Pot tab removed:** owner decision G351, cited in the part set.
- **Knobs not modelled:** owner declination G354, stated in the report. (The spec's line 279, "Knobs are in the model", is stale against G354.)
- **wall_origin "half-body-height" (`tayda-125B.json:15-22`):** cited to Tayda's drill guide plus datasheet L 35.3. One reading, no fit freedom.
- **Enclosure dimensions (`tayda-125B.json`):** each is cited to an A-5165 letter. The outer draft is put to the owner as a question in the report.
- **Lid modelled as a solid plate with no lip:** this is conservative. Nothing but the uncut LED leads is below Z 5.8 near the walls: jacks from Z 7.62, Seed from 7.535.
- **LED x lid allowances:** trimmed leads cannot reach the lid 23 mm away. Only the J2/J4 pairs matter (W2).
- **Check 8 excluding the uncut LEDs:** stated in the row note.
- **Check 8 Seed header strip:** stated. The pin-limited 2.4 mm standoff (`max(0, 8.4 - 6)`) approximates a standard strip to within about 0.14 mm. Margin 1.17 mm.
- **`judgeOverlap` relative 1e-9 (`fit.ts:178`):** a floating-point guard, not an allowance.
- **Verdict rules (`fit.ts:195-225`):** missing tolerances or limits never pass. "Fails on known contributors" is honest.
- **`refineCheck1` (`fit-owner.ts`):** it only annotates the toggle-graze rows. They still fail.
- **`attachFindings`:** it groups rows by what they carry, not by verdict. Rows are still counted.
- **"Play-under-stack" and "spacing" findings:** fails stay fails, and spacing is stated as no-limit context beside the parts' own failing rows.
- **Check 2 not crediting the parts' play in their board holes:** conservative.
- **Check 3 cover rows (`coverRow`):** they use the minimum bushing diameter, which is the worst case.
- **`missedHoles` (`place.ts:139-161`):** a missed hole is listed, not refused or hidden.
- **Seats (`assemble.ts:95-119`):** measured from KiCad's export, and it refuses if the plane is not a single plane.
- **The simple STEP's boxed bodies (`simple_assembly.py`):** each box is never smaller than its body, so it can over-report but not hide. It inherits the raised state (W1).
- **Proposed-template re-run (`tools/soundsketch/enclosure.ts:91-95`):** it uses the same assembly method and re-fits the face offset to the new holes, so it does not start from a different pose. It inherits the rise (W1). The pot-hole "collision gone" verdicts do not depend on the rise, as measured.
- **Check 7 probe:** radius equals the cut-out. "Lugs wider than the cut-out are not covered" is stated, and the row is not run on the missing body length.

---

## Counts

- WORKAROUND: 4 (W1 raise and everything downstream of it; W2 LED lead allowance into J2/J4; W3 nominal-only body-to-wall overlap with no clearance rows; W4 jack-to-wall gap as "no limit").
- UNSTATED ASSUMPTION: 6 (U1 jack radial float left out of the height stacks; U2 bosses and corner radii omitted and unreported; U3 unmodelled panel parts with no not-run collision rows; U4 R22 agent ruling on Alpha's hole; U5 side-hole drill direction; U6 tautological socket allowance).
- CLEAN: 21.
