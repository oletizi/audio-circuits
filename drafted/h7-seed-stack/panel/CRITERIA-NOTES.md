# Notes on the panel criteria (h7 Seed stack plan 3, Task 4 Steps 1-2)

These notes go with `panel-rules.json` and `panel-intent.json`. The criteria author wrote no arrangement and read none
(none exists). They explain the figures, and section 7 answers the criteria review
(`docs/superpowers/plans/2026-12-16-h7-seed-stack-3-panel-execution/task-4-criteria-review.md`). They are not findings
and they are not a verdict.

## 1. Two parts have no front envelope, and the checker must not read that as "no collision"

`part-fronts.ts` gives the ACJS-MV-5 (in_l, in_r, out_l, out_r, exp) and the MB2011SS1G03 (pos1-pos6 button fit, fsw1,
fsw2) an **empty** `front` list. Their nuts, and the button's cap, are `notModelled` under G354 (*"dont worry about nut
sizes"*). A checker that measured only the front shapes would find nothing to measure for these thirteen items, and
would pass every front gap they take part in. That pass would be silent and false.

**The rule these criteria use:** for every front gap, for `edgeMargin` and for the zones, an item's drilled opening is
part of its front envelope. The opening is the circle `drillFor` gives by plan decision 2: 9.5 for the jack, 6.5 for the
button, 5.5 for the lamp. Where the front list is empty, the opening is the whole envelope. It is the least the part
occupies on the panel's face, because the bushing fills it. Every figure involving a jack or a button was set against
that circle, and each one's source says so.

**The checker must refuse an item whose placed front is empty**, and must name, every run, each item measured by its
opening alone. These two duties are the checker's to implement (review F6).

## 2. What a zone bounds, and the order inside it

- **Extent.** A zone's `top`, `bottom`, `left` and `right` bound each fitted item's front envelope (section 1), not only
  its centre. Where a position has two fits, both fits' envelopes lie inside the zone.
- **Width.** `left` and `right` are fractions of the usable width: the panel's width (`case.ts widthForHp`) less
  `edgeMargin` on each side.
- **Overlap.** Zones that share an edge do not overlap.
- **Rules outside the zones.** The back-envelope, aperture and back-edge rules are separate from the zones: an item can
  lie inside its zone and still fail them.
- **Order** (review F1). In a `row` zone, centres run left to right in the listed order and share one y. In a `grid`
  zone, positions fill row-major in the listed order: rows run top to bottom, each left to right. Centres in a row share
  y, and centres in a column share x. Both hold within `alignTolerance`.
- **Even spacing.** It applies only to `controls` (EC-LAYOUT-B, "an even 2 x 3 grid"), the one zone a source asks it
  of. It does not apply to `outputs` or `inputs`: MC lines 273-274 give the pedal's positions, not a rule. Nor does it
  apply to either row zone.

## 3. Estimates no source prints, and the owner questions they raise

**These are controller estimates, not sourced figures.** The plan's sources rule asks for a cited document. A plug
drawing or a published fingertip figure could be fetched, but saving one is outside this author's remit. The author may
edit only these three files, and the sources README is not one of them. So each estimate stays labelled, and each is put
to the owner in the Step 5 table (review F5).

| Id | Estimate | Figure | Drives | Physical reason |
| --- | --- | --- | --- | --- |
| E1 | Straight 1/4 in plug body | 20 across, on the jack axis | `edgeMargin`; every jack gap | the plug's body beside its neighbours |
| E2 | 3.5 mm plug body | 12 across | nothing binding (inside the 13 washer) | as above |
| E3 | Barrel plug body | 12 across, on the PJ-011A opening 2.00 off its axis | jack-dc, button/footswitch-dc, knob-dc, dc-led/midi/usb with plugs in | reaches 0.43 beyond the nut's flats |
| E4 | Fingertip on a button | 16 across | every button and footswitch gap | a finger pressing one button must not touch, or cover, a neighbour |
| E5 | Socket wall beyond a nut's corners | 2.5 | dc and midi gaps to low neighbours | a socket or nut driver on the PJ-011A or MIDI nut |
| E6 | Printer margin | 12.7 (0.5 in) | `printableMargin`, `maxWidthHp` | printers do not print to the edge |
| E7 | Hand-drilling error | 1.0 per hole | most gaps, `edgeMargin` | the figure `case.ts slotTravel` already rules under G353 |
| E8 | Label allowance outside the outline | 5.0 per side | `maxWidthHp` | diameter labels and legends |

The USB-C plug overmold, 12.85 x 7, is sourced: MC line 257, from the USB Type-C specification's Figure 3-79. It lies
inside the bulkhead's 26 x 31 flange and sets no gap.

**Owner questions the criteria raise**, for the Step 5 table:

- **Q1.** Are E1 (a 20 straight plug) and E4 (a 16 fingertip) acceptable?
- **Q2.** Right-angle and pancake 1/4 in plugs are not provided for. Most are wider than 20, and on a rack panel they are
  a real use. Should they be?
- **Q3.** Nuts are tightened with a socket or nut driver, with the knobs off and no plugs in (E5). An open spanner is not
  provided for. Is that how he fits the panel?
- **Q4.** The button cap is covered only by the agent's reading of G354, which is not his words. The 16 fingertip covers
  any cap under 16 across (review F14).
- **Q5.** These criteria use MC line 286 (4 between knobs) and MC line 287 (10 from a knob to a footswitch) as written:
  - neither adds a drilling error;
  - line 287 is measured to the footswitch's hole, not a nut;
  - line 287's foot reason does not hold for a finger button.

  The same part gets 7.0 from a knob as a control button and 10 as a footswitch (review F16).
- **Q6.** E7, a 1.0 drilling error, disagrees with decision 2's 0.5 hole clearance (review F8, section 7).

## 4. Where these criteria depart from MC, or apply MC to a case it was not written for

- **MC lines 286 and 287 are used as written**, without the drilling error. Both are reasons about using a control:
  room to grip, and a foot catching a knob. Losing up to 2.0 of that room is a smaller harm than two parts touching. The
  same holds for the grip part of knob-jack (9.5) and knob-dc (4.5). Owner question Q5.
- **MC line 285** (1, the pedal's mechanical tolerance) is used for `backGap`, `apertureMargin` and `backEdgeMargin`.
  MC states it for parts inside the pedal's box. Using it behind the panel is a controller ruling.
- **The jack order and the two sides** come from MC section 4.1's layout B, where the jacks are on the side walls. MC
  gives no order for MIDI or USB, so the digital zone's order is a controller ruling.
- **Reaches add.** Where two reasons act at once, their reaches are added rather than the larger taken (review F2):
  - knob-jack: 5.25 + 4 = 9.25, rounded up to 9.5;
  - button or footswitch to jack: 4.75 + 5.25 + 2.0 = 12.0;
  - button or footswitch to dc: 4.75 + 0.43 + 2.0, rounded up to 7.5;
  - knob-dc: 4 + 0.43, rounded up to 4.5;
  - jack-dc: 5.25 + 0.43 + 2.0, rounded up to 8.0.

  Where two reasons never act at once, the larger is taken: gripping a knob and pressing the button beside it; a socket
  on a nut and a plug in a neighbouring jack.

- **When MC line 285's 1 is added** (review N3). It is added only between two parts both fixed to the panel: nuts,
  washers, lenses, flanges and the knob. That is the 3.0 floor. It is not added where one side is a transient body
  whose size is an estimate: a plug (E1-E3), a fingertip (E4) or a socket (E5). Those estimates are generous bounds, and
  adding a fitted-part tolerance to them would count the margin twice. So jack-jack (22 between axes) and jack-dc (7.68)
  are unchanged, and the dc pairs with plugs in are 2.43, not 3.43.

## 5. Whether the inventory fits

The author does not believe the inventory is impossible at 26 HP, and relaxed no rule to make it fit. These are capacity
sums of envelope sizes and the gaps between them; they place nothing.

- **The knob row across.** The usable width is 118.73, and each jack column is 0.16 of it, 18.997. A jack hole at the
  outer side of its column has its inner edge at 6.5 + 9.5 = 16.0 from the panel edge. Knob-jack 9.5 then puts the
  nearest knob edge at 25.5, which is exactly where the controls zone begins. The knob row needs 65 of the 80.74 between
  the columns.
- **The digital row** is 13 + 4 + 26 + 4 + 13 = 60 wide, with midi-usb at 4.0.
- **The footswitch row** is 6.5 + 7 + 5.5 + 3 + 5.5 + 7 + 6.5 = 41 wide; the lamp's 5.5 hole is in its envelope (review
  F12). Footswitch-jack 12.0 can push each footswitch up to 2.5 in from the zone's edge, leaving 80.74 - 5 = 75.7 for the
  41.
- **Heights.** The controls zone needs 46 of its 50. The digital zone holds the 31 flange below the aperture limit. A
  footswitch body stays above 117.25.
- **The jack columns.** The outputs need 9.5 + 12.5 + 9.5 + 12.5 + 9.5 = 53.5, and the inputs 9.5 + 12.5 + 9.5 + 8.0 +
  16.86 = 56.4. Each must fit inside the centres a 17 courtyard allows (19.75 to 108.75).

Whether the arranger finds a placement is for Task 5 to report.

## 6. Inconsistencies found in the inputs (first pass)

1. The empty front envelopes of the ACJS-MV-5 and MB2011 (section 1).
2. MC line 287 is written for a foot on a nut (Q5).
3. The schema had no key for the zone semantics, the empty-envelope rule or order. Order now has `alignTolerance`; the
   others are stated in sections 1 and 2.
4. The USB-C flange is held in both the front and the back envelope, because its mount side is not chosen. So the
   digital zone is sized for a rear flange inside the aperture.
5. `exp` is an ACJS-MV-5, so it takes the jack class's rules, consistent with `inventory.ts`.

## 7. Answers to the review

**F1 (order).** Answered by the new rules and by the zones' `why`s:

- `alignTolerance` = 0.5, one step of decision 7's grid, which is the most rounding can move a centre. Its source:
  EC-LAYOUT-B "an even 2 x 3 grid", MC line 279 "level with them", and the zones' rows and columns.
- Each zone's `why` now states its order and alignment, and whether even spacing is held:
  - `outputs`: order and alignment held; even spacing **not** required (changed after the re-check, N2, below);
  - `inputs`: order and alignment held; even spacing **not** required (MC 274's 20.4, 40.2, 57.0);
  - `controls`: row-major, even (EC-LAYOUT-B);
  - `digital` and `footswitches`: strict left-to-right order and a shared y. The digital order is a controller ruling,
    and its `why` says so.

  Section 2 states the convention.

  Each grid zone's even spacing is also a boolean key, `even`, in `panel-intent.json`, so the checker does not
  read it from prose: `outputs` false (after N2), `inputs` false, `controls` true. Row zones carry no `even` key and are never held
  to even spacing.

**F2 (sums, not maxima).**

| Pair | Was | Now | Reach |
| --- | --- | --- | --- |
| knob-jack | 7.5 | 9.5 | plug 5.25 + grip 4, rounded up to 0.5 |
| button-jack, footswitch-jack | 7.5 | 12.0 | finger 4.75 + plug 5.25 + drilling 2.0 |
| button-dc, footswitch-dc | 7.0 | 7.5 | finger 4.75 + barrel 0.43 + 2.0 |
| knob-dc | 4.0 | 4.5 | grip 4 + barrel 0.43 |

Every other pair was re-examined, and each source now says why its reaches do or do not add. A finger brushing a plug
body is ruled to matter, because the plug stands well above the panel where the finger comes down.

**F3 (jack-dc).** 7.5 became 8.0: 5.25 + 0.43 + 2.0 = 7.68, rounded up to 8.0. The 0.43 is recomputed in the source.

**F4 (wrench).** Answered with a socket ruling, E5. The nuts are tightened with a socket or nut driver, knobs off and no
plugs in. The socket wall is 2.5 beyond the corners.

| Pair | Was | Now | Reach |
| --- | --- | --- | --- |
| dc-led, dc-midi, dc-usb | 3.0 | 4.5 | 2.5 + 2.0 |
| midi-led, midi-midi, midi-usb | 3.0 | 4.0 | 1.77 beyond the washer + 2.0 = 3.77, rounded up |

The PTV09 nut's socket stays inside the 19 knob, so no knob rule moves. The unmodelled nuts (jack, button) stay under
G354. With plugs in, the barrel plug's 0.43 needs 0.43 + 2.0 = 2.43 on the dc pairs, less than 4.5 (the first
revision added MC 285's 1 here, giving 3.43; see N3). Owner question Q3.

**F5 (estimates).** Not sourced. Fetching and saving a plug drawing or a fingertip figure needs the sources README,
which this author may not edit. Instead every estimate is numbered E1-E8 in section 3 and named in each source that uses
it. The plug, the fingertip and the right-angle exclusion are owner questions Q1 and Q2, for the Step 5 table. If the
controller fetches sources, the figures can be replaced and the rules re-derived from them.

**F7 (page height).** The `maxWidthHp` source now states the assumed page layout:

- the panel with 5.0 of labels above and below;
- then 5.0 of space;
- then the vertical bar on the left, with the horizontal 100 bar, the 4 in bar under it, and the note beside it;
- then 5.0 for the bar's label.

Decision 5's "beside" is read as parallel and stacked, since side by side would be 201.6 > 190.5. The height sum is
248.5 of the 254.0 printable, independent of width. The width bound, 35 HP, is unchanged.

**F8 (1.0 against 0.5).** Not changed here: decision 2's hole clearance is the plan's, not the criteria's. The criteria
keep 1.0 because it is conservative under either reading, as the review says. A larger hole only shrinks a plug's
overhang beyond it. The disagreement is owner question Q6, for the controller to put beside decision 2's figures. If
the owner rules a smaller drilling error, every figure that adds 2.0 or 1.0 drops by the difference, and each source
shows its sum, so the re-derivation is mechanical.

**F9 (incidental protections).**

- **Side edges.** Now a rule: `backEdgeMargin` = 1.0. It holds every back envelope and courtyard at least MC line 285's
  1 inside the side edges, because the neighbouring module's space begins there.
- **Plugs off the rail band.** Stated as relied on, in `apertureMargin`'s source, with the arithmetic: a jack axis is at
  least 19.75 from the edge, so a plug is at least 9.75, beyond the 6.0 band. The source also says what change must
  re-check it. No separate rule was added, because the schema has no plug shape; if the checker gains one, a rule that
  keeps E1's circle out of the band would replace the reliance.

**F10 (slot washers).** No change. doepfer-a100m names "M3x6 oval-head screws with cross recess (DIN7985)" and no
washer, so the 6.0 band in `case.ts` (slot inset 3.0 + head radius 3.0) is complete as the standard describes. A
builder who adds a washer under an M3 head would need a wider band, about 3.0 + 3.5 for a 7 washer; that is not
provided for.

**F11 (LED association).** Now a rule: `ledNearerOwnFootswitch` = 1, from MC line 289's reason.

**F12 (footswitch row sum).** Corrected to 41 in section 5; the conclusion is unchanged.

**F13 (19.0).** Corrected to 18.997 in both zone sources.

**F14 (the button cap).** Owner question Q4.

**F16 (MC 286, 287 and the footswitch).** Kept as MC states them, as the brief requires. The questions are consolidated
as Q5 for the owner.

**F6 (the checker's duties) and F15 (courtyard to courtyard).** F6 is the checker's (section 1). F15 was not raised
against these files. The author's view, for whoever decides: holding courtyards apart as well as bodies is consistent
with `backGap`'s reason, and the same 1.0 would serve.

**N2 (outputs held even with no stated reason).** Changed: `outputs` now has `even` false, and its `why` says why. MC
line 273 gives positions, not a rule. That those positions happen to be evenly spaced is a measurement of the pedal's
layout, not a reason, and reading a requirement off a layout's coordinates is the pattern CLAUDE.md warns about. The
standard is now the same as for `inputs`. Only `controls` is held even, on EC-LAYOUT-B's stated "even 2 x 3 grid". No
figure changes.

**N3 (when MC 285's 1 is added).** Answered with one convention, stated in section 4 and in the source of the floor,
jack-jack, jack-dc and the three dc floor pairs. The 1 is added only between two fitted parts, never to a transient body
sized by an estimate. That changes one stated sum: the dc pairs with plugs in drop from 3.43 to 2.43. It changes no
figure, because 4.5 (the socket) still governs those pairs.
