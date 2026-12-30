# h7 Seed stack plan 3, Task 4 Step 4: criteria review

**What this is.** The criteria reviewer's report on `drafted/h7-seed-stack/panel/panel-rules.json`,
`panel-intent.json` and `CRITERIA-NOTES.md` as committed in `5d719dd3`. The reviewer wrote neither file and no
arrangement code, and has edited neither. These are findings, not a verdict. The owner's approval (Step 5) is what
binds.

**Reviewed against:** plan 3 (`docs/superpowers/plans/2026-12-16-h7-seed-stack-3-panel.md`: Global Constraints,
decisions 2-10, Task 4 Steps 1-3); the spec (`docs/superpowers/specs/2026-12-12-h7-seed-stack-design.md`: owner decisions
3, 11, 12, "Panel width", "Panel parts may change form, not function"); `docs/known-gaps.md` G353 and G354;
`docs/h7-platform/mechanical-and-controls.md` ("MC"); `circuits/h7-seed-stack/panel/{case,inventory,part-fronts,geometry}.ts`;
`docs/h7-seed-stack/panel/sources/README.md`; `docs/h7-seed-stack/decisions.md` (CR-STACK-PANEL-PARTS, "Panel (plan 3
...)", "Panel part fronts"); `tools/stack/panel-rules.ts` and `tools/stack/panel-check.ts`.

## Summary

- **One finding blocks approval** (F1): the intent's order is not checked by anything. The checker holds each item
  inside its zone but ignores `positions` order, `layout` and `columns`, so a panel with the rows of controls swapped, or
  the inputs reversed, would pass.
- **Six should be fixed before the owner sees the criteria** (F2-F7):
  - two gap figures do not meet their own stated reasons (knob to jack, jack to DC);
  - the "nut wrench" reason Step 1 names is not addressed;
  - the two body-size estimates that drive most of the figures (plug, fingertip) could be sourced;
  - the checker does not do two things CRITERIA-NOTES section 1 requires of it;
  - the maxWidthHp page budget is incomplete.
- **The rest are notes** (F8-F16).
- **Confirmed by reading:**
  - every MC line cited says what is quoted;
  - every derived figure's arithmetic is right, except one capacity sum in the notes (F12);
  - the zones tile the usable area without overlap and inside the rail keep-out bands;
  - every inventory position is in exactly one zone;
  - MC's box frame maps to the panel's front view as the intent says;
  - at 26 HP the inventory is not shown impossible by a rough size sum.

## How this was checked

- **Read:** the three files whole; every cited MC line (see F-list below and "Citations checked"); the plan, the spec
  sections, G353, G354, the decisions.md sections, the four panel source files and the two tool files whole.
- **Run** (a scratch script, not committed, through `~/.bun/bin/bun`): loaded both criteria files through
  `loadRules`/`loadIntent`, which accept them, so no source trips `NAMES_ARRANGEMENT`. Printed `PANEL_INVENTORY`. The
  script also measured:
  - each inventory position's zone membership;
  - the pair coverage of `frontGaps`;
  - `widthForHp` and `mountingSlots` at 26, 30, 35 and 36 HP;
  - every direct footprint's courtyard as `footprintCourtyards` reads it.
- **Not checked:**
  - any data sheet page: these files cite case.ts, part-fronts.ts and MC, not data sheets, and the Task 3 figures were
    taken as given;
  - the plug body, fingertip and printer margin estimates against the world, since no source in the repository prints
    them;
  - whether `shapeGap`'s convex-polygon distance is correct in every case;
  - whether a placement actually exists. No arrangement was written, as instructed.

## Findings

### F1. The intent's order is not checked by the checker (blocks approval)

- **What is wrong.** Plan Task 4 Step 2 asks the intent to name "the zones and their order", following any order MC or the
  spec states. The intent states orders:
  - `out_l, out_r, exp` top to bottom;
  - `in_l, in_r, 9v` top to bottom;
  - `pos1-pos3` above `pos4-pos6`, each left to right, "an even 2 x 3 grid" (EC-LAYOUT-B);
  - `fsw1, led1, led2, fsw2` left to right;
  - `midi_out, usb, midi_in` left to right.

  `checkPanel` (`tools/stack/panel-check.ts` lines 353-366) checks only that each item's front lies inside the rectangle
  of the zone listing it. Nothing reads `positions` order, `layout` or `columns`; they are parsed (`panel-rules.ts`
  lines 115-134) and then unused. So an arrangement passes with any of these faults:
  - pos4 above pos1;
  - in_r above in_l;
  - led2 beside fsw1;
  - the six control positions scattered unevenly within their zone.

  Decision 7 says the arranger places "in the intent's order". That makes order an arranger behaviour, and nothing an
  independent check holds the arranger to. This is the gap CLAUDE.md's invariant is about: the criterion reaches the
  artifact only through the producer's own code.
- **Evidence.** `panel-check.ts` 353-366 (the only zone check); `panel-intent.json` lines 16, 27, 37, 48, 58 (the `why`s
  stating order); MC line 96 (EC-LAYOUT-B, "an even 2 x 3 grid").
- **Also unstated.** The order convention lives only in prose. The intent does not say machine-readably that a `grid`
  fills row-major, that rows run top to bottom and columns left to right, or what "even" means.
- **What would settle it:**
  - The checker gains an order rule. For a `row`, centres strictly increase in x in list order. For a `grid`, row-major
    with `columns`: centres in a row share y within a stated tolerance, and columns share x within it. Say whether
    "even" means equal pitch. The rule needs a test with a swapped pair.
  - The intent (or CRITERIA-NOTES) states the convention the check uses.
  - Alternatively the owner is told plainly, in the Step 5 picture, that order is not checked.

### F2. Knob to jack, 7.5, leaves less grip room than the author's own knob rule asks (should fix)

- **What is wrong.** Four `frontGaps` entries are knob-led, knob-midi, knob-dc and knob-usb (`panel-rules.json` lines 44,
  64, 74, 84). They say the fingers gripping a knob "need the same 4 beside it whatever stands there". Knob to jack is set
  only by the plug: 5.25 + 2.0 = 7.25, rounded to 7.5 (line 54). With a plug in the jack, the space beside the knob is
  7.5 - 5.25 = 2.25 nominal, and 0.25 after both drilling errors. That is less than the 4 the same file says grip needs.
  The rule takes the larger of two reasons where both apply at once, and so it meets neither.
- **The same pattern, weaker.** Button to jack and footswitch to jack are 7.5 (lines 124, 184). A fingertip reaching
  4.75 and a plug reaching 5.25 overlap by 2.5 there. Whether a finger may brush a plug body is a judgement the file does
  not state; for a knob, it does state one.
- **What would settle it.** Either:
  - knob-jack becomes 5.25 + 4 = 9.25, rounded to 9.5 (with or without the drilling error, consistent with the author's
    section 4 choice not to add it to grip figures), and the button/footswitch-jack entries say whether finger and plug
    add; or
  - the source says why grip room beside a plugged jack is not needed.

  Rough fit at 26 HP with 9.5: a jack can sit at the outer side of its 18.997 column. Its hole's inner edge is then at
  6.5 + 9.5 = 16.0, and a knob is at least 25.5. The knob span is 25.5..106.23 = 80.73 against 65 needed. So 9.5 does
  not make 26 HP impossible on width.

### F3. Jack to DC, 7.5, does not cover the barrel plug, which the source says it does (should fix)

- **What is wrong.** The jack-dc source (`panel-rules.json` line 294) says the 1/4 in plug "must not stand over a
  neighbour's front envelope (a knob, a nut, a lens, a flange or another plug)". The DC jack's barrel plug lies partly
  outside its front envelope. CRITERIA-NOTES line 97 says it "can reach about 0.43 beyond the nut's flat". The reviewer
  recomputed the figure from part-fronts.ts and geometry.ts and confirms it:
  - plug 12 across, centred (0, -2);
  - hex 14.6 across the flats, corners on y;
  - largest protrusion = 6 - 7.3 + 2 sin 60 = 0.432, beyond the flats at 240 and 300 degrees.

  Plug to plug is then 7.5 - 5.25 - 0.43 = 1.82 nominal, and -0.18 after the 2.0 drilling allowance: the two plugs can
  touch. The 3.0 floor's claim for the midi/led/usb pairs with dc was checked and holds (2.57 nominal, 0.57 after drilling).
- **What would settle it.** Jack-dc 5.25 + 0.43 + 2.0 = 7.68, rounded to 8.0, or a source saying why the 0.43 does not
  bind. Optionally, knob-dc (4.0, line 74) notes that the barrel plug takes 0.43 of the grip room.

### F4. The "nut wrench" reason Step 1 names is not addressed (should fix)

- **What is wrong.** Task 4 Step 1 lists the reasons for the other pairs as "a plug's body, a finger on a button, a nut
  wrench". No rule or note mentions a wrench or socket. Two nuts are modelled:
  - the PJ-011A's 14.60 across the flats, 16.86 across the corners;
  - the ACJS-MV35-3's M6 nut, inside its 13 washer.

  A socket for a 14.6 nut is commonly near 20 across, about 1.6 beyond the corners. That is more than the 3.0 floor
  leaves after two drilling errors (1.0) on the midi-dc, led-dc and dc-usb pairs. G354 ("dont worry about nut sizes")
  covers the unmodelled nuts. It does not obviously cover access to nuts whose sizes are known.
- **What would settle it.** Either a wrench/socket clearance with its source, or a stated ruling that the nuts are
  tightened with an open spanner or before neighbours are fitted, so wrench access does not bind. Either one is recorded
  in the source of the floor entries.

### F5. The plug body (20) and fingertip (16) are unsourced estimates driving most figures (should fix, or owner accepts explicitly)

- **What is wrong.** Plan Global Constraints:
  - "Every figure in them cites a data sheet, the case data (Task 1), or the pedal's mechanical spec";
  - "Every dimension cites a document and page".

  The 20 plug body sets edgeMargin and every jack gap (12.5, 7.5). The 16 fingertip sets every button and footswitch gap
  (7.0). Both are labelled controller estimates with a physical reason, and CRITERIA-NOTES section 3 flags them, so they
  are honest. But both are "remembered" figures, and `docs/h7-seed-stack/panel/sources/README.md` holds no plug or finger
  source. A maker's drawing of a common straight 1/4 in plug could be fetched and saved as the plan's sources rule
  requires. A published fingertip breadth figure could be cited too. Right-angle and pancake plugs are excluded (notes
  line 106); for a pedal on a rack that is a real use case, and it is the owner's call.
- **What would settle it.** Fetch and cite a plug drawing (and a fingertip figure). Or put both estimates, and the
  right-angle exclusion, in the Step 5 table as explicit questions the owner's verdict answers.

### F6. The checker does not do what CRITERIA-NOTES section 1 requires of it (should fix)

- **What is wrong.** CRITERIA-NOTES lines 79-80 require two things:
  - "The checker must refuse an item with no front shape and no drilled opening rather than skip it";
  - "its output must name each item measured by its opening, every run".

  `panel-check.ts` line 242-243 adds every item's drilled holes to its front shapes. That is the author's rule, applied
  to all items. But:
  - (a) An item with neither opening nor front feature gets `front = []`. Then `gapOf` (line 255) is `Math.min()` of
    nothing, which is `Infinity`, so every front gap passes. The edge, keep-out and zone loops (340, 362) iterate
    nothing. That is the silent pass the notes warn of. It is not live today, because every part has an opening, but the
    refusal the notes ask for is absent.
  - (b) Nothing reports that the ACJS-MV-5 and MB2011 are measured by their holes alone. CONSTITUTION Principle 4 says
    a fallback is loud.
- **What would settle it.** The checker throws on an item whose placed front is empty. It returns or prints a named
  notice listing each item whose front envelope is its opening only. Both need a test.

### F7. maxWidthHp's page budget is not complete (should fix)

- **What is wrong.** The source (`panel-rules.json` line 368) budgets width correctly:
  - 215.9 - 2 x 12.7 = 190.5;
  - less 2 x 5.0 is 180.5;
  - widthForHp(35) = 177.45 fits and widthForHp(36) = 182.53 does not (both confirmed by running `widthForHp`).

  For height it says only "128.5 + 100 is less than the 254.0 printable height". Decision 5 also needs, inside the
  printable rectangle:
  - the horizontal 100 mm bar and the 4 in bar;
  - the note;
  - the labels that may stand outside the outline (5.0, on the author's own allowance, above and below as well as
    beside).

  128.5 + 100 + 2 x 5 leaves 15.5 for everything else unless those sit beside the vertical bar. Separately, "a 4 in bar
  beside the horizontal one" cannot be read as side by side, since 100 + 101.6 = 201.6 > 190.5 at any width.
- **What would settle it.** The source states the assumed page layout (for example, the horizontal bars and note beside
  the vertical bar, below the panel), and the height sum that results, so Task 6 inherits a layout known to fit rather
  than discovering at 35 HP that it does not. A misfit is refused loudly by Task 6, so the harm is a late stop, not a
  wrong template.

### F8. The 1.0 hand-drilling error and decision 2's 0.5 hole clearance disagree (note; outside these files)

- **What.** Every gap adds 1.0 per hole for hand-drilling error (from `case.ts` slotTravel, itself a controller ruling).
  Decision 2 gives each hole only 0.5 over the thread (0.25 radial). Each part's board position is fixed by its
  footprint, so a hole 1.0 off will not pass its bushing. Either the error is much less than 1.0, which makes these gaps
  conservative, or the holes need more clearance. Spec decision 12 leaves the clearance to the builder and has it stated
  on the template.
- **Severity.** Note. The criteria are conservative under either reading, because a larger hole shrinks the plug's
  overhang beyond it. But the plan's premises disagree, and the owner should see both figures together.
- **What would settle it.** The controller raises it with the decision 2 figures, or the template's stated clearance
  becomes the same figure as the criteria's drilling error.

### F9. Some protections hold only incidentally (note)

- **The rail band.** Rail keep-out is checked on front envelopes. For a jack, the front envelope is the 9.5 hole, so the
  zones would let a jack's hole sit at y = 6.0. Its 20 plug would then reach y = 0.75, over the M3 head at slot (7.5, 3).
  It does not happen only because the back body (16) and courtyard (17) must lie inside the aperture plus margin: a jack
  centre is then at least 11.25 + 8.5 = 19.75, and its plug at least 9.75.
- **The side edges.** No rule holds back envelopes or courtyards inside the panel's side edges, where the neighbouring
  module's space begins. Today edgeMargin keeps them there: for example, a jack body edge is at least 11.25 - 8 = 3.25
  from the edge.
- **What would settle it.** Either say in the sources that these are relied on, or add the rules, so a later change to
  one rule does not silently remove another's protection.

### F10. Washers at the slots, from Step 1's usable-area list, are not mentioned (note)

- **What.** Step 1: "the panel less the case's rail keep-outs, the screw heads and washers at each slot". The keep-out
  band (case.ts 6.0) is head only. Doepfer names M3x6 DIN 7985 screws and no washer. One sentence saying so, or a washer
  figure, would close it.

### F11. LED association is only "within 20 of its own" (note)

- **What.** MC 289's reason is "so the light is seen as that switch's". The rule allows led1 to be as near fsw2 as fsw1.
  With F1's order check, fsw1, led1, led2, fsw2 left to right makes that unlikely, but not impossible.
- **What would settle it.** Optional: each LED nearer its own footswitch than the other.

### F12. CRITERIA-NOTES section 5's footswitch row sum uses the lens, not the drilled hole (note)

- **Where.** Line 134: "6.5 + 7 + 5 + 3 + 5 + 7 + 6.5 = 40".
- **What.** The checker's LED front includes its 5.5 drilled hole (decision 2's lens ruling), so the row is 41. It does
  not change the conclusion. The "needs 80" sum (line 131) assumes jacks at the inner edge of their columns; they can sit
  outward, so it is conservative.

### F13. Zone width stated as "19.0" is 18.997 (note)

- **Where.** `panel-intent.json` lines 13 and 23.
- **What.** 0.16 x 118.73 = 18.997, not 19.0. It still holds the 9.5 hole and the PJ-011A's 16.86 across the corners at
  any rotation. A wording fix only.

### F14. The MB2011 cap is covered only by the agent's reading of G354 (note)

- **What.** G354's own text says the cap reading "is the agent's, not his words". The button gaps are measured from the
  6.5 hole and covered by the 16 fingertip as long as the cap is under 16 across. Worth one line in the Step 5 table so
  the owner sees the reading he did not give.

### F15. Back-to-back clearance is measured on bodies, not footprints (note)

- **What.** `backGap` is between back envelopes. The PTV09's pins sit 7 from the shaft (part-fronts.ts line 190), just
  outside its 12 x 10 body (line 177-179). So two footprints could crowd where the bodies do not. With the front gaps as
  written, the reviewer found no pair where that can happen: for example, a button axis is at least 19.75 from a pot
  axis, its body reaches 6.5, and the pot's pads reach 7.9. The protection is incidental.
- **What would settle it.** Optionally, hold courtyards apart as well; the checker already has them.

### F16. MC 286, MC 287 and the footswitch (note; author flagged)

- **What.** MC 287's 10 is measured to a hole, not a nut, and its foot reason does not hold for a finger button. The
  same part as a control button gets 7.0 from a knob, and 10 as a footswitch. The author follows MC as written and
  flags it (CRITERIA-NOTES section 4). The reviewer agrees it is the owner's question. Knob-knob 4 and knob-footswitch 10
  add no drilling error; also flagged, and also the owner's.

## Items in CRITERIA-NOTES section 6, answered

1. **The empty front envelopes.** The checker adds drilled holes to every item's front (`panel-check.ts` 242-243), so
   the jacks and buttons are measured by their openings as the author intended. The refusal and the notice are missing:
   F6.
2. **MC 287 for a finger.** Agreed, owner's question: F16.
3. **No schema key for zone semantics or the empty-envelope rule.** The checker implements section 2's reading (front
   envelope, both fits, inside the zone) at lines 353-366, citing CRITERIA-NOTES. A key would make the reading part of
   the approved files rather than a comment. Recommended, not blocking.
4. **The USB flange held front and back.** Checked:
   - the digital zone's 44.0 bottom admits the flange: the top is at least 11.25, so the bottom is at least 42.25;
   - the checker holds the back flange inside the aperture margin (apTop = 10.25 + 1.0 = 11.25);
   - the front flange is inside the zone. Consistent.
5. **`exp` is a jack.** Confirmed: `classOf` maps `exp` to jack (`panel-check.ts` line 220), and the inventory gives it
   ACJS-MV-5.

## Internal consistency, confirmed

- **Zones.** All five zones are inside the rail keep-out bands: top at least 6.0, bottom at most 128.5 - 6.0 = 122.5.
  Horizontally:
  - outputs 0..0.16, centre 0.16..0.84, inputs 0.84..1.0;
  - the centre column is split vertically into digital 6.0..44.0, controls 44.0..94.0 and footswitches 94.0..122.5.

  Shared edges only; no overlap.
- **Inventory.** It has 19 positions (`9v, in_l, in_r, out_l, out_r, pos1-pos6, fsw1, fsw2, exp, midi_out, midi_in, led1,
  led2, usb`). Each is in exactly one zone, with no extras and no duplicates (run).
- **Front gaps.** All 8 classes, 34 entries, no duplicate pair. The only uncovered pairs are dc-dc and usb-usb. They
  cannot occur, since there is one of each, and the checker would name them if they did.
- **The frame.** MC line 21 defines the box frame: "seen from above, x 0 … 112.66 from the left wall, y 0 … 87.16 from
  the rear wall toward the player". Seen from the player's side, the rear is up. That is the panel's front view with y
  down and the rear at the top, as the intent says. The positions follow:
  - left-wall jacks (MC 273) go to the left column, right-wall jacks and DC (MC 274) to the right;
  - y = 22 above y = 49 for the control rows (MC 269-270);
  - y = 77 at the bottom for the footswitches and LEDs (MC 271-272);
  - x order FSW1 25.50, LED1 42.00, LED2 70.66, FSW2 87.16.
- **LED distance.** MC 279's "LEDs 16.5 inboard of each footswitch" is 42.00 - 25.50, axis to axis. So
  `ledToFootswitch` measured axis to axis matches how MC measured it.

## Arithmetic, confirmed

| Figure | Check |
| --- | --- |
| Plug overhang | 20/2 - 9.5/2 = 5.25 |
| edgeMargin | 5.25 + 1.0 = 6.25, rounded to 6.5; more than 2 x 2.0 |
| Finger | 16/2 - 6.5/2 = 4.75; + 2.0 = 6.75, rounded to 7.0 |
| Plug gap | 5.25 + 2.0 = 7.25, rounded to 7.5 |
| Jack to jack | 20 + 2 = 22; 22 - 9.5 = 12.5 |
| Floor | 1.0 + 2.0 = 3.0 |
| Width at 26 HP | 26 x 5.08 - 0.35 = 131.73 (run); usable 118.73; 0.16 of it = 18.997; 0.68 of it = 80.74 |
| Aperture | (128.5 - 108)/2 = 10.25, + 1.0 = 11.25; 11.25 + 31 = 42.25, under 44.0 |
| Controls height | 19 + 4 + 19 + 4 = 46, under 50 |
| maxWidthHp | 215.9 - 25.4 - 10 = 180.5; 177.45 fits, 182.53 does not (both run); case maximum 84 |
| Barrel plug beyond the nut | 0.432 (F3) |

## Feasibility (rough size sums; nothing placed)

**Not shown too tight.** At 26 HP, all of these pass:
- the knob row, 65, fits in 80.74;
- the digital row, 58, fits in 80.74;
- the footswitch row, 41 (F12), fits;
- the controls height, 46, fits in 50;
- the USB flange fits under the aperture limit;
- a footswitch body bottom stays at most 113.75, under 117.25;
- the jack columns hold three items each in 116.5, needing about 9.5 x 2 + 16.86 + 12.5 + 7.5 = 55.86;
- the MIDI jacks' 17 courtyard needs a centre from 19.75 to 37.5, inside the digital zone.

F2's 9.5 and F3's 8.0 also fit at 26 HP on these sums.

**Too loose.** The places where a panel could pass and not be usable as the owner described:
- F1: order and evenness are unchecked;
- F2 and F3: plug against knob and plug against plug;
- F4: wrench access;
- F5: the plug and finger figures are unverified, and right-angle plugs are excluded.

## Citations checked (opened and read)

**MC (`docs/h7-platform/mechanical-and-controls.md`):**
- line 21: the box frame;
- line 96: EC-LAYOUT-B, "an even 2 × 3 grid", "I prefer B", "the jacks on the side walls";
- line 257: the 12.85 × 7 overmold, Figure 3-79;
- line 269: POS1-POS3, 28.50/56.33/84.16, y 22;
- line 270: POS4-POS6, y 49;
- line 271: FSW1, FSW2 at 25.50, 87.16, y 77;
- line 272: LED1, LED2 at 42.00, 70.66, y 77;
- line 273: J_OUT_L, J_OUT_R, J_EXP on the left wall, centres 20.4, 40.2, 60.0;
- line 274: J_IN_L, J_IN_R and J_DC on the right wall, centres 20.4, 40.2; 57.0;
- line 279: "8 between 19 mm knobs";
- lines 285, 286, 287, 289: the quoted rule rows, quoted exactly.

**The spec:**
- decision 11: "at the same centre as in the pedal's layout", "the panel template marks both hole sizes at each
  position";
- "Panel width": "The estimate given was 26 to 30 HP".

**The plan:**
- decision 3: "on one centre";
- decision 6: the 26 HP start;
- decision 7: "on a 0.5 mm grid".

**Owner decisions:**
- G353: "I'll be hand-fabricating it, so it doesn't have to be perfect";
- G354: "dont worry about nut sizes".

**decisions.md:**
- CR-STACK-PANEL-PARTS "Footswitches": "a finger button on the panel, not a switch to stand on";
- "MIDI jacks": the pedal has no MIDI jack (CR-SEED-MIDI-JACK);
- "Panel USB-C": the pedal's receptacle is at the board edge.

**The panel source files:**
- case.ts: railKeepout 6.0/6.0, railAperture 108 (`EURORACK_PANEL_SIDE_MM = 108`), thickness 2.0, slotTravel 2.0,
  maxWidthHp 84;
- part-fronts.ts: the empty fronts of the ACJS-MV-5 and MB2011, `drillFor` 9.5 and 6.5, the PJ-011A nut and plug
  opening, the NAUSBC flange front and back.

All of these say what the criteria quote.

## Re-check

**What this covers.** The revised criteria files, and the checker answers in `task-4-review-answers.md`. All of them are
uncommitted working-tree changes on top of `5d719dd3`, read through `git diff`. The reviewer edited none of them. My
first report back to the coordinator gave this file's path one directory too high. The file is here, inside the
repository.

**How this was checked.**
- **Read in the working tree:** the new `panel-rules.json` (every changed figure and every new key),
  `panel-intent.json` (every zone), `CRITERIA-NOTES.md` sections 1-7, and the diffs of `panel-rules.ts`,
  `panel-check.ts`, `panel-intent-render.ts` and both test files.
- **Run:** `bun test tests/stack/panel-check.test.ts tests/stack/panel-rules.test.ts` gives 20 pass and 0 fail.
  `loadRules` and `loadIntent` accept the new files.
- **Recomputed by hand:** every new sum below. Nothing was placed.

### Status of each finding

| Finding | Status | What was checked |
| --- | --- | --- |
| F1 order | **answered** | See "F1 in detail" below. |
| F2 sums, not maxima | **answered** | knob-jack 5.25 + 4 = 9.25, rounded up to 9.5. button-jack and footswitch-jack 4.75 + 5.25 + 2.0 = 12.0. button-dc and footswitch-dc 4.75 + 0.43 + 2.0 = 7.18, rounded up to 7.5. knob-dc 4 + 0.43 = 4.43, rounded up to 4.5. All right. The "never at once, take the larger" rule (grip and button press; socket and plugs) is stated in CRITERIA-NOTES section 4 and in each source. |
| F3 jack-dc | **answered** | 5.25 + 0.43 + 2.0 = 7.68, rounded up to 8.0. The 0.432 is restated correctly as 6 - 7.3 + 2 sin 60. |
| F4 wrench | **answered** | A ruling (socket or nut driver, knobs off, no plugs) with a new estimate E5 (2.5 wall), and owner question Q3. MIDI: 11.547/2 + 2.5 - 6.5 = 1.774, + 2.0 = 3.77, rounded up to 4.0. DC: 2.5 + 2.0 = 4.5. Plugs in: 0.43 + 2.0 + 1 = 3.43, which is less. PTV09: 11/cos 30 / 2 = 6.35, + 2.5 = 8.85, inside the 9.5 knob radius. All right. Checked: every pair where a socket on the DC or MIDI nut could ride on a neighbour is now at or above its reach. |
| F5 estimates | **answered in part** | Each estimate is labelled E1-E8, named in each source that uses it, and put to the owner as Q1-Q2. None is sourced. The author says the sources README is outside the author's remit. That makes this the controller's to fetch, or the owner's to accept at Step 5. Open until one of those happens. |
| F6 checker duties | **answered in part** | (a) Answered. `fitted` throws on an empty placed front, and `gapOf` throws on an empty side instead of returning Infinity; tested with the lamp stripped. (b) Partly. `holeOnlyParts` names the ACJS-MV-5 and MB2011, but only the intent render prints it, in red. `checkPanel`'s own output does not. CRITERIA-NOTES line 21 asks the checker to name them "every run". The Task 5 arranger runs and the Task 7 check will not say it. |
| F7 page height | **answered** | 5.0 + 128.5 + 5.0 + 5.0 + 100 + 5.0 = 248.5, under 279.4 - 25.4 = 254.0. The lower block is 15 + 101.6 = 116.6 wide, leaving 190.5 - 116.6 = 73.9 for the note. Right. "Beside" is read as stacked and the source says so; Task 6 must follow that layout. |
| F8 drilling against clearance | **answered** (raised as Q6) | Left to the controller with decision 2. |
| F9 incidental protections | **answered** | `backEdgeMargin` 1.0 is applied by the checker to every back envelope and courtyard in x, and tested. The rail-band reliance is stated in `apertureMargin`'s source with its arithmetic (10.25 + 1.0 + 8.5 = 19.75; 19.75 - 10 = 9.75), and the source says what change must re-check it. |
| F10 slot washers | **answered** | Doepfer names no washer. A washer is stated as not provided for. |
| F11 LED association | **answered** | `ledNearerOwnFootswitch` = 1 (a 0/1 flag, with other values refused). The checker flags an LED that is not strictly nearer its own footswitch's axis. Tested. |
| F12 row sum | **answered** | Now 41 (lamp hole 5.5). The section 5 sums were re-checked and are right: 18.997; 25.5 against the zone's 25.497; 60; 75.7; 53.5; 56.36. |
| F13 18.997 | **answered** | Both zone sources. |
| F14 button cap | **answered** (raised as Q4) | Left to the owner. |
| F15 courtyards | **answered** (declined, with a reason) | Left to plan 4's DRC. The reviewer's note stands: plan 4 derives footprint poses from the approved holes, so a courtyard clash found there becomes a panel amendment rather than a board fix. The reviewer found no reachable clash under the current gaps. Note only. |
| F16 MC 286 and 287 | **answered** (raised as Q5) | Left to the owner. |

**F1 in detail.** `orderFindings` (panel-check.ts) checks each zone's order:
- **Row zones:** strictly left to right in list order, and level within `alignTolerance`.
- **Grid zones:** row-major with `columns`, rows top to bottom, rows level and columns plumb.
- **Even grids** (the new boolean `even`, required on grids and refused on rows): row steps and column steps equal
  within the tolerance.

Tests cover a swapped pair, a row out of level, an uneven grid, a grid out of column, a column-major fill, and an
uneven grid passing where `even` is false. The CRITERIA-NOTES section 2 convention matches the code.

### New findings

- **N1. The backGap guard is now dead (note).** `panel-check.ts` line 260 calls `gapOf(a.back, b.back)` before the
  guard `a.back.length > 0 && b.back.length > 0` on line 261. An item with no back shapes now throws, where the
  surviving guard shows the old intent was to skip it. Today it is harmless and loud, since every part has a back
  shape, but the guard no longer does anything. **Settle:** either move the call inside the guard, or delete the guard
  and say that an empty back is refused.

- **N2. The `even` flag on outputs is justified inconsistently (note).**
  - `outputs` is held even because MC line 273's centres happen to be evenly spaced (19.8, 19.8).
  - The `inputs` `why` refuses evenness on the ground that "no source asks for it; the checker should not invent it".

  No source asks for evenness of the output column either. MC 273 gives positions, not a rule, and EC-LAYOUT-B's
  "even" is about the 2 x 3 control grid. Reading a requirement off a layout's coordinates is the as-built-as-criterion
  pattern CLAUDE.md warns about, though here the source is MC, not an arrangement. It is cheap to meet (three jacks in
  116.5) and costs no feasibility. **Settle:** either name a stated reason for even output spacing, or set it false
  like `inputs`, or put it to the owner.

- **N3. Plug-to-plug sums treat MC line 285's 1 unevenly (note).**
  - The dc floor pairs with plugs in add MC 285's 1 (0.43 + 2.0 + 1 = 3.43).
  - The plug-to-plug sums for jack-dc (7.68) and jack-jack (22 between axes) do not add it.

  It does not bind today: 4.5 governs the dc pairs. But the convention differs between sources. **Settle:** one
  sentence saying when the 1 is added.

- **N4. The new alignment rules leave 26 HP feasible on rough sums (confirmed, not a defect).**
  - The digital row's shared y needs a USB centre at 26.75..28.5 (flange 31: top at least 11.25, bottom at most 44.0).
    A MIDI centre may lie at 19.75..37.5 (courtyard 17, washer 13), so a common y exists.
  - The even 2 x 3 grid, with knob centres at least 35.0 from the left edge at 26 HP, keeps each button fit's hole
    15.75 from an outer-placed jack, against the 12.0 needed.
  - The footswitch row's shared y keeps the MB2011 body above the 117.25 limit.

### Re-check summary

- **Answered:** 14 of 16 findings, including F1 (the blocker), F2, F3, F4, F7, F9 and F11. Every new figure's arithmetic
  is right, and so is the page-height total.
- **Answered in part:** two findings.
  - F5: the estimates are labelled and put to the owner, but not sourced.
  - F6(b): the hole-only parts are named in the intent picture, not in the checker's output every run.
- **New:** three notes (N1-N3). No new finding blocks approval.
- **What remains before Step 5:** F6(b) in the checker, the fetch-or-accept decision on F5, and an answer on N1-N3.
