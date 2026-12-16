# Notes on the panel criteria (h7 Seed stack plan 3, Task 4 Steps 1-2)

These notes go with `panel-rules.json` and `panel-intent.json`. The criteria author wrote no arrangement and read none
(none exists). These notes explain the figures. They are not findings and they are not a verdict.

## 1. Two parts have no front envelope, and the checker must not read that as "no collision"

`part-fronts.ts` gives the ACJS-MV-5 (in_l, in_r, out_l, out_r, exp) and the MB2011SS1G03 (pos1-pos6 button fit, fsw1,
fsw2) an **empty** `front` list. Their nuts, and the button's cap, are `notModelled` under G354 (*"dont worry about nut
sizes"*). A checker that measures gaps between front shapes would find nothing to measure for these thirteen items, and
would pass every front gap they take part in. That pass would be silent and false.

**The rule these criteria use:** for every front gap and for `edgeMargin`, an item whose front envelope is empty takes its
drilled opening as its front envelope. That opening is the circle `drillFor` gives by plan decision 2: 9.5 for the jack,
6.5 for the button. The opening is the least the part occupies on the panel's face, because the bushing fills it. Every
figure in `frontGaps` that involves a jack or a button was set against that circle, and each one's source says so.

**The checker must refuse an item with no front shape and no drilled opening** rather than skip it, and its output must
name each item measured by its opening, every run. The schema has no key for this rule, so it is stated here and in the
`source` of each rule it affects. The reviewer may want a key added.

## 2. What a zone bounds

A zone's `top`, `bottom`, `left` and `right` bound each fitted item's **front envelope**, not only its centre. The front
envelope is the empty-envelope rule's opening where section 1 applies. Where a position has two fits, both fits'
envelopes must lie inside the zone. `left` and `right` are fractions of the usable width, which is the panel's width
(`case.ts widthForHp`) less `edgeMargin` on each side. Zones that share an edge do not overlap. The back-envelope and
aperture rules are separate from the zones: an item can lie inside its zone and still fail `apertureMargin`.

## 3. Estimates no source prints (controller rulings, flagged for the reviewer and the owner)

| Estimate | Figure | Used by | Why it is needed |
| --- | --- | --- | --- |
| Straight 1/4 in plug body | 20 across, on the jack axis | jack gaps, `edgeMargin` | No part data sheet prints a plug; `part-fronts.ts` leaves the plug to these criteria |
| 3.5 mm plug body | 12 across | the 3.0 floor for midi pairs (checked, not binding) | as above |
| Barrel plug body | 12 across, on the PJ-011A opening 2.00 off its axis | the 3.0 floor for dc pairs (checked, not binding) | as above. It can reach about 0.43 beyond the nut's flat near a corner; the floor covers that |
| Fingertip on a button | 16 across | every button and footswitch gap | No source in the repository |
| Hand-drilling error | 1.0 per hole | most gaps, `edgeMargin` | The figure `case.ts slotTravel` already rules under G353 |
| Printer margin | 12.7 (0.5 in) | `printableMargin`, `maxWidthHp` | Printers vary, and none can be measured here |
| Label allowance outside the outline | 5.0 each side | `maxWidthHp` | Diameter labels and legends can stand outside the outline |

One figure is sourced and does not bind: the USB-C plug overmold, 12.85 x 7, from MC line 257 (the USB Type-C
specification's Figure 3-79). It lies inside the bulkhead's 26 x 31 flange.

Right-angle and pancake 1/4 in plugs are not provided for. Most such plugs are wider than 20, so two of them on adjacent
jacks may touch.

## 4. Where these criteria depart from MC, or apply MC to a case it was not written for

- **MC line 286** (4 between knobs) and **MC line 287** (10 from a knob to a footswitch nut) are used as written. Neither
  adds the hand-drilling error, unlike the controller's own figures. Both are reasons about using a control (grip, a foot
  catching a knob), and losing up to 2.0 of grip room to a drilling error is a smaller harm than two parts touching. The
  3.0 floor is about parts touching, so it adds the error. The owner may want MC's two figures raised by 2.0 as well.
- **MC line 287 is measured to the footswitch's 6.5 hole**, because the stack's footswitch has no modelled nut. That is
  less strict than MC's rule, which was measured to a nut. MC's reason, a foot catching a knob, does not hold literally
  either: the stack's footswitch is a finger button (CR-STACK-PANEL-PARTS, "Footswitches"). The figure is kept, because
  the instruction is to follow MC where it states one.
- **MC line 285** (1, the pedal's mechanical tolerance) is used for `backGap` and `apertureMargin`. MC states it for parts
  inside the pedal's box. Using it behind the panel and at the rail aperture is a controller ruling.
- **The jack order and the left/right sides** come from MC section 4.1's layout B, where the jacks are on the side walls.
  The panel puts them on its front face, in two columns, keeping MC's sides and its rear-to-front order. MC gives no order
  for MIDI or USB, so their placement is a controller ruling, and the zone's `why` gives the reason.

## 5. Whether the inventory fits

The author does not believe the inventory is impossible at 26 HP, and did not relax a rule to make it fit. This is a
capacity sum of envelope sizes and the gaps between them. It places nothing.

- The usable width at 26 HP is 118.73.
  - A row of three 19 knobs with two 4 gaps is 65 wide. With 7.5 each side to the jack columns it needs 80. The centre
    zones are 0.68 x 118.73 = 80.7 wide.
  - The digital row is 13 + 3 + 26 + 3 + 13 = 58 wide.
  - The footswitch row is 6.5 + 7 + 5 + 3 + 5 + 7 + 6.5 = 40 wide.
- In height:
  - The controls zone needs 46 of its 50.
  - The digital zone holds the 31 flange below the aperture limit.
  - The footswitch row's MB2011 body, 13 tall, stays inside the aperture's lower limit of 117.25, wherever the knobs sit
    in their zone.

Whether the arranger finds a placement is for Task 5 to report.

## 6. Inconsistencies found in the inputs

1. As section 1 says, the empty front envelopes of the ACJS-MV-5 and the MB2011 make every front gap they take part in
   pass silently, unless the checker is told what to measure.
2. MC line 287 is written for a foot on a nut. The stack has a finger on an unmodelled nut (section 4).
3. The schema has no key for what a zone bounds (section 2), or for the empty-envelope rule (section 1).
4. `part-fronts.ts` holds the USB-C flange in both the front and the back envelope, because the mount side is not chosen.
   So the digital zone is sized for a rear-mounted flange inside the rail aperture, even if the bulkhead is front-mounted.
5. The task brief's class list puts `exp` under "jack". It is an ACJS-MV-5 like the four audio jacks, so a 1/4 in plug's
   rules apply to it. That is consistent with `inventory.ts`.
