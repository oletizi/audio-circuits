# SoundSketch 125B drill template

`tayda-125B-soundsketch.txt` is upstream's Tayda Box Tool template, exported
by the owner on 2026-12-20 (the README link needs a Tayda login). One hole per
line: side, diameter mm, x mm, y mm, from the centre of that side. Side A is
the face, B the top end, C and E the long sides. `tayda-drill-convention.md`
says how Tayda measures those numbers.

## Is it right? The fit report says, line by line

The 3D fit model (`docs/cad.md`; `make soundsketch-enclosure PARTS=digikey`)
drills a model of the 125B to this template, puts the board and every part in
it, and checks how each part meets its hole. Its report,
`../enclosure/fit-report-digikey.md`, opens with one row per template line:
**kept**, **changed** (old → new), or **undecided** with what would settle it.
That report is the record of whether each hole is right; this file is not.

## The proposed template

`tayda-125B-soundsketch-proposed-digikey.txt` is **a proposal, not a template
confirmed for ordering.** It is written by the fit run for the Digi-Key part
set, in Tayda's own format (which has no room for a comment, so the warning is
here):

- Only the lines the report marks **changed** (or **moved**) differ from
  upstream's. A changed diameter is the part's own stated hole (A-660 bezel
  7.7 mm, A-2237 DC jack 12 mm), never a chosen number; buying a part sized
  for upstream's hole instead settles the same check, and is the owner's
  choice. A moved line changes only its x and y, every other byte kept.
- The pot holes move to where the shafts land with the pots' pins straight in
  their pads, per Alpha's datasheet (`docs/known-gaps.md` G353): Alpha puts
  the pins 16 mm from the shaft, the fork's footprint draws the shaft 14.7 mm
  from the pads, so each pot hole moves 1.3 mm outward from its row. The
  positions come from the model, not from a typed offset, and a pot line moves
  only where the fit re-run at the new positions clears its bushing's
  collision with the old hole's wall and fails nothing that passed.
- Every **undecided** line keeps upstream's value. Undecided does not mean
  wrong: the report says, for each, what stands between it and an order.
- No pot-hole move changes anything between two parts on the board. The jack
  pins against POT1 and POT3 bear instead on the side-hole lines (15-18),
  which set the board's height and so how far the pots rise to the face; rows
  between bodies that follow the height alike are listed as board findings.
- On the moved pot lines check 2 still fails: Tayda's +/-0.5 face drilling
  stack is larger than the pot's 0.5 play wherever the hole is put. The
  report's drill table gives each moved line's rows that still fail, with
  their values at the new position. The move keeps the template's 0.161 mm
  disagreement between its two pot rows (36.191 apart against the shafts'
  36.352), about 0.08 per pot after the fit.
- For a powder-coated box Tayda says to add 0.4 mm to every hole diameter
  (`tayda-drill-convention.md`); the proposal does not.
- No tab holes: the owner removes the pots' anti-rotation tabs
  (`docs/known-gaps.md` G351), and the fit model builds the pots without them.
- Alpha's datasheet draws a "PCB MOUNTING HOLE DETAIL" with a Ø7.5 +0.2/-0
  bushing hole beside the Ø3 tab hole. That is a recommended layout, not a fit
  limit, and nothing on the page says a larger hole does not fit. The report
  shows the 8.0 pot holes against it as a finding with no limit; whether a pot
  fits its hole is the bushing-clearance and washer-cover rows.

**Line 14 is the weakest of the three changes.** The 12 mm hole is A-2237's
stated cut-out, but nothing behind the hole is checked: the DC jack clearance
check (check 7) is not run, because A-2237's body length and thread length are
not recorded anywhere public, and upstream's build notes say the room between
the power-jack nut and the board is tight. The 12 mm change rests on the hole
size alone; the report's line-14 row says NOT CHECKED for the room behind it.

## The parts the holes are for (`../bom/hand-built-parts.csv`)

The panel parts' stated sizes, which the fit model's datums cite
(`tools/cad/panel-parts.ts`). Whether each fits is in the report.

| Holes | Template | Part on the list |
| --- | --- | --- |
| Pots | 8.0 | Alpha 16 mm, 7 mm bushing |
| Toggles | 6.55 | Dailywell mini toggle, 6.35 mm bushing |
| Footswitches | 13.0 | Tayda A-7904, 12 mm thread |
| LEDs | 6.0 | Tayda A-660 5 mm bezel, needs 7.7 mm |
| DC jack (side B) | 8.1 | Tayda A-2237, needs a 12 mm cutout |
| Jacks (sides C, E) | 12.5 | Neutrik NMJ6HCD2 |

## The flat cross-check

`python3 -I docs/soundsketch/scripts/drill-check.py
.tools/soundsketch/hardware/pcb/Soundsketch.kicad_pcb
docs/soundsketch/drill/tayda-125B-soundsketch.txt` aligns the board on the
centre of the six pots and prints each part's distance to the nearest face
hole, without 3D. It turns the board over (the pots are on B.Cu), so each part
of a left/right pair lands on its own hole. It is a quick check of the face
frame; the fit report is the record.
