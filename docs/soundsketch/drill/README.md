# SoundSketch 125B drill template

`tayda-125B-soundsketch.txt` is upstream's Tayda Box Tool template, exported
by the owner on 2026-12-20 (the README link needs a Tayda login). One hole per
line: side, diameter mm, x mm, y mm, from the centre of that side. Side A is
the face, B the top end, C and E the long sides.

## Positions, checked against the board

`python3 -I docs/soundsketch/scripts/drill-check.py
.tools/soundsketch/hardware/pcb/Soundsketch.kicad_pcb
docs/soundsketch/drill/tayda-125B-soundsketch.txt` aligns the board on the
centre of the six pots and prints each part's distance to the nearest face
hole. Run on fork commit `3636d02`:

- POT1-POT6 (shaft = the footprint's 16.5 mm body circle): all within 0.09 mm
  of the six 8.0 mm holes.
- SW1-SW3 (toggle body circle): within 0.17 mm of the three 6.55 mm holes.
- LED1/LED2 (centre of the two pads): within 0.09 mm of the two 6.0 mm holes.
- FS1/FS2 are wire pads, so the two 13 mm footswitch holes are not tied to the
  board.
- The four NMJ6HCD2 jacks: the footprints carry no circle on the barrel axis,
  so the script measures the footprint origin. The four origins all sit about
  9.7 mm from the side holes' y (-27.5, 41.985), in the direction each jack's
  rotation points. That pattern fits a barrel axis about 9.7 mm from the origin,
  so the positions agree. This was inferred, not measured. The holes' height on
  the side (x = +/-6.5) was not checked.

## Hole sizes against the parts list (`../bom/hand-built-parts.csv`)

| Holes | Template | Part on the list | Fits? |
| --- | --- | --- | --- |
| Pots | 8.0 | Alpha 16 mm, 7 mm bushing | yes |
| Toggles | 6.55 | Dailywell mini toggle, 6.35 mm bushing | yes |
| Footswitches | 13.0 | Tayda A-7904, 12 mm thread | yes |
| LEDs | 6.0 | Tayda A-660 5 mm bezel, needs 7.7 mm | **no** |
| DC jack (side B) | 8.1 | Tayda A-2237, needs a 12 mm cutout | **no** |
| Jacks (sides C, E) | 12.5 | Neutrik NMJ6HCD2 | not checked against the datasheet |

Each **no** is fixed one of two ways: change the hole in the Box Tool, or buy a
part sized for the template's hole. The build notes say there is little room
between the power-jack nut and the board, which argues against enlarging the
DC jack hole without checking clearance. For a powder-coated box, Tayda advises
adding 0.4 mm to every hole.
