Proposed amendment to the approved criteria for the pot swap (G329, G330, G331) and the owner's G332, revision 4

**STATUS: BLOCKED. The main board is not shown to place** ("The board does not place", below): with the seventeen
where G332 puts them, a packing at the placer's clearance against the real keep-outs leaves 122 of 268 parts without a
legal spot, and the approved top-face zones audio_in, audio_out and power do not hold even their own parts. That is an
owner question before any of this can be approved; the placement below is proposed on its own terms only.

This is for the controller to put to the owner, and nothing in it has been applied. These files are unedited:
- floorplan-intent.json
- placement-rules.json
- placement-policy.json
- route-fab-floor.txt
- APPROVAL.md

An agent never authors the criteria its own artifact is judged by. These are the producing agent's proposal, and they
bind only after independent review and the owner's approval.

Revision 4 answers the independent review of revision 3
(.superpowers/sdd/2026-12-02-h7-seed-prototype-layout/g332-review.md): C-1 (area figures hid that the left underside
does not pack; replaced by a packing), I-1 (both makers give the electrolytics' maxima: D 5.5, L 12.0), I-2 (lower
parts weighed), I-3 (J12/J14's practice marked not sourced, their needs stated), I-4 (near_own_circuit now has a check
that fails until the board is placed), I-5 (the fit test replaced by a packing check with a positive and a negative
control). Revision 3 answered the owner's G332 (docs/known-gaps.md): *"I want to do as much of industry standard
practice as possible. Place the parts accordingly, choosing the top or the bottom side of the pcb as necessary
considering physical constraints"*; neither option of revision 2 was chosen. Every item of revision 2 that its review
corrected (R-1, M1, R-7, R-2, M3, R-3, R-4, R-5, R-6, I-1, I-3, I-4, I-5, I-6, I-7, I-8, M4) is kept. Revision 2 is
kept beside this file as proposal-revision-2.md, the text the drawing criteria-amendment-2.png shows (that drawing's
generator now refuses to re-render, since the electrolytics' height it drew as "not on record" is recorded).

The placement and the practices it rests on are docs/h7-seed-prototype/decisions.md, CR-SEED-G332-PLACEMENT (each a
controller ruling the owner may override); the data is circuits/h7-seed-prototype/layout/tall-parts.ts; the packing is
docs/h7-seed-prototype/g332-placement/pack.ts, run by integration/circuits/h7-seed-prototype-tall-parts.test.ts.

Directory: drafted/h7-seed-prototype/h7-seed-prototype/. Line numbers are at HEAD; the two criteria files are unchanged
since cf77c54c, and their sha256 still match APPROVAL.md. Each item gives the file and line, the exact old text, the
proposed new text and the reason. Where a figure can only be measured after the board is regenerated, the new text says
so in angle brackets instead of inventing it.

What changed under the criteria (decisions.md CR-SEED-POT-PTV09, CR-SEED-BOARD-DEPTH, CR-SEED-CONTROL-POSES and
CR-SEED-G332-PLACEMENT):
- The pots are PTV09A-6, whose body sits on the board. There is no room under it, and G319 and R27/R45 are withdrawn.
  **This rests on the open axis-boss question** (CR-SEED-POT-PTV09, flagged for the owner). If the Ø2 boss is real and
  has no hole, the body stands 3.5 off the board, and the 8.4 depth moves with it.
- The board's top face is 8.4 below the panel, not 10.7. That gives:
  - a top room of 7.4 net (it was 9.7);
  - rooms under the board of 21.0 and 18.0 nominal, which is 20.0 and 17.0 net of R39's 1 mm (they were 18.7 and 15.7
    nominal);
  - a collar allowance of 0.31 for build B as it stands (it was 2.61).
- The pots' pin rows face each other, the front row is at y 45.559, the buttons are turned, and the Seed moved 3.834.
  G324's turns are superseded.
- The seventeen parts too tall for the top face go on the underside, standing vertical, each under its own circuit
  (G332; CR-SEED-G332-PLACEMENT).

# Parts above the new 7.4 top room

These are measured by tests/circuits/h7-seed-prototype-intent.test.ts, which no longer treats a height that is not on
record as 0 (commit b4af6ecd).

- **Recorded heights above 7.4, in blocks that may take the top face:**
  - the 1x03 headers with shunt J8 and J9 (audio_in) and J10 and J11 (audio_out), 8.64 each;
  - the 1x02 footswitch lead headers J12 and J14 (panel), 8.38 each.
  - J20 (8.64) and J21 (8.38) are also above 7.4, but they are already on the underside (underside_jumpers, R28).
- **Recorded since revision 3, 12.0 upright (above 7.4):** the eleven 5 x 11 mm radial electrolytics on
  CP_Radial_D5.0mm_P2.00mm: C1, C4, C6 and C8 (power); C20 and C22 (audio_in); C26, C30, C32, C34 and C35 (audio_out).
  Panasonic M-A ABA0000C1218 (01-Sep-25) p. 1, *"øD±0.5"*, *"L ≤ 16：L±1.0"*, for ECA-1VM100 (p. 3, 5.0 x 11.0);
  Nichicon CAT.8100J p. 1, *"φD+0.5 MAX."*, *"L + α MAX."*, α 1.0, for UPJ1V220MDD (p. 6, 5 x 11). So D 5.5 and L 12.0
  at most; PART_HEIGHTS carries 12.0 (heights.ts). They were over the old 9.7 too, unseen, because the intent test once
  read an open height as 0.
- **Not on record, probably short:** the 5 mm discs (33 parts) and the DIN0207 axial resistors (98 parts). Their one
  reading so far is 5.6 for the discs (Vishay K series), and Ø2.4 to 2.5 lying flat for the resistors. They stay where
  they are, and the intent test names them until their sheets are read.

# placement-policy.json, route-fab-floor.txt and APPROVAL.md

No change is proposed. placement-policy.json:127 ("Every anchor and J1, J2 at their exact poses after the run") is
generic, and route-fab-floor.txt names nothing that changed. The controller's approval path records in APPROVAL.md
whatever the owner approves.

# placement-rules.json

## R-1, line 16 (separation.part_to_part.exempt)

Old:
"exempt": "A pair of two parts that are BOTH anchored or owner-placed: their positions are the owner's (layout B, G317, G319, G324), and the rulings that already accept their overlaps stand (R18 pot or button, R19 wall jacks, G319 J2 under the front pots, G322 RV7's leg over J5). Every pair with at least one placed part is held to it.",

New:
"exempt": "A pair of two parts that are BOTH anchored or owner-placed: their positions are the owner's (layout B, G317, G319, G331), and the rulings that already accept their overlaps stand (R18 pot or button, R19 wall jacks, G322 extended by the controller to a pot's lug slot over a jack's rear tab: RV5/J6, RV7/J4, RV8/J7, RV10/J5). Every pair with at least one placed part is held to it.",

Reason:
- G324's turns are superseded by G331.
- "G319 J2 under the front pots" lost its premise.
- The four G322 pairs are LUG_OVER_TAB in tests/circuits/h7-seed-prototype-mech.test.ts.
- Applying G322 to lug TABS is a controller extension that the owner may override. G322's words were about a pot leg, and
  a mounting tab is not a leg.
- The z argument assumes that the tabs are trimmed like leads. It holds for an untrimmed tab up to 4.525 behind the rear
  plane (2.925 past the underside). The tab length is not on record.
- G319 stays in the position list because it is also the owner's Seed placement.

## M1, line 17 (separation.part_to_part.enforced_by)

Old, the sentence: "The anchor pairs G319 and G322 accepted still fail it on the committed board (Task 6e); Task 9's check must read them as the owner's, not as a candidate's."

New: "The anchor pairs G322 accepts (RV5/J6, RV7/J4, RV8/J7, RV10/J5, a controller extension of G322 to the pots' lug slots) are exempt if the check reports them; whether it does is not established: each pot's courtyard is on F.CrtYd and each jack's on B.CrtYd, and courtyards_overlap compares the two faces separately, so until the regenerated board is checked no failure of these pairs is on record. Task 9's check must read any it reports as the owner's, not as a candidate's."

Reason: as R-1. G319's J2 pairs are withdrawn. Revision 2 said these pairs "fail it once the board is regenerated";
that was a prediction stated as fact, withdrawn (re-check, new error 2). The old sentence reported a measured failure on
the committed board (Task 6e), which was not traced here.

## R-7, line 18 (separation.part_to_part.measured_cost)

Old, the R27 clause: "It would be 72% with the room under the pots open, but R27 opens that room only to parts seated at most 1.1 high and none this board places is known to be, so it is usable by no known part and adds nothing today; 68% with the under-Seed room too, which is the owner's."

New: "It would be <fill_seed_room_open>% with the under-Seed room open, which is the owner's. There is no room under the pots: the PTV09A-6's body sits on the board (CR-SEED-POT-PTV09; R27 withdrawn)."

Also: every figure in the line (need 8,757, free 9,907, 88%, 7,968 against 10,187, 78%) becomes
<measure.ts's output on the regenerated board>.

Reason:
- CR-SEED-POT-PTV09 removes the pot-room lever.
- measure.ts reads courtyards from the board, which is stale until it is regenerated. Its output now, for information
  only: at 0.25 mm, need 8,757, free 9,782 (top 4,966.9, underside 4,814.6), 90 % fill, under-Seed room 723.4; at 2 mm,
  need 15,220 and free 7,844.
- Code changes that go with this text, in the same change as the amendment (M4 below).

## R-2, lines 31-33 (heights.top_face)

Old (31): "what": "A part on the top face stands no taller than 9.7 above it.",
New (31): "what": "A part on the top face stands no taller than 7.4 above it.",

Old (32): "value_mm": 9.7,
New (32): "value_mm": 7.4,

Old (33): "derivation": "The panel's inner face is 10.7 above the top face (MC:50, BOX.z.panelInnerFace in layout/box.ts) less the 1 mm mechanical tolerance (MC:285). The anchors that pass through the panel (pots, buttons, LEDs) are the owner's and are not placed.",
New (33): "derivation": "The panel's inner face is 8.4 above the top face (CR-SEED-BOARD-DEPTH: the PTV09A-6's rear plane to its body's front face, Bourns PTV09 REV. 01/25 DS p. 3; BOX.z.panelInnerFace in layout/box.ts) less the 1 mm mechanical tolerance (MC:285). The 8.4 holds only if the pot's rear plane sits on the board: the axis boss with no hole in the recommended layout is an OPEN owner question (CR-SEED-POT-PTV09), and a boss that holds the body 3.5 off the board moves this figure. The anchors that pass through the panel (pots, buttons, LEDs) are the owner's and are not placed; the buttons' stem and the LEDs at this depth are open owner questions (CR-SEED-BOARD-DEPTH).",

## M2, line 34 (heights.top_face.enforced_by)

Old: "enforced_by": "floorplan-intent.json block underside_tall (side B, zone_side at error) for every part whose PART_HEIGHTS above exceeds it: C5 C13 C18 C23 C24 C27 C28 C87 U1 U2. The height check itself, part by part against each room, is Task 9's `heightsFit`.",

New: G332's text, given in "The G332 placement" (M2 there).

## M3, line 35 (heights.top_face.open_heights)

Old: "open_heights": "Three footprints have no fetched height (OPEN_HEIGHTS in layout/heights.ts): the 5 mm radial electrolytic, the 5 mm disc and the DIN0207 axial resistor. Each is short on every reading so far, and is placed on the top face, but no figure has been read for the fitted parts, and Task 9's height check refuses them until one is."

New: "open_heights": "Two footprints have no fetched height (OPEN_HEIGHTS in layout/heights.ts). The 5 mm radial electrolytic is no longer open: 12.0 upright from both makers' sheets (PART_HEIGHTS), 4.6 over 7.4, so its eleven parts stand upright on the underside (G332, CR-SEED-G332-PLACEMENT), 5.0 inside the lip band's 17.0 net. The 5 mm disc (one reading 5.6) and the DIN0207 axial resistor (Ø2.4-2.5 lying) are short on every reading so far and are placed on the top face, but no figure has been read for the fitted parts: tests/circuits/h7-seed-prototype-intent.test.ts names each one, and Task 9's height check refuses them, until one is."

Reason: the review's M3 and M5. The old "short on every reading" was false for the electrolytics.

## R-3, lines 38-40 (heights.under_a_pot_body)

Old (38): "what": "No top-face part courtyard overlaps a pot's courtyard, EXCEPT what ruling R27 opens: parts seated at most 1.1 mm high, outside each pot's leg holes and each position's button land, may sit under a pot (G319, \"parts *will* fit under them\"). The engine has no height-limited region, so R27 is NOT expressed here and the pot courtyard keeps every placed part out; no through-hole part on this board is 1.1 or lower, and the SMD parts' heights are not recorded (decisions.md CR-SEED-UNDER-POT-ROOM). Task 9's height check is where the room could be opened and checked.",
New (38): "what": "No top-face part courtyard overlaps a pot's courtyard, and no part's lead tail, from either face, emerges inside a pot's body plan. There is no room under a pot body (decisions.md CR-SEED-POT-PTV09; R27, R45 and G319 withdrawn with the RV16AF-41).",

Old (39): "why": "The RV16AF-41 body's rear face is 1.6 above the top face (CR-SEED-LEAD-TRIM), so only a lead trimmed to 0.6 fits under it.",
New (39): "why": "The PTV09A-6's rear plane sits on the top face (Bourns PTV09 REV. 01/25 DS p. 3), so its 10 x 12 body leaves no room under it at any part height or lead trim. This rests on the OPEN axis-boss question (CR-SEED-POT-PTV09): if the Ø2 boss holds the body 3.5 off the board, there is room under it and the board depth changes too; the owner settles it.",

Old (40): "enforced_by": "The pot footprint's courtyard (circuits/h7-seed-prototype/footprints.pretty/Potentiometer_Alpha_RV16AF-41_Vertical.kicad_mod, F.CrtYd): a rectangle x -4..14, y -25..1.6 about the shaft at (5, -16), plus a circle of radius 8.5 on it, so it contains the Ø16.5 body. The placer's clearance and the grader's legality keep other top-face bodies out of it."
New (40): "enforced_by": "The pot footprint's courtyard (circuits/h7-seed-prototype/footprints.pretty/Potentiometer_Bourns_PTV09A-6_Single_Vertical.kicad_mod, F.CrtYd): a rectangle x -1.005..12.75, y -8.305..3.305 about the shaft at (7, -2.5), containing the 10 x 12 body, the pins and the lug slots. The placer's clearance and the grader's legality keep other top-face bodies out of it. The placer does NOT see an underside part's lead tails: an underside through-hole part placed where a lead emerges inside a pot's body plan is refused only by the height check (potBodies, tools/pcb/height-pairs.ts) after the run; the underside zones underside_tall and codec_path take in both pot rows (y 22 and 45.559)."

Reason: CR-SEED-POT-PTV09. The courtyard figures are the footprint file's. The last sentence is the review's note on the
lead-tail rule.

## R-4, lines 43-44 (heights.under_a_footswitch_collar)

Old (43): "what": "A top-face part under a footswitch collar (14.05 square on each footswitch axis) stands no taller than 2.61.",
New (43): "what": "A top-face part under a footswitch collar (14.05 square on each footswitch axis) stands no taller than 0.31.",

Old (44): "why": "FIXED_VOLUMES in layout/clearances.ts (MC:379, MC:396; CR-SEED-FOOTSWITCH-STACKUP).",
New (44): "why": "FIXED_VOLUMES in layout/clearances.ts: 8.4 - 7.09 - 1 = 0.31 for build B's collar as it stands (MC:379, MC:396's method at CR-SEED-BOARD-DEPTH; CR-SEED-FOOTSWITCH-STACKUP). The figure is contingent on the open hung-board question (CR-SEED-BOARD-DEPTH): a different collar stack-up, one of the ways out of it, changes the collar's 7.09 and this figure with it. The standoff screw heads under the collar (2.40) do not fit 0.31.",

Reason: CR-SEED-BOARD-DEPTH. Revision 1 said 0.31 "does not depend on the open stack"; that was wrong, and this is
corrected.

## R-5, lines 48-49 (heights.underside_rooms)

Old (48): "what": "An underside part stands no deeper than 18.7 below the underside in the centre, and 15.7 within 4 of a wall.",
New (48): "what": "An underside part stands no deeper than 20.0 below the underside in the centre, and 17.0 within 4 of a wall, each the room (21.0, 18.0) net of the 1 mm tolerance (R39).",

Old (49): "why": "FIG-ROOM-UNDER-BOARD (MC:146-154; BOX.rooms in layout/box.ts). U2 (17.01) and C87 (16.8) therefore keep out of the lip band.",
New (49): "why": "FIG-ROOM-UNDER-BOARD's method (MC:146-154) at CR-SEED-BOARD-DEPTH (BOX.rooms in layout/box.ts), judged net of the tolerance as every room is (R39, CR-SEED-HEIGHTS-NET-OF-TOLERANCE). U2 (17.01) still keeps out of the lip band, 0.01 over its 17.0 net; C87 (16.8) fits it by 0.2.",

Reason: R39 stands. Revision 1's line 49 compared U2 against the nominal 18.0, which was wrong. Line 48 now states the
rooms net, as line 31 already states the top room net. The approved file stated the top room net and the underside rooms
nominal; this removes that mismatch rather than carrying it forward.

## R-6, line 68 (anchors.enclosure_parts.source)

Old: "source": "circuits/h7-seed-prototype/layout/anchors.ts (MC §4.1; RV5 RV6 RV9 RV10 turned a quarter turn by the owner, G324), rear-wall.ts (CR-SEED-REAR-WALL: its x positions were ruled with the Seed at layout B and are fixed figures now), footswitch.ts for SW7 SW8.",
New: "source": "circuits/h7-seed-prototype/layout/anchors.ts (MC §4.1 as the owner's G330 and G331 amend it: PTV09A-6 pin rows facing each other, the front row of control positions at y 45.559, every button turned a quarter turn; CR-SEED-CONTROL-POSES), rear-wall.ts (CR-SEED-REAR-WALL: its x positions were ruled with the Seed at layout B and are fixed figures now), footswitch.ts for SW7 SW8.",

Also, for the owner when the board is regenerated: the adopted drawing labels the pots "KiCad 0" and "KiCad 180", while
the board will show rotations 90 and 270 (CR-SEED-CONTROL-POSES). The poses are the same.

# floorplan-intent.json

## I-1, line 16 (block seed, note)

Old: "note": "The Daisy Seed's sockets, where the owner placed them (G317, G319; CR-SEED-OWNER-PLACED). EXCLUSIVE ON THE UNDERSIDE so no other underside part may sit in the Seed's plan (controller ruling R23 as amended by the owner's G325: no USB plug space). Zone: context.outline_derivation.zones.seed."
New: "note": "The Daisy Seed's sockets, where the owner placed them (G317, G319; CR-SEED-OWNER-PLACED), moved 3.834 toward the rear wall by the owner's G331 (SEED_SOCKETS, layout/owner-placement.ts). EXCLUSIVE ON THE UNDERSIDE so no other underside part may sit in the Seed's plan (controller ruling R23 as amended by the owner's G325: no USB plug space). Zone: context.outline_derivation.zones.seed."

## I-2, block membership (lines 20, 22, 32, 38, 55 and the notes at 34, 40, 56)

The blocks the too-tall parts join are G332's: I-2a to I-2e and I-9 in "The G332 placement".

## I-3, line 72 (block enclosure_anchors, note)

Old: "note": "The main board's enclosure-interface parts, at layout B's positions as anchors (circuits/h7-seed-prototype/layout/anchors.ts; RV5 RV6 RV9 RV10 turned by G324). Declared as a block, with no zone and no side, only so the block census covers every main-board part; must_lock (derived) is what holds them."
New: "note": "The main board's enclosure-interface parts, at layout B's positions as anchors, the control positions as the owner's G330 and G331 amend them (circuits/h7-seed-prototype/layout/anchors.ts; CR-SEED-CONTROL-POSES). Declared as a block, with no zone and no side, only so the block census covers every main-board part; must_lock (derived) is what holds them."

## M7, line 101 (where_the_blocks_came_from)

G332's text, given in "The G332 placement" (M7 there).

## I-4, lines 116 and 124 (zones.seed)

Old (116): "seed": [0.2604, 0.6387, 0.742, 0.8606],
New (116): "seed": [0.2604, 0.5936, 0.742, 0.8156],

Old (124), the resolved sentence: "It resolves to x 30.06..82.87, y 54.93..73.80."
New (124): "It resolves to x 30.06..82.87, y 51.09..69.98."

Also, in the same string, "at the owner's pose" becomes "at the owner's pose moved by G331".

Reason: the zone is derived, not chosen. The old bounds (y 54.9278..73.8026) moved 3.834 with the Seed, and each
fraction is rounded outward to 1e-4 over the outline's bounding box (y 0.6..85.66):
- 51.0938 becomes 0.5936, which resolves to 51.0916;
- 69.9686 becomes 0.8156, which resolves to 69.9750.

The zone holds OWNER_SEED_VOLUMES (y 51.5001..69.5001) and exceeds it by 0.409 and 0.475, both under the test's 0.5.

## I-5, lines 117-118 and 125-126 (zones.underside_tall and zones.codec_path)

Old (117): "underside_tall": [0.2061, 0.04, 0.497, 0.63],
New (117): "underside_tall": [0.2061, 0.04, 0.497, 0.585],

Old (118): "codec_path": [0.497, 0.04, 0.794, 0.63],
New (118): "codec_path": [0.497, 0.04, 0.794, 0.585],

Reason: both zones are on the underside and ran "up to the Seed zone" (y 54.19, 0.74 short of the old 54.93). The Seed
zone now starts at y 51.09, so keeping 0.63 would overlap it (intent_zone_overlap, an error). 0.585 resolves to
y 50.3601, 0.73 short of it, close to the old gap. These are round figures and the drafter's, as line 131 says.

Line 125, underside_tall. Change these parts of the text:
- "y 4.00..54.19" becomes "y 4.00..50.36";
- "the centre room (18.7, MC:152)" becomes "the centre room (21.0, 20.0 net; CR-SEED-BOARD-DEPTH)";
- "inside this zone's 31.90 x 50.19" becomes "inside this zone's 31.90 x 46.36";
- "The ten courtyards fill 754 of its 1,601 mm2 (47%)" becomes "The ten courtyards fill 754 of its 1,479 mm2 (51%)".

"At least 4 from the rear wall (the lip band, MC:153)" still holds, because U2 (17.01) does not fit the lip band's 17.0
net (R-5). **The packing sentence (four cans, 35.11 down) no longer holds** (review C-1): packed against the PTV09A-6 bodies,
the buttons' pads and J19's pads, the zone's own ten do not place at these bounds (C5 is left over). Line 125's
packing sentence is struck; what replaces it waits on the owner ("The board does not place").

Line 126, codec_path:
- "y 4.00..54.19" becomes "y 4.00..50.36";
- "The 83 courtyards fill 799 of its 1,635 mm2 (49%)" becomes "The 83 courtyards fill 799 of its 1,510 mm2 (53%)".

The zone is 32.57 x 46.36. Both courtyard totals are pcbnew's on the committed board, which is stale. <They are
re-measured after the board is regenerated.>

## I-6, line 133 (what_is_not_zoned_and_why)

Old, the clause: "(all at or under 9.7 tall, heights.ts; the underside room is 15.7 or more)"
New: "(all at or under 7.4 tall where a height is recorded, heights.ts, once the parts G332 places have left them; the 5 mm discs and axial resistors are OPEN heights, each named by the intent test; the underside room is 17.0 or more net)"

## I-7, line 136 (legality_budget_reasoning)

Old, the clause: "(each control position's pot and button, R18; the wall jack pairs, R19; J2 under the front pots, G319; RV7's leg over J5, G322)"
New: "(each control position's pot and button, R18; the wall jack pairs, R19; a pot's lug slot over a jack's rear tab, G322 as extended by the controller: RV5/J6, RV7/J4, RV8/J7, RV10/J5)"

## I-8, line 140 (context.fit)

Old: "TWO LEVERS, at 0.25: the top face under the pots' courtyards, keeping their leg holes and the button lands, adds 2,332.6 (top 7,299.5; it would be 72% with the room under the pots open) - but ruling R27 opens it ONLY to parts seated at most 1.1 high, which the engine cannot express and no part this board places is known to meet (no through-hole part is that low; the SMD heights are unrecorded), so that room is usable by no known part and adds nothing today; and the underside under the Seed's plan, the owner's, adds 597.5 (underside 5,538.0; 68% with the under-Seed room too, 12,838 free)."

New: "ONE LEVER, at 0.25: the underside under the Seed's plan, the owner's, adds <seed_room> (underside <free_underside_seed_open>; <fill_seed_room_open>% with the under-Seed room open, <free_seed_open> free). The room under the pots' courtyards is no lever: the PTV09A-6's body sits on the board (CR-SEED-POT-PTV09; R27 withdrawn)."

Also, every other figure in the paragraph becomes <measure.ts's output on the regenerated board>: the need and its
block breakdown (3,578.8 / 1,842.5 / 3,336.0, which change when parts leave audio_in, audio_out and panel), the free
area, the fill, the 0 mm and 2 mm comparisons and the grid figures.

## M4, code that goes with R-7 and I-8, in the same change as the amendment (not criteria; listed so it is not missed)

- tests/circuits/h7-seed-prototype-intent.test.ts, the fit test (line 229 at b4af6ecd) needs three changes:
  - remove `expect(prose).toContain(... "% with the room under the pots")`;
  - remove `expect(prose).toContain("usable by no known part")`;
  - remove `expect(fit).toContain(\`adds ${fmt(num(placer, "pot_room"))}\`)`.

  The under-Seed assertion becomes "% with the under-Seed room open".
- docs/h7-seed-prototype/intent-area/measure.ts and measure.py drop the pot lever (`levers.pots` from POT_BUTTON_PAIRS,
  and pot_room / free_pot_room_open / fill_pot_room_open_percent in the output). Supersede means delete.
- Until the amendment and these changes land together, the fit test fails. It fails today, on 9,782 free.

# The G332 placement: where the parts too tall for the top face go

The owner, G332: *"I want to do as much of industry standard practice as possible. Place the parts accordingly,
choosing the top or the bottom side of the pcb as necessary considering physical constraints"*. Neither option of
revision 2 was chosen. The placement below is CR-SEED-G332-PLACEMENT (docs/h7-seed-prototype/decisions.md), where each
practice is cited to the document it was read from, or written "not sourced".

In plain words: every one of the seventeen goes on the underside, standing as it does now (no new footprint), and each
sits under its own circuit: the input selectors and input-stage caps under the input stages on the right, the output
ones under the output stages on the left, the regulators' caps with the regulators, the VMID caps by the DC jack, and
each footswitch lead header in the front band on its footswitch's side.

| part | face, orientation | region (box frame, underside) | why there |
| --- | --- | --- | --- |
| J8, J9 | underside, vertical 1x03 with shunt | under audio_in, x 74.97..111.16, y 0.60..55.89 | the input stages' selectors; the shunt is reached with the back plate off (R28) |
| J10, J11 | underside, vertical 1x03 with shunt | under audio_out, x 1.50..36.59, y 0.60..55.89 | the output stages' selectors; reached the same way |
| J12 | underside, vertical 1x02 | front left, x 1.50..56.33, y 55.89..85.66 | FSW1's lead to J13, and R101 C78 R102 |
| J14 | underside, vertical 1x02 | front right, x 56.33..111.16, y 55.89..85.66 | FSW2's lead to J15, and R103 C79 R104 |
| C1, C4 | underside, upright | underside_tall | U1's and U2's input (VIN_9V); U1's 3.3 V output |
| C6, C8 | underside, upright | under power, zone underside_power below | the VMID divider; U3's supply |
| C20, C22 | underside, upright | under audio_in | U4's and U5's supply |
| C26, C30, C32, C34, C35 | underside, upright | under audio_out | the output DC blocks; U6's and U7's supply; the output bias |

The parts: J8-J11 are TSW-103-07-G-S with an SNT-100 shunt; J12 and J14 the 1x02 TSW; C1 C4 C6 C8 C20 C22 C32 C34 C35
ECA-1VM100; C26 C30 UPJ1V220MDD. No part changes.

How the electrolytics were decided, on the three practices the owner was told about (decisions.md P4, P8):
- **A lower part** of the same value and rating: no current maker's sheet found (Rubycon's 5 mm-high MH5 is marked
  obsolete by Rubycon; 7 mm-high parts reach 8.0, over 7.4; Nichicon's current radial catalogues start at φ8).
- **Laid on the top face:** 5.5 high fits 7.4; leads formed before soldering (Nichicon), at least 0.8 straight before
  the bend (J-STD-001E 6.11), fixed with a halide-free material kept off the end seal (Nichicon); the bend radius is not
  sourced. Its courtyard is at least 14.85 x 6.5 = 96.5 mm2, against 56.25 upright, on the face with the least room.
- **Upright on the underside:** 12.0 in the lip band's 17.0; ruled, on physical constraint.
- Right-angle headers would be low enough for the top, but the top face is reached only with the board out (R28).
- J12 and J14 rest on a practice that is **not sourced** (P7); their mating housing and the lead's route to J13/J15 are
  not on record.

Every move rests on the 8.4 board depth, which rests on the open axis-boss question (CR-SEED-POT-PTV09): if the boss
holds the pot body 3.5 off the board, the top room returns to about 10.9 net and most of the seventeen fit the top.

## The board does not place

`pack.ts` places every main-board part, most constrained first, at the placer's clearance 0.25, against the real
keep-outs from the layout data: no lead tail inside a pot body, over a wall jack's body (the jacks sit on the
underside) or over a hung board (z open); no underside body in the Seed zone. A greedy first fit: what it cannot place
is not shown to place. Controls: codec_path's 83 place in their zone; underside_tall's ten at these bounds do not.

- **With the seventeen where G332 puts them and the approved zones: 146 of 268 placed, 122 not** (audio_in 28,
  audio_out 23, power 6, underside_tall 1, the seventeen 12, panel 22, io 26, bypass 4).
- **The approved top-face zones do not hold their own parts:** less the seventeen, audio_in places 9 of 32, audio_out
  5 of 26, power 10 of 14. Their outer thirds lie over the wall jacks' bodies, and the pots and buttons take most of
  the rest.
- **With no zones at all, 121 are still left;** 200 DIN0207 resistors alone stop at 65, and the board carries 98.
- So the region rules below cannot be shown to hold until the board's room is settled. What the board may give up or
  change (for example the 83 unfitted codec footprints kept by G328, the resistors' footprint, the hung boards' z,
  treated here as blocking both faces because it is open) is the owner's; no option is chosen here.
- Not drawn (review M-7): the placement goes as text; a plan-view drawing waits until there is a placement to draw.

## Criteria text

floorplan-intent.json:
- **I-2a, line 20 (underside_tall refs).** Old: `"refs": ["C5", "C13", "C18", "C23", "C24", "C27", "C28", "C87", "U1", "U2"],`
  New: `"refs": ["C1", "C4", "C5", "C13", "C18", "C23", "C24", "C27", "C28", "C87", "U1", "U2"],`
- **I-2b, line 22 (underside_tall note).** New: "Every part taller than the top face allows: PART_HEIGHTS
  (circuits/h7-seed-prototype/layout/heights.ts) above 7.4, the 8.4 from the top face to the panel's inner face
  (CR-SEED-BOARD-DEPTH) less the 1 mm tolerance (MC:285): TO-220 U2 17.01, disc C87 16.8, the 8 mm electrolytics C5 C13
  C18 C23 C24 C27 C28 13.0, R-78E U1 10.9; and, by G332 (CR-SEED-G332-PLACEMENT), the regulators' 5 x 11 electrolytics
  C1 (U1 and U2's input, VIN_9V) and C4 (U1's output), placed with the parts they serve (12.0 upright at most, Panasonic
  M-A p. 1, PART_HEIGHTS). They go on the underside, in the centre room (20.0 net), never in the lip band (17.0 net), which U2
  would not fit. Zone: context.outline_derivation.zones.underside_tall."
  Reason: G332; C1 and C4 serve U1 and U2, which are in this block (P2).
- **I-2c, the moved refs leave their page blocks.** Line 32 (audio_in) loses C20 C22 J8 J9; line 38 (audio_out) loses
  C26 C30 C32 C34 C35 J10 J11; line 44 (power) loses C1 C4 C6 C8; line 55 (panel) loses J12 J14.
- **I-2d, the notes.** Line 34: "less its two tall coupling caps C13 C18 (underside_tall)" becomes "less its tall parts:
  C13 C18 (underside_tall) and C20 C22 J8 J9 (underside_input_parts, G332)". Line 40: "less its four tall caps C23 C24
  C27 C28 (underside_tall)" becomes "less its tall parts: C23 C24 C27 C28 (underside_tall) and C26 C30 C32 C34 C35 J10
  J11 (underside_output_parts, G332)". Line 46: "and its tall parts U1 U2 C5 (underside_tall)" becomes "and its tall
  parts U1 U2 C1 C4 C5 (underside_tall) and C6 C8 (underside_power_caps, G332)". Line 56: "and the main-board ends of
  the footswitch leads J12 J14" becomes "(the main-board ends of the footswitch leads J12 J14 are in
  underside_fsw_leads, G332)".
- **I-2e, four new blocks after underside_jumpers (lines 63-68), each "side": "B":**
  - `{"name": "underside_input_parts", "refs": ["C20", "C22", "J8", "J9"], "side": "B", "note": "The input selector headers with shunts and the input op-amps' 5 x 11 supply bulks (audio_in page): too tall for the top face at 8.4 (CR-SEED-BOARD-DEPTH). UNDERSIDE by G332 (CR-SEED-G332-PLACEMENT): a shunt there is reached with the back plate off (R28), and each part sits under the input stages it serves. NO ZONE, measured: a rectangle under audio_in overlaps codec_path (an intent_zone_overlap error), and the part of it clear of codec_path, x 88.57..111.16, has 124.7 mm2 free against 133.4 needed. Held near its stages by placement-rules.json proximity.near_own_circuit and, for C20 C22, the decap rule."}`
  - `{"name": "underside_output_parts", "refs": ["C26", "C30", "C32", "C34", "C35", "J10", "J11"], "side": "B", "note": "The same for the audio_out page: the output selectors, the output DC blocks, U6 and U7's supply bulks and the output bias cap. NO ZONE, measured: a rectangle under audio_out overlaps underside_tall, and the part of it clear of underside_tall, x 1.50..24.10, has 56.2 mm2 free against 232.5 needed. Held by proximity.near_own_circuit and, for C32 C34, the decap rule."}`
  - `{"name": "underside_power_caps", "refs": ["C6", "C8"], "side": "B", "note": "The VMID divider's cap and U3's supply bulk (power page), 5 x 11, too tall for the top face at 8.4. UNDERSIDE by G332, by the DC jack under the power stage. Zone: context.outline_derivation.zones.underside_power."}`
  - `{"name": "underside_fsw_leads", "refs": ["J12", "J14"], "side": "B", "note": "The main-board ends of the footswitch leads (panel page), 1x02, 8.38 unmated, too tall for the top face at 8.4. UNDERSIDE by G332, toward the hung boards their leads go to (J13, J15 on the hung boards' underside). NO ZONE: one rectangle per footswitch side would overlap underside_power. Held by proximity.near_own_circuit (front left for J12, front right for J14). The lead's route and the mating housing's height are not on record."}`
- **I-9, line 121 and a new zone (zones).** After `"power": [0.67, 0.65, 1.0, 1.0]` add `"underside_power": [0.742, 0.65, 1.0, 1.0]`.
  Its why (after line 129): "x 82.87..111.16, y 55.89..85.66 on the underside: under the power zone, from the Seed zone's
  right edge (x 82.87, the same fraction 0.742, so the two touch and do not overlap). 431.1 mm2 free against 66.1
  needed, by the area method of revision 3; whether the engine reads a shared edge as an overlap is not shown (no resolver
  run; review M-5)." Reason: a zone holds C6 C8 by the DC jack without overlapping another
  underside zone, which the other three new blocks cannot have (their notes).
- **M7, line 101 (where_the_blocks_came_from).** Old clause: "parts too tall for the top face (heights.ts) go to
  underside_tall;" New: "parts too tall for the top face (heights.ts, or whose nominal case is: the 5 x 11
  electrolytics, OPEN heights) go to the underside by G332 (CR-SEED-G332-PLACEMENT, layout/tall-parts.ts): to
  underside_tall if they are U1, U2, C5, C13, C18, C23, C24, C27, C28, C87 or serve the regulators (C1, C4); otherwise
  to an underside block of their own page (underside_input_parts, underside_output_parts, underside_power_caps,
  underside_fsw_leads), the hand-set J20 J21 staying in underside_jumpers (R28);"

placement-rules.json:
- **M2, line 34 (top_face_room.enforced_by).** New: "floorplan-intent.json's side-B blocks (zone_side at error) for
  every part whose PART_HEIGHTS above exceeds it, or whose nominal case does (the 5 x 11 electrolytics, OPEN heights):
  underside_tall C1 C4 C5 C13 C18 C23 C24 C27 C28 C87 U1 U2; underside_input_parts C20 C22 J8 J9;
  underside_output_parts C26 C30 C32 C34 C35 J10 J11; underside_power_caps C6 C8; underside_fsw_leads J12 J14;
  underside_jumpers J20 J21 (R28). The height check itself, part by part against each room, is Task 9's `heightsFit`."
- **M3, line 35 (open_heights):** the M3 item above, which now carries G332's text.
- **N-1, line 25 (separation.input_to_output.enforced_by).** Old: "floorplan-intent.json zones audio_in and audio_out,
  graded by zone_containment at error severity." New: "floorplan-intent.json zones audio_in and audio_out, graded by
  zone_containment at error severity; for the stages' parts on the underside (G332), proximity.near_own_circuit."
- **N-2, a new rule after proximity.decoupling (line 62), `proximity.near_own_circuit`:**
  `"near_own_circuit": {"what": "Each part G332 moved to the underside lies in the region under its own circuit: its courtyard's centre inside UNDERSIDE_REGIONS[region] for its entry in TALL_PARTS (circuits/h7-seed-prototype/layout/tall-parts.ts).", "why": "The owner's G332 (docs/known-gaps.md): industry standard practice, a part near the circuit it serves (decisions.md CR-SEED-G332-PLACEMENT, P1-P3). The regions are the approved top-face zones of each part's page taken on the underside, underside_tall for the regulators' caps, and the front band on each footswitch's side for J12 J14.", "enforced_by": "integration/circuits/h7-seed-prototype-tall-parts.test.ts, NEAR OWN CIRCUIT: reads each part's pose and face on the committed board and FAILS BY NAME until each is in its region; it fails today, since the board does not place them. The grader does not run it; until Task 9 puts it in the run's checks, the test is where it can fail. underside_power's zone and, for C1 C4 C8 C20 C22 C32 C34, the decap rule (10.0) hold part of it in the run itself."}`

## Code that goes with this text, in the same change (not criteria; listed so it is not missed)

- **M8.** tests/circuits/h7-seed-prototype-intent.test.ts `derivedBlocks` files a too-tall part under underside_tall
  (line 117) and an OPEN height under "(height not on record)" (line 121). It must read layout/tall-parts.ts instead:
  each TALL_PARTS entry to its block (underside_tall when its region is underside_tall, else its page's underside
  block), and the eleven electrolytics then leave every top-face block, which also clears them from the "not on record"
  test (the five discs' and the resistors' open heights still fail it by name).
- **M4** as above: the fit test's pot-room assertions go, and measure.ts / measure.py drop the pot lever.

## Until the amendment lands, these checks fail by name

- "THE BOARD PLACES" (integration/circuits/h7-seed-prototype-tall-parts.test.ts), until the owner settles the board's room;
- "NEAR OWN CIRCUIT", until the board is placed;

- "every block of the intent is the model's page less the stated cuts" (M8);
- "every part too tall for the top face is in an underside block";
- "no placed part is judged on a height that is not on record" (the open heights; the eleven electrolytics leave the
  top-face blocks with this amendment, the discs and resistors stay until their sheets are read);
- "the seed zone holds the Seed's own volumes" (I-4);
- the fit test (R-7, I-8, M4).
