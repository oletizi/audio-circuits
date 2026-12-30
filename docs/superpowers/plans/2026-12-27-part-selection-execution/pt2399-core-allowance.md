pt2399-core: room for a 5.5 mm body on the 100 nF audio-precision line
=======================================================================

This is an execution record of the part-selection plan, not a finding register. It records one measurement and its
result: **no allowance was written**, because the layout does not have room for the candidate's body.

What was asked
--------------

TDK FG16C0G1H104JNT00 (`parts/ceramic-100nf-50v-c0g-radial-2.5mm-tdk-fg16.json`) is the cheapest catalog part for the
line `capacitor .1uF C_Disc_D5.0mm_W2.5mm_P2.50mm [audio-precision]`. Its body is 5.50 mm along the lead axis by
3.50 mm thick (Digi-Key "Size / Dimension 5.50mm x 3.50mm", the entry's `diameterMm` evidence), over the footprint's
5.0 mm D, so it fits only under a `bom.json` body allowance (`tools/bom/board-bom.ts` `Allowance`) of at least 5.5 mm.

The positions on the line
-------------------------

The brief named four positions (C13, C14, and the op1 and op2 feedback capacitors). **The derivation has two.** Read
from `loadBoardInputs` on `boards/pt2399-core/perfboard.json`, the line's designators are `C13, C14`, quantity 2; and
`circuits/pt2399-core/pt2399-core.ts` maps `op2_feedback_cap` to C13 and `op1_feedback_cap` to C14, so the "integrator"
capacitors and the op-amp feedback capacitors are the same two parts (the datasheet names the op-amp feedback caps the
"modulated/demodulated integrator" capacitors). The other 100 nF discs, C1, C4 and C5, are on the `[supply]` line.

Method
------

The h7 allowances were measured on a `.kicad_pcb` with pcbnew
(`docs/superpowers/plans/2026-12-25-bom-every-board-execution/allowances/measure-body-clearance.py`). pt2399-core has
no PCB; its layout is the VeroRoute file `boards/pt2399-core/pt2399-core.perfboard.vrt` (git blob
`45f2ff9c4c3afe279afb0aae1c9ada07a40cb260`). The same method is applied to it, by
`pt2399-core-allowance-measure.py` beside this file:

- the layout read with the pinned fork's `veroroute --dump-board` (`veroroute.pin`, commit `5d28f33`), the reader this
  repository uses for `.vrt` files (`tools/guide/dump.ts`); hole positions from its `PIN` lines at 2.54 mm pitch;
- the candidate body as a rectangle, length along the lead axis by thickness across, centred between the two leads,
  as the h7 script does;
- every other part's body as a rectangle from its KiCad footprint's `F.Fab` outline (the library on disk), centred on
  its pins and oriented along its pin 1 to pin 2 axis;
- the room is the largest body length at which neither target body meets another body; both targets are widened
  together, because both take the same part.

Result
------

C13 leads at holes (11,34) and (12,34); C14 at (13,35) and (14,35). The two lie on adjacent columns, 2.54 mm apart
across their thickness, and their centres are 5.08 mm apart along the lead axis.

| Position | Room at T 3.50 mm, both widened | Limited by | Room with the other at its footprint body (5.0 x 2.5) | Nearest other body at 5.50 x 3.50 |
| --- | --- | --- | --- | --- |
| C13 | **5.080 mm** | C14 | 5.160 mm | C11, 2.080 mm |
| C14 | **5.080 mm** | C13 | 5.160 mm | C11, 6.742 mm |

The figure checks by hand: a 3.50 mm thickness is wider than the 2.54 mm between the columns, so the two bodies
overlap across the strip; along the lead axis they then clear only while each half-length sum stays under 5.08 mm, so
L is at most 5.08 mm. At 5.50 mm the two FG16 bodies overlap by 0.42 mm along the lead axis and 0.96 mm across it.

The constraint is the thickness, not the length. At the footprint's own W of 2.50 mm, nothing within the 20 mm search
meets either body. The allowance in `tools/bom/board-bom.ts` is a diameter only, so it cannot express that.

**5.08 mm is less than 5.50 mm, so no allowance was written** to `boards/pt2399-core/bom.json`. This is the same
outcome as the h7 audio-in board's C10/C15, where the same FG16 family's 3.50 mm thickness met its neighbour.

What this leaves open
---------------------

- The line still has no qualifying part that fits. The FG16 entry's own `why` records that no 100 nF C0G or film part
  with a body of 5.0 mm or less was found at 2.5 mm spacing. Whether to move C13 or C14 one hole apart on the layout
  (outside this plan), or to accept another part, is not decided here.
- Not measured: the stock edge. C14 sits on the last hole column (35 of 0 to 35), and a 3.50 mm thick body reaches
  1.75 mm beyond that hole centre.
- The resistor bodies are overstated (the footprint's `F.Fab` includes its lead lines); no resistor is near either
  target, so this does not move the figure.
- `boards/pt2399-core/bom.json` is still in the old string form, and `make bom` refuses it for that reason; the line
  key above came from the derivation, not from `make bom`.
