Measurements of the owner's Daisy Seed, for plan 2 (the layout)
==============================================================

The spec requires the layout to use *"the fitted Seed's measured connector and debug-connection positions,
never a remembered drawing"* (`docs/superpowers/specs/2026-12-01-h7-seed-tht-prototype-design.md`, "How the
owner will load firmware"). The repository held none, so the owner was sent `measure-seed.png` (2026-12-02)
with the question *"Can you measure items A to I in this drawing on your Seed, your USB and ST-Link plugs,
and your box?"*

The owner replied with seven caliper photos and no text. They are committed in `seed-photos/`
(`photo-1.jpg` to `photo-7.jpg`, in the order sent; metadata stripped, pixels unchanged apart from
auto-orientation).

**The readings below are the controller's reading of those photos, not the owner's statement.** Each is
sent back to the owner in `measure-seed-readings.png` to confirm. Until the owner confirms, a figure marked
"unsure" binds nothing.

| Item | Reading, mm | Photo | What the photo shows | Status |
| --- | --- | --- | --- | --- |
| A, length | 51.51 | 7 | jaws across the two short ends of the board | read; to confirm whether the jaw sits on the board edge or on the USB socket's face |
| A, width | 18.01 | 4 | jaws across the two long edges | read |
| B, pin 1 to the USB-end edge | 1.43 | 6 | jaw on the USB-end edge, other jaw on the end pin's centre | read; consistent with 18.01 wide and the 15.24 row pitch ((18.01 - 15.24) / 2 = 1.385 to a pin centre) |
| B, pin 1 to the long edge | 1.43 | 5 | across the corner pin from the long edge | read |
| C, USB socket | micro-USB (visible); 0.98 past the board edge | 3 | jaws on the socket face and the board edge | read |
| D, debug connector | a 2 x 5 pin header on the chip side, between the BOOT and RESET buttons, at the USB end (visible in photos 1, 3, 6) | 1, 3, 6 | | read |
| D, position | 15.27 | 1 | jaws from the USB-end edge to about the far side of the header | **unsure** which edge each jaw sits on |
| D, height | 3.56 | 2 | the Seed seen edge-on, jaws across the board and the header | **unsure** whether this is the header's height above the board or includes the board |
| E, bottom side | not measured | | | open |
| F, pin insulator height | not measured | | | open |
| G, plugs | not measured | | | open |
| H, box walls | not measured | | | open |
| I, revision | Rev7 (printed "Rev7 Daisy"), "Seed 1.2" | 1, 6 | | read |

**H, the box walls: from the Hammond model the owner pointed to.** The owner, 2026-12-02: *"there is a
step 3d model of the hammond enclosure in the pedals repo you can use for those measurements"*. The file is
`164_1590BBS.stp` (Hammond, Autodesk Inventor 2020 export dated 2020-05-22; the same bytes in several
pedals-repo directories, sha256 `426ebf96b8c2b6b11ed05883de56589c8d92d351582be53c30771833f92161a5`, read
from `/Users/orion/work/pedals-work/enclosure-spec/fuzz/models/`). Measured with `tools/step_walls.py`
(OpenCascade, lines cast through the body solid at 1 mm steps of depth):

- **Wall thickness, side and end walls alike: 2.25 at every depth** (for example 59.006 - 56.756 across x
  and 46.256 - 44.006 across the other axis, 4 mm below the panel). Both inner and outer faces carry the
  same draft, so the thickness does not change with depth. The top panel is 2.25 thick away from the centre
  (2.05 at the very centre), which agrees with the 2.25 `mechanical-and-controls.md` uses.
- **The model is a 1590BBS, and it is not the box the design is drawn to** in three figures, so nothing
  else is taken from it:
  - inside depth from the top panel's inner face to the rim: 35.85, where the owner measured 30.0 on the
    reference box (F-5, `mechanical-and-controls.md` line 136);
  - inside plan at the rim: 115.0 x 89.5, where the design has 113.83 x 89.50 (Hammond's 1590BB drawing);
  - lid-screw boss centres: 109.5 x 84.0 apart, where the design has 103.50 x 78.00.
  Controller ruling (the owner may override): **the layout takes the wall thickness, 2.25, from this model
  and nothing else**; the plan sizes, depths and boss positions stay the design's (O-17, R-62 on F-5).

**Pin 1.** With the chip side up and the USB end on the left, the photos show "1" printed at the bottom-left
corner pin and "40" at the top-left, so pin 1 is the USB-end pin of the lower row in that view. The request
drawing had put pin 1 at the top-left; the readings drawing corrects it.
